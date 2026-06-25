# 디자인 랭귀지 (Design Language)

도감 UI의 **시각 규칙**. 출처는 [StyleSeed](https://styleseed-demo.vercel.app/llms.txt)의 프레임워크 비종속 "디자인 판단" 규칙이며, **다크 테마 · 인라인 스타일 · 빌드 없는(React CDN + Babel) 구조**에 맞게 변환해 적용했다. StyleSeed의 Tailwind/Radix 컴포넌트·`/ss-*` 슬래시 스킬·라이트 팔레트는 본 프로젝트에 맞지 않아 **도입하지 않았고**, "규칙(판단)"만 채택했다.

> 토큰의 1차 정의는 [theme.jsx](../frontend/theme.jsx)(`R`/`SHADOW`/`MOTION`)와 [Dogam.html](../frontend/Dogam.html) `:root`. 이 문서는 "무엇을 왜"를 설명한다. 테마/Tweaks 전반은 [07-theme-settings.md](07-theme-settings.md).

---

## 1. 토큰 (Tokens)

### 모서리 — `R` (theme.jsx) / `--r-*` (Dogam.html)
하나의 둥글기 + **중첩 법칙**(안쪽 = 바깥 − padding)의 실용형 스케일.

| 토큰 | 값 | 용도 |
|------|----|------|
| `R.chip` | 6 | 작은 칩·스와치·뱃지 |
| `R.sm` | 8 | 컨트롤 — 버튼·인풋·아이콘버튼·드롭다운 |
| `R.md` | 12 | 카드·패널·이미지 박스·라이트박스 |
| `R.lg` | 16 | 모달 셸·히어로 카드 |
| `R.pill` | 999 | 완전 둥근 — 토글·필터 칩 |

### 그림자 — `SHADOW`
다크 테마라 라이트모드 원칙(≤8%·"보이면 과함")을 **그대로** 쓰면 보이지 않으므로, 기존 과한 그림자(.5~.6 alpha)를 정제한 단계형으로 적응. 백드롭 스크림과 함께 최소한으로.

| 토큰 | 값 | 용도 |
|------|----|------|
| `SHADOW.sm` | `0 1px 2px rgba(0,0,0,.20)` | 카드 기본 elevation |
| `SHADOW.md` | `0 4px 14px rgba(0,0,0,.22)` | 카드 hover |
| `SHADOW.lg` | `0 10px 28px rgba(0,0,0,.30)` | 드롭다운·팝오버 |
| `SHADOW.pop` | `0 16px 44px rgba(0,0,0,.42)` | 모달/시트/라이트박스 |

### 모션 — `MOTION`
"모션 seed 1개를 제품 전체에 고정"(StyleSeed). 도감은 부드러운 ease(silk 계열)로 통일.
`MOTION.ease = cubic-bezier(.22,.61,.36,1)`, `MOTION.dur = .2s`, `MOTION.durSlow = .4s`.

---

## 2. 채택한 규칙 (Adopted Rules)

1. **순백/순흑 회피** — `textHi`를 `#fff`→`#f5f5fc`(다크), `#000`→`#16150f`(라이트)로 톤다운. 눈부심↓·정제감↑.
2. **단일 액센트** — 액센트(테마/IP 색)는 화면당 하나, 나머지는 중성. **예외**: 레어도 색·아이템 종류 색은 *데이터 인코딩*이라 정당한 다색 사용([06-rarity-system.md](06-rarity-system.md)).
3. **숫자 tabular 정렬** — 전역 `font-variant-numeric: tabular-nums`. 수량·가격·번호·수집률 등 자릿수 폭 고정 → 열 정렬·스캔성↑.
4. **숫자:단위 2:1 위계** — 대표 통계는 숫자가 주인공, 단위/보조는 종속(예: 마스터 대시보드 `보유 30px · /전체·% 15px`). [screens.jsx MasterTab](../frontend/screens.jsx).
5. **카드 elevation + hover** — 카드는 `SHADOW.sm` 기본, hover 시 `translateY(-2px)` + `SHADOW.md`. 톤(`sur` vs 배경)과 그림자로 분리.
6. **그림자 절제** — 모든 모달/시트/라이트박스/드롭다운을 위 `SHADOW.*`로 통일(과한 .6~.9 제거).
7. **모션 일관성 + payload 보호 + reduced-motion** — ease 1종 통일. *수집률·가격 등 핵심 수치는 애니메이션하지 않음*. `@media (prefers-reduced-motion: reduce)`로 전역 모션 사실상 정지.
8. **상태 디자인** — 빈/로딩/에러 상태에 아이콘+설명+다음 행동(`Empty`(atoms), 업로드 오버레이·에러노트(ImageInput)).

---

## 3. 도입하지 않음 (Not Adopted) — 이유

- **CSP·DOMPurify 외 StyleSeed 런타임**: Tailwind v4·Radix·shadcn 컴포넌트·Framer Motion·`/ss-*` 스킬은 빌드 없는 인라인 스타일 구조와 비호환 → 미도입.
- **라이트 팔레트 전환**: 도감은 다크 기본. 라이트는 `T_LIGHT`로 별도 유지(전환만).
- **전체 250개 `borderRadius` 리터럴 일괄 치환**: 회귀 위험 대비 효과 낮음(이미 대부분 8/12/999). 공용 프리미티브·공용 셸·고빈도 표면만 토큰화하고, **신규/수정 코드는 토큰을 쓴다**(아래).

---

## 4. 적용 가이드 (신규·수정 코드)

- 모서리: 리터럴 대신 `R.sm`/`R.md`/`R.lg`/`R.chip`/`R.pill`.
- 그림자: 직접 rgba 대신 `SHADOW.sm|md|lg|pop`.
- 전환: `transition: \`... .15s ${MOTION.ease}\``. 핵심 수치(가격·수집률)에는 모션 금지.
- 토큰은 theme.jsx에서 전역 노출(`window.R/SHADOW/MOTION`) — JSX 파일에서 bare 참조 가능(`T`와 동일).
- 큰 통계는 숫자:단위 2:1, 숫자 텍스트는 전역 tabular 적용을 신뢰.
