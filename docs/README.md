# 도감 개발 문서

> 이 `docs/` 폴더가 개발/기술 문서의 **단일 위치**입니다(기존 `MD/`에서 통합).
> **사용자용 위키**는 앱이 `/wiki/`로 서빙하므로 별도로 [`../Wiki/`](../Wiki/README.md)에 유지됩니다.

## 파일 목록

| 파일 | 내용 |
|------|------|
| [00-진행-요약.md](00-진행-요약.md) | **개발 진행 요약** — 최근 작업(디자인 시스템·앨범 공유·보안)을 주제별로 정리 + 상세 문서 링크 |
| [01-overview.md](01-overview.md) | 프로젝트 개요, 기술 스택, 파일 구조, 스크립트 로드 순서, 내비게이션 구조 |
| [02-data-structure.md](02-data-structure.md) | DB 스키마 (IP / Series / Item / Album / AlbumRef), Reducer 액션 목록, 데이터 영속성 |
| [03-components-atoms.md](03-components-atoms.md) | 원자 컴포넌트 — 진행 바, 칩, 버튼, 인풋, ImageInput (크롭), ItemPlaceholder |
| [04-components-screens.md](04-components-screens.md) | 화면 컴포넌트 — MasterTab, IpDetailView, SeriesDetailView, AlbumTab, AlbumDetailView |
| [05-components-modals.md](05-components-modals.md) | 모달 컴포넌트 — CropModal, LightboxModal, IpModal, SeriesModal, ItemEditModal 등 |
| [06-rarity-system.md](06-rarity-system.md) | 레어도 시스템 — EffectOverlays (12종), 프레임, 가중치, 프리셋, RarityEditor |
| [07-theme-settings.md](07-theme-settings.md) | 테마 토큰, Tweaks 시스템, 설정 탭, 토스트, 글로벌 CSS |
| [08-deployment.md](08-deployment.md) | Docker(2서비스), nginx 프록시, 개발 환경 |
| [09-image-guide.md](09-image-guide.md) | 이미지 권장 스펙, 처리 파이프라인, 배너 위치, 크롭 사용법 |
| [10-backend.md](10-backend.md) | **백엔드** — Hono API, DB 스키마, 인증 흐름, 엔드포인트, 보안 |
| [11-image-uploads-troubleshooting.md](11-image-uploads-troubleshooting.md) | 업로드 이미지 X박스(404/403) 원인 3종 + 조치 + 진단법 |
| [12-sets.md](12-sets.md) | **세트(Set) 설계 명세** — 명칭·데이터 모델·시리즈 적용·내보내기/가져오기·이름 자동완성·개선 항목·구현 단계·코드 검증(§11) |
| [13-sets-status.md](13-sets-status.md) | **세트(Set) 진행 현황** — 한눈에 보는 종합: 결정·구현 현황(P1~P6)·사용법·변경 파일·검증·후속 |
| [14-design-language.md](14-design-language.md) | **디자인 랭귀지** — StyleSeed 규칙을 다크 테마에 변환 적용: 토큰(`R`/`SHADOW`/`MOTION`)·채택/미채택 규칙·적용 가이드 |
| [15-localization.md](15-localization.md) | **다국어/번역 구조** — 설정 언어 선택, `frontend/lang/en.jsx` 언어팩, 사용자 데이터 번역과 검색 매칭 |
| [CHANGELOG.md](CHANGELOG.md) | **변경 이력** — 버전별·날짜별·항목별 기획/설계/구현 변경 기록 (버전 표기 2026-06-11~) |
| [점검리포트-2026-06-02.md](점검리포트-2026-06-02.md) | **점검 리포트** — 전체 구성 정적 점검(보안·DB·인프라·문서 정합성) 발견·조치 기록 |
| [도감_기획서.md](도감_기획서.md) · [도감_레퍼런스.md](도감_레퍼런스.md) | 초기 기획서 · 레퍼런스 |
| `screenshots/` | README·문서용 스크린샷 |

## 빠른 참조

- **새 컴포넌트 추가**: `Object.assign(window, {...})` 로 전역 노출 필수
- **테마 접근**: `const theme = window.__theme || T;`
- **디자인 토큰**: 모서리 `R.sm|md|lg|chip|pill`, 그림자 `SHADOW.sm|md|lg|pop`, 모션 `MOTION.ease` (theme.jsx 전역 노출 → [14-design-language.md](14-design-language.md))
- **레어도 메타**: `getRarityMeta(ip, item.rarity)`
- **이미지 압축**: max 1200px + WebP 0.82 (`onCropConfirm` in atoms.jsx)
- **배너 표시**: 컨테이너에 `position: relative` 필수 (BannerBg가 absolute)
- **모달 ESC 격리**: `tabIndex={-1}` + focus + `onKeyDown stopPropagation`
- **세트(Set)**: 시리즈 템플릿/공유 단위. 코드 `sets`/`set_entries`·타입 `SetDef`/`SetEntry`(→ [12-sets.md](12-sets.md))
- **변경 기록**: 모든 기획/설계/구현 변경은 [CHANGELOG.md](CHANGELOG.md)에 날짜별로 누적
