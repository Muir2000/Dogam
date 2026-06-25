# 백엔드 (API 서버)

> 이 문서는 `backend/` 디렉토리에 구현된 실제 백엔드를 기술한다.
> 기존 문서(01·02·08)의 "백엔드 없음 · 클라이언트 전용" 서술은 구버전 기준이며, 현재는 아래의 풀스택 구성이다.

## 개요

프론트엔드(React CDN)와 별개로, **Hono(TypeScript) 기반 REST API 서버**가 인증·영속성·이미지 업로드를 담당한다. nginx가 정적 파일과 `/api` 프록시를 함께 서빙한다.

## 기술 스택

| 항목 | 내용 |
|------|------|
| 런타임 | Node.js 20 (alpine) |
| 프레임워크 | Hono 4.x (`@hono/node-server`) |
| DB | SQLite (`better-sqlite3`) — WAL 모드 |
| 이미지 | `sharp` — WebP 재인코딩(max 1200px, q82) |
| 인증 | JWT(`jose`, HS256) + Refresh 토큰 회전 |
| 소셜 로그인 | Kakao / Google OAuth 2.0 |
| 비밀번호 | `scrypt` + `timingSafeEqual` |

## 디렉토리 구조

```
backend/
├── package.json          # 의존성·스크립트 (build/dev/start)
├── tsconfig.json         # strict, ES2022, NodeNext
└── src/
    ├── index.ts          # Hono 앱 부트스트랩, 라우트 등록, CORS, 에러 핸들러
    ├── db/
    │   ├── connection.ts # better-sqlite3 연결 + PRAGMA
    │   ├── migrate.ts    # CREATE TABLE IF NOT EXISTS (전 테이블)
    │   └── seed.ts       # 초기 데이터(내장 카드 규격 등)
    ├── lib/
    │   ├── jwt.ts        # access/refresh 토큰 발급·검증
    │   ├── oauth.ts      # Kakao/Google 인가 URL·토큰 교환·프로필
    │   ├── image.ts      # saveImage/deleteImage(경로 traversal 방지)
    │   ├── audit.ts      # 관리자 행위 감사 로그 기록
    │   ├── extra.ts      # buildExtra/parseExtra — 클라 전용 필드 JSON 보존
    │   └── crawl/        # 링크 가져오기 — index.ts·extract.ts·ssrf.ts(SSRF 가드)
    ├── middleware/
    │   └── auth.ts       # requireAuth — Bearer 토큰 검증, userId 주입
    └── routes/
        ├── auth.ts            # OAuth·로컬 회원가입/로그인/refresh/logout
        ├── db-snapshot.ts     # GET /api/db — 전체 데이터 스냅샷
        ├── ips.ts             # IP CRUD
        ├── series.ts          # 시리즈 CRUD
        ├── items.ts           # 아이템 CRUD + toggle-owned
        ├── albums.ts          # 앨범 + 앨범참조(refs) CRUD
        ├── sleeves.ts         # 슬리브 CRUD
        ├── sleeve-kits.ts     # 슬리브 키트 CRUD
        ├── card-standards.ts  # 카드 규격(내장 + 사용자) CRUD
        ├── sets.ts            # 세트(시리즈 템플릿) CRUD — 내장+개인
        ├── import.ts          # POST /api/import/preview — 링크 크롤링 미리보기
        ├── admin.ts           # 마스터 전용 — 회원/통계/가입정책/감사로그
        └── uploads.ts         # 이미지 업로드/삭제
```

## API 엔드포인트

모든 데이터 라우트는 `requireAuth` 적용(Bearer 토큰 필수)이며, 항상 `user_id`로 스코프된다.

| 메서드·경로 | 설명 | 인증 |
|-------------|------|:---:|
| `GET /api/health` | 헬스체크 | — |
| `GET /api/auth/kakao` · `/kakao/callback` | Kakao OAuth | — |
| `GET /api/auth/google` · `/google/callback` | Google OAuth | — |
| `POST /api/auth/register` · `/login` | 로컬 회원가입·로그인 | — |
| `POST /api/auth/refresh` | 토큰 갱신(회전) | — |
| `DELETE /api/auth/logout` | 로그아웃(refresh 토큰 폐기) | — |
| `GET /api/auth/me` | 내 정보 | ✅ |
| `GET /api/db` | 전체 데이터 스냅샷 | ✅ |
| `GET/POST/PUT/DELETE /api/ips` | IP CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/series` | 시리즈 CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/items` · `PATCH /:id/toggle-owned` | 아이템 CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/albums` · `/refs` | 앨범·참조 CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/sleeves` | 슬리브 CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/sleeve-kits` | 슬리브 키트 CRUD | ✅ |
| `GET/POST/PUT/DELETE /api/card-standards` | 카드 규격 CRUD | ✅ |
| `POST/DELETE /api/uploads` | 이미지 업로드·삭제 | ✅ |
| `POST /api/items/bulk` | **아이템 대량 추가** — `{ipId, seriesId?, items[]}` 트랜잭션 일괄 INSERT | ✅ |
| `POST /api/import/preview` | **링크 크롤링 미리보기** — `{url}` → 카드 후보 목록(저장 안 함) | ✅ |
| `GET /api/auth/registration-status` | 가입 개방 여부(`{mode}`) — 로그인 화면용 | — |
| `GET /api/admin/stats` | 대시보드 통계(사용자·콘텐츠·업로드 용량) | 👑 |
| `GET /api/admin/members` · `/:id` | 회원 목록·상세(검색/정렬/페이지) | 👑 |
| `PATCH /api/admin/members/:id/role` | 마스터 이양(2단계) | 👑 |
| `PATCH /api/admin/members/:id/status` | 계정 정지/해제 | 👑 |
| `POST /api/admin/members/:id/reset-password` | 로컬 계정 비밀번호 초기화 | 👑 |
| `DELETE /api/admin/members/:id` | 회원 삭제(데이터 cascade + 업로드 파일 정리) | 👑 |
| `GET/PATCH /api/admin/settings` | 가입 정책(`open`/`closed`) | 👑 |
| `GET /api/admin/audit` | 감사 로그 | 👑 |

> 👑 = `requireAuth + requireMaster`(role='master' 만 접근).

### ID 매핑 규약

DB는 정수 PK를 쓰지만, 프론트엔드 호환을 위해 응답 시 prefix를 붙인다:
`ip-{id}`, `sr-{id}`, `it-{id}`, `al-{id}`, `ar-{id}`, `sl-{id}`, `kit-{id}`, `cs-{id}`.
요청 시에는 `dbId()` 헬퍼가 prefix를 제거해 정수로 환원한다.

## 인증 흐름

1. **로컬**: `register`/`login` → `{ access_token, refresh_token }` JSON 반환.
2. **OAuth**: `/auth/{provider}` 리다이렉트 → 콜백에서 사용자 upsert → `FRONTEND_URL/#access_token=…&refresh_token=…` 로 리다이렉트(토큰은 **fragment**로 전달 — 서버 로그/Referer 유출 방지).
3. 프론트는 토큰을 `localStorage`(`dogam_access_token`/`dogam_refresh_token`)에 저장.
4. 401 시 `apiFetch`가 `/auth/refresh`로 자동 갱신 후 1회 재시도.

- Access TTL 15분 / Refresh TTL 30일.
- Refresh 토큰은 SHA-256 해시로만 저장하며, 사용 시 회전(rotation)한다.
- OAuth state(CSRF)는 `oauth_states` **DB 테이블**로 관리한다(1회용·TTL 5분·주기 정리 — 재시작/다중 인스턴스 안전). rate-limit은 인메모리 Map(단일 인스턴스 전제).
- OAuth 키 미설정 시 `/auth/{provider}`는 `auth_error=*_not_configured`로 안전하게 리다이렉트한다.

## DB 스키마

`migrate.ts`가 부팅 시 `CREATE TABLE IF NOT EXISTS`로 생성한다. 핵심 테이블:

`users`, `oauth_states`, `refresh_tokens`, `ips`, `series`, `items`,
`albums`, `album_refs`, `sleeves`, `sleeve_kits`, `card_standards`,
`sleeve_brands`, `sleeve_materials`, `user_settings`,
`app_settings`(전역 k/v — 가입 정책), `audit_log`(관리자 행위 기록).

- `users` 에 `role`(`'master'|'user'`, 기본 'user')·`status`(`'active'|'suspended'`, 기본 'active') 컬럼 추가(멱등 ALTER).
- **`users.public_id`** — 공유·권한 기반용 **비추측 공개 식별자**(base56 12자, `lib/publicId.ts`). 순차 `id` 비노출 → 열거 차단. 마이그레이션 시 기존 사용자 백필 + `UNIQUE INDEX`, 신규 INSERT(OAuth·로컬) 시 부여(OAuth `DO UPDATE` 에는 미포함 → 기존 코드 불변). `GET /auth/me` 가 `publicId` 로 반환. **원칙: 식별자이지 비밀이 아님 — 접근은 명시적 권한(현재 본인 전용)으로 판정**(→ [CHANGELOG 1.9.0](CHANGELOG.md)).
- **앨범 공유** — `album_shares`(album_id UNIQUE = 1앨범 1링크, `token`=고엔트로피 **비밀** 24자, `permission` viewer/commenter/editor) · `album_comments`(`item_id` null=앨범 스레드 / 값=아이템별 댓글; 응답에 `commentCounts` 포함). 라우터 **`/api/share`**(`routes/share.ts`): `GET /album/:token` 은 **비로그인 열람**(읽기전용 투영, `memo` 제외, IP rate limit), 댓글은 `requireAuth`+단계(commenter↑) 검사. **편집자 단계는 제거(1.13.2)** — 아이템 추가/수정은 소유자가 마스터에서 직접. 단계는 viewer·commenter만. 소유자 링크 관리: `GET/POST/DELETE /api/albums/:id/share`(만료 `expires_at`·조회수 `view_count` 포함), 내 공유 일람 `GET /api/share/mine`. 공유 조회 시 **만료 검사(410)** + 조회수 증가.
- **알림** — `notifications`(받는 사람=소유자), 라우터 `/api/notifications`(목록·`unread-count`·`PATCH /read`·`DELETE`). 공유 댓글 작성 시 소유자에게 생성(본인 제외). **토큰=능력(보기는 익명, 작성은 로그인)**(→ [CHANGELOG 1.10.0](CHANGELOG.md)).
- **`extra` JSON 컬럼**(`ips`/`series`/`items`/`albums`): 백엔드 타입 컬럼에 없는 클라이언트
  전용 필드(thumbnail/banner/bannerPosition/numberPattern/sequence/description 등)를 손실 없이
  보존한다. `lib/extra.ts` 의 `buildExtra(body, knownKeys)` 로 저장하고, 응답(`toX`)·`/api/db`
  스냅샷에서 `parseExtra(row)` 를 펼쳐 복원한다(타입 필드가 우선). 이로써 아이템의 `sequence`
  ↔ `number` 불일치도 자동 해소된다.

## 대량 추가 / 링크 가져오기

- **`POST /api/items/bulk`**: 부모(ipId/seriesId) 소유권을 한 번 검증하고 `db.transaction` 으로
  일괄 INSERT. 단건 POST 와 동일한 `createItemRow()` 헬퍼를 공유한다. 최대 500개.
- **`POST /api/import/preview`**: `lib/crawl/` 가 URL 을 서버에서 fetch → 인코딩 판별 후
  `iconv-lite` 로 디코드(EUC-KR/CP949 포함 — alpine ICU 의 euc-kr 미지원 회피) → `cheerio`
  파싱 → 카드 후보(`{name, code?, rarityRaw?, number?}`)
  추출. **저장하지 않고** 미리보기만 반환(프런트에서 검토·레어도 매핑 후 `/items/bulk` 로 저장).
  - **SSRF 가드**(`lib/crawl/ssrf.ts`): http/https 만 허용, localhost·사설/링크로컬 IP 차단.
  - tcgshop.co.kr 은 **전용 추출기**(`extractTcgshop`): 카드별 `<table>` 의 헤더 `<td>`
    (`이름 | (코드) | 레어도`, 구분자 ` | `, 레어도 영문, 코드는 `26PP-KR0NN` 처럼 숫자 시작
    가능)를 골라 파싱하고 같은 행의 **카드 이미지 URL** 도 함께 가져온다. 스탯 줄
    (`… | ATK … | DEF …`, 코드 없음)은 자동 제외. 그 외 사이트는 표/카드코드 휴리스틱(범용 폴백).
  - fetch 타임아웃 10s · 응답 5MB 제한.

- 컬럼명은 `snake_case`, 모든 사용자 데이터에 `user_id`(FK, `ON DELETE CASCADE`).
- `rarities`·`tags`·`layers`·`image_urls` 등은 JSON 문자열로 저장.
- PRAGMA: `journal_mode=WAL`, `foreign_keys=ON`, `synchronous=NORMAL`, `mmap_size=256MB`.
- `users.password_hash`는 로컬 인증용으로 마이그레이션 시 `ALTER TABLE`로 추가.

## 역할 / 관리자 (마스터)

- **첫 가입자 = 마스터.** 로컬·OAuth 어느 경로든 **전체 사용자 0명일 때** 가입하면 `role='master'`,
  이후는 모두 `'user'`. (양쪽 INSERT 지점에서 `SELECT COUNT(*) FROM users` 로 판별)
- **2단계 역할**: `master`(단일) / `user`. 마스터 권한 위임은 **이양**으로만 — `PATCH /members/:id/role`
  에 `role:'master'` 를 보내면 트랜잭션으로 기존 마스터→`user`, 대상→`master`(항상 마스터 1명 유지).
  마스터 직접 강등·삭제·정지는 금지.
- **정지(suspended)**: `requireAuth` 가 매 요청 `status` 를 확인해 즉시 차단(403) + refresh 토큰
  폐기로 강제 로그아웃. role/status 를 JWT 가 아닌 DB 에서 읽는 이유.
- **가입 정책**(`app_settings.registration_mode`): `open`/`closed`. `closed` 면 신규 가입(로컬·OAuth)
  거부 — 단 **최초 부트스트랩 사용자는 항상 허용**(잠김 방지).
- **계정-only 권한**: 마스터는 회원 계정(역할/정지/삭제/비번 초기화)과 **집계 통계**만 다루며,
  타인의 컬렉션 *내용*은 조회하지 않는다.
- **감사 로그**: 모든 관리자 변경(`user.suspend`/`user.delete`/`settings.update`/`user.transfer_master`
  등)을 `audit_log` 에 기록(`lib/audit.ts`).
- 미들웨어: `requireMaster`(= `requireAuth` 이후 role 검사) — `middleware/auth.ts`.

## 보안 메모

**적용됨**: 전 쿼리 prepared statement(인젝션 방어), JWT 시크릿 prod 강제(미설정 시 부팅 실패), scrypt 비밀번호, refresh 토큰 회전·해시 저장, 로그인/회원가입 rate limiting, 업로드 sharp 재인코딩 + path traversal 방지, prod 에러 메시지 은닉. 데이터 라우트 `user_id` 스코프 + **POST 시 부모 리소스 소유권 검증**(items/series/album-refs). OAuth 토큰은 fragment(`#`) 전달, state는 DB 관리. 항목/슬리브/키트 삭제 시 **연결 이미지 파일 정리**.

**후속 권장**(점검 리포트 참조): `uploads.delete` 이미지-사용자 매핑, rate-limit 공유 스토어 이전, 프론트 사전 빌드 파이프라인, OAuth 키 실값 설정.
