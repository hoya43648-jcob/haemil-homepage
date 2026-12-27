'use client';
// 블로그: 목록, 글 보기, 글쓰기. 글은 이 페이지의 저장소(db)에, 사진은 assets에 저장됩니다.
import {useEffect, useRef, useState} from 'react';
import type {CSSProperties} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Section} from '@astryxdesign/core/Section';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {POSTS} from './posts';
import type {Post, Block} from './posts';

export type Piece = {k: string; t: 'p' | 'h' | 'img'; text: string; img?: string};
export type Saved = {id: string; title: string; cat: string; pieces: Piece[]; createdAt: string; updatedAt?: string};
export type Store = {db: any; assets: any; canEdit: boolean; posts: Saved[]; drafts: Saved[]; note: string; web?: boolean; login?: (password: string) => Promise<string>; logout?: () => void};
export type Editing = {id: string; from: 'new' | 'draft' | 'post'; title: string; cat: string; pieces: Piece[]; createdAt: string};

const read: CSSProperties = {maxWidth: 760, marginInline: 'auto', width: '100%'};
const wide: CSSProperties = {maxWidth: 1120, marginInline: 'auto', width: '100%'};
const cover: CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', display: 'block'};
const key = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// 사진 주소: Claude 안에서는 /_blob/, 배포한 사이트에서는 /api/photos/
let photoBase = '/_blob/';
const src = (id: string) => (/^[A-Za-z0-9_-]+$/.test(id) ? photoBase + id : '');
const day = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d) ? '' : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
};
const go = (hash: string) => { location.hash = hash; };
const blank = (): Editing => ({id: key(), from: 'new', title: '', cat: '', pieces: [{k: key(), t: 'p', text: ''}], createdAt: ''});
const clean = (doc: any): Saved => {
  const v = doc.data() ?? {};
  return {
    id: doc.id, title: String(v.title ?? ''), cat: String(v.cat ?? ''), createdAt: String(v.createdAt ?? ''),
    pieces: Array.isArray(v.pieces) ? v.pieces.map((p: any, i: number) => ({k: String(i), t: p.t === 'h' || p.t === 'img' ? p.t : 'p', text: String(p.text ?? ''), img: p.img ? String(p.img) : undefined})) : [],
  };
};

// 배포한 사이트(Cloudflare)에서 쓰는 저장소
function web(set: (f: (o: Store) => Store) => void) {
  if (!location.protocol.startsWith('http')) return;
  photoBase = '/api/photos/';
  const call = async (method: string, path: string, body?: any) => {
    const r = await fetch('/api/' + path, {method, body: body instanceof Blob ? body : body && JSON.stringify(body)});
    const data = await r.json();
    if (!r.ok) throw {code: r.status === 401 ? 'login' : data.error};
    return data;
  };
  const load = async (name: 'posts' | 'drafts') => {
    const rows = await call('GET', name);
    set(o => ({...o, [name]: rows.map((v: any) => clean({id: v.id, data: () => v})), note: ''}));
  };
  const db = {doc: (path: string) => ({
    set: async (v: any) => { await call('PUT', path, v); await load(path.split('/')[0] as 'posts').catch(() => {}); },
    delete: async () => { await call('DELETE', path); await load(path.split('/')[0] as 'posts').catch(() => {}); },
  })};
  const assets = {upload: (b: Blob) => call('POST', 'photos', b), delete: (id: string) => call('DELETE', 'photos/' + id)};
  const open = () => { set(o => ({...o, db, assets, canEdit: true})); load('drafts').catch(() => {}); };
  const login = async (password: string) => {
    try { await call('POST', 'login', {password}); open(); return ''; } catch (e: any) {
      return e?.code === 'login' ? '비밀번호가 맞지 않습니다.' : e?.code === 'too_many' ? '여러 번 틀려서 잠시 막혔습니다. 15분 뒤에 다시 해 주세요.' : e?.code === 'password_not_set' ? 'Cloudflare에 ADMIN_PASSWORD가 없거나 12자보다 짧습니다.' : '연결하지 못했습니다. Cloudflare 저장소(DB) 설정을 확인해 주세요.';
    }
  };
  const logout = async () => { await call('POST', 'logout').catch(() => {}); set(o => ({...o, db: null, assets: null, canEdit: false, drafts: []})); };
  set(o => ({...o, web: true, login, logout}));
  load('posts').catch(() => {});
  call('GET', 'me').then(r => { if (r.admin) open(); }).catch(() => {});
}

export function useStore(): Store {
  const [s, set] = useState<Store>({db: null, assets: null, canEdit: false, posts: [], drafts: [], note: ''});
  useEffect(() => {
    const claude = (window as any).claude;
    if (!claude?.use) return web(set);
    let live = true;
    const off: (() => void)[] = [];
    (async () => {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!live || !db) return;
      const canEdit = (await user?.canEdit()) ?? false;
      const assets = canEdit ? await claude.use('assets') : null;
      if (!live) return;
      set(o => ({...o, db, assets, canEdit}));
      const watch = (name: 'posts' | 'drafts') => {
        const slow = setTimeout(() => set(o => ({...o, note: '글 목록을 아직 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'})), 10000);
        off.push(() => clearTimeout(slow));
        off.push(db.collection(name).orderBy('createdAt', 'desc').limit(300).onSnapshot(
          (snap: any) => {
            if (!snap.metadata?.fromCache) clearTimeout(slow);
            set(o => ({...o, [name]: snap.docs.map(clean), note: snap.metadata?.fromCache ? o.note : ''}));
          },
          () => { clearTimeout(slow); set(o => ({...o, note: '글 목록을 불러오지 못했습니다. 페이지를 새로 열어 주세요.'})); },
        ));
      };
      watch('posts');
      if (canEdit) watch('drafts');
    })().catch(() => {});
    return () => { live = false; off.forEach(f => f()); };
  }, []);
  return s;
}

type Item = {id: string; title: string; cat: string; sum: string; date: string; img: string};
export const items = (saved: Saved[]): Item[] => [
  ...saved.map(p => {
    const text = p.pieces.filter(x => x.t === 'p').map(x => x.text).join(' ').replace(/\s+/g, ' ').trim();
    const pic = p.pieces.find(x => x.img)?.img;
    return {id: p.id, title: p.title, cat: p.cat, sum: text.length > 80 ? text.slice(0, 80) + '…' : text, date: day(p.createdAt), img: pic ? src(pic) : ''};
  }),
  ...POSTS.map(p => ({id: p.id, title: p.title, cat: p.cat, sum: p.sum, date: '', img: `img/${p.art}.jpg`})),
];

export function PostCards({list, max}: {list: Item[]; max: 3 | 4}) {
  return (
    <Grid columns={{minWidth: 230, max}} gap={5} align="stretch">
      {list.map(p => (
        <ClickableCard key={p.id} label={`${p.title} 글 읽기`} padding={0} height="100%" onClick={() => go('post-' + p.id)} style={{overflow: 'hidden'}}>
          {p.img && <AspectRatio ratio={16 / 10}><img src={p.img} alt="" loading="lazy" style={cover} /></AspectRatio>}
          <VStack gap={2} padding={4}>
            {(p.cat || p.date) && <Text color="accent" weight="semibold" display="block">{[p.cat, p.date].filter(Boolean).join(' · ')}</Text>}
            <Heading level={3} textWrap="pretty">{p.title}</Heading>
            <Text as="p" display="block" color="secondary">{p.sum}</Text>
          </VStack>
        </ClickableCard>
      ))}
    </Grid>
  );
}

function BuiltIn({b}: {b: Block}) {
  if (b.t === 'h') return <Heading level={2}>{b.text}</Heading>;
  if (b.t === 'p') return <Text as="p" display="block">{b.text}</Text>;
  if (b.t === 'price')
    return (
      <List hasDividers edge="flush">
        {b.rows.map(([k, v]) => <ListItem key={k} label={<Text>{k}</Text>} endContent={<Text weight="semibold">{v}</Text>} />)}
      </List>
    );
  return (
    <List listStyle={b.t === 'ol' ? 'decimal' : 'disc'} edge="flush" density="compact">
      {(b as {items: string[]}).items.map((i: string) => <ListItem key={i} label={<Text>{i}</Text>} />)}
    </List>
  );
}

function PostView({tel, post, saved, onEdit, onDelete}: {tel: string; post?: Post; saved?: Saved; onEdit: () => void; onDelete?: () => void}) {
  const p = post ?? saved!;
  return (
    <VStack gap={6} style={read}>
      <HStack gap={2} wrap="wrap">
        <Button label="블로그 목록" href="#blog" />
        {saved && onDelete && <Button label="고치기" onClick={onEdit} />}
        {saved && onDelete && <Button label="지우기" onClick={onDelete} />}
      </HStack>
      <VStack gap={2}>
        <Text color="accent" weight="semibold" display="block">{[p.cat, saved && day(saved.createdAt)].filter(Boolean).join(' · ')}</Text>
        <Heading level={1} type="display-3" textWrap="balance">{p.title}</Heading>
      </VStack>
      {post && <AspectRatio ratio={16 / 9} style={{borderRadius: 'var(--radius-container)', overflow: 'hidden'}}><img src={`img/${post.art}.jpg`} alt="" style={cover} /></AspectRatio>}
      {post?.body.map((b, i) => <BuiltIn key={i} b={b} />)}
      {saved?.pieces.map(x =>
        x.t === 'h' ? <Heading key={x.k} level={2}>{x.text}</Heading>
        : x.t === 'img' ? (
          <VStack key={x.k} gap={1}>
            {x.img && <img src={src(x.img)} alt={x.text || '작업 사진'} style={{width: '100%', height: 'auto', display: 'block', borderRadius: 'var(--radius-container)'}} />}
            {x.text && <Text color="secondary" display="block">{x.text}</Text>}
          </VStack>
        ) : <Text key={x.k} as="p" display="block" style={{whiteSpace: 'pre-line', overflowWrap: 'anywhere'}}>{x.text}</Text>)}
      {post?.links && (
        <VStack gap={1}>
          <Text weight="semibold" display="block">참고한 자료</Text>
          {post.links.map(([t, u]) => <Link key={u} href={u} target="_blank" rel="noopener">{t}</Link>)}
        </VStack>
      )}
      <Button label="견적문의 010-8958-9901" variant="primary" size="lg" href={tel} />
    </VStack>
  );
}

// 사진을 줄여서 올립니다. 이 과정에서 사진에 담긴 촬영 위치 정보도 지워집니다.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const r = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.85));
}

function Editor({store, ed, setEd}: {store: Store; ed: Editing; setEd: (f: Editing | null | ((e: Editing | null) => Editing | null)) => void}) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const patch = (f: (e: Editing) => Partial<Editing>) => setEd(e => (e ? {...e, ...f(e)} : e));
  const setPiece = (k: string, text: string) => patch(e => ({pieces: e.pieces.map(p => (p.k === k ? {...p, text} : p))}));
  const add = (t: 'p' | 'h') => patch(e => ({pieces: [...e.pieces, {k: key(), t, text: ''}]}));
  const move = (i: number, by: number) => patch(e => {
    const a = [...e.pieces];
    [a[i], a[i + by]] = [a[i + by], a[i]];
    return {pieces: a};
  });

  const addPhotos = async (files: File[]) => {
    setMsg('');
    for (const [n, f] of files.entries()) {
      setBusy(`사진 올리는 중 (${n + 1}/${files.length})`);
      let blob: Blob;
      try { blob = await shrink(f); } catch { setMsg(`${f.name}: 이 형식은 열 수 없습니다. JPG나 PNG 사진으로 올려 주세요.`); continue; }
      try {
        const {id} = await store.assets.upload(blob, {type: 'image/jpeg'});
        patch(e => ({pieces: [...e.pieces, {k: key(), t: 'img', text: '', img: id}]}));
      } catch (err: any) {
        setMsg(err?.code === 'quota_or_state' ? '사진 저장 공간이 가득 찼습니다.' : `${f.name}: 사진을 올리지 못했습니다. 잠시 뒤 다시 해 주세요.`);
      }
    }
    setBusy('');
  };

  const save = async (to: 'posts' | 'drafts') => {
    const pieces = ed.pieces.filter(p => p.text.trim() || p.img).map(({t, text, img}) => (img ? {t, text, img} : {t, text}));
    if (to === 'posts' && (!ed.title.trim() || !pieces.length)) return setMsg('제목과 내용을 적어야 올릴 수 있습니다.');
    setBusy(to === 'posts' ? '글 올리는 중' : '임시 저장하는 중');
    setMsg('');
    const now = new Date().toISOString();
    const createdAt = ed.from === 'post' && ed.createdAt ? ed.createdAt : now;
    try {
      await store.db.doc(`${to}/${ed.id}`).set({title: ed.title.trim() || '제목 없는 글', cat: ed.cat.trim(), pieces, createdAt, updatedAt: now});
      if (to === 'posts') {
        if (ed.from === 'draft') await store.db.doc(`drafts/${ed.id}`).delete().catch(() => {});
        setEd(null);
        go('post-' + ed.id);
      } else {
        patch(() => ({from: 'draft'}));
        setMsg('임시 저장했습니다. 블로그 목록에서 이어 쓸 수 있습니다.');
      }
    } catch (e: any) {
      setMsg(e?.code === 'login' ? '로그인이 풀렸습니다. 쓰던 글을 복사해 두고 홈페이지 주소 뒤에 #login을 붙여 다시 로그인해 주세요.' : e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼습니다.' : '저장하지 못했습니다. 쓰던 글은 그대로 있으니 잠시 뒤 다시 눌러 주세요.');
    }
    setBusy('');
  };

  return (
    <VStack gap={5} style={read}>
      <Heading level={1} type="display-3">{ed.from === 'post' ? '글 고치기' : '새 글 쓰기'}</Heading>
      <TextInput label="제목" value={ed.title} onChange={v => patch(() => ({title: v}))} placeholder="예: 수원 아파트 벽걸이 에어컨 분해청소" size="lg" />
      <TextInput label="분류" value={ed.cat} onChange={v => patch(() => ({cat: v}))} placeholder="예: 작업 후기, 관리 방법" size="lg" />
      {ed.pieces.map((p, i) => (
        <Card key={p.k} padding={4}>
          <VStack gap={3}>
            {p.t === 'p' && <TextArea label="본문" value={p.text} onChange={v => setPiece(p.k, v)} rows={6} placeholder="내용을 적어 주세요. 줄바꿈은 그대로 보입니다." />}
            {p.t === 'h' && <TextInput label="소제목" value={p.text} onChange={v => setPiece(p.k, v)} size="lg" />}
            {p.t === 'img' && p.img && <img src={src(p.img)} alt="올린 사진" style={{width: '100%', maxHeight: 360, objectFit: 'contain', display: 'block'}} />}
            {p.t === 'img' && <TextInput label="사진 설명" value={p.text} onChange={v => setPiece(p.k, v)} placeholder="예: 세척 전 송풍팬" size="lg" />}
            <HStack gap={2} wrap="wrap">
              <Button label="위로" isDisabled={i === 0} onClick={() => move(i, -1)} />
              <Button label="아래로" isDisabled={i === ed.pieces.length - 1} onClick={() => move(i, 1)} />
              <Button label="빼기" onClick={() => patch(e => ({pieces: e.pieces.filter(x => x.k !== p.k)}))} />
            </HStack>
          </VStack>
        </Card>
      ))}
      <HStack gap={2} wrap="wrap">
        {store.assets && <Button label="사진 넣기" size="lg" isDisabled={!!busy} onClick={() => picker.current?.click()} />}
        <Button label="본문 넣기" size="lg" onClick={() => add('p')} />
        <Button label="소제목 넣기" size="lg" onClick={() => add('h')} />
      </HStack>
      <input ref={picker} id="blog-photo" type="file" accept="image/*" multiple hidden aria-label="사진 고르기" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) addPhotos(f); }} />
      <Text as="p" display="block" role="status">{busy || msg}</Text>
      <HStack gap={2} wrap="wrap">
        <Button label={ed.from === 'post' ? '고친 글 저장' : '블로그에 올리기'} variant="primary" size="lg" isDisabled={!!busy} onClick={() => save('posts')} />
        {ed.from !== 'post' && <Button label="임시 저장" size="lg" isDisabled={!!busy} onClick={() => save('drafts')} />}
        <Button label="닫기" size="lg" isDisabled={!!busy} onClick={() => { setEd(null); go('blog'); }} />
      </HStack>
      <Text as="p" display="block" color="secondary">사진을 올리기 전에 고객 이름, 주소, 얼굴, 차량 번호가 보이지 않는지 확인해 주세요. 닫으면 저장하지 않은 내용은 사라집니다.</Text>
    </VStack>
  );
}

function Login({store}: {store: Store}) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!pw || busy) return;
    setBusy(true);
    const bad = await store.login!(pw);
    setBusy(false); setPw(''); setMsg(bad);
    if (!bad) go('blog');
  };
  return (
    <VStack gap={5} style={{...read, maxWidth: 420}}>
      <Heading level={1} type="display-3">관리자 로그인</Heading>
      {store.canEdit ? (
        <>
          <Text as="p" display="block">로그인되어 있습니다.</Text>
          <Button label="블로그로 가기" variant="primary" size="lg" href="#blog" />
          <Button label="로그아웃" size="lg" onClick={() => store.logout?.()} />
        </>
      ) : (
        <>
          <TextInput type="password" label="비밀번호" value={pw} onChange={v => setPw(v)} onEnter={submit} size="lg" />
          <Text as="p" display="block" role="status">{msg}</Text>
          <Button label="로그인" variant="primary" size="lg" isDisabled={busy} onClick={submit} />
        </>
      )}
    </VStack>
  );
}

export function BlogPage({tel, store, view, ed, setEd}: {tel: string; store: Store; view: string; ed: Editing | null; setEd: (f: any) => void}) {
  const [ask, setAsk] = useState<{p: Saved; where: 'posts' | 'drafts'} | null>(null);
  const [err, setErr] = useState('');
  const id = view.startsWith('post-') ? view.slice(5) : '';
  const saved = store.posts.find(p => p.id === id);
  const post = POSTS.find(p => p.id === id);
  const edit = (p: Saved, from: 'post' | 'draft') => {
    setEd({id: p.id, from, title: p.title, cat: p.cat, createdAt: p.createdAt, pieces: p.pieces.map(x => ({...x, k: key()}))});
    go('write');
  };
  const remove = async () => {
    if (!ask) return;
    try {
      await store.db.doc(`${ask.where}/${ask.p.id}`).delete();
      for (const x of ask.p.pieces) if (x.img) await store.assets?.delete(x.img).catch(() => {});
      setAsk(null);
      go('blog');
    } catch { setErr('지우지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
  };

  return (
    <Section variant="section" paddingInline={5} paddingBlock={10} minHeight="70vh">
      {view === 'login' && store.web ? <Login store={store} />
      : view === 'write' && store.canEdit && ed ? <Editor store={store} ed={ed} setEd={setEd} />
      : saved || post ? <PostView tel={tel} post={saved ? undefined : post} saved={saved} onEdit={() => saved && edit(saved, 'post')} onDelete={saved && store.canEdit ? () => { setErr(''); setAsk({p: saved, where: 'posts'}); } : undefined} />
      : (
        <VStack gap={8} style={wide}>
          <HStack gap={4} wrap="wrap" hAlign="between" vAlign="center">
            <VStack gap={2}>
              <Heading level={1} type="display-3">블로그</Heading>
              <Text as="p" display="block" type="large" weight="normal" color="secondary">에어컨청소 작업 이야기와 관리 방법을 올립니다.</Text>
            </VStack>
            {store.canEdit && <Button label={ed ? '쓰던 글 이어 쓰기' : '글쓰기'} variant="primary" size="lg" onClick={() => { if (!ed) setEd(blank()); go('write'); }} />}
          </HStack>
          {id && !store.note && <Text as="p" display="block" role="status">글을 찾는 중입니다. 계속 보이지 않으면 지워졌거나, 주소가 잘못된 글입니다.</Text>}
          {store.note && <Text as="p" display="block" role="status">{store.note}</Text>}
          {store.canEdit && store.drafts.length > 0 && (
            <VStack gap={2}>
              <Heading level={2}>임시 저장한 글</Heading>
              <Text color="secondary" display="block">사장님에게만 보입니다.</Text>
              <List hasDividers edge="flush">
                {store.drafts.map(d => (
                  <ListItem key={d.id} label={<Text weight="semibold">{d.title}</Text>} description={<Text color="secondary">{day(d.createdAt)}</Text>}
                    endContent={<HStack gap={2}><Button label="이어 쓰기" onClick={() => edit(d, 'draft')} /><Button label="지우기" onClick={() => { setErr(''); setAsk({p: d, where: 'drafts'}); }} /></HStack>} />
                ))}
              </List>
            </VStack>
          )}
          <PostCards list={items(store.posts)} max={3} />
        </VStack>
      )}
      <Dialog isOpen={!!ask} onOpenChange={o => { if (!o) setAsk(null); }} width={420} padding={5}>
        <VStack gap={4}>
          <DialogHeader title="이 글을 지울까요?" />
          <Text as="p" display="block">"{ask?.p.title}" 글과 그 안의 사진이 모두 지워지고, 되돌릴 수 없습니다.</Text>
          {err && <Text as="p" display="block" role="status">{err}</Text>}
          <HStack gap={2}>
            <Button label="지우기" variant="destructive" size="lg" onClick={remove} />
            <Button label="그대로 두기" size="lg" onClick={() => setAsk(null)} />
          </HStack>
        </VStack>
      </Dialog>
    </Section>
  );
}
