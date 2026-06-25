# 도감 (Dogam) — 프로젝트 개요

## 개요

**도감**은 트레이딩 카드, 포카(포토카드), 피규어 등 수집품을 IP(지적재산권) · 시리즈 · 아이템 계층으로 관리하는 웹 앱이다. 보유 현황 추적, 레어도 시각 효과, 앨범 큐레이션, 가중치 기반 수집률 통계 기능을 제공한다.

## 기술 스택

| 항목 | 내용 |
|------|------|
| UI 라이브러리 | React 18.3.1 (CDN) |
| JSX 변환 | Babel Standalone 7.29.0 (빌드 없음) |
| 상태 관리 | `React.useReducer` (단일 `db` 상태) |
| 스타일링 | 인라인 스타일 (CSS-in-JS 없음) |
| 이미지 저장 | 업로드 API → 서버 WebP 파일(`/uploads/...`). 레거시 Data URL도 호환 |
| 배포 | Docker Compose — nginx(정적·프록시) + Node API 2서비스 |
| 백엔드 | **있음** — Hono(TS) + SQLite + JWT/OAuth (→ [10-backend.md](10-backend.md)) |
| 폰트 | Noto Sans KR, Pretendard (시스템 폴백) |

> ⚠️ **문서 갱신 안내**: 초기 버전은 백엔드 없는 클라이언트 전용이었으나, 현재는 `backend/`에 풀 API 서버가 구현되어 영속성·인증·이미지 업로드를 제공한다. 백엔드 상세는 [10-backend.md](10-backend.md) 참조.

## 파일 구조

```
dogam/
├── frontend/               # 프론트엔드 정적 파일 (nginx 가 그대로 서빙)
│   ├── Dogam.html          # HTML 진입점 — 스크립트 로드 순서 정의
│   ├── theme.jsx           # 디자인 토큰, 레어도 헬퍼, 프리셋
│   ├── data.jsx            # 샘플 데이터 (INITIAL_DB) — 비로그인 시 폴백
│   ├── atoms.jsx           # 공통 원자 컴포넌트
│   ├── rarity.jsx          # 레어도 효과, EffectOverlays, RarityEditor
│   ├── modals.jsx          # 모든 모달 컴포넌트 + CropModal, LightboxModal
│   ├── sets.jsx            # 세트(시리즈 템플릿) 라이브러리·편집·적용·변형 팝업
│   ├── screens.jsx         # 화면 컴포넌트 (탭·상세 뷰·변형 그룹)
│   ├── sleeve.jsx          # 슬리브/키트/카드 규격 화면 (백엔드 연동)
│   ├── tweaks-panel.jsx    # 플로팅 Tweaks 패널 (개발용 UI 실험)
│   ├── admin.jsx           # 마스터 전용 관리자 패널 (window.AdminView)
│   ├── bulkadd.jsx         # 아이템 대량 추가 (빠른 입력 / 링크 가져오기)
│   ├── help.jsx            # 인앱 위키 뷰어 (window.WikiView)
│   └── app.jsx             # 앱 진입점, reducer, 라우팅, API 레이어(apiFetch)
├── backend/                # API 서버 (Hono + SQLite) → 10-backend.md
├── nginx.conf              # nginx 설정 (JSX MIME + /api 프록시 + /uploads)
├── Dockerfile              # nginx 정적 서버 이미지 (frontend/ 복사)
├── Dockerfile.api          # Node API 서버 이미지
├── docker-compose.yml      # api + nginx 2서비스
├── .env / .env.example     # 시크릿(JWT/OAuth) — .env 는 gitignore 대상
├── data/                   # 런타임 볼륨 (SQLite + 업로드 이미지) — gitignore
└── docs/                   # 개발 문서(이 폴더) · 기획서 · 레퍼런스 · 스크린샷
```

> `sleeve.jsx`도 `Dogam.html`의 로드 목록에 포함된다(아래 순서 참조).
> 모든 프론트엔드 파일은 같은 `frontend/` 폴더에 있으므로 `Dogam.html` 의 `<script src="theme.jsx">` 등 상대 경로는 그대로 유지된다.
> 구버전 `sleevedb (추가기능)/` Python/FastAPI 프로토타입은 backend(TS)로 대체되어 **제거됨**.

## 스크립트 로드 순서 (Dogam.html)

```html
lang/en.jsx     → 영어 언어팩 (window.DOGAM_LANGUAGE_PACKS.en)
i18n.jsx        → 언어 선택·번역·검색 매칭 런타임 (window.DogamI18n)
theme.jsx       → 토큰·헬퍼 (window.T, window.rarityColor, ...)
data.jsx        → 샘플 DB (window.INITIAL_DB)
atoms.jsx       → 공통 컴포넌트 (window.PBar, window.ImageInput, ...)
rarity.jsx      → 레어도 효과 (window.EffectOverlays, window.RarityEditor, ...)
modals.jsx      → 모달 (window.CropModal, window.IpModal, ...)
sets.jsx        → 세트 (window.SetLibraryModal, window.ApplySetWizard, ...) — modals 셸 의존
screens.jsx     → 화면 (window.MasterTab, window.SeriesDetailView, window.GroupVariantsModal, ...)
sleeve.jsx      → 슬리브/키트/카드규격 화면 (window.SleeveTab, ...)
tweaks-panel.jsx→ Tweaks 패널 (window.TweaksPanel, ...)
admin.jsx       → 관리자 패널 (window.AdminView) — 마스터 전용
bulkadd.jsx     → 대량 추가 (window.BulkAddModal)
help.jsx        → 인앱 위키 뷰어 (window.WikiView)
app.jsx         → App 마운트 (ReactDOM.createRoot) + API 레이어
```

모든 컴포넌트는 `Object.assign(window, {...})` 로 전역에 노출되며, 뒤에 로드되는 파일에서 `window.ComponentName` 으로 참조한다.

## 내비게이션 구조

```
App
├── Header (탭 전환 + 설정 열기)
├── SettingsView (설정 탭 — 외관 / 레어도 / 단축키 / 데이터)
│
├── [tab=master]
│   ├── MasterTab          ← IP 카드 그리드
│   ├── IpDetailView       ← 시리즈 목록 + IP 편집
│   └── SeriesDetailView   ← 아이템 그리드/리스트 + 진행 통계
│
└── [tab=album]
    ├── AlbumTab           ← 앨범 카드 그리드
    └── AlbumDetailView    ← 앨범에 담긴 아이템 목록
```

## 전역 단축키

| 키 | 동작 |
|----|------|
| `N` | 현재 화면에 맞는 새 항목 추가 (IP / 시리즈 / 아이템 / 앨범) |
| `Esc` | 이전 화면으로 (모달 닫기 우선) |
