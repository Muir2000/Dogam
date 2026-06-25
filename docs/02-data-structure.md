# 데이터 구조

## DB 스키마 (`INITIAL_DB`)

```js
{
  ips:       IP[],
  series:    Series[],
  items:     Item[],
  albums:    Album[],
  albumRefs: AlbumRef[],
}
```

모든 상태는 `app.jsx` 의 `useReducer`가 관리하며, `reducer` 함수가 순수 함수로 로컬 DB를 업데이트한다. 그리고 `enhancedDispatch`가 각 액션을 백엔드 API로 **동기화**해 영속 저장한다(아래 "데이터 영속성" 참조).

---

## 엔티티 타입

### IP

```ts
{
  id:         string,           // "ip-1" 형식
  name:       string,
  color:      string,           // hex — IP 테마 컬러
  icon:       string,           // 이모지 또는 짧은 문자
  banner:     string | null,    // 배너 이미지 (data URL or URL)
  bannerPosition: "left" | "center" | "right",
  rarities:   RarityDef[],     // IP별 레어도 풀 (최신 형식)
                                 // 구 형식: string[] 도 지원
}
```

### RarityDef (IP.rarities 원소)

```ts
{
  name:      string,            // 레어도 이름 (예: "SR", "UR")
  color:     string | null,     // hex 또는 null (기본값 사용)
  icon:      string | null,     // 이모지/기호
  weight:    number,            // 가중치 (기본 1) — 수집률 계산에 사용
  frame:     "none" | "simple" | "ornate" | "legendary",
  effects:   string[],          // 다중 효과 (신규) — "holo", "sparkle" 등
  effect:    string,            // 레거시 단일 효과 (구 형식)
  customCSS: string | null,     // 커스텀 CSS 선언 (예: "background: red;")
}
```

### Series

```ts
{
  id:            string,        // "ser-1" 형식
  ipId:          string,        // → IP.id
  name:          string,
  description:   string,
  thumbnail:     string | null, // 시리즈 대표 이미지
  banner:        string | null, // 상세 헤더 배너 이미지
  bannerPosition: "left" | "center" | "right",
  numberPattern: {
    prefix: string,
    suffix: string,
    digits: number,             // 0 = 패드 없음
  } | null,
  total:         number,        // 총 아이템 수 (현재 미사용, items.length 기준)
  tags:          string[],
}
```

### Item

```ts
{
  id:        string,            // "item-1" 형식
  ipId:      string,            // → IP.id
  seriesId:  string,            // → Series.id
  name:      string,
  character: string,            // 캐릭터/인물 이름
  rarity:    string,            // IP.rarities의 이름과 일치
  type:      "카드" | "피규어" | "굿즈" | "사진" | "기타",
  sequence:  number | null,     // 시리즈 내 번호
  tags:      string[],
  image:     string | null,     // data URL or URL
  price:     string | null,     // 문자열 가격
  notes:     string | null,
  owned:     boolean,
  quantity:  number,            // 보유 수량 (기본 1)
}
```

### Album

```ts
{
  id:          string,
  name:        string,
  description: string,
  cover:       string | null,   // 커버 이미지
  banner:      string | null,
  bannerPosition: "left" | "center" | "right",
  color:       string,          // 액센트 컬러
  tags:        string[],
}
```

### AlbumRef

```ts
{
  id:      string,              // "ar-{timestamp}-{itemId}"
  albumId: string,              // → Album.id
  itemId:  string,              // → Item.id
}
```

---

## Reducer 액션 목록

| 타입 | 설명 |
|------|------|
| `ADD_IP` | IP 추가 |
| `UPD_IP` | IP 수정 |
| `DEL_IP` | IP + 하위 시리즈/아이템 일괄 삭제 |
| `UPD_IP_PROPAGATE` | IP 수정 + 레어도 이름 변경 일괄 반영 |
| `ADD_SERIES` | 시리즈 추가 |
| `UPD_SERIES` | 시리즈 수정 |
| `DEL_SERIES` | 시리즈 + 하위 아이템 삭제 |
| `ADD_ITEM` | 아이템 추가 |
| `ADD_ITEMS` | 아이템 대량 추가 (서버 저장 결과 병합) |
| `UPD_ITEM` | 아이템 수정 |
| `DEL_ITEM` | 아이템 삭제 |
| `TOGGLE_OWNED` | 보유 상태 토글 (quantity 1로 초기화 또는 0) |
| `ADD_ALBUM` | 앨범 추가 |
| `UPD_ALBUM` | 앨범 수정 |
| `DEL_ALBUM` | 앨범 삭제 (albumRefs도 삭제) |
| `ADD_ALBUM_REFS` | 앨범에 아이템 담기 (복수) |
| `ADD_REFS_SYNCED` | 앨범참조 서버 반영(임시 id→실제 id 치환) |
| `DEL_ALBUM_REF` | 앨범에서 아이템 제거 |
| `INIT` | 전체 DB 교체 (JSON 불러오기) |

---

## UPD_IP_PROPAGATE 상세

레어도 이름 변경 시 해당 IP의 모든 아이템에 자동으로 새 이름을 적용한다.

```js
payload: {
  ip:      IP,           // 수정된 IP 객체
  renames: {             // { 구이름: 새이름, ... }
    "SR": "슈퍼레어",
    "UR": "울트라레어",
  },
}
```

---

## 데이터 영속성

> ⚠️ **갱신됨**: 이 문서의 스키마(문자열 ID `"ip-1"`, 일부 필드)는 프론트엔드 메모리 모델 기준이다. 실제 영속 저장소는 백엔드 SQLite이며, **정수 PK + prefix 매핑·`snake_case`·추가 필드 다수**가 존재한다. 실제 DB 스키마는 [10-backend.md](10-backend.md) 참조.

현재 데이터는 **백엔드 SQLite**에 영속 저장된다(로그인 사용자별 스코프).

- 앱 로드 시 `GET /api/db`로 전체 스냅샷을 받아 프론트 `db` 상태로 사용한다.
- **`enhancedDispatch`(app.jsx)가 영속성 레이어**다(액션→API 매핑):
  - 생성(`ADD_*`): 해당 `POST` 를 `await` → 서버가 돌려준 객체(실제 id)로 로컬 dispatch.
  - 수정/삭제/토글(`UPD_/DEL_/TOGGLE_OWNED`): 낙관적 로컬 반영 후 백그라운드 동기화,
    실패 시 `GET /api/db` 재동기화.
  - `ADD_ITEMS`(대량 추가 결과)·`ADD_REFS_SYNCED`(앨범참조 서버 반영)는 로컬 병합 전용.
- **클라이언트 전용 필드 보존**: 백엔드 `extra` JSON 컬럼이 thumbnail/banner/numberPattern/
  sequence 등을 손실 없이 저장·복원한다([10-backend.md](10-backend.md)).
- **대량 추가**: `POST /api/items/bulk`(빠른 입력·링크 가져오기) → `ADD_ITEMS` 로 병합.
- 비로그인 시에는 `data.jsx`의 샘플 데이터가 폴백으로 사용된다.
- JSON 내보내기/불러오기(설정 탭)는 클라이언트 측 백업 수단으로 유지된다.

> ⚠️ **범위**: 마스터/앨범 탭 엔티티(IP·시리즈·아이템·앨범·앨범참조)는 영속화 완료.
> **슬리브 DB 탭**(sleeves/kits/card-standards)은 아직 로컬 상태만 — 후속 영속화 대상.

---

## 관련 신규 엔티티 — 세트(Set)

시리즈 템플릿/공유 단위인 **세트(`SetDef`/`SetEntry`)** 는 위 엔티티와 별개의 신규 모델이다.
세트는 한 팩의 메타 + 구성 아이템 전체를 캡슐화해 ① 시리즈로 복제, ② 파일 공유,
③ 이름 자동완성에 쓰인다. 데이터 모델·DB 스키마·reducer 액션(`INIT_SETS`/`ADD_SET`/
`UPD_SET`/`DEL_SET`)·적용 흐름은 → [12-sets.md](12-sets.md) 참조.
