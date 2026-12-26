# 해밀환경기술 홈페이지

- `public/` 손님이 보는 홈페이지
- `functions/` 블로그 글과 사진을 저장하는 기능 (Cloudflare Pages Functions)
- `source/` 화면을 만든 원본 코드 (배포에는 쓰이지 않음)

## Cloudflare Pages 설정

1. Workers & Pages → Create → Pages → Connect to Git → 이 저장소 선택
2. Framework preset: **None**, Build command: **비워 둠**, Build output directory: **public**
3. Storage & Databases → D1 → 데이터베이스 만들기 (이름 예: `haemil-blog`)
4. Pages 프로젝트 → Settings → Bindings → Add → D1 database: 변수 이름 **DB**, 위에서 만든 데이터베이스 선택
5. Pages 프로젝트 → Settings → Variables and Secrets → 이름 **ADMIN_PASSWORD**, 종류 **Secret**, 값은 12자 이상 비밀번호
6. Deployments → 최신 배포 → Retry deployment (4, 5번 설정은 다시 배포해야 적용됨)

비밀번호는 이 저장소에 적지 마세요. 표(table)는 처음 접속할 때 자동으로 만들어집니다.

## 글쓰기

주소창에 `https://haemil-homepage.pages.dev/#login` 입력 → 비밀번호 → 블로그 → 글쓰기
