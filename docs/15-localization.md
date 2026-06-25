# 다국어/번역 구조

Dogam의 기본 UI 언어는 한국어이며, 현재 추가 언어팩은 영어(`en`)만 제공한다. 언어 선택은 **설정 → 외관 → 언어**에서 제어하고, 선택값은 브라우저 `localStorage`에 저장된다.

## 파일 구조

```text
frontend/
├── lang/
│   └── en.jsx      # 영어 번역팩: UI 문구 + 사용자 데이터 번역 영역
├── i18n.jsx        # 언어팩 로드/선택/검색 매칭 런타임
└── Dogam.html      # lang/en.jsx → i18n.jsx → 나머지 앱 순서로 로드
```

## 언어팩 작성 방식

`frontend/lang/en.jsx`는 다음 형태의 전역 언어팩을 등록한다.

```js
window.DOGAM_LANGUAGE_PACKS.en = {
  label: "English",
  ui: {
    "설정": "Settings"
  },
  data: {
    "블루 아카이브": "Blue Archive",
    "아로나": "Arona"
  },
  rules: [
    ["^(\\d+) 시리즈$", "$1 series"]
  ]
};
```

- `ui`: 버튼, 설정, 빈 상태, 검색 안내 등 앱 고정 문구.
- `data`: 사용자가 직접 번역할 컬렉션 데이터. IP명, 시리즈명, 아이템명, 캐릭터명, 태그 등을 여기에 추가한다.
- `rules`: 숫자가 섞인 문구처럼 exact match가 어려운 문자열을 정규식으로 번역한다.

## 검색 동작

시리즈 상세와 공유 앨범 검색은 원문과 번역문을 함께 검색한다.

예를 들어 `data`에 다음 항목이 있으면:

```js
"아로나": "Arona"
```

아이템의 캐릭터 값이 `아로나`여도 영어 모드에서 `Arona`로 표시되고, 검색창에 `arona`를 입력해도 해당 아이템이 결과에 나온다. 이 방식은 외부 번역 API 없이 언어 파일만으로 작동한다.

## 새 언어 추가

추가 언어가 필요하면 `frontend/lang/<code>.jsx`를 만들고 `Dogam.html`에서 `i18n.jsx`보다 먼저 로드한다. 현재는 요청 범위에 맞춰 영어만 활성화했다.