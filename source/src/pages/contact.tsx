import {useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Selector} from '@astryxdesign/core/Selector';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';

const COUNTS = ['없음', '1대', '2대', '3대', '4대', '5대 이상'];
const EMPTY = {name: '', phone: '', area: '', wall: '없음', stand: '없음', ceiling: '없음', memo: ''};
const PRIVACY = [
  ['받는 정보', '이름, 연락처, 지역, 에어컨 종류와 대수, 문의 내용'],
  ['쓰는 곳', '상담 연락, 견적 안내, 예약'],
  ['보관 기간', '신청일부터 1년 뒤 삭제. 그 전에도 전화로 요청하시면 지웁니다.'],
  ['저장하는 곳', 'Cloudflare(홈페이지 서버)와 Google(스프레드시트). 해외 서버에 저장될 수 있습니다.'],
  ['거부할 권리', '동의하지 않으셔도 됩니다. 이 경우 온라인 신청 대신 전화로 상담하실 수 있습니다.'],
];

export function ContactForm({phone, tel}: {phone: string; tel: string}) {
  const [f, setF] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [open, setOpen] = useState(false);
  const [trap, setTrap] = useState('');
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'many' | 'fail'>('idle');
  const id = useRef('');
  const box = useRef<HTMLDivElement>(null);
  const put = (k: keyof typeof EMPTY) => (v: string) => setF(o => ({...o, [k]: v}));
  const digits = f.phone.replace(/\D/g, '');
  const errs = {
    name: f.name.trim() ? '' : '이름을 적어 주세요.',
    phone: /^0\d{8,10}$/.test(digits) ? '' : '연락받을 전화번호를 숫자로 적어 주세요. 예: 010-1234-5678',
    area: f.area.trim() ? '' : '지역을 적어 주세요. 예: 수원시 영통구',
    agree: agree ? '' : '개인정보 수집에 동의해 주셔야 신청할 수 있습니다.',
  };
  const err = (k: keyof typeof errs) => (tried && errs[k] ? {type: 'error' as const, message: errs[k]} : undefined);

  async function send() {
    if (state === 'sending') return;
    setTried(true);
    if (Object.values(errs).some(Boolean)) {
      setTimeout(() => box.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
      return;
    }
    id.current ||= crypto.randomUUID();
    setState('sending');
    try {
      const r = await fetch('/api/leads', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...f, id: id.current, agree, website: trap})});
      setState(r.ok ? 'done' : r.status === 429 ? 'many' : 'fail');
    } catch {
      setState('fail');
    }
  }

  if (state === 'done') {
    return (
      <Card padding={6}>
        <VStack gap={4} role="status">
          <Heading level={3}>상담 신청이 접수되었습니다</Heading>
          <Text as="p" display="block">적어 주신 번호로 연락드리겠습니다. 급하시면 전화로 문의해 주세요.</Text>
          <HStack gap={3} wrap="wrap">
            <Button label={`견적문의 ${phone}`} variant="primary" size="lg" href={tel} />
            <Button label="새로 신청하기" size="lg" onClick={() => { setF(EMPTY); setAgree(false); setTried(false); id.current = ''; setState('idle'); }} />
          </HStack>
        </VStack>
      </Card>
    );
  }
  return (
    <Card padding={6}>
      <div ref={box}>
        <VStack gap={5}>
          <Grid columns={{minWidth: 230, max: 3}} gap={5}>
            <TextInput label="이름" htmlName="name" value={f.name} onChange={put('name')} autoComplete="name" size="lg" status={err('name')} />
            <TextInput label="연락처" type="tel" htmlName="phone" value={f.phone} onChange={put('phone')} autoComplete="tel" placeholder="010-1234-5678" size="lg" status={err('phone')} />
            <TextInput label="지역" htmlName="area" value={f.area} onChange={put('area')} placeholder="예: 수원시 영통구" size="lg" status={err('area')} />
          </Grid>
          <Grid columns={{minWidth: 230, max: 3}} gap={5}>
            <Selector label="벽걸이 에어컨" options={COUNTS} value={f.wall} onChange={put('wall')} size="lg" />
            <Selector label="스탠드 에어컨" options={COUNTS} value={f.stand} onChange={put('stand')} size="lg" />
            <Selector label="천장형 에어컨" options={COUNTS} value={f.ceiling} onChange={put('ceiling')} size="lg" />
          </Grid>
          <TextArea label="문의 내용 (선택)" value={f.memo} onChange={put('memo')} rows={4} htmlMaxLength={1000} placeholder="예: 켜면 냄새가 나요. 다음 주 토요일 오전에 가능할까요?" />
          <div aria-hidden="true" style={{position: 'absolute', left: -9999, width: 1, height: 1, overflow: 'hidden'}}>
            <input tabIndex={-1} autoComplete="off" name="website" value={trap} onChange={e => setTrap(e.target.value)} />
          </div>
          <VStack gap={3}>
            <CheckboxInput label="개인정보 수집과 이용에 동의합니다 (필수)" value={agree} onChange={setAgree} status={err('agree')} />
            <HStack><Button label={open ? '동의 내용 접기' : '동의 내용 보기'} size="sm" onClick={() => setOpen(o => !o)} aria-expanded={open} /></HStack>
            {open && (
              <VStack gap={2}>
                {PRIVACY.map(([k, v]) => <Text key={k} as="p" display="block" color="secondary">{k}: {v}</Text>)}
              </VStack>
            )}
          </VStack>
          {(state === 'fail' || state === 'many') && (
            <Banner status="error" title="신청이 접수되지 않았습니다" description={state === 'many' ? `짧은 시간에 신청이 많았습니다. 잠시 뒤 다시 하시거나 ${phone}으로 전화해 주세요.` : `다시 눌러 보시고, 계속 안 되면 ${phone}으로 전화해 주세요. 적으신 내용은 그대로 남아 있습니다.`} />
          )}
          <Button label={state === 'sending' ? '보내는 중입니다' : '상담 신청하기'} variant="primary" size="lg" isDisabled={state === 'sending'} onClick={send} />
        </VStack>
      </div>
    </Card>
  );
}
