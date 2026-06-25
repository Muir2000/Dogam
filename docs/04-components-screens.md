# 화면 컴포넌트 (screens.jsx)

## 개요

화면 전환은 `app.jsx` 의 `openIp` / `openSeries` / `openAlbum` 상태로 제어한다. URL 라우팅은 없다.

---

## 공통 유틸

### `BannerBg` — 배너 배경 레이어

```jsx
<BannerBg src={ip.banner} position={ip.bannerPosition} bgColor={theme.sur}/>
```

컨테이너에 `position: relative` 가 필요하다. `BannerBg` 자체는 `position: absolute, inset: 0` 으로 배치된다. 이미지 위에 하단 페이드 그라디언트 오버레이가 겹쳐 콘텐츠 가독성을 보장한다.

- `position` 값: `"left"` | `"center"` | `"right"` → `object-position: left/center/right top`

### `formatPrice` — 가격 포맷터

```js
formatPrice("15000", "원")  // → "15000원"
formatPrice("15000", "$")   // → "$15000"
```

---

## MasterTab — IP 카드 그리드

IP를 카드 형태로 나열. 클릭하면 `IpDetailView` 로 전환.

**카드 정보:**
- IP 이름, 아이콘, 컬러 배지
- 시리즈 수 / 아이템 수 / 수집 진행율
- 배너 이미지 (있을 경우)

**액션:**
- 카드 클릭 → `onOpenIp(ip.id)`
- `+` 버튼 → `ip-add` 모달

---

## IpDetailView — IP 상세

선택된 IP의 시리즈 목록을 표시.

**헤더:**
- `BannerBg` 배너 + `position: relative` 래퍼
- IP 색상 좌측 수직 바 (`position: absolute`)
- IP 썸네일 / 이름 / 색상 편집 버튼

**시리즈 카드:**
- 시리즈 썸네일, 이름, 진행율 (PBar)
- 레어도 팔레트 (`RarityPalette`)
- 클릭 → `onOpenSeries(series.id)`

**액션:**
- `+` 버튼 → `series-add` 모달
- 편집 아이콘 → `ip-edit` 모달

---

## SeriesDetailView — 시리즈 상세

시리즈에 속한 아이템을 그리드 또는 리스트로 표시.

**헤더:**
```
[BannerBg — position: absolute]
[position: relative 래퍼]
  ‹ IP이름  (뒤로 버튼)
  [썸네일] [시리즈명] [편집 버튼]
  [진행율 PBar + %]
  [레어도 분포 RarityBreakdown]
```

> BannerBg가 `absolute`로 배치되어 형제 요소를 가리는 문제를 방지하기 위해, 모든 콘텐츠를 `position: relative` div로 감쌌다.

**레어도 분포 (`RarityBreakdown`):**
- 각 레어도별 미니 바 + 보유/전체 수치
- 클릭 시 해당 레어도로 필터링

**필터링:**
- 레어도 필터 (FilterBtn)
- 보유/미보유/전체 필터
- 검색 인풋 (이름·캐릭터 텍스트 검색)

**뷰 모드:** 필터 바의 `⊞ / ☰` 토글 또는 설정 → 시리즈 뷰. 값은 `tweaks.viewMode ∈ {grid, list}`.
- `grid` — `ItemCard` 그리드 (density: compact/normal/spacious)
- `list` — `ItemRow` 리스트

**변형 그룹 보기:** (`tweaks.groupVariants` — **grid/list와 독립된 별도 토글**)
- 필터 바의 **`▦ 그룹`** 버튼 또는 설정/Tweaks의 "변형 그룹 묶기"로 on/off. `onSetGroupVariants` prop.
- 같은 `sequence`(번호) 기준으로 한 그룹으로 묶고, **대표 = 보유한 것 중 최상위 레어도**
  (보유 우선 → 그 안에서 `getRarityWeight` 최대; 보유한 게 없으면 전체 최상위 레어도로 폴백)를 앞면으로 표시.
  렌더는 `GroupedItems` 컴포넌트가 담당(grid·list 공통).
- **접힘 표시**: 대표 카드 + 상단 `▦ N종` 배지 + 변형 **레어도 칩** 줄 → 펼치지 않아도 그룹·변형을 한눈에.
- **펼침**:
  - *그리드* — 그룹 셀 클릭 시 **변형 팝업 모달**(`GroupVariantsModal`, screens.jsx)로 표시.
    인라인 전체폭 펼침을 쓰지 않아 **그리드가 밀리지 않는다**. 앱 모달 시스템(`setModal({type:"group-variants"})`)
    경유라 전역 Esc와 충돌 없음. 팝업은 `db.items`에서 itemIds로 최신 상태 재조회(보유 토글 실시간 반영).
  - *리스트* — 그룹 헤더 행을 클릭하면 아코디언으로 변형 행이 펼쳐진다(`expanded` Set + `toggleGroup`).
- **단일(1개) 그룹**은 일반 카드/행으로 표시(그룹 크롬 없음).
- 레거시 호환: 저장된 `viewMode==="group"`은 `grid` + `groupVariants=true`로 정규화한다.

> **카운트 일관성**: `SeriesDetailView`의 `allItems`는 `id` 기준으로 dedup하며, `ADD_ITEMS` 리듀서도
> 기존 id를 제외한다 → 그룹 배지 수와 실제 카드 수가 항상 일치(중복 id 누적 방지).

**아이템 카드 (`ItemCard`):**
- `ItemPlaceholder` 썸네일 (이미지 또는 플레이스홀더)
- 레어도 뱃지 (좌상단)
- 보유 토글 체크 버튼 (우상단)
- 수량 인디케이터 (보유 2개 이상 시 우하단 ×N)
- 이름, 캐릭터, 가격 (showPrice)
- 태그 목록 (showTags)

**Props 전달 체계 (app.jsx → SeriesDetailView):**

| Prop | 출처 |
|------|------|
| `density` | `tweaks.density` |
| `viewMode` | `tweaks.viewMode` |
| `showNumbers` | `tweaks.showNumbers` |
| `showTags` | `tweaks.showTags` |
| `showPrice` | `tweaks.showPrice` |
| `currency` | `tweaks.currency` |

---

## AlbumTab — 앨범 그리드

앨범 카드를 나열. 클릭하면 `AlbumDetailView` 로 전환.

**카드 정보:**
- 커버 이미지 / 배너
- 앨범 이름, 태그, 담긴 아이템 수

---

## AlbumDetailView — 앨범 상세

앨범에 담긴 아이템을 리스트로 표시.

**헤더:**
- `BannerBg` 배너
- 앨범 이름, 설명, 태그
- 아이템 수 통계

**아이템 행:**
- `ItemPlaceholder` 썸네일
- 이름, 시리즈명, 레어도 뱃지
- 보유 상태 인디케이터
- 담기 해제 버튼 (`DEL_ALBUM_REF`)

**액션:**
- `+` 버튼 → `album-pick` 모달 (마스터에서 아이템 선택)
- 편집 버튼 → `album-edit` 모달
