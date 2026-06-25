# 변경 이력 (CHANGELOG)

도감 프로젝트의 **기획·설계·구현 변경**을 날짜별·항목별로 기록한다.
형식은 [Keep a Changelog](https://keepachangelog.com/ko/) 변형을 따른다.

- 버전·날짜는 `## [major.minor.patch] - YYYY-MM-DD — 요약` 헤더로 묶고, 최신이 위(시간순). 버전 표기는 2026-06-11부터 도입(그 이전 누적 상태 = 1.0.0 기준, 아래 날짜 섹션 참고).
- 분류: `추가(Added)` / `변경(Changed)` / `수정(Fixed)` / `제거(Removed)` / `설계(Spec)` / `보안(Security)` / `문서(Docs)`.
- 각 항목은 관련 문서/파일을 링크한다.
- **기능 명세는 해당 문서에**, **무엇이 언제 바뀌었는지는 이 파일에** 기록한다.

---

## [Unreleased]

### 진행 중 / 예정
- 세트(Set) 기능 — **P1~P6 구현 완료**(아래 2026-06-05 항목). 남은 후속: 이미지 승격(원격 URL→
  서버 업로드, SSRF 백엔드 필요), 내장 세트 fork(복제 후 편집), 공유 레지스트리(2/3단계). 명세: [12-sets.md](12-sets.md).
- 모바일 컴팩트 필터바(바텀시트+`⋯` 메뉴)는 시리즈에 적용(1.4.0) — **앨범·슬리브·관리자 탭 동일 패턴 적용은 후속.**
- 설정 화면 ↔ Tweaks 패널 — 옵션 목록 단일 소스화 완료(1.5.0). **두 패널 UI 자체 통합은 후속**(현재 둘 다 유지).
- 앱(PWA/하이브리드) 패키징 — 타당성 "가능"으로 검토 완료. 선결 과제: 빌드 파이프라인(Babel Standalone→사전 번들), 공개 HTTPS 백엔드, OAuth 딥링크.
- 보안 점검 후속(현재 미적용, 위험/검증 부담으로 보류): **CSP 헤더**(Babel Standalone `unsafe-eval`·인라인 스타일·unpkg CDN 허용 목록 검증 필요), 신뢰 입력 한정 **DOMPurify** 도입 검토, 백엔드 `dbId`(접두사 제거) 헬퍼 공용 lib화(series/sets/albums/items 중복), Popover/메뉴 컴포넌트 추출, 백엔드 CRUD 라우트 보일러플레이트 정리.

---

## [1.13.7] - 2026-06-17 — 소유자: 공유 앨범 댓글을 앱 안(앨범 상세)에서 열람

기존엔 공유 앨범에 달린 댓글을 **공유 링크로 들어가야만** 볼 수 있었음. 소유자가 자기 앱의 **앨범 상세에서 바로** 댓글을 보고 답글·삭제할 수 있도록 추가. (🔔 알림과 함께 두 경로로 확인 가능.)

### 추가 (Added)
- **백엔드 — 소유자 댓글 라우트**(`albums.ts`): `GET /api/albums/:id/comments`(앨범+아이템 댓글, 작성자·아이템명 포함), `POST`(앨범 단위 답글), `DELETE /:id/comments/:cid` — 모두 소유자 스코프(`user_id` 검증). 토큰 불필요.
- **프론트 — 앨범 상세 댓글 섹션**(`shared.jsx` `AlbumOwnerComments`, `screens.jsx AlbumDetailView`): 댓글이 있으면 `💬 공유 앨범 댓글 N` 섹션 표시(아이템 댓글은 아이템명 라벨). 소유자 답글 작성·삭제. 댓글이 없으면 섹션 숨김. `app.jsx`에서 `showToast` 전달.

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 격리 렌더(`AlbumDetailView`, mock): `💬 공유 앨범 댓글 2`(앨범댓글+아이템댓글 `· 카드 A` 라벨) 표시, 답글 작성 2→3, 삭제 3→2, 콘솔 에러 0.

---

## [1.13.6] - 2026-06-17 — 카드 뷰에서 변형 그룹 묶기 동작

### 수정 (Fixed)
- **카드 뷰가 변형 그룹을 무시하던 문제** — `SeriesDetailView` 렌더에서 `viewMode === "card"` 분기가 `groupVariants`와 무관하게 **평면(flat)으로만** 표시했음(그리드/리스트는 `GroupedItems`로 그룹 처리). 카드 분기도 그룹을 존중하도록 변경(`screens.jsx`):
  - 그룹 ON: 같은 번호(`sequence`) 변형은 **`▦ N종` 그룹 카드**로 묶이고(대표=보유 우선·최고 레어도), 클릭 시 기존 변형 팝업(`group-variants` 모달)으로 전체 변형 표시. 단일 항목은 일반 `ItemDataCard`.
  - 보유 토글은 `stopPropagation`으로 그룹 팝업과 분리. 그룹 OFF는 기존대로 평면.

> 검증: 격리 렌더(`SeriesDetailView`, 카드 뷰) — 같은 번호 2개+단일 1개에서 그룹 ON 시 `▦ 2종` 그룹 카드 1개+단일 카드 1개, 그룹 클릭→`group-variants`(itemIds 2), 보유토글→`TOGGLE_OWNED`(팝업 미오픈), 그룹 OFF→평면 3장·카드 클릭→`item-detail`. 콘솔 에러 0.

---

## [1.13.5] - 2026-06-17 — 버그 수정: 공유 링크 복사 · 단계 적용 시 조회수 · 가격 0원 렌더

### 수정 (Fixed)
- **공유 링크 복사 실패** — `navigator.clipboard`는 **비보안 컨텍스트(HTTP, localhost 외)에서 미지원**이라 기존엔 복사 버튼이 무반응이었음. `_copyText` 헬퍼로 **`document.execCommand('copy')` 폴백 + 성공/실패 토스트** 추가(`shared.jsx`, `AlbumShareModal`·`ShareManager` 공통). `ShareManager`에 `showToast` 전달(`app.jsx`).
- **"단계 적용" 시 조회수 사라짐** — `POST /albums/:id/share` 가 `{token,permission,expiresAt}`만 반환해 저장 후 `viewCount`가 누락됐음. 업서트 후 최신 행을 다시 읽어 **`viewCount` 포함 반환**(`albums.ts`) → 단계/만료 변경에도 조회수 유지.
- **가격 0원 아이템의 stray "0"** — `{item.price && <…/>}` 패턴이 가격 0일 때 JS `0 && x = 0` 으로 평가돼 React가 숫자 **"0"을 그대로 렌더**(상세 그리드·카드에서 종류 옆에 "0"이 붙어 보임). `!!item.price` 로 교정(`screens.jsx` ItemCard·ItemRow, `modals.jsx` ItemDetailModal). 종류(카테고리)는 가격과 독립 렌더라 가려지지 않으며, 실제 결함은 이 stray "0" 이었음.

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 격리 렌더 — ItemDetailModal·ItemCard(가격 0): 종류 정상 표시 + stray "0" 제거 확인 / AlbumShareModal: "단계 적용" 후 조회수 42 유지·성공 토스트 / 복사: 폴백 경로 실행·피드백 토스트(프리뷰는 사용자 제스처 부재로 클립보드 거부 → 실제 클릭 환경에서 동작). 콘솔 에러 0.
> 참고: "가격 0원이면 카테고리가 안 보인다"는 보고의 *문자적* 재현은 안 됨(종류는 모든 뷰에서 가격과 독립). 가격 0원 관련 실제 렌더 결함(stray "0")을 수정함. 특정 화면에서 종류가 사라지면 화면을 알려주면 추가 조치.

---

## [1.13.4] - 2026-06-17 — 문서 통합: `MD/` → `docs/` + 진행 요약 신설

### 문서 (Docs)
- **개발 문서를 `docs/`로 통합** — 기존 `MD/`(01~14·CHANGELOG·점검리포트)를 `docs/`로 이동해, 기존 `docs/`(기획서·레퍼런스·스크린샷)와 한곳에서 관리. `MD/`·`docs/`가 동일 깊이라 문서 내부 상대 링크는 보존.
- **진행 요약 신설** — [`docs/00-진행-요약.md`](00-진행-요약.md): 최근 작업(디자인 시스템·앨범 공유·보안)을 주제별 정리 + 상세 문서 링크.
- **참조 갱신** — 루트 `README.md`의 `MD/` 링크 → `docs/`, `docs/README.md` 색인에 진행요약·기획서·레퍼런스 추가, `Wiki/*`의 `../MD/` 개발문서 링크 → `../docs/`, `01-overview.md`·`13-sets-status.md` 구조 표기 갱신, `.dockerignore`의 `MD/` 항목 제거.
- **유지** — `Wiki/`는 앱이 `/wiki/`로 서빙(nginx·Dockerfile·인앱 도움말 의존)하므로 이동하지 않음. `docs/`는 `.dockerignore`로 배포 이미지에서 계속 제외(개발 전용).
- *(과거 CHANGELOG·점검리포트의 `MD/` 언급은 당시 기록이므로 보존.)*

---

## [1.13.3] - 2026-06-17 — 공유 상세: 이미지 클릭 → 라이트박스(크게 보기)

### 추가 (Added)
- **공유 아이템 상세에서 이미지 클릭 시 라이트박스** — `_SharedItemModal`(`shared.jsx`)의 이미지에 `🔍 크게 보기` 힌트 + 클릭 시 기존 `window.LightboxModal`(zIndex 200, 전체화면) 재사용으로 확대 표시. 닫으면 상세 모달은 유지. 이미지가 있는 아이템에만 활성(`cursor: zoom-in`).

> 검증: 부팅·콘솔 에러 0. 격리 렌더(뷰어): 카드 클릭 → 상세 → 이미지(데이터 URI) 클릭 → 라이트박스(fixed·zIndex 200·해당 이미지) 표시 → 이미지 클릭으로 닫힘(상세 유지) 확인.

---

## [1.13.2] - 2026-06-17 — 공유 앨범 개편: 편집자 제거 · 뷰어 상세 · 공유 로그인 · 검색/정렬/보기

공유 앨범을 "열람 중심"으로 정리.

### 제거 (Removed)
- **편집자(editor) 단계 제거** — 아이템 추가/수정은 소유자가 마스터에서 직접 관리하므로 공유 편집은 확인·검증 부담이 큼. 공유 링크는 **뷰어·댓글**만. 백엔드 편집자 라우트(`PUT /album/:token`·`DELETE .../refs/:rid`·`GET .../addable`·`POST .../refs`) 삭제, `SHARE_LEVELS`에서 editor 제외(`share.ts`·`albums.ts`). 프론트 편집 UI(추가 버튼·피커·제거 버튼) 제거(`shared.jsx`).

### 추가 (Added)
- **아이템 상세 열람(뷰어·댓글 공통)** — 공유 카드 클릭 시 상세 모달(이미지·번호·캐릭터·종류·보유·가격·태그). 댓글 영역은 commenter 링크 + 로그인에서만(`_SharedItemModal`).
- **공유 페이지 로그인** — 비로그인 열람자에게 **로그인 버튼**(헤더·댓글 안내) 제공. 클릭 시 현재 공유 링크를 보관(`sessionStorage`) 후 로그인 화면 이동, 로그인 완료 시 **원래 공유 링크로 자동 복귀**(`app.jsx` 복귀 effect). 로컬·OAuth 모두 지원.
- **공유 뷰어 브라우징 — 검색·보유필터·정렬·보기 전환** — 공유 앨범에 이름·캐릭터·번호 검색, 전체/보유/미보유 필터, 정렬(번호·이름·레어도·보유·가격), 그리드·리스트 보기 토글. 마스터의 공용 컴포넌트(`ViewToggle`·`SortControl`·`OwnedFilter`·`sortItemsByKey`) 재사용(`screens.jsx`에서 window 노출).

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 부팅·콘솔 에러 0, 공용 컴포넌트 window 노출 확인. 격리 렌더(뷰어·익명): 컨트롤(검색·보유필터3·정렬·보기2)·로그인 버튼·편집버튼 없음 / 카드 클릭→상세(캐릭터·종류·보유·태그, 댓글 영역 없음) / 리스트 토글·검색 필터 동작 / 로그인 버튼→복귀 콜백 / 공유 모달 2단계(편집 제외)·만료 유지.

---

## [1.13.1] - 2026-06-17 — 공유 기능 보안 점검·하드닝

이번 세션의 신규 표면(특히 비인증 공유 엔드포인트)을 정적 감사하고 하드닝. 신규 기능 없음.

### 보안 (Security)
- **권한 fail-open 차단** — `LEVEL[permission] < x` 는 권한값이 비정상이면 `undefined < n = false` 로 게이트가 열리는 구조였음. `levelOf()`(미정의 → -1 클램프)로 교체해 댓글·편집 권한 검사가 절대 fail-open 되지 않도록(`share.ts`). *(생성 시 값 검증으로 실제 악용은 불가했던 방어적 수정.)*
- **뷰어 링크 댓글 비노출** — 공개 조회/댓글 API가 권한과 무관하게 `comments`·`commentCounts` 를 반환했음(UI는 가렸으나 raw API 노출). **commenter 이상 링크에서만 반환**하도록 정합(`share.ts`).
- **댓글 스팸 rate limit** — 인증 댓글 작성에 사용자당 20회/분 제한 추가(`share.ts`).
- **편집자 메타 길이 캡** — 공유 편집자의 앨범 이름/메모/표지/색 입력 길이 제한(저장형 비대화 방지, `share.ts`).
- **앨범 삭제 시 알림 정리** — `notifications.album_id`는 FK가 없어 잔존하던 알림을 앨범 삭제 시 함께 삭제(`albums.ts`).

### 점검 결과(양호 확인)
- 토큰 고엔트로피(≈140bit) + 공개 GET IP rate limit(120/분), 만료 410 enforcement, 댓글 삭제 인가(작성자/소유자), 편집자 추가의 소유권+IP범위 이중 검증, 공유 응답 `memo` 제외, 알림/`/mine` user_id 스코핑, 전 구간 prepared statement(주입 없음), 댓글 텍스트 React 이스케이프(저장형 XSS 없음), 공유 보기 로그인 게이트 우회는 `/share/*` 외 접근 불가.
- 미조치(수용): 조회수는 새로고침 포함 raw 카운터, `albumPayload` N+1 조회(성능).

> 검증: 백엔드 `tsc --noEmit` 0 오류. 백엔드 전용 변경이라(런타임 미가동 환경) 정적 타입체크로 확인.

---

## [1.13.0] - 2026-06-17 — 공유 운영: 알림/활동 로그 · 공유 관리 일람 · 만료/조회수

공유 앨범을 운영하기 위한 3종 추가.

### 추가 (Added)
- **알림 / 활동 로그** — 공유 앨범에 댓글이 달리면 **소유자에게 알림**(본인 댓글 제외). `notifications` 테이블(`migrate.ts`), 라우터 `/api/notifications`(`routes/notifications.ts`: 목록·미읽음 수·전체 읽음·비우기). 댓글 POST 시 알림 생성(`share.ts`). 헤더 **🔔 벨**(`shared.jsx NotificationBell`) — 미읽음 배지, 패널에서 알림 클릭 시 해당 앨범으로 이동, 열면 자동 읽음 처리.
- **공유 관리 일람** — 설정에 **🔗 공유 탭**(`SettingsView`) + `shared.jsx ShareManager`: `GET /api/share/mine` 로 내가 공유한 앨범 목록(권한·조회수·댓글수·만료·만료여부)·링크 복사·해제를 한 곳에서.
- **만료 / 조회수** — `album_shares.expires_at`·`view_count`(`migrate.ts`). 공유 조회 시 **만료 검사(410)** + 조회수 증가(`share.ts`). 소유자 공유 설정(`albums.ts` `/:id/share`)에 만료(없음/7일/30일/현재 유지) 지정·조회수 반환. 공유 모달(`AlbumShareModal`)에 만료 선택·만료일·조회수 표시.

### 변경 (Changed)
- `index.ts`에 `/api/notifications` 등록. 공유 조회 응답 경로(`share.ts`)에 만료/조회수 로직 삽입.

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 부팅·콘솔 에러 0. 격리 렌더: `NotificationBell`(배지 3 → 클릭 시 알림 2건〔앨범·아이템 멘션〕·열람 후 배지 0), `ShareManager`(앨범·조회 42·댓글 3·권한 배지·복사/해제), `AlbumShareModal`(만료 옵션·현재 유지·만료일·조회수 42).

---

## [1.12.0] - 2026-06-17 — 공유 앨범: 아이템별 댓글

앨범 단위 댓글에 더해 **아이템별 댓글**을 추가. 댓글 권한(단계≥댓글) 링크에서 카드를 눌러 아이템 상세+해당 아이템 댓글 스레드를 보고 작성.

### 추가 (Added)
- **백엔드**(`migrate.ts`·`routes/share.ts`): `album_comments.item_id`(null=앨범 스레드, 값=아이템 댓글) 컬럼. `listComments(albumId, itemId)` 스코프 분기, `GET /album/:token/comments?itemId=` 로 아이템 댓글 조회, `POST .../comments` 에 `itemId` 지원(해당 아이템이 **이 앨범에 담겨 있는지 검증**). 공유 조회 응답에 `commentCounts`(아이템별 댓글 수) 포함.
- **프론트**(`shared.jsx`): 카드에 **💬 댓글 수 배지** + 클릭 시 `_SharedItemModal`(아이템 상세 이미지·속성 + 아이템 댓글 목록·작성·삭제). 작성/삭제 시 카드 배지 수 즉시 반영. 앨범 단위 댓글 섹션은 그대로(이제 `item_id IS NULL` 만).

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 부팅·콘솔 에러 0. 격리 렌더(commenter+로그인): 카드 배지 💬2 → 클릭 → 모달에 아이템 댓글 2개 로드·작성창·본인 댓글 삭제 → 작성 시 모달 수 2→3 + 새 댓글 표시 → 닫기 후 카드 배지 💬3 갱신.

---

## [1.11.0] - 2026-06-17 — 공유 편집자: 아이템 추가(최소 권한 풀)

[1.10.0] 편집자 단계를 완성 — 메타 수정·아이템 제거에 더해 **아이템 추가**를 지원. 단, 전체 컬렉션이 아니라 **앨범에 이미 있는 IP 범위 + 아직 안 담긴 소유자 아이템**만 노출/추가 가능(최소 권한).

### 추가 (Added)
- **백엔드**(`routes/share.ts`): `GET /album/:token/addable`(편집자 — 추가 가능 풀: 앨범 IP 범위 내, 미수록, 소유자 아이템만) · `POST /album/:token/refs`(편집자 — 선택 아이템을 앨범에 추가. 소유자 아이템·앨범 IP 범위 **이중 검증** 후 `INSERT OR IGNORE`, ref의 user_id=소유자).
- **프론트**(`shared.jsx`): `SharedAlbumView` 편집자에 `+ 아이템 추가` 버튼 + `_AddItemsModal` 피커(후보 그리드·다중선택·추가). 추가 즉시 그리드 반영.

### 설계 (Spec)
- 편집자 아이템 추가의 노출 범위를 **앨범의 기존 IP로 한정**해 소유자 전체 컬렉션 노출을 방지(least privilege). **빈 앨범은 IP 범위가 없어 공유 편집 추가 불가**(소유자가 먼저 시드). 정렬·아이템 자체 정보 편집은 여전히 미포함.

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 부팅·콘솔 에러 0. 격리 렌더(편집자)로 `+ 아이템 추가` → 피커(후보 2)·다중선택·추가 → 그리드 반영(제거버튼 2개)·성공 토스트·피커 닫힘 확인.

---

## [1.10.0] - 2026-06-17 — 앨범 링크 공유 (뷰어·댓글·편집자 단계별 권한)

[1.9.0] 공유 기반 위에 **앨범 공유**를 구현. 링크 1개/앨범, 소유자가 생성 시 단계(뷰어/댓글/편집) 설정. **보기=비로그인, 댓글·편집=로그인** → 실효 권한 = min(링크 단계, 로그인 상태).

### 추가 (Added)
- **백엔드 — 공유/댓글 테이블**(`migrate.ts`): `album_shares`(album_id UNIQUE → 1앨범 1링크, `token`=고엔트로피 비밀 24자, `permission`), `album_comments`(앨범 단위 스레드).
- **백엔드 — 공유 라우터 `/api/share`**(`routes/share.ts`): `GET /album/:token`(**비로그인 열람** — 앨범+아이템 읽기전용 투영, `memo` 제외), `GET/POST/DELETE /album/:token/comments`(작성·삭제는 로그인+단계≥댓글, 삭제는 작성자/소유자), 편집자(로그인+단계=편집) `PUT /album/:token`(앨범 메타) · `DELETE /album/:token/refs/:rid`(앨범에서 아이템 제거=참조만, 원본 보존). 공개 GET에 IP rate limit.
- **백엔드 — 소유자 공유 관리**(`routes/albums.ts`): `GET/POST/DELETE /albums/:id/share`(링크 조회·생성/단계변경·해제, 소유자 전용).
- **프론트 — 공유 뷰어**(`shared.jsx` `SharedAlbumView`): `#/s/album/{token}` 진입 시 **로그인 게이트 우회**(비로그인 열람), 읽기전용 카드 그리드 + 권한 배지 + 댓글(단계≥댓글) + 편집자 아이템 제거. 로딩/에러/빈 상태 디자인.
- **프론트 — 공유 모달**(`shared.jsx` `AlbumShareModal`): 앨범 헤더 `🔗` → 단계 선택·링크 생성/복사·해제. `app.jsx` 모달 케이스 `album-share`.

### 변경 (Changed)
- 해시 라우팅에 **능력 링크 경로 `#/s/album/{token}`** 추가(`app.jsx`) — 사용자 네임스페이스/권한 게이트와 분리, 공유 보기 중엔 URL 보존. `Dogam.html`에 `shared.jsx` 로드.

### 설계 (Spec)
- 편집자 범위는 **한정**: 앨범 메타 수정 + 앨범에서 아이템 제거(참조 삭제, 원본 보존). **아이템 추가/정렬·아이템 자체 정보/보유상태 편집은 미포함**(추가는 소유자 전체 아이템 풀 노출이 필요 → 별도 설계 후속). 댓글은 앨범 단위 스레드(아이템별 댓글 후속).
- 공유 토큰은 **비밀**(public_id와 별개) — 링크 보유=능력. 보기는 익명 허용, 댓글·편집은 로그인으로 작성자 식별·책임 확보.

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 부팅·콘솔 에러 0. 격리 렌더로 `SharedAlbumView`(편집자+로그인: 카드·제거버튼 2·댓글·작성창 / 뷰어+익명: 댓글·작성창·제거 모두 비노출)·`AlbumShareModal`(단계 3·기존 단계 선택·공유 URL·복사·해제) 확인. 실제 App 라우팅: 익명 `#/s/album/{token}` → 로그인 게이트 우회 → 공유 뷰어 마운트(백엔드 미가동이라 에러 상태까지 정상 렌더).

---

## [1.9.0] - 2026-06-17 — URL 사용자 네임스페이스 + 공유·권한 기반(비추측 공개 식별자)

뒤에 추가될 **공유 기능**의 기반을 닦고 권한 모델을 명시화. URL 자체가 보안을 높이는 게 아니라(차단은 백엔드 담당), 권한 게이트를 일관·명시적으로 만들어 공유 도입 시 IDOR류 실수를 줄이는 것이 목적. **결정: opaque 공개 코드 + 항상 사용자 접두사.**

### 추가 (Added)
- **`users.public_id` — 비추측 공개 식별자** — base56 12자(`backend/src/lib/publicId.ts`, 혼동문자 제외 ≈70bit). 순차 `id`를 URL에 노출하지 않아 **열거·사용자 수 추정 차단**(보안 개선). 마이그레이션: 컬럼 추가 + 기존 사용자 백필 + `UNIQUE INDEX`(`migrate.ts`). 신규 사용자(OAuth·로컬) 생성 시 부여(OAuth `ON CONFLICT DO UPDATE`엔 미포함 → 기존 코드 불변)(`auth.ts`). `GET /auth/me` 응답에 `publicId` 추가.
- **URL 사용자 네임스페이스(`#/u/{code}/...`)** — 모든 경로 앞에 내 공개 코드를 붙이는 해시 라우팅으로 전환(`app.jsx`). `#/u/{code}/` · `/ip/{id}` · `/ip/{id}/series/{id}` · `/albums[/{id}]` · `/sleeve`. 보는 주소 = 공유 주소(향후) → 공유가 자명, 권한 게이트가 모든 라우트에서 동일.
- **권한 게이트(기본)** — 코드가 내 것과 다르면(타인 열람) **본인 도감으로 안내**(토스트 + 홈 이동). 실제 타인 데이터 조회 라우트는 **미구현**(공유는 후속) — 백엔드는 계속 JWT로 본인 데이터만 제공하므로, 코드를 알아도 타인 데이터는 노출되지 않음.

### 변경 (Changed)
- 해시 라우팅([1.6.0])을 사용자 네임스페이스 형태로 확장. **레거시(`#/ip/..` 등 코드 없는 해시)는 내 코드로 자동 교체**(`replaceState`, 히스토리 미오염) → 기존 딥링크·북마크 호환.
- 해시 기록은 `authUser.publicId` 로드 후에만 수행(코드를 알아야 기록). 타인 코드 열람 중엔 URL 보존.

### 설계 (Spec)
- 🔑 **핵심 원칙: `public_id`는 식별자이지 비밀이 아니다.** 코드를 안다고 접근이 허용되어선 안 되며, 접근은 항상 *명시적 권한*(현재 "본인만", 향후 공유 부여 레코드)으로 판정. 이 원칙 덕에 코드가 주소창·기록·캡처에 늘 보여도 안전(→ [10-backend.md](10-backend.md)).

### 후속 (예정)
- 실제 읽기전용 공유 뷰: 타인 `public_id` 조회 라우트 + 권한 검사(공유 부여 레코드: 누가 누구에게 무엇을) + 읽기전용 UI(소유자=CRUD, 열람자=읽기, 그 외=거부).

> 검증: 백엔드 `tsc --noEmit` 0 오류. 프론트 — 앱 부팅·콘솔 에러 0, `window.App`을 mock `apiFetch`(publicId 포함)로 격리 렌더해 **실제 라우팅 코드** 확인: 레거시 `#/ip/12` → `#/u/{code}/ip/12` 자동 교체, 타인 코드 `#/u/Other/ip/5` → 본인 홈 `#/u/{code}/` 바운스.

---

## [1.8.0] - 2026-06-17 — 디자인 랭귀지 도입(StyleSeed 규칙 → 다크 테마 변환 적용)

[StyleSeed](https://styleseed-demo.vercel.app/llms.txt)의 프레임워크 비종속 "디자인 판단" 규칙을 채택해 다크·인라인스타일·무빌드 구조에 맞게 변환 적용. (Tailwind/Radix 컴포넌트·`/ss-*` 스킬·라이트 팔레트는 비호환으로 미도입.) 전체 명세: [14-design-language.md](14-design-language.md).

### 추가 (Added)
- **디자인 토큰** — `theme.jsx`에 `R`(모서리 chip6/sm8/md12/lg16/pill999)·`SHADOW`(sm/md/lg/pop)·`MOTION`(ease/dur) 추가 + `window` 전역 노출. `Dogam.html :root`에 동일 스케일 CSS 변수.
- **숫자 tabular 정렬(앱 전체)** — `body { font-variant-numeric: tabular-nums }`. 수량·가격·번호·수집률 자릿수 폭 고정.
- **접근성: reduced-motion 존중** — `@media (prefers-reduced-motion: reduce)`로 전역 애니메이션/전환 사실상 정지.
- **카드 hover elevation** — `ItemCard`·`ItemDataCard`에 기본 `SHADOW.sm` + hover 시 `translateY(-2px)`+`SHADOW.md`(`screens.jsx`).

### 변경 (Changed)
- **중성색 정제** — `textHi` 순백(#fff)→`#f5f5fc`(다크)·순흑(#000)→`#16150f`(라이트). 눈부심↓.
- **그림자 절제·통일** — 모달 셸(`Overlay`)·바텀시트·라이트박스·슬리브 모달·자동완성 드롭다운의 과한 그림자(.5~.9 alpha)를 `SHADOW.*` 토큰으로 정제(`modals.jsx`·`sleeve.jsx`·`atoms.jsx`).
- **모서리 토큰화** — 공용 셸·고빈도 표면(Overlay·라이트박스·Chip·드롭다운·카드·마스터 헤더) 둥글기를 `R.*`로 통일.
- **숫자:단위 2:1 위계** — 마스터 대시보드 수집 통계를 `보유(30px) · /전체·%(15px)`로 재구성(`screens.jsx MasterTab`).

### 문서 (Docs)
- 신규 [14-design-language.md](14-design-language.md) + README 인덱스/빠른참조 갱신.

> 검증: 정적 서버 + 격리 렌더. `window.R/SHADOW/MOTION` 정의·`body` tabular-nums·`textHi` 정제 확인. `Overlay`(R.lg 16px·SHADOW.pop 0.42)·`MasterTab` 히어로(30px·2:1)·`ItemCard`(rest SHADOW.sm→hover translateY+SHADOW.md·ease 적용·mouseout 복귀) 렌더 동작 확인. 리로드 후 콘솔 에러 0. (무빌드라 편집 반영은 새로고침 필요.)
> 비채택: 라이트 팔레트 전환, 전체 250개 `borderRadius` 리터럴 일괄 치환(이미 대부분 8/12/999, 회귀 위험 대비 효과 낮음 → 신규/수정 코드는 토큰 사용 규약).

---

## [1.7.0] - 2026-06-16 — 세트 편집기에 링크 가져오기(크롤링 자동 채움) 추가

### 추가 (Added)
- **세트 편집/생성 화면 링크 가져오기** — `SetEditModal`(`sets.jsx`) 항목 패널에 `🔗 링크 가져오기` 버튼 추가. URL을 넣고 불러오면 대량추가 모달과 동일한 `/import/preview` 크롤링으로 **세트 엔트리·레어도 풀·이름·원본 URL이 자동으로 채워짐**(저장 전 목록에서 수정 가능). 그동안 "링크→세트 구성"은 대량 추가(`BulkAddModal`)에만 있어 시리즈에 아이템을 넣는 경로로만 가능했는데, 이제 **세트를 만드는 자리에서 바로** 가능.
  - 중복(코드 또는 이름+번호 기준) 자동 제외 — 재가져오기·기존 항목과 겹치면 건너뜀(토스트에 제외 수 표시).
  - 인식된 레어도는 세트 레어도 풀에 **합집합**으로 병합, 비어 있던 이름/원본 URL만 자동 채움(기존 입력값은 보존).
  - `sourceUrl`을 세트 저장 페이로드에 포함(`SetEditModal`이 `api`/`showToast` prop 수신, `app.jsx` 배선).

### 변경 (Changed)
- 대량 추가 모달의 링크 가져오기·`📚 세트로 저장`은 **그대로 유지**(아이템 직접 추가 경로). 세트 빌드는 세트 편집기로도 가능해져 두 진입점이 공존.

> 검증: 정적 서버 + `SetEditModal` 격리 렌더(mock `api`). 링크 가져오기 → 엔트리 3개·레어도(N/R/SR)·이름·`sourceUrl` 자동 채움, 재가져오기 중복 3 제외(추가 0), 저장 페이로드(`entries` 3·`rarities` 3·`sourceUrl`·`sequence` 숫자화·`sortOrder`) 확인, 콘솔 에러 0.

---

## [1.6.1] - 2026-06-16 — 전체 점검: 보안 강화(업로드 IDOR·링크 스킴) + 공용 컴포넌트 정리(DRY)

### 보안 (Security)
- **업로드 삭제 인가(IDOR 방어)** — 이미지 업로드 시 소유권을 `uploads(user_id, url)` 테이블에 기록(`migrate.ts`), `DELETE /api/uploads`는 **다른 사용자가 소유(기록)한 URL 삭제를 403으로 차단**(`uploads.ts`). 기존엔 인증만 통과하면 임의 `url` 파일을 삭제할 수 있었음. 기록 없는 레거시 파일은 호환을 위해 허용(잔여 위험 최소·UUID 경로라 추정 곤란).
- **슬리브 외부 링크 스킴 검증** — `ps.url`이 `http(s)://`일 때만 `<a target=_blank rel=noopener>`로 렌더, 그 외(`javascript:` 등)는 비링크 텍스트로 표시(`sleeve.jsx`). 저장형 XSS/스킴 인젝션 방어.
- **nginx 보안 헤더** — `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라/마이크/위치 차단) 추가(`nginx.conf`). 클릭재킹·MIME 스니핑·레퍼러 누출 완화. (CSP는 위 Unreleased로 보류.)

### 변경 (Changed)
- **목록 컨트롤 공용 컴포넌트화(DRY)** — 시리즈·앨범에 흩어져 중복되던 보기 전환·정렬·보유 필터·그리드 열 계산을 `screens.jsx` 공용으로 단일화: `ViewToggle`(⊞/☰/🗃), `SortControl`+`SORT_OPTIONS`(5종), `OwnedFilter`(전체/보유/미보유), `gridColsFor(density)`. 약 11개 호출부(시리즈 데스크톱 바·모바일 컴팩트 바·모바일 시트·앨범 바 + 그리드 열 2곳)를 대체. 동작·외관 동일, 옵션 변경 지점 일원화.

> 검증: 백엔드 `tsc --noEmit` 0 오류(업로드 변경 반영). 프론트 격리 렌더로 `SeriesDetailView`·`AlbumDetailView`에서 ViewToggle(3)·SortControl(5옵션)·OwnedFilter(3카운트) 렌더 및 보기전환·보유필터·정렬방향 클릭 동작 확인, 데스크톱·모바일(375px) 콘솔 에러 0·가로 넘침 0.

---

## [1.6.0] - 2026-06-11 — 해시 라우팅 + 시리즈 내부 아이템 검색(검색 위치 정정)

### 추가 (Added)
- **해시 라우팅 (`#/...`)** — 탭·열린 IP/시리즈/앨범을 URL 해시에 반영(`app.jsx`): `#/`, `#/ip/{ipId}`, `#/ip/{ipId}/series/{srId}`, `#/albums[/{alId}]`, `#/sleeve`. **딥링크·브라우저 뒤로/앞으로·새로고침 위치 유지** 지원. 무빌드(라우터 라이브러리 없음) — 상태→해시 기록 + `hashchange`→상태 반영, 최초 1회 `replaceState`로 히스토리 오염 방지. 설정/관리자/모달은 오버레이라 미라우팅.
- **시리즈 내부 아이템 검색** — 시리즈 상세 상단 전폭 검색 입력(이름·캐릭터·번호 매칭). 데스크톱·모바일 공통(`screens.jsx SeriesDetailView`).

### 제거 (Removed)
- **[1.5.3]의 마스터 탭 IP 검색 제거** — 검색 의도가 "시리즈 내부에서 아이템 찾기"였음을 반영해 마스터 IP 그리드 검색은 되돌리고 시리즈 검색으로 이전.

> 검증: 시리즈 검색(이름/캐릭터/번호·해제 복원), 해시 딥링크 보존·round-trip(무한루프 없음), 콘솔 에러 0. [1.5.3]의 URL 미변경 한계 → 본 버전에서 해소.

---

## [1.5.3] - 2026-06-11 — 아이템 추가 분할 버튼 · 마스터 검색 · 레어도 현황 접힘 저장

### 변경 (Changed)
- **아이템 추가를 분할 버튼으로** — `＋`(누르면 바로 아이템 추가) + 붙은 `▾` 드롭다운(대량 추가·일괄 편집·세트 업데이트). 시리즈 데스크톱·모바일 바 공통(`renderItemActions`, `screens.jsx`). 기존 `⋯` 메뉴 대체.
- **레어도 수집 현황 접힘 상태 저장** — `RarityBreakdown`이 접힘 여부를 `localStorage`(`dogam_rarbreak_open`)에 저장 → 한 번 접으면 이후에도 접힌 채 유지(`screens.jsx`).

### 추가 (Added)
- **마스터 탭 검색** — IP 그리드 상단에 검색 입력. **IP 이름 + 그 IP의 시리즈/아이템 이름·캐릭터**까지 매칭(슬리브 검색 차용), 결과 없으면 안내. 검색은 화면 로컬 상태(`screens.jsx MasterTab`).

> 논의(코드 변경 없음): 현재 앱은 URL이 바뀌지 않는(라우팅 없는) 상태형 내비게이션. 장점은 무빌드·의존성 최소·단순함이나, 딥링크/뒤로가기/새로고침 위치 유지가 안 되는 한계가 있음. 필요 시 해시 라우팅(`#/...`, 위키 페이지가 이미 사용)으로 저비용 보완 가능 — 앱(PWA) 패키징 시 권장.

---

## [1.5.2] - 2026-06-11 — 시리즈 필터 바 공간 절약(데스크톱)

### 변경 (Changed)
- 시리즈 상세 **데스크톱 필터 바**가 레어도·항목이 많을 때 여러 줄로 늘어나 그리드를 아래로 밀던 문제 완화 — **한 줄 유지** 지향.
  - **레어도 거르기를 "레어도 ▾" 드롭다운으로 접음**(`screens.jsx`): 평소엔 버튼 하나, 누르면 팝오버에서 선택(개수 표시 칩, 외부 클릭 닫힘). 선택 시 버튼에 "레어도: {이름}" 표시. 레어도 개수와 무관하게 한 줄.
  - **보조 버튼(+아이템·대량 추가·일괄 편집·세트 업데이트)을 "⋯ 더보기" 메뉴로** 모음(데스크톱) — 모바일 컴팩트 바와 동일 패턴 재사용.
- 모바일(≤520px)은 기존 필터 바텀시트 유지(변경 없음). 검증: 레어도 10종에서도 필터 바 1행(~31px), 가로 넘침 0.

---

## [1.5.1] - 2026-06-11 — 번호순 정렬에 접미사 포함

### 변경 (Changed)
- **번호순 정렬을 "전체 번호 문자열" 기준으로 변경** — 기존엔 숫자 `sequence`만 비교했으나, 이제 `genNum`이 만든 **접두사+자릿수패딩+접미사** 전체 번호를 자연 정렬(`numeric`)로 비교. 공용 `sortItemsByKey`에 `numOf` 인자 추가, 시리즈는 `series.numberPattern`, 앨범은 항목별 시리즈 패턴으로 번호 생성(`screens.jsx`).
- 효과: 접미사·변형(예 `1`→`1a`→`1b`→`2`)과 자릿수(예 `2` 다음 `10`)가 표시 번호 그대로 정렬됨. 레어도/보유/가격 정렬의 번호 보조키도 동일 기준으로 통일.

---

## [1.5.0] - 2026-06-11 — 앨범 보기 전환 · 카드 보기 · 기능 정리/통합

### 추가 (Added)
- **앨범 상세 보기 전환(그리드/리스트/카드)** — `screens.jsx AlbumDetailView`에 ⊞/☰/🗃 3-way 토글. **앨범 자체 로컬 상태**로 시리즈와 독립(보기를 화면마다 따로 기억).
- **카드 보기(신규 뷰)** — `ItemDataCard` + `Field`(`screens.jsx`). 이미지를 `fit="contain"`으로 **전부 보이게 축소** + 각 속성을 **이름:값**(번호·캐릭터·레어도·종류·가격·보유/수량·상태·획득일·출처·태그)으로 종합 표시. 시리즈·앨범 공통. 시리즈 카드 보기는 변형 그룹과 무관한 평면 목록.
- 시리즈 보기 토글을 **3-way**(⊞/☰/🗃)로 확장(데스크톱+모바일 컴팩트 바). 전역 보기값에 `"card"` 추가, 설정/Tweaks "시리즈 뷰"에 "카드" 옵션.
- **앨범 보유 거르기(전체/보유/미보유)** — 시리즈와 동일한 필터.
- **IP 상세 시리즈 목록 정렬** — 추가순/이름순/수집률순/아이템수순 + 방향.

### 수정 (Fixed)
- 표시 설정(밀도·번호·태그·가격·화폐)이 **앨범·IP 상세 화면에 적용되지 않던 문제** — `app.jsx`에서 해당 뷰 호출에 옵션 전달, `AlbumDetailView`·`IpDetailView`가 하위 카드(`ItemCard`/`ItemRow`/`ItemDataCard`)로 전파.

### 변경 (Changed)
- 설정 화면과 Tweaks 패널의 외관/표시 옵션 목록을 **단일 소스로 통합**(`OPT_DENSITY`·`OPT_VIEWMODE`, `app.jsx`) — 중복 제거, 옵션 추가/변경 1곳. (두 패널 UI 자체는 유지)
- 카드 그리드 모바일 1열 규칙 `.dogam-grid-card`(`Dogam.html`).
- 파일: `screens.jsx`, `app.jsx`, `Dogam.html`.

---

## [1.4.0] - 2026-06-11 — 안드로이드 모바일 최적화 (전체화면 맞춤 + 정보 과밀 완화)

### 수정 (Fixed) — 전체화면이 화면 폭에 안 맞던 문제
- 전역 `box-sizing: border-box` + `body { overflow-x: hidden }` → `width:100%`+패딩 가로 오버플로 해소(`Dogam.html`).
- 풀하이트 화면을 `100dvh`(폴백 `100vh`)로 — `.dogam-app-root`(인라인 `100vh` 제거 후 클래스화, `app.jsx`). 뷰포트 메타 `viewport-fit=cover`.
- 헤더/본문 반응형 `@media(max-width:520px)`(통계·로고 부제 숨김, 패딩·간격 축소).

### 변경 (Changed) — 정보 과밀 완화
- `@media(max-width:430px)` 아이템 그리드 **2열 고정**(compact 3열)(`Dogam.html`).
- `ItemCard` 이름 `word-break: keep-all`(한글 어절 단위), 태그 **2개+＋N**; `GroupedItems` 레어도 칩 **3개+＋N**; `SectionHeader` `nowrap`→`wrap`(`screens.jsx`).
- 시리즈 필터바 모바일 컴팩트화 — **`필터 ▾` 바텀시트**(`Overlay sheet` 재사용) + **`⋯` 오버플로 메뉴**(2차 액션 수납)(`screens.jsx`).
- 파일: `Dogam.html`, `app.jsx`, `screens.jsx`.

---

## [1.3.0] - 2026-06-11 — 다중 선택 일괄 편집 · 정렬 통합 · 링크 변형 추출 · 위키 순서

### 추가 (Added)
- **다중 선택 일괄 편집** — `BulkEditModal`(`modals.jsx`): 아이템을 체크박스로 다중 선택 후 레어도/종류/보유/태그를 한 번에 변경(변경한 필드만 적용). 시리즈 툴바 "✎ 일괄 편집" 버튼(`screens.jsx`), ModalRouter `item-bulk-edit`(`app.jsx`).
- **앨범 정렬** — 시리즈와 동일 기준(번호/이름/레어도/보유/가격 + 방향). 공용 `sortItemsByKey` 함수로 추출해 시리즈·앨범이 공유(`screens.jsx`).

### 수정 (Fixed)
- **링크 가져오기에서 같은 카드번호의 여러 레어도 변형이 1개만 추출되던 문제** — 크롤 추출기의 중복 판정 키를 `코드` → `코드+레어도`로 변경(`backend/src/lib/crawl/extract.ts`). 동일 (코드+레어도) 중복만 제거하고 레어도 변형은 모두 보존 → 변형 그룹으로 묶임.

### 문서 (Docs)
- 위키 문서 번호 순서 정리(11 고급 커스텀 CSS를 04 뒤 → 맨 끝으로) — `Wiki/manifest.json`·`Wiki/README.md`(인앱 뷰어·독립 페이지 목차 반영).

---

## [1.2.0] - 2026-06-11 — 레어도 효과 · 아이템 이미지 표시 개선

### 수정 (Fixed)
- 아이템 상세에서 비율이 안 맞아 **이미지가 잘리던 문제** — `ItemPlaceholder`에 `fit` prop(기본 `cover`), 상세 모달은 `fit="contain"`으로 **전체 이미지 표시**(높이 기준)(`atoms.jsx`, `modals.jsx`).
- 상세에서 `contain` 적용 시 **효과·프레임이 빈 여백(레터박스)까지 퍼지던 문제** — 효과/프레임을 이미지 박스에 맞춰 감싸는 hug 구조(`atoms.jsx`).
- **확대(라이트박스)에서 customCSS 효과가 누락**되던 문제 — 카드·상세와 동일하게 customCSS(플랫=오버레이/리치=스코프 클래스) 적용(`modals.jsx LightboxModal`).

### 변경 (Changed)
- 레어도 시각 효과의 고정 px를 **컨테이너 크기에 비례 스케일** — `EffectOverlays`에 `scale` prop, `pulse`는 키프레임 `var(--dogam-pulse-r)` 사용(`rarity.jsx`, `atoms.jsx`). `ItemPlaceholder`·`RarityPreview`·`LightboxModal`가 크기 기반 scale 전달 → 확대 시 sparkle/glow/blur/scanline 등이 사라지지 않음.

---

## [1.1.0] - 2026-06-11 — 문서 정합성 정리 + 위키 독립 공개

### 추가 (Added)
- **위키 독립 공개 페이지** — `Wiki/index.html`(신규): `manifest.json`+`*.md`를 marked로 렌더, 좌측 목차·해시 딥링크(`#<파일>`)·내부 링크 가로채기. **앱·로그인과 무관하게 `/wiki/`로 열람·공유**. `nginx.conf`에 `/wiki/` 라우팅(디렉터리→`index.html`, `.md`/`manifest.json` 정적 서빙). 루트 `README.md`에 공개 URL 안내.

### 문서 (Docs) — MD/Wiki 정합성 점검·수정
- `01-overview.md`: 파일 트리·스크립트 로드 순서에 `help.jsx` 추가.
- `10-backend.md`: 디렉터리 트리에 `routes/{admin,import,sets}.ts`·`lib/{audit.ts,extra.ts,crawl/}` 추가.
- `CHANGELOG.md`: 중복된 제목 줄 2쌍 제거.
- `MD/README.md`: 파일 목록 색인에 `점검리포트-2026-06-02.md` 추가.
- 루트 `README.md`: 프로젝트 구조 트리에 `help.jsx` 추가.

> 검증 메모: "고급 커스텀 CSS"는 코드(`theme.jsx`/`atoms.jsx`/`rarity.jsx`)에 완전 구현됨을 확인(검증 전용 작업, 코드 변경 없음). "앱 패키징 가능성"도 검토 완료 → [Unreleased] 참조.

---

## 2026-06-09

### 추가 (Added) — 레어도 고급 커스텀 CSS(스코프 주입) + 인앱 위키 뷰어

**Part A — 레어도 customCSS "리치(스코프) 모드"** (사용자가 실제 CSS로 효과 자작)
- `customCSS` 이중 모드: 중괄호 없으면 플랫(기존 단일 오버레이 유지), 있으면 **실제 CSS**로 인식.
- `theme.jsx` 신규: `isRichCSS`·`scopeRarityCSS`(brace 토크나이저 + `&`→레어도별 클래스 스코핑 +
  `@keyframes` 네임스페이스 + `animation` 참조 치환 + `@import`/`javascript:`/`expression(` 제거)·
  `rarityCSSClass`·`ensureRarityCSS`(관리용 `<style>` 멱등 주입). window 노출.
- `atoms.jsx ItemPlaceholder`·`rarity.jsx RarityPreview`: 리치면 컨테이너에 스코프 className + `useEffect` 주입,
  플랫 오버레이는 skip. **보유 아이템에만** 적용(기존 정책). `EffectOverlays`에 리치 가드.
- `rarity.jsx RarityEditor`: 안내/placeholder 갱신 + **"로열(royal)" 스니펫 버튼**(무지갯빛 홀로+광택).
- 안전: CSS-only(JS 실행 없음)+사용자별 격리, 모든 선택자 `.dogam-rcss-*` 하위 강제 스코프(전역 누출 차단).
  단위검증: royal 스니펫 스코핑·keyframe/animation 치환·`body`/`*`/`@import` 차단 확인.

**Part B — 인앱 위키 뷰어** (위키 .md 원본을 앱 안에서 렌더, 단일 소스)
- `Dockerfile`: `COPY Wiki/ → /usr/share/nginx/html/wiki/`(기존 `chmod -R a+rX`가 권한 보정).
- `Wiki/manifest.json`(신규): 뷰어 목차/순서.
- `frontend/help.jsx`(신규, `WikiView`): 목차+본문, `/wiki/manifest.json`·`/wiki/<file>`(한글 인코딩) fetch →
  `marked` 렌더, 내부 .md 링크 가로채 뷰어 전환·외부는 새 탭, 테마 적용. 개발모드(/wiki 미서빙) graceful degrade.
- `Dogam.html`: `marked`(CDN) + `help.jsx` 로드. `app.jsx`: 헤더 **📖 도움말** 버튼 + `showHelp` + 렌더(N 단축키 가드).

**가이드/문서**
- `Wiki/11-고급-커스텀-CSS.md`(신규): 작성법(`&`/`::before`/`@keyframes`)·royal 예시·동작원리·안전. (04에 링크, README 목차/인앱 안내.)
- `MD/06-rarity-system.md` 리치 모드 기술, 루트 README 갱신.

---

## 2026-06-08

### 변경 (Changed) — 변형 그룹 대표를 "보유 중 최상위 레어도"로

- 그룹 대표(앞면) 선정 기준 변경: 기존 "전체 최상위 레어도(동률 시 보유 우선)" → **"보유한 것 중
  최상위 레어도"**(보유 우선 → 그 안에서 가중치 최대). 보유한 항목이 없으면 전체 최상위로 폴백.
- 파일: `screens.jsx` `groups` useMemo의 rep 정렬 comparator(보유 여부를 1순위로).

### 문서 (Docs) — 위키 신설 + README·MD 현행화

- **`Wiki/` 폴더 신설(11개 문서)**: 사용자·기획 관점의 안내 위키 — 기획 개요, 핵심 개념/용어,
  기능별 설명(컬렉션·레어도·세트·대량추가/그룹·앨범·이미지/슬리브·계정/관리자/설정)에 **유용성·예시**
  포함, 사용 시나리오 4종 + FAQ. 루트 README 문서 섹션에 위키 진입 링크 추가.
  (개발/기술 명세 `MD/` 와 역할 분리: 위키=사용자 안내, MD=기술 상세.)

- **루트 `README.md`**: 주요 기능에 세트(Set)·변형 그룹 보기·대량 추가 추가, 프로젝트 구조에
  `sets.jsx`/`bulkadd.jsx`/`admin.jsx` 반영, API 요약에 `sets`·`items/bulk`·`import/preview` 추가,
  **세트(Set)** 섹션 신설, 문서 표에 11~13·CHANGELOG 링크 추가.
- **`01-overview.md`**: 파일 구조·스크립트 로드 순서에 `sets.jsx`·`bulkadd.jsx` 반영.
- **`03-components-atoms.md`**: `ImageInput` 붙여넣기 = 포커스(선택)된 입력 한정으로 갱신.
- **`04-components-screens.md`**: 시리즈 뷰를 grid/list + 독립 `groupVariants` 토글 + `GroupedItems`/
  `GroupVariantsModal`(그리드 팝업)·리스트 아코디언으로 갱신, 카운트 일관성(dedup) 명시.
- **`05-components-modals.md`**: ModalRouter 표에 `item-bulk`·`set-*`·`group-variants` + 정의 파일 추가,
  다른 파일(sets/bulkadd/screens)의 모달 교차 참조 정리.

### 변경 (Changed) — 그리드 그룹 펼침을 팝업으로 (reflow 제거, 후속)

- **문제**: 그리드 그룹 보기에서 펼치면 `gridColumn:1/-1`로 한 줄을 전부 차지 → 클릭한 카드가
  전체폭 행으로 점프하며 레이아웃이 밀려 클릭이 난해.
- **변경**: 그리드에서는 인라인 전체폭 펼침을 제거하고, 접힌 그룹 셀 클릭 시 **변형 팝업 모달**
  (`GroupVariantsModal`)로 표시 → **그리드 reflow 0**, 클릭 위치 유지. 리스트 보기는 자연스러운
  인라인 아코디언 유지.
- **모달 라우팅**: 로컬 Overlay 대신 앱 모달 시스템(`setModal({type:"group-variants"})`)으로 렌더 →
  전역 Esc 핸들러와 충돌 없음. 팝업은 `db.items`에서 itemIds로 **최신 상태 재조회**(보유 토글 실시간 반영).
- 파일: `screens.jsx`(`GroupedItems` 그리드 분기 교체 + `GroupVariantsModal` 신규·export),
  `app.jsx`(ModalRouter `group-variants` 케이스).

### 수정 (Fixed) — 그룹 카운트 불일치 + 중복 누적 (후속)

- **증상**: 그룹 배지 숫자(`▦ N종`)와 펼쳤을 때 실제 카드 수가 다름(특히 대량추가 반복 시).
- **원인**: `db.items`에 동일 `id` 항목이 누적될 경우, 배지/칩은 인덱스 폴백 키라 N개로 세지만
  펼친 `ItemCard`는 `key={m.id}` 중복으로 일부만 렌더 → 카운트>표시("마지막 항목 안 보임").
- **수정 ①(근본)**: `app.jsx` `ADD_ITEMS` 리듀서에서 **이미 존재하는 id 제외**(대량추가 반복·
  재동기화 시 중복 누적 차단).
- **수정 ②(표시 일관성)**: `screens.jsx` `SeriesDetailView`의 `allItems`를 **id 기준 dedup** →
  그리드·리스트·그룹 모든 뷰에서 카운트와 카드 수 일치(기존 중복 데이터가 있어도 안전).
- **그룹 토글 점검**: `groupVariants` 경로(필터바 ▦ 버튼·설정·Tweaks 패널) 전수 확인 — 정상.
  레거시 `viewMode==="group"` 사용자가 필터바 버튼으로 끌 때도 viewMode를 함께 정규화하도록 보강.

### 수정 (Fixed) / 변경 (Changed) — UI 개선 4건 (프론트엔드 전용)

**1. 이미지 붙여넣기 중복 수정 — `frontend/atoms.jsx`**
- 원인: `ImageInput`이 전역 `document` paste 리스너를 등록해, 모달의 썸네일·배너 두 인스턴스가
  한 번의 Ctrl+V에 **모두** 반응 → 양쪽에 같은 이미지 입력.
- 수정: 전역 리스너 제거 → **요소 스코프 `onPaste`** + `tabIndex`로 포커스 가능하게. 포커스(선택)된
  입력만 붙여넣기 수신, 포커스 시 accent 강조 링 + 안내 문구("선택 후 ⌘V"). 결정: **명시적 선택** 방식.

**2. 대량추가 동일 이름 그룹화 — `frontend/bulkadd.jsx`**
- 그룹 기준이 번호(sequence)이므로, **같은 이름 항목에 같은 sequence를 부여**해 그룹으로 묶이게.
  - ImportTab `addSelected`: 선택 항목을 이름별로 묶어 공유 sequence(실제 number 우선, 없으면
    최대번호+1 카운터) 할당.
  - QuickTab `add`: 입력 이름이 이미 대기 목록에 있으면 그 sequence 재사용(자동 증가 생략).
  - StagedList: 같은 번호(그룹) 행에 좌측 accent 바 + `▦` 표식 + "그룹 N" 카운트로 시각화.

**3. 그룹 보기를 별도 토글로 분리 — `frontend/app.jsx` + `frontend/screens.jsx`**
- `viewMode`를 `grid`/`list`로 축소 + 신규 boolean **`groupVariants`**(독립 on/off). 그리드·리스트와
  무관하게 그룹 묶기 적용.
- 필터바에 `▦ 그룹` 토글 버튼, 설정 탭·Tweaks 패널에 "변형 그룹 묶기" 토글 추가.
- 레거시 호환: 저장된 `viewMode==="group"`은 `grid`+`groupVariants=true`로 정규화.

**4. 그룹 렌더링 버그·디자인 개편 — `frontend/screens.jsx`**
- 원인(첫 그룹 깨짐): 펼친 변형이 `React.Fragment`로 공유 grid에 낱개 셀로 흘러들어가 인접 그룹과
  섞임.
- 개편(`GroupedItems` 신규): 접힘=대표 카드 + 상단 `▦ N종` 배지 + 하단 **레어도 칩**(펼치지 않아도
  그룹·변형 식별), 펼침=해당 그룹을 **전체폭(`gridColumn:1/-1`) 컨테이너**로 분리 → 경계 명확,
  첫 그룹 정상. 그리드·리스트 양쪽 지원. 접힌 그리드 셀의 이중 토글(상쇄) 버그도 해소.

> 검증: 백엔드 무변경(`tsc` 영향 없음). 프론트 6개 파일 `@babel/core`+`preset-react` 트랜스파일 통과.
> 런타임/E2E는 사용자 환경(`docker compose up`)에서 확인 필요.

---

## 2026-06-05

### 추가 (Added) — 세트(Set) 기능 P3~P6 구현 (프론트엔드 전용)

> P3~P6는 신규 백엔드 없이 기존 엔드포인트 재사용으로 구현. 적용 원자성(O5)=클라 2콜+롤백 채택.

**P3 — 세트 → 시리즈 적용 (`ApplySetWizard`, sets.jsx)**
- 세트를 골라 시리즈로 인스턴스화: ① 대상 IP 선택(매칭 IP 자동 선택) 또는 새 IP 생성,
  ② 레어도 매핑(`bulkadd` autoMap 톤 재사용), ③ 시리즈 이름 확인 → `POST /series` +
  `POST /items/bulk` → **전체 재동기화**(`GET /api/db`→`INIT`).
- **원자성**: `items/bulk` 실패 시 방금 만든 시리즈(및 새 IP) `DELETE` 롤백(F5 대응).
- 진입점: SetLibraryModal 각 카드 "▶ 적용" → `set-apply` 모달.
- 시리즈에 `appliedSet:{setKey,version}` 기록(series.extra, P6 버전추적 기반).

**P4 — 파일 내보내기/가져오기 (sets.jsx)**
- `.dogamset.json`(format/schemaVersion/set/entries) 내보내기(SetEditModal "⬇ 내보내기").
- 가져오기(SetLibraryModal "⬆ 가져오기"): 파일→`parseSetImport` 검증(format·version·필수필드·
  엔트리 상한 1000)→`ADD_SET`(=POST /sets). **신규 백엔드 엔드포인트 불필요**.

**P5 — 이름 자동완성 (modals.jsx ItemEditModal + bulkadd.jsx QuickTab)**
- `window.setEntryIndex(sets, ipName)`로 세트 엔트리 인덱스 생성(IP 우선 필터·이름 dedup).
- 이름 입력 `<datalist>` 제안 + 정확 일치 시 레어도·종류·번호 자동 채움(캐릭터·코드는 빈 칸만).

**P6 — 버전 감지 / 재적용 diff / 링크→세트**
- **업데이트 감지**: SeriesDetailView가 `series.appliedSet`와 원본 세트 `version` 비교 →
  "⬆ 세트 업데이트 vN" 버튼 표시.
- **재적용 diff**: `ApplySetWizard` update 모드 — 코드(없으면 이름+번호) 기준 기존 아이템과
  비교해 **신규 항목만** bulk 추가, 시리즈 `appliedSet.version` 갱신.
- **링크→세트**: BulkAddModal ImportTab에 "📚 세트로 저장" — 크롤링 결과를 재사용 가능한
  세트로 영구 저장(`ADD_SET`).
- ⏸ **이미지 승격 보류**: 원격 URL→서버 업로드는 SSRF 가드 백엔드 엔드포인트가 필요해 후속.

**연결**: `app.jsx` ModalRouter `set-apply` 케이스, SetLibraryModal에 onApply/onImport,
ItemEditModal·BulkAddModal에 `sets` 전달.

**검증**: 백엔드 `tsc --noEmit` 통과(P3~P6는 백엔드 무변경). `sets.jsx` 전체 통독으로 구조·
hook 관례·window 노출·스크립트 로드 순서 정합 확인. ⚠️ 런타임/E2E는 동일 사유(네이티브 빌드툴
부재)로 사용자 측 `docker compose up`에서 검증 필요.

### 추가 (Added) — 세트(Set) 기능 P1+P2 구현

**P1 — 데이터 토대 (백엔드 + 프론트 상태)**
- `backend/src/db/migrate.ts` — `sets`·`set_entries` 테이블 추가. **set_key 전역 UNIQUE 없음**(F1),
  `set_entries`는 `user_id` 없이 부모 세트로 스코프(F3). `user_id IS NULL`=내장(공유).
- `backend/src/db/seed.ts` — 내장 샘플 세트 `BUILTIN_SETS`(유희왕 "퀀텀 큐브" QCCU, 엔트리 6개)
  추가. `WHERE NOT EXISTS` 멱등 가드로 재부팅 시 중복 시드 방지(F4).
- `backend/src/routes/sets.ts` (신규) — `/api/sets` CRUD. 응답에 `entries[]` 중첩,
  내장 세트 PUT/DELETE 403, POST/PUT은 트랜잭션(엔트리 delete-all+re-insert), `buildExtra/parseExtra`로
  numberPattern/banner/tags 보존(F6).
- `backend/src/routes/db-snapshot.ts` — `GET /api/db` 응답에 `sets`(엔트리 중첩) 추가.
- `backend/src/index.ts` — `/api/sets` 라우트 등록.
- `frontend/data.jsx` — `INITIAL_DB.sets = []`.
- `frontend/app.jsx` — reducer `ADD_SET/UPD_SET/DEL_SET`, `enhancedDispatch` 동기화 매핑
  (ADD=POST await, UPD/DEL=낙관적), `importDb` 폴백에 `sets:[]`(구버전 백업 호환).
  전체 백업/복원은 `JSON.stringify(db)`+`INIT`로 **자동 포함**.

**P2 — 라이브러리 / 편집 UI**
- `frontend/sets.jsx` (신규) — `SetLibraryModal`(검색·카테고리·그리드·내장배지),
  `SetEditModal`(메타+엔트리 편집, 내장은 읽기전용). Overlay/MH/MB/MF·Input/Fld/Textarea 재사용.
- `frontend/Dogam.html` — `sets.jsx` 로드(modals 다음).
- `frontend/screens.jsx` — IpDetailView 시리즈 섹션에 `📚 세트` 진입 버튼.
- `frontend/app.jsx` ModalRouter — `set-lib`/`set-edit` 케이스 추가.

**결정 반영**: IP 연결=`ipName` 텍스트(공유 안전), 엔트리=세트 객체에 중첩. 적용 원자성(O5)·
자동완성(P5)·파일 공유(P4)는 후속.

**검증**: 백엔드 `tsc --noEmit` 통과(strict, 오류 0). 프론트(`sets.jsx` 등)는 브라우저 Babel
(빌드 없음) — 재사용 컴포넌트 `window` 노출·헬퍼 이름 충돌 회피 정적 확인 완료.
⚠️ **런타임/E2E 미검증**: 개발 환경에 Visual Studio 빌드툴 부재로 `better-sqlite3` 네이티브
빌드 불가(서버 기동 불가). 실제 동작 검증은 사용자 측 `docker compose up -d --build`에서 수행 필요
(검증 절차: 계획서 snug-snuggling-dove.md "Verification" 및 [12-sets.md](12-sets.md) 참조).

### 검증 (Spec 감사)
- **세트 명세 ↔ 실제 코드 대조 검증 수행** — 결과를 [12-sets.md](12-sets.md) §11에 기록.
  - ✅ 검증 통과: 내장+사용자 구분(`card_standards`), `items/bulk` 대량 적용, `extra` 필드 보존,
    `series.extra.appliedSet` 버전 추적, **전체 백업/복원 자동 포함**(export=`JSON.stringify(db)` +
    `INIT` 전체 교체), 명칭 충돌 없음("세트"는 샘플 일반명사뿐).
  - ⚠️ 발견·교정한 함정(F1~F6):
    - F1: `card_standards`의 **전역 UNIQUE 인덱스**(migrate.ts:199)를 세트에 복제하면 공유가 깨짐
      → 세트는 전역 UNIQUE 금지(§2 주의 1).
    - F2: SQLite `UNIQUE(user_id,key)`는 `user_id IS NULL` 중복을 막지 못함(§2 주의 2).
    - F3: `set_entries`엔 `user_id` 없음 → 엔트리 라우트는 부모 세트 소유권 검증 필수(§2 주의 3, §7).
    - F4: 내장 세트 시드는 `INSERT OR IGNORE` 멱등 불가 → `WHERE NOT EXISTS` 가드 필요(§6.9).
    - F5: 2콜 적용(series+bulk) 비원자성 → 빈 시리즈 잔존 위험, 롤백/`/apply` 권장(§7, §10 O5).
    - F6: `series.number_pattern` 컬럼은 db-snapshot이 안 읽음 — `numberPattern`은 `extra`로 전달(§11 메모).
  - 미해결 항목을 표로 정리(O1~O6) — IP 매칭 키, 레어도 매핑 정확도, 자동완성 성능, 공유 신뢰,
    적용 원자성, 이미지 승격 기본값.

### 설계 (Spec)
- **세트(Set) 기능 설계 명세 신규 작성** — [12-sets.md](12-sets.md)
  - "미리 준비된 시리즈 데이터(한 팩의 메타+아이템 전체)"를 **세트(Set)** 로 명명 확정.
    - 명칭 결정 근거: TCG 표준 용어("한 세트/탄"), 포카·피규어에도 통용, 기존
      "프리셋(레어도)"·"마스터(관리자·탭)"와 충돌 없음.
    - 코드/DB 식별자: `sets` / `set_entries`, 엔티티 타입 `SetDef` / `SetEntry`
      (JS 내장 `Set` 충돌 회피, 기존 `RarityDef` 관례 준수).
  - 정의 항목:
    - 데이터 모델(`SetDef`/`SetEntry`) + DB 스키마(`sets`/`set_entries`, `card_standards`의
      내장+사용자 구분 패턴 재사용).
    - 시리즈로 적용(인스턴스화) 흐름 — 기존 `POST /api/series` + `POST /api/items/bulk` 재사용.
    - 내보내기/가져오기 포맷(`.dogamset.json`, schemaVersion·checksum) 및 검증 규칙.
    - 이름 자동완성(빠른 입력) — `ItemEditModal`/`bulkadd.jsx QuickTab` 결합, 매칭 전략·인덱스 우선순위.
    - 신규 API 요약(`/api/sets` CRUD + import/export/apply, `GET /api/db` 확장).
    - 프론트 구성(`sets.jsx` 신규 등)·구현 단계(P1~P6).
  - 추가 개선 사항(요구사항 #6+) 검증 후 채택:
    - 세트 버전 & 업데이트 감지, 재적용 Diff(신규 카드만), 출처/작성자, 이미지 참조→업로드 승격,
      링크 가져오기→세트 영구 저장, 라이브러리 검색/카테고리, 내장 세트 권한 정책(fork),
      커뮤니티 공유 로드맵(후속), 내장 세트 시드.
- **MD 색인 갱신** — [README.md](README.md)에 `12-sets.md`, `CHANGELOG.md` 추가.
- **CHANGELOG 신규 작성** — 본 파일. 이후 모든 변경을 여기에 날짜·항목별로 누적.

---

## 이전 기록 (소급)

> 본 CHANGELOG 도입(2026-06-05) 이전의 주요 변경은 각 문서 상단 주석과
> [점검리포트-2026-06-02.md](점검리포트-2026-06-02.md)에 분산 기록되어 있었다. 핵심만 소급 요약:

- **2026-06-05** — 백엔드 문서([10-backend.md](10-backend.md)) 갱신(대량 추가/링크 크롤링 추출기 등).
- **2026-06-04** — 화면([04-components-screens.md])·이미지 가이드([09-image-guide.md]) 갱신.
- **2026-06-03** — 개요([01])·데이터구조([02])·배포([08]) 백엔드 도입 반영 갱신.
- **2026-06-02** — 점검 리포트 작성([점검리포트-2026-06-02.md]).
- **2026-05-27~29** — 초기 컴포넌트·레어도·테마·이미지 문서 작성.
