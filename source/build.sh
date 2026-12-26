set -e
npx tsc --noEmit --jsx react-jsx --module esnext --moduleResolution bundler --target es2022 --lib es2022,dom --skipLibCheck src/pages/home.tsx || true
npx astryx experimental export src/pages/home.tsx --out home.html --title "에어컨청소 홈페이지" 2>&1 | grep -A5 -E "Error|Warnings"
python3 - <<'P'
s=open('home.html').read().replace('<html lang="en"','<html lang="ko"',1)
m='<meta name="claude:search" content="에어컨청소 출장 업체를 소개하는 한 장짜리 홈페이지. 에어컨 종류, 증상, 작업 순서, 비용과 청소 시기를 다룬 블로그 글, 천장형 분해청소 과정 사진, 자주 묻는 질문을 보여 주고, 주인은 블로그 글을 쓸 수 있다. 첫 화면은 세척 중인 벽걸이 에어컨 사진이며 전체에 사진을 썼다. 랜딩페이지, 업체 소개 사이트.">'
m+='<link rel="preload" href="fonts/Paperlogy-ExtraBold.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="fonts/Paperlogy-Regular.woff2" as="font" type="font/woff2" crossorigin><style>@font-face{font-family:Paperlogy;src:url(fonts/Paperlogy-Regular.woff2) format("woff2");font-weight:100 400;font-display:swap}@font-face{font-family:Paperlogy;src:url(fonts/Paperlogy-Bold.woff2) format("woff2");font-weight:500 600;font-display:swap}@font-face{font-family:Paperlogy;src:url(fonts/Paperlogy-ExtraBold.woff2) format("woff2");font-weight:700 900;font-display:swap}</style>'
i=s.index('</title>')+8
open('index.html','w').write(s[:i]+m+s[i:])
P
python3 shot.py
