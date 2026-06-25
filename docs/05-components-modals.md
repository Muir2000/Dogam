# 모달 컴포넌트 (modals.jsx)

## 모달 셸 컴포넌트

### `Overlay`

모든 모달의 공통 래퍼.

```jsx
<Overlay onClose={closeModal} wide sheet>
  {children}
</Overlay>
```

- 배경 클릭 (`onMouseDown` + `e.target === e.currentTarget`) → `onClose`
- ESC 키 → `document.addEventListener("keydown", ...)` → `onClose`
- `document.body.style.overflow = "hidden"` 으로 스크롤 잠금
- `wide`: maxWidth 540 → 720
- `sheet`: 하단에서 슬라이드업 (모바일 시트 스타일)

### `MH` (Modal Header)

```jsx
<MH title="IP 추가" subtitle="새로운 컬렉션" accent={ip.color} onClose={closeModal} onBack={goBack}/>
```

- `accent`: 상단 그라디언트 + 좌측 컬러 바
- `onBack`: `‹` 뒤로 버튼
- `right`: 헤더 우측에 커스텀 요소 삽입

### `MB` (Modal Body)

스크롤 가능한 폼 영역. `noPad` 로 패딩 제거.

### `MF` (Modal Footer)

하단 버튼 영역. `border-top` 구분선.

---

## 보조 컴포넌트

### `ColorDot` — 색상 선택 도트

```jsx
<ColorDot color="#4a9eff" selected={color === "#4a9eff"} onClick={() => setColor("#4a9eff")}/>
```

선택 상태에서 외곽선(`outline`) + 체크마크.

### `RarityInput` — 레어도 태그 인풋 (레거시)

구 형식 문자열 배열 레어도를 위한 태그 인풋. 현재는 `RarityChipPicker` 로 대체됨.

### `TagInput` — 태그 인풋

쉼표 / Enter 로 태그 추가. `×` 버튼으로 개별 제거.

### `BannerPositionPicker` — 배너 위치 선택

```jsx
<BannerPositionPicker value={bannerPosition} onChange={setBannerPosition}/>
```

`left` / `center` / `right` 3종 미니 프리뷰 버튼으로 선택.

### `ImgSizeGuide` — 이미지 크기 가이드

```jsx
<ImgSizeGuide size="1200 × 400 px" ratio="3:1 가로형" maxKB={200} note="핵심 피사체는 상단에"/>
```

편집 폼에서 이미지 필드 하단에 표시하는 권장 스펙 칩 모음.

---

## 기능 모달

### `CropModal` — 이미지 크롭

이미지 파일 업로드 후 영역을 선택해 잘라낼 수 있는 인터랙티브 크롭 UI.

**작동 방식:**
1. `src` (data URL) 를 받아 컨테이너에 맞게 스케일링 (`maxH = min(48vh, 440px)`)
2. 초기 크롭 박스: 이미지의 80% 크기로 중앙 설정
3. 8개 핸들 (nw/n/ne/w/e/sw/s/se) 로 크기 조정
4. 박스 내부 드래그로 이동
5. 4패널 어두운 마스크 오버레이 + 3분할 격자선 표시

**드래그 구현 (stale closure 방지):**
```js
const dragRef = useRef(null);
// mousemove 핸들러는 dragRef.current를 읽음
// setBox는 함수형 업데이터 사용: setBox(prev => ...)
```

**크롭 적용:**
```js
canvas.drawImage(img,
  box.x / scale, box.y / scale,   // 소스 좌표 (원본 픽셀)
  box.w / scale, box.h / scale,   // 소스 크기
  0, 0, box.w, box.h              // 대상
);
```

**푸터 버튼:**
- `취소` — 크롭 모달 닫기, 이미지 선택 취소
- `원본 그대로` — 크롭 없이 원본 data URL 전달
- `크롭 적용` — 크롭 영역을 canvas로 추출해 전달

---

### `LightboxModal` — 이미지 전체화면 팝업

아이템 상세 모달에서 이미지를 클릭하면 열린다.

```jsx
<LightboxModal item={item} ip={ip} onClose={() => setShowLightbox(false)}/>
```

**기능:**
- 배경 99% 어두운 오버레이 (zIndex 200)
- 레어도 효과 (`EffectOverlays`) + 프레임 스타일 유지
- `float` 효과 아이템은 `dogam-float` 애니메이션 적용
- 이미지 클릭 → 닫기
- ESC 키 → 닫기 (부모 모달에 이벤트 버블링 방지)

**ESC 이벤트 격리:**
```jsx
<div ref={ref} tabIndex={-1}
  onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
>
```
- `tabIndex={-1}` + `ref.current.focus()` 로 포커스 이동
- React 합성 이벤트의 `stopPropagation()` 으로 `document.addEventListener` 핸들러 차단
- React 17+ 에서는 이벤트가 document가 아닌 React root에 위임되므로 이 패턴이 유효하다.

---

### `IpModal` — IP 추가/편집

**필드:**
- 이름 (필수)
- 아이콘 (이모지/문자)
- 테마 컬러 (`ColorDot` 9색 팔레트)
- 배너 이미지 (`ImageInput`, 권장: 1200×300px, 4:1)
- 배너 위치 (`BannerPositionPicker`)
- 레어도 관리 (`RarityEditor`)

저장 시 레어도 이름 변경이 있으면 `propagation.renames` 를 함께 반환 → `UPD_IP_PROPAGATE`.

---

### `SeriesModal` — 시리즈 추가/편집

**필드:**
- 이름 (필수)
- 설명
- 총 아이템 수 힌트
- 레어도 선택 (`RarityChipPicker`)
- 번호 패턴 (prefix / suffix / digits)
- 태그 (`TagInput`)
- 썸네일 이미지 (`ImageInput`, 권장: 300×400px, 3:4 세로형)
- 배너 이미지 (`ImageInput`, 권장: 1200×400px, 3:1 가로형)
- 배너 위치

---

### `ItemEditModal` — 아이템 추가/편집

**필드:**
- 이름 (필수)
- 캐릭터 (`AutoInput`, 기존 아이템의 캐릭터 자동완성)
- 레어도 (`RarityInput`, IP 풀 기반 select)
- 타입 (카드/피규어/굿즈/사진/기타)
- 번호 (시리즈 numberPattern 기반 자동 생성)
- 가격
- 태그 (`TagInput`)
- 메모 (`Textarea`)
- 이미지 (`ImageInput`, 권장: 400×560px, 5:7 세로형, 아이템/포카용)

---

### `ItemDetailModal` — 아이템 상세 보기

읽기 전용 상세 뷰.

**이미지 영역:**
- 이미지 있을 때 클릭 → `LightboxModal` 열기
- `cursor: item.image ? "pointer" : "default"`
- 레어도 효과 + 프레임 표시
- `showLightbox` state로 LightboxModal 마운트 제어

**정보 표시:**
- 레어도 뱃지, 타입 칩
- 번호 (genNum 포맷)
- 캐릭터, IP, 시리즈
- 가격, 수량
- 태그, 메모

**액션 버튼:**
- 보유 토글 (✓ / 미보유)
- 편집
- 앨범에 담기
- 삭제

---

### `AlbumModal` — 앨범 추가/편집

**필드:**
- 이름, 설명
- 액센트 컬러
- 태그
- 커버 이미지 (권장: 600×400px, 3:2)
- 배너 이미지 (권장: 1200×300px, 4:1)

---

### `AlbumPickerModal` — 앨범에 아이템 담기 (마스터 목록에서)

IP / 시리즈 필터 + 검색으로 마스터 목록에서 아이템을 선택해 앨범에 추가.

---

### `ConfirmModal` — 삭제 확인

```jsx
<ConfirmModal title="IP 삭제" message="..." confirmLabel="삭제" danger onConfirm={doDelete} onClose={closeModal}/>
```

`danger` prop으로 확인 버튼을 붉은색으로 표시.

---

## 모달 라우터 (`ModalRouter`, app.jsx)

`modal` state 의 `type` 필드로 렌더할 모달을 결정한다.

| type | 모달 | 정의 파일 |
|------|------|------|
| `ip-add` / `ip-edit` | IpModal | modals.jsx |
| `series-add` / `series-edit` | SeriesModal | modals.jsx |
| `item-add` / `item-edit` | ItemEditModal | modals.jsx |
| `item-detail` | ItemDetailModal | modals.jsx |
| `item-bulk` | BulkAddModal (대량 추가) | **bulkadd.jsx** |
| `album-add` / `album-edit` | AlbumModal | modals.jsx |
| `album-pick` | AlbumPickerModal | modals.jsx |
| `select-album` | SelectAlbumModal | modals.jsx |
| `confirm-del-ip/series/item/album` | ConfirmModal | modals.jsx |
| `set-lib` / `set-edit` / `set-apply` | SetLibraryModal / SetEditModal / ApplySetWizard | **sets.jsx** |
| `group-variants` | GroupVariantsModal (변형 그룹 팝업) | **screens.jsx** |

> **다른 파일의 모달**: 셸(`Overlay/MH/MB/MF`)·입력 원자는 공유하지만, 일부 모달은 도메인 파일에 정의되어
> `window`로 노출된 뒤 `ModalRouter`가 `window.BulkAddModal` 등으로 참조한다.
> - **세트 모달**(sets.jsx): `SetLibraryModal`(라이브러리), `SetEditModal`(메타+엔트리 편집),
>   `ApplySetWizard`(시리즈로 적용·재적용 diff) → [12-sets.md](12-sets.md).
> - **대량 추가**(bulkadd.jsx): `BulkAddModal` — 빠른 입력/링크 가져오기, 같은 이름 자동 그룹화.
> - **변형 그룹 팝업**(screens.jsx): `GroupVariantsModal` — 그리드 그룹 클릭 시 변형 카드 표시(그리드 reflow 없음).
