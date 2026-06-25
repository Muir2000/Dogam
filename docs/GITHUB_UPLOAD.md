# GitHub 업로드 준비 메모

## 프로젝트 요약

Dogam은 트레이딩 카드, 포토카드, 피규어 같은 수집품을 IP, 시리즈, 아이템 계층으로 관리하는 웹 앱이다. 프론트엔드는 React 18 CDN과 Babel Standalone으로 브라우저에서 JSX를 변환하며, 백엔드는 Hono(TypeScript), SQLite, JWT/OAuth, 이미지 WebP 변환을 담당한다. 배포는 Docker Compose 기준으로 nginx 정적 서버와 Node API 서버 2개 서비스로 구성된다.

## 업로드 대상

- 포함: `frontend/`, `backend/`, `Wiki/`, `docs/`, `README.md`, `Dockerfile`, `Dockerfile.api`, `docker-compose.yml`, `nginx.conf`, `.env.example`, `.gitignore`, `.dockerignore`, `.gitattributes`
- 제외: `.env`, `.env.*`(단 `.env.example` 제외), `data/`, SQLite 파일, 업로드 이미지, `node_modules/`, `backend/dist/`, `.claude/`, 에디터 로컬 설정

## 점검 결과

- 실제 `.env` 파일이 존재하며 `JWT_SECRET`, `JWT_REFRESH_SECRET` 값이 설정되어 있다. `.gitignore`와 `.dockerignore`에서 제외되도록 보강했다.
- 런타임 데이터는 `data/` 아래에 있으며 현재 약 5.1MB다. 사용자 DB와 업로드 이미지가 포함될 수 있으므로 GitHub에 올리지 않는다.
- 공개 후보 파일에서 비밀키 패턴을 검색했을 때 실제 시크릿 노출은 확인되지 않았고, `.env.example`의 예시값과 코드의 환경변수 참조만 발견됐다.
- Git 저장소를 `main` 브랜치로 초기화했고, 원격 저장소 `origin`을 `https://github.com/Muir2000/Dogam.git`으로 연결했다.
- `.dockerignore`는 실제 `.env` 파일을 Docker build context에서 제외하며, 인앱 도움말에 필요한 `Wiki/*.md`는 이미지에 포함되도록 정리했다.

## 업로드 전 실행 권장

```bash
cd backend
npm ci
npm run build
cd ..
```

Docker 기준 검증:

```bash
cp .env.example .env
# .env의 JWT_SECRET, JWT_REFRESH_SECRET을 실제 랜덤 값으로 변경
docker compose up -d --build
docker compose down
```

## 원격 저장소

```bash
git remote -v
git status --short
git push -u origin main
```

저장소 라이선스는 공개 범위와 재사용 정책을 정한 뒤 별도로 추가한다.