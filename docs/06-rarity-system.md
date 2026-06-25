# 레어도 시스템 (rarity.jsx + theme.jsx)

## 개요

레어도는 IP마다 독립적인 풀(`IP.rarities`)을 가진다. 각 레어도는 색상·아이콘·가중치·프레임·시각 효과를 설정할 수 있다.

---

## 핵심 헬퍼 (theme.jsx)

### `getRarityMeta(ip, name)`

IP의 `rarities` 배열에서 이름으로 레어도 메타를 조회한다. 없으면 기본값 반환.

```js
// 기본값
{ color: null, icon: null, weight: 1, frame: "none", effect: "none" }
```

구 형식 (문자열 배열) 과 신 형식 (객체 배열) 양쪽 호환.

### `getRarityEffects(meta)`

`meta.effects` (배열) 또는 `meta.effect` (단일 문자열 레거시)를 항상 배열로 정규화.

```js
getRarityEffects({ effects: ["holo", "sparkle"] }) // → ["holo", "sparkle"]
getRarityEffects({ effect: "holo" })               // → ["holo"]
getRarityEffects({ effect: "none" })               // → []
```

### `getFrameStyle(color, level)`

프레임 레벨에 따른 CSS `boxShadow` 반환.

| level | 설명 |
|-------|------|
| `"none"` | `null` |
| `"simple"` | 얇은 인셋 테두리 (`${c}66`) |
| `"ornate"` | 두꺼운 인셋 + 내부 글로우 |
| `"legendary"` | ornate + 외부 글로우 |

### `getWeightedStat(items, ip)`

가중치 기반 수집 통계. 희귀 아이템(weight 높음)을 더 많이 반영.

```js
{ total, owned, pct, weightedPct, totalWeight, ownedWeight }
```

### `parseCSSDecl(css, vars)`

CSS 선언 문자열을 React 스타일 객체로 변환. `$color` 같은 변수 치환 지원.

```js
parseCSSDecl("background: $color; opacity: .5", { color: "#facc15" })
// → { background: "#facc15", opacity: ".5" }
```

---

## 시각 효과 — `EffectOverlays` (rarity.jsx)

12가지 효과를 `effects` 배열로 조합 적용.

```jsx
<EffectOverlays effects={["holo", "sparkle"]} color={rc} customCSS={meta.customCSS}/>
```

| 효과 | 설명 |
|------|------|
| `holo` | 홀로그램 그라디언트 이동 애니메이션 |
| `sparkle` | 반짝이는 파티클 점 (SVG + animation) |
| `float` | 상하 부유 애니메이션 (`dogam-float`) |
| `pulse` | 박동하는 링 글로우 |
| `shimmer` | 수평 스윕 광택 |
| `cosmos` | 우주 배경 (별 + 은하 레이어) |
| `prism` | 무지개 프리즘 회전 |
| `glitch` | 글리치 왜곡 |
| `aurora` | 오로라 웨이브 |
| `fire` | 불꽃 효과 |
| `ice` | 얼음/서리 효과 |
| `dark` | 어두운 기운 / 그림자 |

`customCSS` 가 있으면 마지막 레이어로 적용.

### 커스텀 CSS — 플랫 / 리치(스코프) 2모드 (theme.jsx)

`customCSS` 는 중괄호 유무로 모드가 갈린다.

| 모드 | 조건 | 처리 |
|------|------|------|
| **플랫** | `{` 없음 | `parseCSSDecl` → 단일 오버레이 div 한 장(기존). |
| **리치** | `{` 포함 | `scopeRarityCSS` → **레어도별 클래스로 스코핑**해 관리용 `<style>`에 주입, 카드 컨테이너에 className 부여. `&`/`::before`/`::after`/`@keyframes` 사용 가능. |

리치 모드 헬퍼(theme.jsx, `window` 노출):
- `isRichCSS(css)` — `/\{/` 포함 여부.
- `scopeRarityCSS(raw, color)` → `{ className, css }`: `$color` 치환 → 내용 해시로 클래스(`dogam-rcss-<hash>`)
  → brace-깊이 토크나이저로 블록 분리 → `&`→`.<class>` / 무(無)`&` 선택자는 `.<class> ` 접두(전역 누출 차단),
  `@keyframes NAME`→`<class>-NAME` 네임스페이스(+`animation` 참조 치환), `@import`/`javascript:`/`expression(` 제거.
- `rarityCSSClass(raw,color)`(동기 클래스), `ensureRarityCSS(raw,color)`(관리용 `<style id="dogam-rarity-customcss">`에 스코프별 1회 주입).

적용: `ItemPlaceholder`(atoms.jsx)·`RarityPreview`(rarity.jsx)가 리치면 컨테이너에 className + `useEffect` 주입,
EffectOverlays의 플랫 오버레이는 건너뜀. **보유 아이템에만** 적용(기존 정책). 사용자 가이드 → 위키 11.

---

## 프레임 타입

| frame | 시각 |
|-------|------|
| `none` | 효과 없음 |
| `simple` | 얇은 색 테두리 |
| `ornate` | 두꺼운 테두리 + 내부 글로우 |
| `legendary` | ornate + 외부 확산 글로우 |

---

## 레어도 프리셋 (`RARITY_PRESETS`)

IP 편집 시 프리셋으로 레어도 풀을 일괄 설정할 수 있다.

| 프리셋 | 레어도 단계 |
|--------|-------------|
| TCG 표준 | N / R / SR / UR / SE |
| K-Pop 포카 | 일반 / 한정 / 트레이딩 / 럭드 / 폴라로이드 |
| 포켓몬 카드 | C / U / R / RR / SR / AR / SAR / HR |
| 심플 (S/A/B/C) | S / A / B / C |

---

## 레어도 에디터 컴포넌트

### `RarityEditor` (rarity.jsx)

IP 편집 모달에서 사용하는 완전한 레어도 관리 UI.

**기능:**
- 레어도 행 추가/삭제
- 드래그 앤 드롭으로 순서 변경
- 각 행 펼치면 세부 설정 편집 가능:
  - 이름, 아이콘, 색상
  - 가중치 (숫자 입력)
  - 프레임 (`SegOptions`)
  - 효과 다중 선택 (`EffectMultiPicker`)
  - 커스텀 CSS (`Textarea`)
- 프리셋 적용 버튼

### `RarityRow` (rarity.jsx)

개별 레어도 행. 접힘/펼침 상태.

```jsx
// 드래그 핸들 (⠿) + 색상 도트 + 이름 + 아이콘 + 가중치 표시
// 펼치면: RarityPreview + 세부 편집 폼
```

### `RarityPreview` (rarity.jsx)

레어도 설정의 실시간 미리보기 카드.

### `EffectMultiPicker` (rarity.jsx)

효과 다중 선택 UI. 각 효과를 토글 버튼으로 선택.

### `RarityTab` (rarity.jsx)

설정 탭의 레어도 관리 대시보드. IP별로 레어도 풀을 요약 표시.

---

## 기본 레어도 색상 매핑 (theme.jsx)

이름으로 색상을 추정할 때 사용 (IP 메타에 color가 없을 때 폴백).

```js
N / 노멀     → #94a3b8 (회색)
R / 레어     → #60a5fa (파랑)
SR / 슈퍼레어 → #c084fc (보라)
UR / 울트라레어 → #facc15 (황금)
SE / 시크릿  → #f472b6 (핑크)
EX / 한정    → #fb923c (주황)
```

---

## 전역 CSS 애니메이션 (atoms.jsx)

`dogam-rarity-keyframes` ID의 `<style>` 태그로 한 번만 주입.

| 애니메이션 | 사용처 |
|-----------|--------|
| `dogam-holo-shift` | holo 효과 |
| `dogam-sparkle-twinkle` | sparkle 효과 |
| `dogam-float` | float 효과 (ItemPlaceholder, LightboxModal) |
| `dogam-pulse-ring` | pulse 효과 |
| `dogam-shimmer-sweep` | shimmer 효과 |
| `dogam-cosmos-drift` | cosmos 효과 |
| `dogam-prism-rotate` | prism 효과 |
| `dogam-glitch-slide` | glitch 효과 |
| `dogam-glitch-jitter` | glitch 효과 |
