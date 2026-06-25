# 11. 고급 커스텀 CSS (레어도 효과 직접 만들기)

레어도 편집의 **고급 · 커스텀 CSS** 칸에 직접 CSS를 적어, 기본 효과(홀로·반짝임 등)로는 표현하기
어려운 **나만의 카드 효과**를 만들 수 있습니다.

## 두 가지 모드

| 모드 | 언제 | 예 |
|------|------|----|
| **플랫(간단)** | 중괄호 `{}` 없이 `속성: 값;`만 | `background: $color; opacity:.5; mix-blend-mode: overlay;` |
| **고급(실제 CSS)** | **중괄호 `{}`** 가 들어가면 자동 인식 | `&::before { ... } @keyframes { ... }` |

- 플랫은 단일 오버레이 한 장에 적용됩니다(기존 방식, 그대로 유지).
- 고급은 **실제 CSS**처럼 `&`, `::before/::after`, `@keyframes` 를 쓸 수 있습니다.

## 고급 모드 작성 규칙

- **`&`** = "이 카드"를 뜻합니다. (예: `& { filter: ... }`)
- **`&::before` / `&::after`** = 카드 위에 겹치는 효과 레이어 2장. (서로 다른 `mix-blend-mode` 가능)
- **`@keyframes 이름 { ... }`** = 애니메이션을 직접 정의. `animation:` 에서 그 이름을 사용.
- 작성한 CSS는 **레어도별 고유 클래스로 자동 스코프**되어, 다른 카드/앱 전역에 영향을 주지 않습니다.
  (`@keyframes` 이름도 자동으로 충돌 없이 격리됩니다.)

> 💡 효과는 **보유한 아이템**에만 나타납니다(미보유는 차분하게). 이미지가 있는 카드에서 가장 멋집니다.

## 예시 — "로열(Royal)" 무지갯빛 홀로 + 광택

레어도 편집 → 고급 커스텀 CSS → 스니펫 **`+ 로열(royal)`** 버튼을 누르면 아래가 입력됩니다.

```css
& { filter: contrast(1.2) saturate(1.3); }     /* 카드 색감을 쨍하게 */

&::before {                                      /* 무지갯빛 프리즘 홀로 */
  content:""; position:absolute; inset:0; pointer-events:none;
  background: linear-gradient(115deg, transparent 20%, #ff008088 25%, #ffd70088 40%, #00ffff88 60%, #ff008088 75%, transparent 80%);
  background-size: 300% 300%;
  mix-blend-mode: color-dodge;
  animation: holo-shift 4s ease-in-out infinite alternate;
}

&::after {                                       /* 대각선 광택 빛줄기 */
  content:""; position:absolute; inset:0; pointer-events:none;
  background: linear-gradient(105deg, transparent 20%, rgba(255,255,255,.4) 22%, rgba(255,255,255,.8) 25%, transparent 28%, rgba(255,255,255,.5) 32%, transparent 35%);
  background-size: 200% 200%;
  mix-blend-mode: overlay;
  animation: light-sweep 3s linear infinite;
}

@keyframes holo-shift { 0%{background-position:0% 50%} 100%{background-position:100% 50%} }
@keyframes light-sweep { 0%{background-position:150% 150%} 100%{background-position:-50% -50%} }
```

- `width/height/border-radius/box-shadow` 는 카드가 이미 갖고 있으니 적지 않아도 됩니다.
- 색을 바꾸고 싶으면 `&::before` 의 그라디언트 색만 수정하세요.

## 동작 원리 (간단히)

입력한 CSS는 저장 시 다음처럼 변환되어 적용됩니다.
- `&` → `.dogam-rcss-<고유값>` (이 레어도 전용 클래스)
- `@keyframes holo-shift` → `@keyframes dogam-rcss-<고유값>-holo-shift` (이름 격리, `animation:` 참조도 자동 치환)
- 모든 선택자는 이 클래스 **하위로 강제 스코프** → 앱 전역 레이아웃에 영향 없음.

## 안전 / 한계

- **CSS만** 주입됩니다(자바스크립트 실행 없음). 내 데이터는 나에게만 보입니다.
- 잘못 적어도 **그 카드 시각만** 영향받습니다. 칸을 비우면 원래대로 돌아옵니다.
- v1 권장: `&` 선택자 + `@keyframes` 위주. `@media` 등 복잡한 규칙은 아직 완전 지원하지 않습니다.
- `mix-blend-mode: color-dodge` 는 밝은 이미지에서 강하게 번질 수 있어요(원하면 `opacity` 로 톤다운).

## 팁

- 미리보기(레어도 편집 상단 카드)에 **실시간 반영**되니, 값을 바꿔가며 확인하세요.
- 자주 쓰는 CSS는 스니펫 버튼(네온 보더·오일슬릭·로열 등)으로 빠르게 시작할 수 있습니다.

---
**관련**: [04. 레어도 시스템](04-레어도-시스템.md) · 개발 문서 [`../docs/06-rarity-system.md`](../docs/06-rarity-system.md)
