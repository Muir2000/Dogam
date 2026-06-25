# 배포 & 인프라

## Docker

> ⚠️ **갱신됨**: 현재는 nginx 단일 컨테이너가 아니라 **API 서버 + nginx 2서비스** 구성이다.

### 컨테이너 구성

| 서비스 | 이미지 | 역할 |
|--------|--------|------|
| `dogam-api` | `Dockerfile.api` (node:20-alpine) | Hono API 서버, 포트 3001(내부 expose) |
| `dogam-app` | `Dockerfile` (nginx:1.27-alpine) | 정적 JSX 서빙 + `/api` 프록시 + `/uploads` |

### `Dockerfile` (nginx)

`frontend/` 폴더 전체(`Dogam.html` + `*.jsx`)를 nginx 정적 루트(`/usr/share/nginx/html/`)에 복사하고 `nginx.conf`를 적용한다. 빌드 단계 없음(Babel Standalone 런타임 변환). 업로드 볼륨(`/app/uploads`) 마운트 포인트 생성.

### `Dockerfile.api` (Node)

멀티스테이지 — builder에서 `tsc` 빌드(better-sqlite3·sharp native 모듈용 build-deps 포함) 후 런타임 이미지에 `dist`만 복사. 헬스체크 `GET /api/health`.

### `docker-compose.yml`

```yaml
services:
  api:                    # Hono API — 내부 3001, 헬스체크
    build: { dockerfile: Dockerfile.api }
    volumes: [ ./data/db, ./data/uploads ]
    environment: [ JWT_SECRET(필수), OAuth 키, FRONTEND_URL ]
  dogam:                  # nginx — 외부 ${PORT:-3000}:80
    build: { dockerfile: Dockerfile }
    depends_on: { api: service_healthy }
```

- `.env` 필요(`JWT_SECRET`/`JWT_REFRESH_SECRET` 미설정 시 부팅 실패). `.env.example` 참고.
- 볼륨: `./data/db`(SQLite), `./data/uploads`(이미지) — 호스트에 영속.

**실행:**
```bash
cp .env.example .env        # 시크릿 설정 후
docker compose up -d        # 시작
docker compose up --build   # 이미지 재빌드 후 시작
docker compose down         # 중지
```

접속: `http://localhost:3000` (API는 `/api`로 동일 오리진 프록시)

---

## nginx 설정 (`nginx.conf`)

### JSX MIME 타입

```nginx
types {
  text/html         html;
  text/javascript   js jsx;   # JSX를 text/javascript로 제공
  text/css          css;
}
```

Babel Standalone이 `<script type="text/babel">` 태그를 처리하므로, 서버는 MIME 타입만 올바르게 반환하면 된다.

### SPA 폴백

```nginx
location / {
  try_files $uri $uri/ /Dogam.html;
}
```

존재하지 않는 경로는 `Dogam.html` 로 폴백.

### gzip 압축

```nginx
gzip on;
gzip_types text/javascript text/css application/json;
gzip_min_length 1024;
```

JSX 파일 (텍스트)은 gzip으로 압축 전송.

### 403 Forbidden 방지 (중요)

**가장 흔한 실제 원인은 파일 권한이다.** nginx 로그에
`open() ".../Dogam.html" failed (13: Permission denied)` 가 보이면, Windows 호스트에서 `COPY`
된 정적 파일에 "others read" 비트가 빠져 nginx 워커(user `nginx`)가 읽지 못하는 경우다.
→ `Dockerfile` 에 `RUN chmod -R a+rX /usr/share/nginx/html` 를 추가해 해결(재빌드 필요).

추가로, 초기 구성에서 두 가지 nginx 함정이 403/404를 유발했다 — 현재 `nginx.conf`는 모두 수정되어 있다.

1. **디렉터리 인덱스 trap** — `try_files $uri $uri/ /Dogam.html;` 의 `$uri/` 는 존재하는 디렉터리를 만나면 `autoindex off` 상태에서 **403**을 반환하고 폴백하지 않는다.
   → `$uri/` 를 제거하고 `location = /` 로 진입점을 명시 매핑한다.
2. **정규식 location 우선순위** — `location ~* \.(png|...)$` 정규식은 `location /uploads/` 프리픽스보다 **우선**하므로 업로드 이미지가 캐싱 location 으로 빠져 404가 된다.
   → `/uploads/` 와 `/api/` 를 `^~` 프리픽스로 선언해 정규식보다 우선시킨다.

> 그리고 코드/설정을 고친 뒤에는 반드시 **`docker compose up -d --build`** 로 **이미지를 재빌드**할 것. `--build` 없이 `up` 만 하면 옛 이미지(옛 정적 파일·옛 nginx.conf)가 그대로 재사용되어 수정이 반영되지 않는다 — 403의 흔한 원인.

---

## 개발 환경

빌드 시스템이 없어 파일 수정 후 브라우저 새로고침만으로 변경이 반영된다.

**로컬 개발 옵션:**
1. Docker 컨테이너 안에서 직접 파일 수정 (권장 안 함)
2. `docker compose up --build` 로 재빌드
3. 로컬 http-server 사용(정적 프론트만, API 없이):
   ```bash
   npx http-server ./frontend -p 3000 --mime '{"jsx":"text/javascript"}'
   ```
   API까지 띄우려면 `docker compose up --build` 를 권장.

---

## 백엔드 (구현 완료)

기획서의 백엔드 계획은 **Hono(TypeScript) + SQLite**로 구현되었다. 상세는 [10-backend.md](10-backend.md) 참조.

| 항목 | 채택 기술 | 비고 |
|------|-----------|------|
| 언어/프레임워크 | TypeScript + Hono | 기획서 권장안 |
| DB | **SQLite** (`better-sqlite3`, WAL) | PostgreSQL 대신 경량 선택 |
| 파일 저장 | 로컬 볼륨(`/uploads`) WebP | S3/R2는 미도입 |
| 인증 | Kakao + Google OAuth, 로컬 계정, JWT | OAuth 키는 `.env` 설정 필요 |
| 배포 | Dockerfile.api + nginx 프록시 | — |

구현된 핵심 API: `GET /api/db`(스냅샷), 리소스별 CRUD, 이미지 업로드, 인증·토큰 회전.

### 남은 과제

- OAuth 클라이언트 키 실값 설정(`.env`의 `KAKAO_*`/`GOOGLE_*`가 placeholder).
- 파일 저장소 S3/R2 전환(현재 단일 호스트 볼륨).
- 다중 인스턴스 대비(OAuth state·rate-limit 인메모리 → 공유 스토어).

---

## 알려진 제한사항

| 항목 | 현황 |
|------|------|
| 데이터 영속성 | 백엔드 SQLite에 영속(로그인 사용자별). 비로그인 시 SAMPLE_DATA 폴백 |
| 이미지 저장 | 서버 WebP 파일(`/uploads`), 단일 호스트 볼륨 — 객체 스토리지 미도입 |
| 다중 사용자 | 지원(OAuth/로컬 계정, user_id 스코프) |
| 확장성 | OAuth state·rate-limit 인메모리 → 다중 인스턴스 미대응 |
| 모바일 최적화 | 기본 반응형만 (`max-width: 520px` 탭 텍스트 숨김) |
| 오프라인 | PWA/Service Worker 미적용 |
| 프론트 빌드 | Babel Standalone 런타임 변환 — 프로덕션 성능 비용 |
