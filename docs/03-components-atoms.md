# 원자 컴포넌트 (atoms.jsx)

## 개요

공통 UI 빌딩 블록. 모든 컴포넌트는 `window.__theme` (`T` 또는 `T_LIGHT`) 을 직접 참조해 테마를 적용한다.

---

## 진행 표시

### `PBar` — 선형 진행 바

```jsx
<PBar pct={75} color={ip.color} h={3} gradient={PROGRESS_GRAD} animate/>
```

| Prop | 타입 | 설명 |
|------|------|------|
| `pct` | number | 0–100 |
| `color` | string | 단색 (gradient 없을 때) |
| `h` | number | 높이(px), 기본 3 |
| `gradient` | string | CSS gradient 문자열 |
| `bg` | string | 트랙 배경색 |
| `animate` | boolean | 너비 트랜지션 (기본 true) |

### `PRing` — 원형 진행 링

```jsx
<PRing pct={42} size={64} stroke={5} color={theme.accent} label="42%" sub="보유"/>
```

SVG `stroke-dashoffset` 기반. `label` 없으면 `{pct}%` 자동 표시.

---

## 레어도 / 태그

### `Chip` — 레어도·태그 칩

```jsx
<Chip label="SR" color="#c084fc" icon="★" solid size="sm"/>
```

- `solid`: 배경을 컬러로 채움 (기본은 반투명)
- `size`: `"sm"` | `"md"`

### `RarityBadge` — IP 메타 기반 레어도 칩

```jsx
<RarityBadge ip={ip} name={item.rarity} solid size="sm"/>
```

`getRarityMeta(ip, name)` 로 색상·아이콘 자동 조회.

### `RarityPalette` — 레어도 팔레트 표시

```jsx
<RarityPalette ip={ip} rarities={["N","R","SR"]} items={items} onClickRarity={setFilter}/>
```

IP 상세, 시리즈 상세에서 보유 현황을 `ownedCnt/cnt` 형식으로 표시.

### `RarityChipPicker` — 다중 선택 체크박스 그리드

시리즈 편집 모달에서 사용. IP 풀에서 이 시리즈에 사용할 레어도를 선택하고, 새 레어도를 인라인으로 추가할 수 있다.

```jsx
<RarityChipPicker
  ip={ip}
  poolRarities={ip.rarities.map(r => r.name)}
  pendingNew={pendingNew}
  selected={selected}
  onToggle={handleToggle}
  onAddNew={handleAddNew}
/>
```

---

## 버튼

### `BtnPrimary` — 주요 액션 버튼

```jsx
<BtnPrimary label="저장" color={ip.color} onClick={save} fullWidth/>
```

- 클릭 시 `scale(.97)` 피드백
- `disabled`: 불투명도 0.4 + `not-allowed` 커서

### `BtnGhost` — 보조 액션 버튼

```jsx
<BtnGhost label="취소" onClick={onClose}/>
<BtnGhost label="삭제" danger onClick={onDelete}/>
<BtnGhost label="JSON 내보내기" size="sm" onClick={exportDb}/>
```

- `danger`: 붉은색 테두리/텍스트
- `size`: `"sm"` | `"md"`

### `IconBtn` — 아이콘 전용 정사각 버튼

```jsx
<IconBtn icon="✏" onClick={onEdit} label="편집" size={32}/>
```

### `FilterBtn` — 필터 토글 버튼

```jsx
<FilterBtn label="SR" active={filter === "SR"} color="#c084fc" count={5} onClick={() => setFilter("SR")}/>
```

---

## 인풋

### `Input` — 텍스트 인풋

```jsx
<Input value={name} onChange={setName} placeholder="이름"/>
```

포커스 시 `border-color: theme.accent`.

### `Textarea`

```jsx
<Textarea value={notes} onChange={setNotes} rows={4}/>
```

### `AutoInput` — 자동완성 인풋

```jsx
<AutoInput value={character} onChange={setCharacter} suggestions={allCharacters}/>
```

드롭다운 최대 5개 항목. `onBlur` 120ms 딜레이로 클릭 이벤트 허용.

### `Fld` — 폼 필드 래퍼

```jsx
<Fld label="이름" hint="한글 권장" required>
  <Input value={name} onChange={setName}/>
</Fld>
```

라벨을 uppercase 소문자로 표시. `required` 는 액센트색 `*` 추가.

---

## 이미지

### `ImageInput` — 이미지 입력 + 크롭

파일 업로드 / URL 링크 두 가지 모드를 탭으로 전환.

**업로드 흐름:**
1. 파일 선택 (클릭 / 드래그&드롭 / **선택(포커스) 후 ⌘V·Ctrl+V 붙여넣기**)
2. `FileReader` → data URL 추출
3. `CropModal` 열림 (크롭 선택)
4. 크롭 확정 → Canvas API로 max 1200px WebP 0.82 압축
5. `onChange(dataUrl)` 호출

> **붙여넣기 대상 한정**: paste는 **전역 `document` 리스너가 아니라** 각 드롭존에 바인딩된 요소 스코프
> `onPaste`로 처리한다(드롭존은 `tabIndex={0}`로 포커스 가능). 따라서 **포커스(클릭으로 선택)된 한
> 입력에만** 붙여넣기가 적용된다. 포커스 시 accent 강조 링이 표시된다.
> (과거: 전역 리스너 + 다중 인스턴스로 한 번의 Ctrl+V가 썸네일·배너 **양쪽**에 들어가던 버그를 수정.)

**URL 흐름:**
- URL 유효성 검사 (`new URL(url)`)
- 통과 시 `onChange(url)` 직접 호출 (압축 없음)

이미지 보유 상태에서는 교체(↻) / 제거(✕) 버튼을 오버레이로 표시.

```jsx
<ImageInput value={image} onChange={setImage} accent={ip.color} height={220}/>
```

> `CropModal`은 modals.jsx에서 로드된다. `ImageInput`은 atoms.jsx에 있어 먼저 로드되므로, 렌더 타임에 `window.CropModal`을 동적으로 참조하는 방식(`const _CropModal = window.CropModal`)으로 교차 참조를 해결한다.

### `ItemPlaceholder` — 아이템 시각 카드

이미지가 없을 때 레어도·타입 기반의 시각적 플레이스홀더를 표시. 이미지가 있으면 `<img>` 렌더.

- **카드 타입**: 배경 그라디언트 + 이니셜 글자
- **피규어/굿즈**: 방사형 그라디언트 + 타입 이모지
- 보유하지 않은 아이템: `grayscale(.6) brightness(.7)` 필터 + 어두운 오버레이

레어도 효과 (`EffectOverlays`) + 프레임 스타일 (`getFrameStyle`) 레이어 적용.

---

## 기타

### `Toggle` — 스위치 토글

```jsx
<Toggle value={showNumbers} onChange={v => setTweak("showNumbers", v)} color={theme.accent}/>
```

### `Empty` — 빈 상태 플레이스홀더

```jsx
<Empty icon="📚" title="앨범이 없어요" sub="N 버튼을 눌러 추가하세요" cta={<BtnPrimary .../>}/>
```
