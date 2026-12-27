'use client';

import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '../theme/aircon.css';
import {useEffect, useState} from 'react';
import type {CSSProperties, ReactNode} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Section} from '@astryxdesign/core/Section';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Card} from '@astryxdesign/core/Card';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {List, ListItem} from '@astryxdesign/core/List';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {PhoneIcon, ArrowTopRightOnSquareIcon} from '@heroicons/react/20/solid';
import {airconTheme as brandTheme} from '../theme/aircon';
import {PROCESS} from './posts';
import {Logo} from './logo';
import {BlogPage, PostCards, items, useStore} from './blog';
import type {Editing} from './blog';

// ---- 여기만 바꾸면 됩니다 ----
const NAME = '해밀환경기술';
const PHONE = '010-8958-9901';
const AREA = '서울·경기 수도권';

// 채널 추가: ['버튼 이름', '주소'] 한 줄을 더 넣으면 버튼이 생깁니다.
const CHANNELS: [string, string][] = [
  ['네이버 블로그', 'https://blog.naver.com/leakcare'],
  ['인스타그램', 'https://www.instagram.com/j01089589901/'],
];

const TEL = `tel:${PHONE.replaceAll('-', '')}`;
const SMS = `sms:${PHONE.replaceAll('-', '')}`;
const page: CSSProperties = {maxWidth: 1120, marginInline: 'auto', width: '100%'};
const blue: CSSProperties = {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'};
const onBlue: CSSProperties = {backgroundColor: 'var(--color-on-accent)', color: 'var(--color-accent)'};
const outline: CSSProperties = {backgroundColor: 'transparent', color: 'var(--color-on-accent)', boxShadow: 'inset 0 0 0 1px var(--color-on-accent)'};

const round: CSSProperties = {borderRadius: 'var(--radius-container)', overflow: 'hidden'};
const hero: CSSProperties = {
  color: 'var(--color-on-accent)',
  minHeight: 'min(620px, 82vh)',
  background: 'linear-gradient(90deg, rgb(8 26 66 / .86) 0, rgb(8 26 66 / .74) 440px, rgb(8 26 66 / 0) 980px), url(img/hero.jpg) 72% 12% / cover',
};

function Photo({name, alt}: {name: string; alt: string}) {
  return <img src={`img/${name}.jpg`} alt={alt} loading="lazy" style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />;
}

const SIGNS = [
  ['켜면 퀴퀴한 냄새가 난다', '안쪽에 맺힌 물기에 곰팡이가 자랐을 때 흔한 증상입니다.'],
  ['바람 나오는 곳에 검은 점이 보인다', '보이는 점은 일부이고, 안쪽 송풍팬에 더 많이 붙어 있는 경우가 많습니다.'],
  ['예전보다 바람이 약하다', '먼지가 공기 지나는 길을 막으면 온도를 낮춰도 덜 시원합니다.'],
  ['물이 떨어진다', '배수 쪽에 찌꺼기가 쌓이면 물이 넘칠 수 있습니다. 다른 고장일 수도 있어 먼저 확인합니다.'],
];
const UNITS = [
  ['벽걸이', '방이나 원룸에 많은 형태입니다. 덮개와 필터를 떼고 냉각핀과 송풍팬을 씻습니다.', 'wall'],
  ['스탠드', '거실에 세워 두는 형태입니다. 앞판을 열고 키가 큰 냉각핀을 위아래로 씻습니다.', 'stand'],
  ['천장형', '사무실과 매장에 많은 형태입니다. 천장에서 덮개를 내리고 아래로 물을 받아 가며 씻습니다.', 'real-ceiling'],
];
const STEPS = [
  ['켜서 상태 확인', '냄새, 바람, 물샘을 함께 보고 청소로 나아질 수 있는지 먼저 말씀드립니다.'],
  ['보양', '벽과 바닥, 가구에 물이 튀지 않게 비닐로 덮습니다.'],
  ['분해', '덮개, 필터, 바람 날개처럼 떼어낼 수 있는 부품을 분리합니다.'],
  ['세척', '친환경 세제로 냉각핀과 송풍팬의 때를 불린 뒤 물로 씻어냅니다.'],
  ['말리고 다시 켜 보기', '물기를 말리고 조립한 다음, 바람과 물 빠짐을 함께 확인합니다.'],
];
const FAQ = [
  ['비용은 얼마인가요?', '에어컨 종류와 대수, 설치된 높이, 오염 정도에 따라 달라집니다. 에어컨 전체, 모델명 스티커, 바람 나오는 곳 안쪽 사진을 문자로 보내 주시면 더 정확하게 알려드립니다.'],
  ['언제 예약하는 게 좋은가요?', '더워지기 전인 봄이 여유롭습니다. 한여름에는 문의가 몰려 원하는 날짜를 잡기 어려울 수 있습니다.'],
  ['얼마나 자주 청소해야 하나요?', '분해청소는 보통 1~2년에 한 번입니다. 냄새가 나거나 검은 점이 보이면 그 전이라도 확인해 보세요.'],
  ['어떤 세제를 쓰나요?', '친환경 세제를 사용합니다. 아이나 반려동물이 있거나 냄새에 예민하시면 미리 말씀해 주세요.'],
  ['미리 준비할 것이 있나요?', '에어컨 아래에 사람이 설 자리만 비워 주세요. 작업할 때 물과 전기를 사용합니다.'],
  ['시간은 얼마나 걸리나요?', '시중에서는 벽걸이 1~1.5시간, 스탠드 1.5~2시간 정도로 안내합니다. 오염 정도와 설치 환경에 따라 달라집니다.'],
  ['고장 난 에어컨도 되나요?', '청소는 수리가 아닙니다. 켜지지 않거나 찬바람이 전혀 나오지 않으면 제조사 서비스센터 점검이 먼저입니다.'],
];

// 인스타그램 카드 6장: 사진은 img/card1.jpg ~ card6.jpg, 아래는 화면을 읽어 주는 설명입니다.
const CARDS = [
  '에어컨 속 곰팡이와 먼지, 분해해서 씻어냅니다',
  '이런 증상이 있으면 청소할 때입니다: 퀴퀴한 냄새, 검은 점, 약한 바람, 물 떨어짐',
  '방문하면 이 순서로 작업합니다: 상태 확인, 보양, 분해, 세척, 말리고 다시 켜 보기',
  '에어컨청소 비용 시중 가격대: 벽걸이 약 6만~10만 원, 스탠드 약 10만~18만 원',
  '에어컨청소 예약 전에 꼭 물어볼 6가지',
  '해밀환경기술 에어컨청소 문의 010-8958-9901, 서울·경기 수도권 출장',
];

function CardStrip() {
  return (
    <div role="group" aria-label="에어컨청소 안내 카드" style={{display: 'flex', gap: 16, overflowX: 'auto', scrollSnapType: 'x proximity', padding: '2px 2px 16px'}}>
      {CARDS.map((alt, n) => (
        <a key={alt} href={`img/card${n + 1}.jpg`} target="_blank" rel="noopener" style={{flex: '0 0 min(300px, 78vw)', scrollSnapAlign: 'start', borderRadius: 'var(--radius-container)', overflow: 'hidden', boxShadow: '0 0 0 1px rgb(20 33 61 / .14)'}}>
          <img src={`img/card${n + 1}.jpg`} alt={alt} width={1080} height={1350} loading="lazy" style={{width: '100%', height: 'auto', display: 'block'}} />
        </a>
      ))}
    </div>
  );
}

function Block({id, title, lead, muted, children}: {id: string; title: string; lead?: string; muted?: boolean; children: ReactNode}) {
  return (
    <Section id={id} variant={muted ? 'muted' : 'section'} paddingInline={5} paddingBlock={10}>
      <VStack gap={8} style={page}>
        <VStack gap={2}>
          <Heading level={2} type="display-3" textWrap="balance">{title}</Heading>
          {lead && <Text as="p" display="block" type="large" weight="normal" color="secondary">{lead}</Text>}
        </VStack>
        {children}
      </VStack>
    </Section>
  );
}

function Process() {
  return (
    <Grid columns={{minWidth: 240, max: 4}} columnGap={5} rowGap={8}>
      {PROCESS.map(([img, t, d], n) => (
        <VStack key={img} gap={2}>
          <AspectRatio ratio={4 / 3} style={round}><Photo name={img} alt={`${t} ${img === 'step6' ? '연출' : '현장'} 사진`} /></AspectRatio>
          <Heading level={3}>{n + 1}. {t}</Heading>
          <Text as="p" display="block" color="secondary">{d}</Text>
        </VStack>
      ))}
      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={3}>사진 한 장으로 무료견적 받으세요</Heading>
          <Text as="p" display="block" color="secondary">에어컨 전체와 바람 나오는 곳 안쪽을 찍어 문자로 보내 주세요. 청소가 필요한지와 예상 비용을 알려드립니다.</Text>
          <Button label={PHONE} variant="primary" size="lg" href={TEL} icon={<Icon icon={PhoneIcon} size="sm" color="inherit" />} />
          <Button label="문자로 물어보기" size="lg" href={SMS} />
        </VStack>
      </Card>
    </Grid>
  );
}

// 페이지가 새 버전으로 바뀌어도 입력하던 내용을 지킵니다.
const kept: Record<string, any> = {};
function useKept(name: string, value: any, restore: (d: any) => void) {
  useEffect(() => {
    (window as any).claude?.hot?.ready?.((d: any) => { if (d?.[name]) restore(d[name]); });
  }, []);
  useEffect(() => {
    kept[name] = value;
    (window as any).claude?.hot?.snapshot?.(() => kept);
  }, [JSON.stringify(value)]);
}

export default function Home() {
  const store = useStore();
  const [view, setView] = useState('');
  const [ed, setEd] = useState<Editing | null>(null);
  useKept('editor', ed, setEd);
  const isBlog = view === 'blog' || view === 'write' || view === 'login' || view.startsWith('post-');
  useEffect(() => {
    const read = () => setView(location.hash.slice(1));
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    if (isBlog) window.scrollTo(0, 0);
    else if (view) (document.getElementById(view) ?? document.body).scrollIntoView();
  }, [view]);
  return (
    <Theme theme={brandTheme}>
      <AppShell
        height="auto"
        style={{wordBreak: 'keep-all'}}
        topNav={
          <TopNav
            label="주요 메뉴"
            heading={<TopNavHeading logo={<Logo height={46} />} logoLabel={NAME} headingHref="#top" />}
            endContent={<Button label="전화하기" variant="primary" href={TEL} />}
            startContent={
              <>
                <TopNavItem label="청소 종류" href="#units" />
                <TopNavItem label="작업 순서" href="#steps" />
                <TopNavItem label="블로그" href="#blog" isSelected={isBlog} />
                <TopNavItem label="분해 과정" href="#process" />
                <TopNavItem label="자주 묻는 질문" href="#faq" />
              </>
            }
          />
        }>
        {isBlog ? <BlogPage sms={SMS} store={store} view={view} ed={ed} setEd={setEd} /> : <>
        <VStack style={hero} vAlign="center">
          <Section variant="transparent" paddingInline={5} paddingBlock={10}>
            <VStack gap={6} style={page}>
              <VStack gap={4} maxWidth={520}>
                <Heading level={1} type="display-2" color="inherit" textWrap="balance">
                  에어컨 속 곰팡이와 먼지, 분해해서 씻어냅니다
                </Heading>
                <Text as="p" display="block" type="large" weight="normal" color="inherit">
                  겉만 닦으면 냄새가 다시 날 수 있습니다. 덮개를 열고 냉각핀과 송풍팬까지 물로 씻어냅니다.
                </Text>
              </VStack>
              <HStack gap={3} wrap="wrap">
                <Button label={PHONE} size="lg" href={TEL} style={onBlue} icon={<Icon icon={PhoneIcon} size="sm" color="inherit" />} />
                <Button label="문자로 견적 문의" size="lg" href={SMS} style={outline} />
              </HStack>
            </VStack>
          </Section>
        </VStack>
        <VStack style={blue}>
          <Section variant="transparent" paddingInline={5} paddingBlock={6}>
            <Grid columns={{minWidth: 240, max: 3}} gap={5} style={page}>
              {[['출장 지역', AREA], ['청소 종류', '벽걸이, 스탠드, 천장형'], ['세제', '친환경 세제 사용']].map(([k, v]) => (
                <VStack key={k} gap={0.5}>
                  <Text color="inherit" display="block">{k}</Text>
                  <Text color="inherit" display="block" type="large" weight="semibold">{v}</Text>
                </VStack>
              ))}
            </Grid>
          </Section>
        </VStack>

        <Block id="units" title="종류에 맞게 분해하고 씻습니다">
          <Grid columns={{minWidth: 260, max: 3}} gap={6}>
            {UNITS.map(([t, d, img]) => (
              <VStack key={t} gap={3}>
                <AspectRatio ratio={3 / 2} style={round}><Photo name={img} alt={`${t} 에어컨이 설치된 공간`} /></AspectRatio>
                <Heading level={3}>{t} 에어컨</Heading>
                <Text as="p" display="block" color="secondary">{d}</Text>
              </VStack>
            ))}
          </Grid>
        </Block>

        <Block id="signs" muted title="이런 증상이 있으면 청소할 때입니다">
          <Grid columns={{minWidth: 300, max: 2}} gap={8} align="center">
            <AspectRatio ratio={4 / 3} style={round}><Photo name="filter" alt="먼지가 두껍게 낀 에어컨 필터" /></AspectRatio>
            <VStack gap={5}>
              {SIGNS.map(([t, d]) => (
                <VStack key={t} gap={1}>
                  <Heading level={3}>{t}</Heading>
                  <Text as="p" display="block" color="secondary">{d}</Text>
                </VStack>
              ))}
            </VStack>
          </Grid>
        </Block>

        <Block id="steps" title="방문하면 이 순서로 작업합니다">
          <Grid columns={{minWidth: 300, max: 2}} gap={8} align="center">
            <List listStyle="decimal" hasDividers density="spacious" edge="flush">
              {STEPS.map(([t, d]) => (
                <ListItem key={t} label={<Text type="large" weight="semibold">{t}</Text>} description={<Text color="secondary">{d}</Text>} />
              ))}
            </List>
            <VStack gap={4}>
              <AspectRatio ratio={16 / 9} style={round}><Photo name="real-cover" alt="방수포로 덮어 둔 소파와 바닥" /></AspectRatio>
              <AspectRatio ratio={16 / 9} style={round}><Photo name="foam" alt="거품과 함께 씻기는 에어컨 냉각핀" /></AspectRatio>
            </VStack>
          </Grid>
        </Block>

        <Block id="reads" muted title="에어컨청소, 맡기기 전에 읽어 보세요" lead="비용과 시기, 업체 고르는 법을 블로그에 정리했습니다.">
          <PostCards list={items(store.posts).slice(0, 4)} max={4} />
          <HStack><Button label="블로그 글 모두 보기" size="lg" href="#blog" /></HStack>
        </Block>

        <Block id="process" title="천장형 에어컨 분해청소 과정" lead="겉에서 안 보이는 안쪽까지 이렇게 씻습니다. 실제 작업 현장 사진이며, 6번만 이해를 돕기 위한 연출 사진입니다.">
          <Process />
        </Block>

        <Block id="faq" muted title="자주 묻는 질문">
          <CollapsibleGroup type="multiple" hasDividers density="spacious" defaultValue={[FAQ[0][0]]}>
            {FAQ.map(([q, a]) => (
              <Collapsible key={q} value={q} trigger={<Text type="large" weight="semibold">{q}</Text>}>
                <Text as="p" display="block" color="secondary">{a}</Text>
              </Collapsible>
            ))}
          </CollapsibleGroup>
        </Block>

        <Block id="cards" title="카드로 한눈에 보기" lead="옆으로 넘겨 보세요. 카드를 누르면 크게 볼 수 있습니다.">
          <CardStrip />
        </Block>

        <Block id="channels" muted title="현장 기록 · 채널 바로가기">
          <HStack gap={3} wrap="wrap">
            {CHANNELS.map(([name, url]) => (
              <Button key={url} label={name} variant="primary" size="lg" href={url} target="_blank" rel="noopener noreferrer" endContent={<Icon icon={ArrowTopRightOnSquareIcon} size="sm" color="inherit" />} />
            ))}
          </HStack>
        </Block>

        <VStack style={blue}>
          <Section variant="transparent" paddingInline={5} paddingBlock={10}>
            <VStack gap={6} hAlign="center">
              <Heading level={2} type="display-3" color="inherit" justify="center" textWrap="balance">궁금한 점은 전화로 물어보세요</Heading>
              <Button label={PHONE} size="lg" href={TEL} style={onBlue} icon={<Icon icon={PhoneIcon} size="sm" color="inherit" />} />
              <Logo height={72} mono />
              <Text color="inherit" justify="center" display="block">{NAME} · 에어컨청소 · {AREA} 출장</Text>
            </VStack>
          </Section>
        </VStack>
        </>}
      </AppShell>
    </Theme>
  );
}
