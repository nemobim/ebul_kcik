# DEVELOPMENT — 개발 및 검증 가이드

> 최종 검증일: **2026-12-21**

## 1. 요구 환경

- Node.js: `package.json` `engines` 기준 22 이상 (CI는 Node 24 사용)
- pnpm: `package.json`의 `packageManager` 필드(`pnpm@10.12.4`) 기준. npm/yarn은 사용하지 않음(lockfile은 `pnpm-lock.yaml`만 유지)
- Java 21 이상: Firestore 에뮬레이터(`pnpm run test:rules`) 실행용 (CI는 Temurin 25)
- Firebase 프로젝트와 Firestore

---

## 2. 설치 및 실행

```bash
pnpm install --frozen-lockfile
pnpm run dev
```

의존성 재현은 `pnpm-lock.yaml`을 기준으로 하며 `--frozen-lockfile`로 lockfile과 설치 상태가 일치하도록 합니다.

---

## 3. 환경 변수

루트 `.env`에 아래 값을 설정합니다.

```dotenv
VITE_API_KEY=
VITE_AUTH_DOMAIN=
VITE_PROJECT_ID=
VITE_STORAGE_BUCKET=
VITE_MESSAGING_SENDER_ID=
VITE_APP_ID=
VITE_MEASUREMENT_ID=
```

- `.env`는 Git에서 제외됩니다.
- `.env.example`에 필요한 키 목록이 있습니다. 실제 값이 든 `.env`는 절대 커밋하지 마세요.
- `package.json`에 Node `engines`가 없으므로 배포 런타임 버전을 명시하는 편이 안전합니다(CI는 Node 20 고정).
- 빌드 자체는 값이 없어도 통과합니다. CI는 더미 값을 주입해 build를 검증합니다.
- Firebase 웹 설정값은 클라이언트에 노출될 수 있습니다. 데이터 보호는 API key 은닉이 아니라 Firestore Security Rules로 보장해야 합니다.

---

## 4. 명령어

| 명령                  | 용도                                         |
| --------------------- | -------------------------------------------- |
| `pnpm run dev`        | Vite 개발 서버                               |
| `pnpm run build`      | TypeScript project build + production bundle |
| `pnpm run lint`       | ESLint 검사                                  |
| `pnpm run preview`    | production build 로컬 확인                   |
| `pnpm run test`       | Vitest 단위 테스트 (`vitest run`)            |
| `pnpm run test:rules` | Firestore Rules 테스트 (에뮬레이터 실행)     |
| `pnpm run deploy:rules` | Rules 테스트 통과 시에만 Firestore Rules 배포 |

- 별도 typecheck 스크립트는 없으며 `build`가 `tsc -b`로 TypeScript 검사를 포함합니다.
- 포맷은 `prettier`(devDependency, `prettier-plugin-tailwindcss` 포함)로 처리하며 npm script는 없습니다.
- 단위 테스트 대상은 `vitest.config.ts`의 `include: ['src/**/*.test.ts']`로 한정되어, 에뮬레이터가 필요한 `test/*.mjs`는 `test:rules`로만 실행됩니다.

---

## 5. 현재 검증 상태

2026-12-21, 로컬(`pnpm@10.12.4`, Node 24) 기준:

| 검사                  | 결과                                                     |
| --------------------- | -------------------------------------------------------- |
| `pnpm run lint`       | 성공. 0 error, 0 warning                                  |
| `pnpm run build`      | 성공. 메인 chunk 473.71KB (gzip 150.04KB)                 |
| `pnpm run test`       | 성공. 5 파일, 18 테스트 통과                              |
| `pnpm run test:rules` | 로컬 미실행(Java 미설치) — CI `rules-test` job에서 검증    |

빌드 산출물 주요 chunk:

| chunk                | 크기     | gzip     |
| -------------------- | -------- | -------- |
| `index-*.js`         | 473.71KB | 150.04KB |
| `firebaseApi-*.js`   | 581.92KB | 174.18KB |
| `SpecialThanks-*.js` | 13.41KB  | 5.87KB   |
| `KickEbul-*.js`      | 5.31KB   | 2.30KB   |
| `index-*.css`        | 22.42KB  | 5.58KB   |

> `firebaseApi` chunk(Firestore + Auth)는 랭킹·모아보기·게임 결과에서만 지연 로드되며 500KB 경고 대상이지만 첫 화면에는 포함되지 않습니다. 메인 chunk는 2026-09-16 대비 1,032KB → 474KB로 줄었습니다(splash.json 내장 PNG 분리, `lottie_light` 사용, 이미지 인라인 제거).

완료 기준은 `pnpm install --frozen-lockfile && pnpm run lint && pnpm run build && pnpm run test` 모두 성공입니다. Rules를 수정했다면 `pnpm run test:rules`까지 포함합니다.

---

## 6. Firebase 준비

코드가 사용하는 컬렉션:

- `contents`
- `userReactions`

현재 쿼리는 단일 필드 `orderBy`와 `score > value` count를 사용합니다. `firestore.indexes.json`은 현재 빈 배열이며, 콘솔이 복합 인덱스를 요구하면 오류 링크를 따라 생성하되 생성한 인덱스와 Rules는 저장소에서 형상 관리해야 합니다.

저장소에 있는 Firebase 형상: `firebase.json`, `.firebaserc`(기본 프로젝트 별칭), Firestore Security Rules(`firestore.rules`), 인덱스 설정(`firestore.indexes.json`). 규칙·인덱스 변경은 배포해야 실제 반영됩니다.

```bash
firebase login          # 최초 1회
pnpm run deploy:rules   # rules 테스트 통과 시에만 배포
```

`deploy:rules`는 에뮬레이터 테스트(42케이스)를 먼저 돌리고 통과할 때만 `firebase deploy --only firestore:rules`를 실행합니다. 검증되지 않은 규칙이 production에 올라가는 것을 막기 위한 구성입니다.

Rules 테스트: `pnpm run test:rules`가 `firebase emulators:exec --only firestore --project demo-ebul`로 에뮬레이터를 띄우고 `test/firestore.rules.test.mjs`(`@firebase/rules-unit-testing`)를 실행합니다. 로컬 Java 런타임이 필요하며, 현재 42개 케이스가 다음을 검증합니다(인증 사용자는 `authenticatedContext`로 흉내 냄).

- `contents` create: 정상 저장, 미인증·userId 사칭·타인 uid 접두/형식 위반 문서 ID 거부, 음수·소수점·상한(3000m) 초과 score 거부, 미허용 worryLabel·content 500자 초과 거부, 닉네임 규칙(한글 1~5자) 위반 거부, 초기 reactionTotal ≠ 0·id ≠ docId·정의되지 않은 필드 거부
- `contents` read: 미인증 조회 허용
- `contents` update/delete: 공감 기록과 함께 +1 허용, 같은 반응 중복·본인 글·미인증·기록 없는 증가·타인 uid 기록 거부, reactionTotal 누락·score·userId 변경 거부, 클라이언트 삭제 거부
- `userReactions`: 본인 기록 조회·작성 허용, 타인 기록 조회·목록 조회·타인 uid 접두·미인증 작성 거부, `false`·미허용 키·기존 반응 제거·삭제 거부

---

## 7. 보안 점검

### 7.1 적용된 조치 (2026-09-16)

> **배포 이력:** Firestore Rules는 2026-09-16에 배포 완료. 그 전까지 production에는 2025-04-15에 설정된 테스트 모드 규칙(`match /{document=**}`에 `allow read, create, update: if true`)이 살아 있었고, **저장소의 규칙은 한 번도 배포된 적이 없었습니다.** 즉 그동안 누구나 임의 컬렉션에 문서를 만들고 남의 글을 덮어쓸 수 있는 상태였습니다.

| 영역          | 조치                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| 비밀정보      | `.env`는 `.gitignore` 등록, Git 히스토리에 커밋 이력 없음. `.env.example`로 필요한 키만 공유 |
| 의존성        | `react-router-dom` 6.30.6, `vite` 7.3.6으로 패치 (브라우저 영향 권고문 해소)                |
| 배포 헤더     | `vercel.json`에 `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` 정의 — **다음 Vercel 배포 시 반영** |
| HSTS          | Vercel 기본 응답에 이미 포함(`max-age=63072000; includeSubDomains; preload`). 저장소에서 별도 설정하지 않음 |
| CSP           | 2026-12-21 차단 모드(`Content-Security-Policy`)로 전환. 상세는 §7.5                          |
| 인증          | 2026-12-21 Firebase Anonymous Auth 도입. Rules가 `request.auth.uid`로 작성자·공감자 검증 (§7.6) |
| Firestore     | 점수 상한(3000m)·닉네임 형식 검증 추가, Rules 테스트 25케이스, **production 배포 완료**        |
| CI            | `permissions: contents: read`로 GITHUB_TOKEN 최소 권한화, `pnpm audit --prod` 리포트 단계 추가 |
| 패치 추적     | `.github/dependabot.yml` — npm·GitHub Actions 월 1회 업데이트 PR (minor/patch 묶음)          |

### 7.2 의존성 점검 방법

```bash
pnpm audit --prod    # 배포 앱에 실리는 의존성
pnpm audit           # 개발 도구 포함 전체
```

`pnpm audit`(전체)에는 `firebase-tools` 계열 권고문이 다수 나오지만 **CLI 전용 개발 의존성**이므로 배포 산출물과 무관합니다. `--prod` 결과 중 `@grpc/grpc-js`·`protobufjs`·`websocket-driver`도 Firebase SDK의 **Node 전용 경로**이며, 빌드 산출물에 포함되지 않음을 확인했습니다(`dist/assets/*.js`에 해당 문자열 0건).

남은 권고문: `react-router` 계열 2건(오픈 리다이렉트/SSR 하이드레이션)은 **7.18.0 이상에서만 해소**됩니다. 이 앱은 SSR을 쓰지 않고 이동 경로가 모두 하드코딩(`Router.tsx`)이라 실질 위험이 낮아 major 업그레이드는 보류 중입니다.

### 7.3 production 점검 결과 (2026-09-16)

서비스 계정 자격증명으로 실제 데이터를 조회해 확인한 값입니다.

| 항목                      | 결과                                                      |
| ------------------------- | --------------------------------------------------------- |
| `contents` 문서 수        | 66건                                                       |
| 최고 점수                 | 1809m (상한 3000m 대비 여유 있음 — 정상 플레이어 차단 없음) |
| 새 Rules 기준 위반 문서   | 0건                                                        |
| 배포 후 공감이 막히는 문서 | 0건 (`reactions` 맵·`reactionTotal` 모두 정상)             |
| `userReactions` 문서 수   | 8건                                                        |
| 배포된 규칙 vs 저장소     | 완전히 동일 (diff 없음)                                     |
| production 규칙 엔진 검증 | 정상 저장 허용 / 위조 점수·본문 덮어쓰기·임의 컬렉션·삭제 차단 (5/5) |

게임 시간이나 `SCORE_MULTIPLIER`를 변경하면 상한 3000m을 다시 계산하고, 위 최고 점수 확인을 다시 수행해야 합니다.

### 7.4 의도적으로 도입하지 않은 것

| 항목                  | 판단                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------ |
| App Check (reCAPTCHA) | 개인 프로젝트 규모에 과하다고 판단해 도입하지 않음. 자동화 스팸을 막지 못하는 상태는 유지됨 |
| 익명 계정 재생성 제한 | 저장소를 지우면 새 익명 uid가 발급되어 반복 작성·공감이 가능. 막으려면 App Check 또는 서버 측 빈도 제한이 필요 |

대신 비용·스팸 최악의 경우에 대비해 **Firebase 콘솔에서 예산 알림을 설정**하는 것을 권장합니다(코드 변경 없음).
Google Cloud 콘솔 → 결제 → 예산 및 알림 → 월 예산과 임계값(50/90/100%) 알림 등록.
쓰기 폭주가 발생해도 요금이 조용히 누적되지 않고 메일로 감지됩니다.

### 7.5 CSP (차단 모드)

`vercel.json`의 `Content-Security-Policy`는 위반 시 리소스를 **차단**합니다. 허용 대상:

| 지시어        | 값                                   | 이유                                                     |
| ------------- | ------------------------------------ | -------------------------------------------------------- |
| `script-src`  | `'self'`                             | 빌드 산출물에 인라인 스크립트 없음                        |
| `style-src`   | `'self' 'unsafe-inline'`             | React `style` 속성·toast 인라인 스타일                   |
| `font-src`    | `'self'`                             | Galmuri self-host (외부 CDN 없음)                         |
| `img-src`     | `'self' data: blob:`                 | splash.json 내장 소형 PNG(data URI)                       |
| `connect-src` | `'self' https://*.googleapis.com`    | Firestore, Firebase Auth(identitytoolkit·securetoken)     |
| `worker-src`  | `'self' blob:`                       | canvas-confetti의 blob worker (`SpecialThanks`)          |

배포 후 확인: Vercel Preview에서 전체 흐름(스플래시 → 튜토리얼 → 게임 저장 → 랭킹 → 모아보기 공감 → 제작후기 폭죽)을 실행하고 DevTools 콘솔에 `Content Security Policy` 위반이 없는지 확인합니다. 위반이 있으면 해당 지시어를 보완하거나, 급하면 헤더 키를 `Content-Security-Policy-Report-Only`로 되돌립니다.

> Lottie는 `vite.config.ts` alias로 eval이 없는 `lottie_light` 빌드를 씁니다. expression이 들어간 애니메이션을 추가하면 light 빌드에서 동작하지 않으므로 에셋을 expression 없이 내보내야 합니다(`'unsafe-eval'` 추가는 권장하지 않음).

### 7.6 Anonymous Auth 배포 순서

1. **Firebase 콘솔 → Authentication → 로그인 방법 → 익명** 사용 설정 (안 하면 저장·공감이 `auth/admin-restricted-operation`으로 실패)
2. 앱 배포(Vercel). 새 앱은 이전 규칙과도 호환되므로 규칙보다 먼저 배포해도 됩니다
3. `pnpm run deploy:rules` (에뮬레이터 테스트 통과 후 배포)

호환성: 익명 인증 도입 전 글(`userId` = localStorage UUID)은 그대로 조회·공감됩니다. 단 그 글의 원작성자를 uid로 식별할 수 없어, 원작성자가 자기 옛 글에 공감하는 것은 막지 못합니다. 규칙 배포 후에는 이전 버전 앱(캐시된 탭)의 저장·공감이 거부되며 새로고침하면 해소됩니다.

---

## 8. 배포 확인

Vercel build command:

```bash
pnpm run build
```

확인 항목:

1. Vercel 환경 변수 설정
2. `vercel.json` SPA rewrite 동작
3. `/game`, `/ranking`, `/content` 직접 진입 새로고침
4. Firestore 읽기/쓰기 및 실패 UI(`ErrorRetry`, `toast`)
5. 모바일 viewport, 스크롤, 멀티터치
6. OG image가 절대 URL로 정상 노출되는지 확인 (현재 `index.html`의 `og:image`는 상대 경로 `/og-main-image.webp`)
7. 보안 헤더 응답 확인: `curl -sI https://ebul-kcik.vercel.app | grep -iE "x-frame|x-content|referrer|permissions|content-security|strict-transport"`
   (HSTS는 Vercel 기본 응답에 포함되는지 실제 응답으로 확인 — 저장소에서는 설정하지 않음)

---

## 9. CI 자동화

`.github/workflows/ci.yml`이 `main`/`dev` 브랜치의 PR·push에서 다음을 실행합니다.

| job                   | 내용                                                             |
| --------------------- | ---------------------------------------------------------------- |
| `lint · build · test` | `pnpm install --frozen-lockfile` → `lint` → `build`(더미 env) → `test` → `pnpm audit --prod`(보고 전용) |
| `firestore rules test`| Java 25(temurin) 설치 후 `pnpm run test:rules`                    |

`audit` 단계는 `continue-on-error: true`로 두어 빌드를 막지 않습니다. 알려진 Node 전용 권고문(§7.2)이 남아 있어 실패 처리하면 상시 red가 되기 때문이며, **새로 생긴 배포 의존성 취약점을 로그에서 확인하는 용도**입니다.

의존성 패치는 `.github/dependabot.yml`이 월 1회 PR로 올려 줍니다. PR이 오면 §5 검증 절차(lint·build·test·test:rules)가 CI에서 그대로 돌아가므로, 통과 여부를 보고 머지 여부를 판단하면 됩니다.

로컬에서 PR 전에 동일하게 확인하려면:

```bash
pnpm install --frozen-lockfile
pnpm run lint
pnpm run build
pnpm run test
pnpm run test:rules   # rules 변경 시
```

현재 테스트 커버리지: 점수/stage 로직(`src/utils/rank.test.ts`), Firestore 문서 파싱·검증(`src/utils/validateContent.test.ts`), Security Rules(`test/firestore.rules.test.mjs`).

남은 보강 영역:

- `src/utils/worry.ts`·`src/utils/session.ts` 등 나머지 순수 로직 단위 테스트
- 주요 사용자 흐름(튜토리얼 → 고민 작성 → 연타 → 결과 저장)의 브라우저 E2E — 현재 컴포넌트 렌더링 테스트 환경(jsdom)은 구성되어 있지 않음
