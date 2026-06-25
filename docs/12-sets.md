# 세트 (Set) — 시리즈 템플릿 / 공유 데이터

> **상태**: 설계 명세 (Spec) — 2026-06-05 작성. 아직 구현 전.
> 변경·진행 이력은 [CHANGELOG.md](CHANGELOG.md) 참조.

이 문서는 "미리 준비된 시리즈 데이터를 시리즈로 복제·공유·자동완성에 활용"하기 위한
**세트(Set)** 기능의 데이터 모델·API·UI·흐름을 정의한다. 기존 코드 패턴(`card_standards`의
내장+사용자 구분, `bulkadd.jsx`의 빠른 입력/대량 추가, `extra` JSON 컬럼)을 최대한 재사용한다.

---

## 1. 명칭과 역할 (요구사항 #4)

### 결정: **세트(Set)**

| 맥락 | 표기 |
|------|------|
| UI 한글 (개별 단위) | **세트** |
| UI 한글 (한 세트의 카드 전체 목록) | **세트리스트** |
| UI 한글 (세트 모음/관리 화면) | **세트 라이브러리** |
| DB 테이블 | `sets`, `set_entries` |
| API 경로 | `/api/sets` |
| 프론트 엔티티 타입 | `SetDef`, `SetEntry` |
| 프론트 컴포넌트 | `SetLibraryModal`, `SetPickerModal`, `SetEditModal` |
| ID prefix | `set-{id}`, `se-{id}` |

### 역할 분석 (왜 "세트"인가)

도감 앱 전체는 **"내가 보유한 것"**(개인 컬렉션)을 다룬다. 세트는 그와 대비되는
**"공식적으로 존재하는 것의 표준·완결 참조 목록"** 이다. 한 팩/탄(예: 유희왕 한 팩)의
메타정보 + 구성 아이템 전체(이름·레어도·카드코드·번호)를 캡슐화한 **재사용 단위**이며,
다음 3가지 역할을 한다.

1. **시리즈로 복제(인스턴스화)** — 세트를 골라 내 컬렉션에 시리즈 + 아이템 일괄 생성. (요구사항 1·2)
2. **공유 단위** — 파일로 내보내기/가져오기, 추후 공개 레지스트리. (요구사항 3)
3. **자동완성 소스** — 아이템 추가 시 이름 입력으로 레어도·번호·코드 등을 자동 채움. (요구사항 5)

### 명칭 후보 비교 (기각 사유)

| 후보 | 사유 |
|------|------|
| 프리셋(Preset) | ❌ **레어도 프리셋**(rarity.jsx)에 이미 사용 — 충돌 |
| 마스터(Master) | ❌ **마스터 역할**(관리자)·**마스터 탭**에 이미 사용 — 충돌 |
| 템플릿/원판 | △ '복제 원본' 어감은 맞으나 마스터와 의미 혼동 소지 |
| 카탈로그 | △ 정확하나 도메인 표준 용어보다 일반적 |
| **세트(Set)** | ✅ **채택** — TCG 표준 용어("한 세트/탄"), 포카·피규어에도 "세트" 통용, 충돌 없음 |

> **코딩 주의**: JS 내장 객체 `Set`과의 충돌을 피하기 위해, 엔티티 타입은 기존
> `RarityDef` 관례를 따라 **`SetDef` / `SetEntry`** 로 명명한다. 지역 변수로 `Set`(대문자)
> 단독 사용 금지. 컬렉션 배열은 `db.sets`(속성 접근이므로 안전).

---

## 2. 데이터 모델

### SetDef (세트 정의 — 한 팩/탄)

```ts
{
  id:          string,          // "set-1"
  key:         string,          // 안정 식별자 (예: "ygo-25th-anniv") — 내보내기/중복판별 키
  ipName:      string,          // 소속 IP 명칭(텍스트) — 적용 시 IP 매칭/생성에 사용
  ipHint:      string | null,   // IP 매칭 힌트(색/아이콘 등 메타, 선택)
  name:        string,          // 세트 이름 (예: "퀀텀 큐브")
  code:        string | null,   // 세트 코드 (예: "QCCU")
  description: string,
  category:    string,          // "카드" | "포카" | "피규어" | "굿즈" | "기타"
  cover:       string | null,   // 대표 이미지(URL 참조)
  banner:      string | null,
  bannerPosition: "left" | "center" | "right",
  tags:        string[],
  rarities:    RarityDef[],     // 세트가 정의하는 레어도 풀 (02-data-structure.md의 RarityDef)
  numberPattern: {              // 시리즈 numberPattern과 동일 형태
    prefix: string, suffix: string, digits: number,
  } | null,
  // ── 공유/버전 메타 ──
  isBuiltin:   boolean,         // 내장(공유) 세트 여부 — 수정/삭제 불가
  version:     number,          // 세트 버전 (카드 추가·오정정 시 +1)
  author:      string | null,   // 작성자/출처 표기
  sourceUrl:   string | null,   // 원본 출처 링크(크롤링 출처 등)
  createdAt:   string,          // ISO
  updatedAt:   string,          // ISO
  entryCount:  number,          // set_entries 개수(응답 시 계산)
}
```

### SetEntry (세트 항목 — 한 장의 카드/아이템)

```ts
{
  id:        string,            // "se-1"
  setId:     string,            // → SetDef.id
  name:      string,            // 카드/아이템 이름 (자동완성 키)
  character: string,            // 캐릭터/인물
  rarity:    string,            // SetDef.rarities 의 이름과 일치
  type:      "카드" | "피규어" | "굿즈" | "사진" | "기타",
  code:      string | null,     // 카드코드 (예: "QCCU-KR001")
  sequence:  number | null,     // 세트 내 번호
  image:     string | null,     // 참조 이미지 URL (원격)
  price:     string | null,     // 정가/참고가(선택)
  notes:     string | null,
  sortOrder: number,            // 표시 순서
}
```

> **Item과의 차이**: `SetEntry`는 "존재하는 카드의 사양"만 담는다. `owned`/`quantity`/
> `condition` 같은 **보유 상태 필드는 없다** — 그건 적용 시 생성되는 개인 `Item`의 몫이다.

### DB 스키마 (`migrate.ts`에 추가)

`card_standards` 패턴을 그대로 따른다: `user_id IS NULL`=내장/공유, `user_id=?`=개인,
`is_builtin` 플래그로 수정·삭제 잠금.

```sql
CREATE TABLE IF NOT EXISTS sets (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- NULL = 내장(공유)
  set_key      TEXT NOT NULL,
  ip_name      TEXT NOT NULL DEFAULT '',
  name         TEXT NOT NULL DEFAULT '',
  code         TEXT,
  description  TEXT DEFAULT '',
  category     TEXT DEFAULT '카드',
  cover        TEXT,
  banner       TEXT,
  banner_position TEXT DEFAULT 'center',
  tags         TEXT DEFAULT '[]',        -- JSON
  rarities     TEXT DEFAULT '[]',        -- JSON (RarityDef[])
  number_pattern TEXT,                   -- JSON | NULL
  is_builtin   INTEGER NOT NULL DEFAULT 0,
  version      INTEGER NOT NULL DEFAULT 1,
  author       TEXT,
  source_url   TEXT,
  extra        TEXT,                      -- 미래 확장 (extra.ts 재사용)
  created_at   TEXT DEFAULT (datetime('now')),
  updated_at   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS set_entries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  set_id      INTEGER NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
  name        TEXT NOT NULL DEFAULT '',
  character   TEXT DEFAULT '',
  rarity      TEXT DEFAULT '',
  type        TEXT DEFAULT '카드',
  code        TEXT,
  sequence    INTEGER,
  image       TEXT,
  price       TEXT,
  notes       TEXT,
  sort_order  INTEGER DEFAULT 0,
  extra       TEXT
);

CREATE INDEX IF NOT EXISTS idx_set_entries_set ON set_entries(set_id);
CREATE INDEX IF NOT EXISTS idx_sets_user ON sets(user_id);
```

> ⚠️ **스키마 주의 1 — `set_key`에 전역 UNIQUE 인덱스를 만들지 말 것.**
> `card_standards`는 `CREATE UNIQUE INDEX idx_card_std_key ON card_standards(std_key)`로
> **전역 유일**을 건다(migrate.ts:199). 세트에 이를 복제하면 **공유가 깨진다** — 같은 공유
> 세트 파일(`set_key="ygo-quantum-cube"`)을 두 사용자가 가져오거나 내장 세트와 개인 세트가
> 같은 키를 가질 때 충돌한다. 세트의 `set_key`는 **식별이 아니라 매칭·버전판별용**이며,
> 동일성은 정수 `id`로 판단한다. 유일성이 필요하면 전역이 아니라 **사용자별**로 둔다.
>
> ⚠️ **스키마 주의 2 — SQLite NULL 유일성 함정.** `UNIQUE(user_id, set_key)`를 쓰더라도
> SQLite는 `NULL`을 서로 다른 값으로 취급하므로 **내장 세트(`user_id IS NULL`)는 중복 차단이
> 안 된다**. 따라서 내장 세트 시드는 유니크 제약에 의존하지 말고 §6.9의 `WHERE NOT EXISTS`
> 가드로 멱등성을 보장한다.
>
> ⚠️ **스키마 주의 3 — `set_entries`에는 `user_id`가 없다.** 소유권은 부모 `sets.user_id`로만
> 판단한다. 따라서 엔트리 CRUD 라우트는 반드시 **부모 세트 소유권을 먼저 검증**해야 한다
> (기존 "POST 시 부모 리소스 소유권 검증" 패턴 — items/series/album-refs와 동일, 10-backend.md §보안).

ID 매핑(10-backend.md 규약 확장): `set-{id}`, `se-{id}`. 요청 시 `dbId()`로 prefix 제거.

---

## 3. 시리즈로 적용 (인스턴스화) — 요구사항 1·2

세트를 골라 **개인 컬렉션의 시리즈 + 아이템**으로 복제한다. 새 백엔드 로직 없이
**기존 엔드포인트 재사용**으로 구현 가능하다.

### 흐름

```
[세트 라이브러리] → 세트 선택 → [적용 마법사 모달]
  1) 대상 IP 선택/생성
     - SetDef.ipName 으로 기존 IP 매칭, 없으면 "새 IP 생성" 옵션
  2) 레어도 매핑 (bulkadd.jsx의 ImportTab 레어도 매핑 UI 재사용)
     - SetDef.rarities 이름 ↔ 대상 IP.rarities 이름 매핑
     - 미일치 레어도는 IP에 추가 제안
  3) 중복 정책 선택 (이미 같은 세트를 적용한 적이 있으면)
     - 건너뛰기 / 신규 카드만 추가(diff) / 전체 새 시리즈로
  4) 미리보기(엔트리 목록·개수) 후 확정
        ↓
  POST /api/series        ← SetDef 메타로 시리즈 1건 생성 (이름·썸네일·배너·numberPattern·tags)
  POST /api/items/bulk    ← set_entries → items[] 매핑하여 일괄 INSERT (최대 500, 기존 트랜잭션)
        ↓
  dispatch ADD_SERIES, ADD_ITEMS  ← 로컬 병합 (기존 액션 재사용)
```

### SetEntry → Item 매핑

```js
items = entries.map(e => ({
  ipId, seriesId,                 // 1·2단계에서 확정
  name: e.name,
  character: e.character,
  rarity: rarityMap[e.rarity] || e.rarity,   // 2단계 매핑 적용
  type: e.type || "카드",
  sequence: e.sequence,
  number: e.sequence || 0,
  source: e.code || "",           // 카드코드는 source/notes로 보존
  memo: e.code ? `코드: ${e.code}` : "",
  image: e.image || "",           // ※ 이미지 정책은 §6.4 참조
  tags: [],
  owned: false, quantity: 0,      // 적용 직후엔 미보유 — 사용자가 체크
}))
```

> **재사용 검증**: `POST /api/items/bulk`는 이미 `{ipId, seriesId, items[]}`를 받아
> 부모 소유권 1회 검증 + 트랜잭션 일괄 INSERT한다(10-backend.md §대량 추가).
> `bulkadd.jsx`의 `commit()`이 같은 형태를 쓰므로 **그대로 활용** 가능.

---

## 4. 내보내기 / 가져오기 — 요구사항 3

### 4.1 포맷 (`.dogamset.json`)

자가 기술적·검증 가능·스키마 버전을 가진 단일 JSON.

```json
{
  "format": "dogam-set",
  "schemaVersion": 1,
  "exportedAt": "2026-06-05T00:00:00Z",
  "set": {
    "key": "ygo-quantum-cube",
    "ipName": "유희왕",
    "name": "퀀텀 큐브",
    "code": "QCCU",
    "category": "카드",
    "version": 3,
    "author": "닉네임",
    "sourceUrl": "https://...",
    "rarities": [ /* RarityDef[] */ ],
    "numberPattern": { "prefix": "QCCU-KR", "suffix": "", "digits": 3 },
    "tags": ["유희왕", "부스터팩"]
  },
  "entries": [
    { "name": "...", "character": "...", "rarity": "SR", "code": "QCCU-KR001",
      "sequence": 1, "type": "카드", "image": "https://..." }
  ],
  "checksum": "sha256:..."   // set+entries 정규화 직렬화의 해시 (무결성 검증)
}
```

### 4.2 동작

| 기능 | 위치 | 구현 |
|------|------|------|
| 단일 세트 내보내기 | 세트 라이브러리 카드 메뉴 | 클라 측 JSON 생성·다운로드 (또는 `GET /api/sets/:id/export`) |
| 세트 가져오기 | 세트 라이브러리 / 설정 탭 | 파일 선택 → 검증 → `POST /api/sets/import` |
| 전체 백업 | 설정 탭(기존 JSON 내보내기) | **자동 포함** — 아래 검증 참조 |

> ✅ **검증됨**: 설정 탭 백업은 `Blob([JSON.stringify(db, null, 2)])`로 **`db` 전체**를
> 내보내며(app.jsx:1080), 불러오기는 `INIT` 액션이 `db`를 통째로 교체한다(app.jsx:54).
> 따라서 `db.sets`를 상태에 추가하기만 하면 **전체 백업/복원에 세트가 자동 포함**된다(추가 작업 없음).
> 단 `INIT` 복원은 **세트도 통째로 덮어쓰므로**, "세트만 병합"이 필요하면 단일 세트
> 가져오기(`.dogamset.json`)를 쓴다. 두 경로의 역할이 다름에 유의.

### 4.3 가져오기 검증 (서버)

1. `format === "dogam-set"` && `schemaVersion <= 현재` 확인.
2. `checksum` 재계산·대조(있을 경우). 불일치 시 경고 후 사용자 확인.
3. 필수 필드(`set.name`, `entries[].name`) 검증, 엔트리 수 상한(예: 1000) 확인.
4. 같은 `set_key`가 이미 있으면: **버전 비교** → 새로 생성 / 덮어쓰기 / 새 키로 복제 선택.
5. 이미지 URL은 그대로 참조 저장(원격), 적용 시 승격(§6.4).

---

## 5. 이름 자동완성 (빠른 입력) — 요구사항 5

아이템 추가 시 **이름 입력 → 세트 데이터에서 사양 자동 채움**.

### 적용 지점

- `ItemEditModal`(modals.jsx) — 단건 추가/편집 시 이름 인풋에 자동완성 드롭다운.
- `bulkadd.jsx` `QuickTab` — 빠른 입력 이름 인풋에 자동완성 + 선택 시 레어도/번호 자동 세팅.

### 인덱스 소스 (우선순위)

1. **현재 시리즈에 연결된 세트**(적용 시 기록한 `appliedSetId`)의 엔트리 — 가장 정확.
2. 같은 IP에 적용된 세트들의 엔트리.
3. 전체 세트 라이브러리(내장+개인) — 폴백, IP/카테고리로 약하게 필터.

### 매칭 전략

```
입력 "퀀" →
  1) 코드 정확 일치 (대문자/하이픈 정규화)   ← "QCCU-KR001" 직접 입력 케이스
  2) 이름 접두 일치 (startsWith, 한글/영문)
  3) 이름 부분 일치 (includes)
  → 상위 N개 드롭다운 (세트명·레어도·코드 배지 표시)
```

선택 시 채워지는 필드: `name, character, rarity, type, sequence, code(→source), image`.
사용자는 채워진 값을 자유롭게 수정 가능(자동완성은 제안일 뿐 강제 아님).

> **재사용 검증**: 자동완성 인덱스는 `GET /api/db` 스냅샷에 `sets`/`setEntries`를 포함시키면
> 프론트 메모리에서 즉시 검색 가능(별도 API 왕복 불필요). 라이브러리가 커지면
> `GET /api/sets/search?q=&ip=` 디바운스 검색으로 전환.

---

## 6. 추가 개선 사항 (요구사항 #6+) — 검증 후 채택

기존 코드·아키텍처와의 정합성을 검증해 채택한 항목들.

### 6.1 세트 버전 & 업데이트 감지 ✅
- `SetDef.version`. 시리즈 적용 시 `series.extra.appliedSet = {setId, version}` 기록.
- 세트가 새 버전이면 해당 시리즈에 "업데이트 있음" 배지 → **재적용(diff)**로 신규 카드만 추가.
- 검증: `series.extra`는 백엔드 `extra` JSON 컬럼에 손실 없이 저장됨(10-backend.md).

### 6.2 재적용 Diff (신규 카드만 병합) ✅
- 이미 적용된 시리즈에 세트를 다시 적용할 때, `code`(없으면 `name+sequence`) 기준으로
  기존 아이템과 비교 → **없는 엔트리만** `items/bulk`로 추가. 보유 상태 보존.

### 6.3 출처/작성자 & 신뢰 표기 ✅
- `author`, `sourceUrl`. 공유 파일·라이브러리 카드에 출처 표시(잘못된 데이터 추적·신뢰).

### 6.4 이미지 참조 정책 ✅ (검증 필요사항 해소)
- `SetEntry.image`는 **원격 URL 참조**만 저장(세트 파일을 가볍게·공유 쉽게).
- 적용 시 옵션: (a) URL 그대로 사용(빠름) / (b) **서버로 가져와 업로드 승격**
  (`POST /api/uploads` + 원격 fetch — SSRF 가드 `lib/crawl/ssrf.ts` 재사용).
- 외부 URL 만료 리스크를 (b)가 해소. 기본은 (a), 대량 시 (b) 권장.

### 6.5 링크 가져오기로 세트 생성 ✅
- `POST /api/import/preview`(tcgshop 크롤링) 결과로 세트를 채우는 두 진입점:
  - **대량 추가 모달**(`BulkAddModal` `ImportTab`): `📚 세트로 저장` — 크롤링 결과를 즉시 세트로 영구 저장.
  - **세트 편집기**(`SetEditModal`, 1.7.0): 항목 패널 `🔗 링크 가져오기` — URL 입력 시 **엔트리·레어도 풀·이름·`sourceUrl`을 자동 채움**(저장 전 수정 가능). "새 세트를 만드는 자리에서 바로 링크로 구성"을 지원.
- 즉, "링크 → 세트 라이브러리에 영구 저장 → 여러 번 재사용". 중복(코드 또는 이름+번호)은 자동 제외, 인식 레어도는 세트 레어도 풀에 합집합 병합.

### 6.6 검색·카테고리·태그 ✅
- 세트 라이브러리에 카테고리(카드/포카/피규어…) 탭 + 태그/IP/이름 검색.

### 6.7 권한 정책 ✅ (card-standards 정책 재사용)
- 내장 세트(`is_builtin`/`user_id IS NULL`): **수정·삭제 불가**, 적용·복제는 누구나.
- "내장 세트 복제 후 편집"(fork) 지원 → 개인 세트로 커스터마이즈.

### 6.8 커뮤니티 공유 로드맵 🔭 (후속)
- 1단계(현재 설계): 파일 내보내기/가져오기.
- 2단계: 마스터가 사용자 제출 세트를 검수 후 **내장 세트로 승격**(seed 확장).
- 3단계: 공개 세트 레지스트리(검색·평점·신고). 별도 기획 필요.

### 6.9 내장 세트 시드 ✅
- `backend/src/db/seed.ts`에 `BUILTIN_STANDARDS`처럼 `BUILTIN_SETS` 추가
  (예: 유희왕 한 팩 샘플 — `data.jsx`의 유희왕 레어도 풀 N/R/SR/UR/SE 재사용 가능).
- **멱등성 주의**: `card_standards`는 전역 UNIQUE 인덱스 덕에 `INSERT OR IGNORE`로 멱등하지만,
  세트는 전역 UNIQUE를 두지 않으므로(§2 주의 1·2) **`INSERT OR IGNORE`가 멱등하지 않다**.
  내장 세트는 다음처럼 명시적 존재 검사로 시드한다:
  ```sql
  INSERT INTO sets (user_id, set_key, ...)
  SELECT NULL, ?, ...
  WHERE NOT EXISTS (SELECT 1 FROM sets WHERE user_id IS NULL AND set_key = ?);
  ```
  엔트리도 동일 세트 재시드 시 중복되지 않도록 세트 신규 생성 시에만 삽입한다.

---

## 7. API 엔드포인트 요약 (신규)

모두 `requireAuth`. 내장 세트는 `user_id IS NULL OR user_id=?`로 함께 조회, 수정/삭제는 잠금.

| 메서드·경로 | 설명 |
|-------------|------|
| `GET /api/sets` | 세트 목록(내장+개인). `?category=&ip=&q=` 필터 |
| `GET /api/sets/:id` | 세트 1건 + 엔트리 전체 |
| `POST /api/sets` | 세트 생성(개인) |
| `PUT /api/sets/:id` | 세트 수정(개인만; 내장 403) |
| `DELETE /api/sets/:id` | 세트 삭제(개인만; 내장 403, 엔트리 cascade) |
| `POST /api/sets/:id/entries` | 엔트리 일괄 추가/교체 |
| `PUT/DELETE /api/sets/:id/entries/:eid` | 엔트리 수정/삭제 |
| `POST /api/sets/:id/apply` | (선택) 서버측 원자 적용 — 시리즈+아이템 일괄 생성 |
| `POST /api/sets/import` | 세트 파일 가져오기(검증·버전 처리) |
| `GET /api/sets/:id/export` | 세트 내보내기 JSON |
| `GET /api/db` 확장 | 스냅샷에 `sets`(메타) 포함 — 자동완성/라이브러리용 |

> `/apply`는 선택. 클라에서 `POST /series` + `POST /items/bulk` 2콜로도 충족되며,
> **원자성/롤백**이 필요하면 서버측 `/apply`(단일 트랜잭션)를 권장.
>
> ⚠️ **2콜 비원자성 리스크**: `POST /series` 성공 후 `POST /items/bulk` 실패하면 **빈 시리즈가
> 남는다**. 차선책: 실패 시 방금 만든 시리즈 롤백 삭제(`DELETE /series/:id`) 또는 사용자에게
> "아이템 추가 재시도" 안내. 대량(수백 장) 세트는 서버측 `/apply` 단일 트랜잭션을 권장.
> 모든 엔트리/세트 라우트는 **부모 소유권 검증 필수**(§2 주의 3).

---

## 8. 프론트엔드 구성 (신규/수정)

| 파일 | 작업 |
|------|------|
| `frontend/sets.jsx` (신규) | `SetLibraryModal`, `SetPickerModal`, `SetEditModal`, `ApplySetWizard` |
| `Dogam.html` | `sets.jsx` 스크립트 로드(modals 다음, app 이전) |
| `app.jsx` | reducer 액션 `INIT_SETS/ADD_SET/UPD_SET/DEL_SET`, `enhancedDispatch` API 매핑, `GET /api/db`에서 `db.sets` 수신 |
| `bulkadd.jsx` | QuickTab 이름 인풋에 자동완성 결합 |
| `modals.jsx` | `ItemEditModal` 이름 인풋 자동완성, `SeriesModal`에 "세트에서 가져오기" 진입점 |
| `screens.jsx` | IpDetailView/SeriesDetailView에 "세트 적용/업데이트" 진입점, 업데이트 배지 |
| `settings`(tweaks/설정 탭) | 세트 가져오기/내보내기·전체 백업 포함 |

> 모든 신규 컴포넌트는 `Object.assign(window, {...})`로 전역 노출(01-overview.md 규약).

---

## 9. 구현 단계 (Phased)

1. **P1 — 데이터 토대** ✅ (2026-06-05 완료): DB 스키마(`sets`/`set_entries`) + `/api/sets` CRUD +
   `GET /api/db` 확장 + reducer/`enhancedDispatch` 연동. (백엔드 + 상태)
2. **P2 — 라이브러리 UI** ✅ (2026-06-05 완료): `SetLibraryModal`(목록·검색·카테고리) +
   `SetEditModal`(개인 세트 편집·내장 읽기전용). 진입점: IpDetailView "📚 세트".
3. **P3 — 적용** ✅ (2026-06-05): `ApplySetWizard`(IP 선택/생성·레어도 매핑) → `POST /series` +
   `POST /items/bulk` + 전체 재동기화, 실패 시 롤백(클라 2콜+롤백, O5).
4. **P4 — 공유** ✅ (2026-06-05): `.dogamset.json` 내보내기(SetEditModal)/가져오기(SetLibraryModal,
   검증→ADD_SET). 신규 백엔드 불필요.
5. **P5 — 자동완성** ✅ (2026-06-05): `setEntryIndex` + ItemEditModal·QuickTab datalist 자동완성.
6. **P6 — 개선** ✅ 부분 (2026-06-05): 버전 감지(SeriesDetailView 배지)·재적용 diff(신규만)·
   링크→세트 저장(ImportTab)·내장 세트 시드(P1). ⏸ 이미지 승격은 SSRF 백엔드 필요로 후속.

> **P1+P2 구현 결정 반영**: ① 엔트리는 별도 배열이 아니라 **세트 객체에 `entries[]` 중첩**으로
> 보관/전달(export·백업·cascade 단순화). ② IP 연결은 `ip_name` **텍스트**(ip_id FK 아님 — 공유 안전).
> ③ 세트 식별자 prefix는 `set-`/`se-`. 상세는 [CHANGELOG.md](CHANGELOG.md) 2026-06-05 참조.

각 단계 완료 시 [CHANGELOG.md](CHANGELOG.md)에 날짜·변경 항목 기록.

---

## 10. 미해결 / 결정 필요 항목

| # | 항목 | 내용 | 우선순위 |
|---|------|------|:---:|
| O1 | IP 매칭 키 | `ipName` 텍스트 매칭 vs. 표준 IP 키 도입(동명이IP·번역명 문제) | 중 |
| O2 | 레어도 자동 매핑 정확도 | `bulkadd`의 `autoMap`(부분 포함) 재사용 시 오매핑 가능 — 수동 확정 UI 필수 | 중 |
| O3 | 자동완성 성능 | 라이브러리 규모 증가 시 메모리 검색 한계 → 서버 검색 API 전환 시점 | 하 |
| O4 | 공유 신뢰 | 2/3단계(검수·레지스트리)는 별도 기획 문서 필요 | 하 |
| O5 | 적용 원자성 | 2콜(POST series+bulk) 비원자성 → 서버 `/apply` 채택 여부 결정 | 중 |
| O6 | 이미지 승격 기본값 | URL 참조(기본) vs. 업로드 승격(기본) — 저장공간·만료 트레이드오프 | 하 |

---

## 11. 코드 대조 검증 결과 (2026-06-05)

명세 작성 후 실제 코드와 대조해 "기존 패턴 재사용" 전제를 검증한 결과. (감사 기록)

### ✅ 검증되어 그대로 사용 가능

| 전제 | 근거 |
|------|------|
| 내장+사용자 구분(`user_id IS NULL` / `is_builtin`) | `card_standards`(migrate.ts:184, card-standards.ts) — 패턴 확립 |
| 내장 수정·삭제 잠금(403) | card-standards.ts:37,54 — 그대로 차용 |
| 대량 적용(`POST /items/bulk`) | items 라우트 + bulkadd.jsx `commit()` — `{ipId,seriesId,items[]}` 동일 |
| 클라 전용 필드 보존(`extra`) | migrate.ts:255 (ips/series/items/albums) + db-snapshot `parseExtra` |
| `series.extra.appliedSet` 저장(버전 추적) | series에 `extra` 컬럼 존재 — 손실 없이 저장 |
| **전체 백업/복원에 세트 자동 포함** | export=`JSON.stringify(db)`(app.jsx:1080), 복원=`INIT` 전체 교체(app.jsx:54) |
| 명칭 충돌 없음 | `db.sets` 키·`SetDef`/`SetEntry` 미사용. UI "세트"는 샘플 일반명사뿐(data.jsx:252) |
| SSRF 가드 재사용(이미지 승격) | `lib/crawl/ssrf.ts`(10-backend.md) |

### ⚠️ 발견된 차이/함정 → 명세에 교정 반영

| # | 발견 | 반영 위치 |
|---|------|-----------|
| F1 | `card_standards`는 `set_key`에 해당하는 **전역 UNIQUE 인덱스**(migrate.ts:199) — 복제 시 공유 깨짐 | §2 주의 1 |
| F2 | SQLite는 `UNIQUE(user_id,key)`에서 `user_id IS NULL` 중복을 막지 못함 | §2 주의 2, §6.9 |
| F3 | `set_entries`엔 `user_id` 없음 → 부모 세트 소유권 검증 필수 | §2 주의 3, §7 |
| F4 | 내장 세트 시드는 `INSERT OR IGNORE`로 멱등하지 않음 → `WHERE NOT EXISTS` 가드 필요 | §6.9 |
| F5 | 2콜 적용 비원자성(빈 시리즈 잔존 위험) | §7, §10 O5 |
| F6 | `series.number_pattern` 컬럼은 존재하나 db-snapshot이 읽지 않음 — `numberPattern`은 `extra`로 전달됨 | 아래 메모 |

> **F6 메모**: 시리즈의 `numberPattern`은 전용 컬럼(`number_pattern`)이 아니라 `extra` JSON으로
> 프론트에 전달된다(db-snapshot.ts는 number_pattern을 매핑하지 않음). 세트 적용 시 `numberPattern`을
> `POST /series` 바디에 넣으면 series 라우트의 `buildExtra`가 `extra`에 담아 보존한다 — 구현자가
> "왜 number_pattern 컬럼이 안 채워지지"로 혼동하지 않도록 주의.

### 결론
핵심 전제(내장 구분·대량 적용·extra 보존·전체 백업·명칭)는 모두 **검증 통과**. 발견된 함정
(F1~F6)은 전부 명세에 교정 반영됨. **추가 신규 백엔드 표면은 `sets`/`set_entries` 두 테이블과
`/api/sets` 라우트군으로 최소화**되며, 적용·백업·자동완성은 기존 인프라를 재사용한다.

---

## 참조

- [01-overview.md](01-overview.md) — 전역 노출·로드 순서 규약
- [02-data-structure.md](02-data-structure.md) — IP/Series/Item/RarityDef, reducer 액션
- [10-backend.md](10-backend.md) — DB·`extra` 컬럼·`items/bulk`·`import/preview`·ID 매핑·권한
- [CHANGELOG.md](CHANGELOG.md) — 변경·진행 이력
