# 세트(Set) 기능 — 진행 현황 종합 (Status)

> **이 문서**는 세트 기능의 "한눈에 보는 종합 현황"이다.
> · 설계/데이터 모델 상세 → [12-sets.md](12-sets.md)
> · 날짜별 세부 변경 로그 → [CHANGELOG.md](CHANGELOG.md)
> 최종 갱신: **2026-06-05** · 상태: **P1~P6 구현 완료**(이미지 승격 등 일부 후속 보류)

---

## 1. 무엇을 만들었나 (개요)

"미리 준비된 시리즈 데이터(예: 유희왕 한 팩의 전체 카드 목록)"를 **세트(Set)** 라는
재사용 단위로 만들어 다음 3가지로 쓰는 기능을 구현했다.

1. **시리즈로 복제(적용)** — 세트를 골라 내 컬렉션에 시리즈 + 아이템을 한 번에 생성.
2. **공유** — 세트를 `.dogamset.json` 파일로 내보내고/가져오기.
3. **이름 자동완성** — 아이템 추가 시 이름만 입력하면 레어도·번호 등을 자동 채움.

도감 전체("내가 가진 것")와 대비되는 **"공식적으로 존재하는 것의 표준 참조 목록"** 이라는
역할에서 명칭을 **세트(Set)** 로 확정했다(요구사항 #4). 기존 "프리셋(레어도)"·"마스터(관리자)"와
충돌이 없고 TCG 표준 용어("한 세트/탄")라 채택.

---

## 2. 주요 설계 결정

| 항목 | 결정 | 이유 |
|------|------|------|
| 명칭 | **세트(Set)** — 코드 `sets`/`set_entries`, 타입 `SetDef`/`SetEntry`, id `set-`/`se-` | 충돌 없음·표준 용어 (JS 내장 `Set` 회피 위해 `SetDef`) |
| IP 연결 | **`ip_name` 텍스트** (ip_id FK 아님) | 공유 안전 — 가져온 사용자에 그 IP가 없어도 안 깨짐 |
| 엔트리 저장 | **세트 객체에 `entries[]` 중첩** | export/백업/cascade 단순화 |
| 내장/개인 구분 | `user_id IS NULL`=내장(공유), `is_builtin` 플래그 | `card_standards` 패턴 재사용 |
| 적용 원자성 | **클라 2콜 + 실패 시 롤백** | 기존 엔드포인트 재사용, 빈 시리즈 잔존 방지 |
| 백엔드 표면 | `sets`/`set_entries` 2테이블 + `/api/sets` 라우트군만 신규 | 적용·공유·자동완성은 기존 인프라 재사용 |

> 코드 대조 검증에서 발견·교정한 함정(F1~F6): set_key 전역 UNIQUE 금지, SQLite NULL 유일성,
> 엔트리 부모 소유권, 시드 멱등(`WHERE NOT EXISTS`), 적용 비원자성 롤백, numberPattern은 extra 경유.
> 상세 → [12-sets.md §11](12-sets.md).

---

## 3. 구현 현황 (단계별)

| 단계 | 내용 | 상태 |
|------|------|:---:|
| **P1 데이터 토대** | DB 스키마 + `/api/sets` CRUD + `GET /api/db` 확장 + 프론트 상태/동기화 + 내장 샘플 시드 | ✅ |
| **P2 라이브러리 UI** | `SetLibraryModal`(검색·카테고리) + `SetEditModal`(메타+엔트리 편집, 내장 읽기전용) | ✅ |
| **P3 적용** | `ApplySetWizard` — IP 선택/생성 → 레어도 매핑 → 시리즈+아이템 생성 + 실패 롤백 | ✅ |
| **P4 공유** | `.dogamset.json` 내보내기/가져오기(검증) | ✅ |
| **P5 자동완성** | 세트 엔트리 인덱스 → ItemEditModal·빠른입력 datalist 자동완성 | ✅ |
| **P6 개선** | 버전 감지 배지·재적용 diff(신규만)·링크→세트 저장·내장 시드 | ✅ |
| P6 이미지 승격 | 원격 URL→서버 업로드 (SSRF 가드 백엔드 필요) | ⏸ 후속 |
| 내장 세트 fork | 내장 복제 후 개인 세트로 편집 | ⏸ 후속 |
| 공유 레지스트리 | 검수/공개 세트 마켓 | ⏸ 로드맵 |

---

## 4. 기능 사용법 (사용자 관점)

### 세트 라이브러리 열기
IP 상세 화면 → 시리즈 섹션의 **`📚 세트`** 버튼 → 세트 라이브러리.

### 세트 만들기/편집
- 라이브러리에서 **`+ 새 세트`** → 이름·IP·코드·카테고리·레어도(쉼표 구분)·항목 입력 → 저장.
- 개인 세트 카드의 **`편집`**, 내장 세트는 **`보기`**(읽기전용).

### 세트를 시리즈로 적용
- 세트 카드의 **`▶ 적용`** → ① 대상 IP 선택(이름이 맞으면 자동 선택) 또는 새 IP 생성 →
  ② 레어도 매핑 → ③ 시리즈 이름 확인 → **시리즈로 적용**.
- 적용 직후 모든 아이템은 **미보유** 상태로 생성됨(보유 체크는 사용자가).

### 공유 (내보내기/가져오기)
- 세트 편집 화면 하단 **`⬇ 내보내기`** → `이름.dogamset.json` 다운로드.
- 라이브러리 하단 **`⬆ 가져오기`** → 파일 선택 → 검증 후 내 세트로 추가.
- 전체 도감 백업(설정 탭 JSON)에는 세트가 **자동 포함**된다.

### 이름 자동완성
- 아이템 추가(단건/빠른입력)에서 이름 입력 시 세트 항목이 제안되고,
  정확히 일치하면 레어도·종류·번호가 자동 입력됨.

### 세트 업데이트(재적용)
- 세트가 갱신되면(버전↑) 그 세트로 만든 시리즈에 **`⬆ 세트 업데이트 vN`** 버튼 표시 →
  누르면 **신규 항목만** 추가(기존·보유 상태 보존).

### 링크에서 세트 만들기
- 대량 추가 → 링크 가져오기에서 크롤링 후 **`📚 세트로 저장`** → 재사용 가능한 세트로 영구 저장.

---

## 5. 변경/추가된 파일

### 백엔드 (`backend/src/`)
| 파일 | 변경 |
|------|------|
| `db/migrate.ts` | `sets`·`set_entries` 테이블 생성 (전역 UNIQUE 없음, 엔트리 부모 스코프) |
| `db/seed.ts` | 내장 샘플 세트 `BUILTIN_SETS`(유희왕 "퀀텀 큐브" QCCU·6항목) + 멱등 가드 |
| `routes/sets.ts` 🆕 | `/api/sets` CRUD — entries 중첩 응답, 내장 403, 트랜잭션, extra 보존 |
| `routes/db-snapshot.ts` | `GET /api/db` 응답에 `sets`(entries 중첩) 포함 |
| `index.ts` | `/api/sets` 라우트 등록 |

### 프론트엔드 (`frontend/`)
| 파일 | 변경 |
|------|------|
| `sets.jsx` 🆕 | `SetLibraryModal`·`SetEditModal`·`ApplySetWizard` + export/import·자동완성 인덱스 헬퍼 |
| `app.jsx` | reducer `ADD/UPD/DEL_SET`, `enhancedDispatch` 동기화, `importDb` 폴백, ModalRouter `set-lib`/`set-apply`/`set-edit`, `sets` prop 전달 |
| `data.jsx` | `INITIAL_DB.sets = []` |
| `Dogam.html` | `sets.jsx` 로드(modals 다음) |
| `screens.jsx` | IpDetailView "📚 세트" 진입, SeriesDetailView 업데이트 배지 |
| `modals.jsx` | `ItemEditModal` 이름 자동완성(datalist) |
| `bulkadd.jsx` | QuickTab 자동완성 + ImportTab "📚 세트로 저장" |

### 문서 (`docs/`)
| 파일 | 변경 |
|------|------|
| `12-sets.md` 🆕 | 설계 명세(데이터 모델·API·흐름·검증 §11·단계) |
| `CHANGELOG.md` 🆕 | 날짜별 변경 이력 |
| `13-sets-status.md` 🆕 | 본 문서 — 종합 현황 |
| `README.md` / `02-data-structure.md` | 색인·교차 링크 |

---

## 6. 데이터 모델 요약

```
SetDef  { id(set-N), setKey, ipName, name, code, description, category,
          rarities[RarityDef], isBuiltin, version, author, sourceUrl,
          numberPattern?, tags[], entries[SetEntry] }
SetEntry{ id(se-N), name, character, rarity, type, code, sequence,
          image, price, notes, sortOrder }
```
- 적용으로 생성된 시리즈에는 `series.extra.appliedSet = { setKey, version }` 기록(버전 추적용).
- 상세 스키마/DB DDL → [12-sets.md §2](12-sets.md).

---

## 7. API 요약 (신규)

모두 `requireAuth`. 내장 세트(`user_id IS NULL`)는 함께 조회되며 수정/삭제는 403.

| 메서드·경로 | 설명 |
|-------------|------|
| `GET /api/sets` | 내장+개인 목록 (entries 중첩) |
| `GET /api/sets/:id` | 세트 1건 + entries |
| `POST /api/sets` | 세트 생성(+entries, 트랜잭션) |
| `PUT /api/sets/:id` | 수정(내장 403, entries 전체 교체) |
| `DELETE /api/sets/:id` | 삭제(내장 403, entries cascade) |
| `GET /api/db` (확장) | 스냅샷에 `sets` 포함 |

> 적용·공유·자동완성은 **신규 API 없이** 기존 `/series`·`/items/bulk`·`/import/preview` 재사용.

---

## 8. 검증 현황

| 검증 | 결과 |
|------|------|
| 백엔드 타입체크 `tsc --noEmit` (strict) | ✅ 통과 (오류 0) |
| 프론트 JSX Babel 트랜스파일(preset-react) | ✅ 전체 파일 통과 |
| 코드 대조 검증(설계 전제 F1~F6) | ✅ 반영 완료([12-sets.md §11](12-sets.md)) |
| 재사용 컴포넌트 `window` 노출·로드 순서 | ✅ 정적 확인 |
| **런타임 / E2E** | ⚠️ **미수행** — 개발 환경에 VS 빌드툴 부재로 `better-sqlite3` 네이티브 빌드 불가(서버 기동 불가) |

### 사용자 측 마무리 검증 (권장)
빌드툴 환경 또는 Docker에서:
```
docker compose up -d --build
```
- 부팅 로그 `[DB] Migration complete` / `[DB] Seed complete` 확인
- IP 상세 → 📚 세트 → 내장 "퀀텀 큐브" 표시
- 새 세트 생성 → 새로고침 후 유지(영속)
- ▶ 적용 → 시리즈+아이템 생성 확인
- 내장 세트 수정 시 403(편집 잠금) 확인
- 설정 탭 JSON 내보내기에 `"sets"` 포함 확인
- 상세 절차 → 계획서 `snug-snuggling-dove.md` "Verification"

---

## 9. 미해결 / 후속 (Backlog)

| # | 항목 | 비고 |
|---|------|------|
| B1 | 이미지 승격(원격 URL→서버 업로드) | SSRF 가드 백엔드 엔드포인트 필요 |
| B2 | 내장 세트 fork(복제 후 편집) | 권한 정책 확장 |
| B3 | 공유 레지스트리(검수·공개) | 별도 기획([12-sets.md §6.8](12-sets.md)) |
| B4 | 자동완성 성능(대용량) | 메모리 검색 → 서버 검색 API 전환 시점(O3) |
| B5 | IP 매칭 키 정교화 | 동명이IP·번역명(O1) |
| B6 | 적용 원자성 강화 | 필요 시 서버 `/api/sets/:id/apply` 단일 트랜잭션(O5) |

---

## 10. 타임라인 (요약)

| 날짜 | 내용 |
|------|------|
| 2026-06-05 | 세트 기능 설계 명세([12-sets.md]) 작성 → 코드 대조 검증(§11) → **P1+P2 구현** → **P3~P6 구현** → 정적 검증 → 문서 정리(본 문서) |

세부 항목 단위 이력은 [CHANGELOG.md](CHANGELOG.md) 참조.
