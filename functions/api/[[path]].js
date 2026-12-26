// 해밀환경기술 블로그 저장 기능 (Cloudflare Pages Functions + D1)
// 필요한 설정: D1 바인딩 이름 DB, 비밀 변수 ADMIN_PASSWORD(12자 이상)
const DAY = 86400;
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers}});
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
async function sign(secret, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}
async function isAdmin(request, secret) {
  const m = /(?:^|;\s*)haemil_admin=(\d+)\.([0-9a-f]{64})/.exec(request.headers.get('cookie') ?? '');
  return !!m && Number(m[1]) > Date.now() / 1000 && same(m[2], await sign(secret, 'session:' + m[1]));
}
let ready;
const setup = db => (ready ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY (kind, id))'),
  db.prepare('CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, data BLOB NOT NULL, created INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS tries (ip TEXT NOT NULL, at INTEGER NOT NULL)'),
]).catch(e => { ready = undefined; throw e; }));

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
function checked(v) {
  if (!v || typeof v !== 'object' || !Array.isArray(v.pieces) || v.pieces.length > 200) return null;
  const pieces = [];
  for (const p of v.pieces) {
    const t = p?.t === 'h' || p?.t === 'img' ? p.t : 'p';
    const img = typeof p?.img === 'string' && /^[0-9a-f]{32}$/.test(p.img) ? p.img : undefined;
    pieces.push({t, text: text(p?.text, 20000), ...(img ? {img} : {})});
  }
  const date = s => (typeof s === 'string' && !isNaN(Date.parse(s)) ? new Date(s).toISOString() : new Date().toISOString());
  return {title: text(v.title, 200), cat: text(v.cat, 60), pieces, createdAt: date(v.createdAt), updatedAt: new Date().toISOString()};
}

export async function onRequest({request, env, params}) {
  const [a, id, extra] = params.path ?? [];
  const method = request.method;
  const db = env.DB;
  const secret = env.ADMIN_PASSWORD;
  if (!db) return json({error: 'not_ready'}, 503);
  if (extra) return json({error: 'not_found'}, 404);
  try {
    await setup(db);
    if (method !== 'GET') {
      const o = request.headers.get('origin');
      if (!o || new URL(o).host !== new URL(request.url).host) return json({error: 'origin'}, 403);
    }
    // 누구나 볼 수 있는 것
    if (method === 'GET' && a === 'posts' && !id) {
      const {results} = await db.prepare("SELECT id, body FROM docs WHERE kind = 'posts' ORDER BY created DESC LIMIT 300").all();
      return json(results.map(r => ({id: r.id, ...JSON.parse(r.body)})));
    }
    if (method === 'GET' && a === 'photos' && id) {
      const row = await db.prepare('SELECT data FROM photos WHERE id = ?').bind(id).first();
      if (!row) return json({error: 'not_found'}, 404);
      return new Response(new Uint8Array(row.data), {headers: {'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=86400'}});
    }
    // 로그인
    const usable = typeof secret === 'string' && secret.length >= 12;
    if (a === 'login' && method === 'POST') {
      if (!usable) return json({error: 'password_not_set'}, 503);
      const now = Math.floor(Date.now() / 1000);
      const ip = request.headers.get('cf-connecting-ip') ?? 'local';
      await db.prepare('DELETE FROM tries WHERE at < ?').bind(now - 900).run();
      const n = await db.prepare('SELECT COUNT(*) AS every, SUM(ip = ?) AS mine FROM tries').bind(ip).first();
      if ((n.mine ?? 0) >= 8 || n.every >= 100) return json({error: 'too_many'}, 429);
      const given = String((await request.json().catch(() => ({}))).password ?? '');
      if (!same(await sign(secret, 'login:' + given), await sign(secret, 'login:' + secret))) {
        await db.prepare('INSERT INTO tries (ip, at) VALUES (?, ?)').bind(ip, now).run();
        return json({error: 'wrong'}, 401);
      }
      const until = now + 14 * DAY;
      return json({ok: true}, 200, {'set-cookie': `haemil_admin=${until}.${await sign(secret, 'session:' + until)}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${14 * DAY}`});
    }
    if (a === 'logout' && method === 'POST') return json({ok: true}, 200, {'set-cookie': 'haemil_admin=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
    const admin = usable && (await isAdmin(request, secret));
    if (a === 'me' && method === 'GET') return json({admin});

    // 여기부터 관리자만
    if (!admin) return json({error: 'login'}, 401);
    if (a === 'drafts' && !id && method === 'GET') {
      const {results} = await db.prepare("SELECT id, body FROM docs WHERE kind = 'drafts' ORDER BY created DESC LIMIT 300").all();
      return json(results.map(r => ({id: r.id, ...JSON.parse(r.body)})));
    }
    if ((a === 'posts' || a === 'drafts') && /^[A-Za-z0-9-]{1,64}$/.test(id ?? '')) {
      if (method === 'PUT') {
        const doc = checked(await request.json().catch(() => null));
        if (!doc) return json({error: 'bad_post'}, 400);
        const body = JSON.stringify(doc);
        if (body.length > 500000) return json({error: 'too_large'}, 413);
        await db.prepare('INSERT INTO docs (kind, id, body, created) VALUES (?, ?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET body = excluded.body, created = excluded.created').bind(a, id, body, doc.createdAt).run();
        return json({ok: true});
      }
      if (method === 'DELETE') {
        await db.prepare('DELETE FROM docs WHERE kind = ? AND id = ?').bind(a, id).run();
        return json({ok: true});
      }
    }
    if (a === 'photos' && !id && method === 'POST') {
      const data = await request.arrayBuffer();
      const b = new Uint8Array(data);
      if (b.length > 1800000) return json({error: 'too_large'}, 413);
      if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return json({error: 'not_jpeg'}, 415);
      const name = crypto.randomUUID().replaceAll('-', '');
      await db.prepare('INSERT INTO photos (id, data, created) VALUES (?, ?, ?)').bind(name, data, Date.now()).run();
      return json({id: name});
    }
    if (a === 'photos' && id && method === 'DELETE') {
      await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
      return json({ok: true});
    }
    return json({error: 'not_found'}, 404);
  } catch (e) {
    console.error(e);
    return json({error: 'server'}, 500);
  }
}
