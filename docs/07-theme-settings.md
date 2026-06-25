# 테마 & 설정 시스템

## 테마 토큰 (theme.jsx)

두 가지 모드 (`T` 다크 / `T_LIGHT` 라이트). `app.jsx` 에서 `tweaks.theme` 기반으로 선택해 `window.__theme` 에 설정.

### 다크 모드 (`T`)

```js
bg:       "#080810"  // 최외곽 배경
sur:      "#0d0d1e"  // 카드/패널 배경
sur2:     "#131326"  // 내부 입력 배경
sur3:     "#181830"  // 더 깊은 중첩
border:   "#1e1e38"  // 기본 테두리
borderHi: "#2a2a4a"  // 호버 테두리
muted:    "#555570"  // 힌트/비활성 텍스트
sub:      "#8888aa"  // 보조 텍스트
text:     "#e0e0f0"  // 기본 텍스트
textHi:   "#ffffff"  // 강조 텍스트
accent:   "#facc15"  // 기본 액센트 (황금색)
```

### 라이트 모드 (`T_LIGHT`)

베이지 계열 따뜻한 밝은 테마. `accent` 는 `#d97706` (앰버).

---

## 액센트 컬러

`tweaks.accentColor` 로 전체 액센트를 교체. 선택지:

| 색상 | 헥스 |
|------|------|
| 황금 (기본) | `#facc15` |
| 파랑 | `#4a9eff` |
| 보라 | `#c084fc` |
| 핑크 | `#f472b6` |
| 초록 | `#4ade80` |

---

## IP 색상 팔레트

IP 생성 시 제안되는 9색 팔레트 (`IP_COLORS`):

```js
["#4a9eff", "#c084fc", "#4ade80", "#fb923c",
 "#f472b6", "#facc15", "#e879f9", "#34d399", "#94a3b8"]
```

---

## Tweaks 시스템

### `TWEAK_DEFAULTS` (app.jsx)

앱 초기 상태. `useTweaksLocal` 훅으로 관리.

```js
{
  theme:       "dark",
  accentColor: "#facc15",
  density:     "normal",      // compact | normal | spacious
  viewMode:    "grid",        // grid | list
  showNumbers: true,
  showTags:    true,
  showPrice:   false,
  currency:    "원",          // 원 | ₩ | $ | ¥
  novelEffects: true,
}
```

`setTweak(key, value)` 호출 시 `window.parent.postMessage({ type: "__edit_mode_set_keys", edits }, "*")` 로 FleetView 호스트에 변경 전파.

---

## 설정 탭 (`SettingsView`, app.jsx)

헤더의 ⚙ 버튼을 클릭하면 본문 영역을 대체하는 설정 페이지.

### 탭 구성

| 탭 | 내용 |
|----|------|
| 외관 🎨 | 테마, 액센트 컬러, 밀도, 뷰 모드, 번호/태그/가격 표시, 화폐, 호버 효과 |
| 레어도 ✨ | IP별 레어도 관리 (`RarityTab` 임베드) |
| 단축키 ⌨ | 단축키 일람표 |
| 데이터 💾 | JSON 내보내기/불러오기 |

### 외관 탭 컨트롤

- **테마**: `RadioGroup` (다크/라이트)
- **액센트 컬러**: 컬러 도트 5개
- **아이템 밀도**: RadioGroup (조밀/보통/여유)
- **시리즈 뷰**: RadioGroup (그리드/리스트)
- **번호/태그/가격 표시**: `Toggle`
- **화폐 단위**: RadioGroup (원/₩/$/¥)
- **호버 효과**: `Toggle`

### 데이터 탭

**내보내기:**
```js
new Blob([JSON.stringify(db, null, 2)], { type: "application/json" })
// 파일명: dogam-YYYY-MM-DD.json
```

**불러오기:**
```js
FileReader → JSON.parse → dispatch({ type: "INIT", payload: data })
// 검증: data.ips && data.series && data.items 필수
```

---

## Tweaks 패널 (tweaks-panel.jsx)

개발·디자인 실험용 플로팅 패널. FleetView / 호스트 환경에서 `__activate_edit_mode` 메시지를 받으면 나타난다.

### 프로토콜

```
호스트 → window: { type: "__activate_edit_mode" }
패널 표시됨

패널 → window.parent: { type: "__edit_mode_available" }
패널 → window.parent: { type: "__edit_mode_set_keys", edits: {...} }
패널 닫힘 → window.parent: { type: "__edit_mode_dismissed" }
```

### 컨트롤 목록

| 컴포넌트 | 설명 |
|---------|------|
| `TweakSlider` | 범위 슬라이더 (min/max/step/unit) |
| `TweakToggle` | iOS 스타일 스위치 |
| `TweakRadio` | 세그먼트 컨트롤 (짧은 옵션) / 드롭다운 (긴 옵션) |
| `TweakSelect` | 드롭다운 |
| `TweakText` | 텍스트 인풋 |
| `TweakNumber` | 숫자 인풋 + 좌우 드래그 스크럽 |
| `TweakColor` | 컬러 칩 팔레트 (단색/팔레트 배열) |
| `TweakButton` | 액션 버튼 |

패널은 드래그로 화면 내 자유 이동 가능. `ResizeObserver` 로 뷰포트 밖으로 나가지 않도록 클램핑.

---

## 토스트 (`Toast`, app.jsx)

```js
showToast("✓ 저장됨", "success")  // success | info | error
```

하단 중앙 고정 위치. 2200ms 후 자동 소멸. `toastIn` 애니메이션.

---

## 글로벌 CSS 키프레임 (app.jsx)

```css
@keyframes fadeIn      /* 모달 오버레이 */
@keyframes popIn       /* 모달 패널 */
@keyframes slideUp     /* Sheet 모달 */
@keyframes toastIn     /* 토스트 */
@keyframes ownedPop    /* 보유 토글 효과 */
```

카드 호버 효과는 `.dogam-card:hover`, `.dogam-ip-card:hover`, `.dogam-album-card:hover` 클래스로 적용.
