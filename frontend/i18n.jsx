// Lightweight Dogam i18n runtime. The app still stores user data as-is; only known UI strings are translated.
(function () {
  const STORAGE_KEY = "dogam_language";
  const SUPPORTED = { ko: "한국어", en: "English" };
  const PROP_KEYS = ["title", "placeholder", "aria-label", "alt"];

  const normalizeLanguage = (value) => value === "en" ? "en" : "ko";
  const readStoredLanguage = () => {
    try { return normalizeLanguage(localStorage.getItem(STORAGE_KEY)); }
    catch (e) { return "ko"; }
  };

  window.__dogamLanguage = normalizeLanguage(window.__dogamLanguage || readStoredLanguage());

  const EN = {
    "도감 — Dogam": "Dogam",
    "도감": "Dogam",
    "마스터": "Master",
    "앨범": "Albums",
    "슬리브": "Sleeves",
    "관리자": "Admin",
    "도움말 · 위키": "Help · Wiki",
    "설정": "Settings",
    "로그아웃": "Log out",
    "‹ 돌아가기": "‹ Back",
    "도감 환경 설정": "Dogam preferences",

    "외관": "Appearance",
    "레어도": "Rarity",
    "공유": "Sharing",
    "단축키": "Shortcuts",
    "데이터": "Data",
    "언어": "Language",
    "앱 표시 언어": "App display language",
    "한국어": "Korean",
    "영어": "English",
    "테마": "Theme",
    "앱 전체 배경 모드": "App-wide background mode",
    "다크": "Dark",
    "라이트": "Light",
    "액센트 컬러": "Accent color",
    "버튼·진행바·강조색에 적용": "Applied to buttons, progress bars, and highlights",
    "아이템 밀도": "Item density",
    "시리즈 상세 카드 크기": "Card size in series detail",
    "조밀": "Compact",
    "보통": "Normal",
    "여유": "Spacious",
    "시리즈 뷰": "Series view",
    "그리드 · 리스트 · 카드": "Grid · List · Card",
    "그리드": "Grid",
    "리스트": "List",
    "카드": "Card",
    "변형 그룹 묶기": "Group variants",
    "같은 번호의 레어도 변형을 한 그룹으로 (그리드·리스트 공통)": "Group rarity variants with the same number",
    "번호 표시": "Show numbers",
    "카드에 시리즈 번호 오버레이": "Overlay series numbers on cards",
    "태그 표시": "Show tags",
    "카드 하단 태그 목록": "Tag list below cards",
    "가격 표시": "Show prices",
    "카드 및 리스트에 가격 표시": "Show prices on cards and lists",
    "화폐 단위": "Currency",
    "가격 앞뒤에 붙는 통화 기호": "Currency symbol shown around prices",
    "호버 효과": "Hover effects",
    "카드 마우스오버 애니메이션": "Card hover animation",

    "레어도 관리": "Rarity management",
    "IP별 레어도 풀과 색상·아이콘·가중치·효과를 관리합니다.\n              레어도명 변경 시 해당 IP의 아이템에 자동 반영됩니다.": "Manage rarity pools, colors, icons, weights, and effects per IP.\n              Renaming a rarity automatically updates items in that IP.",
    "텍스트 입력 중이거나 모달이 열려있을 때는 단축키가 비활성화됩니다.": "Shortcuts are disabled while typing or while a modal is open.",
    "새 항목 추가": "Add new item",
    "IP 목록 → IP 추가 · IP 상세 → 시리즈 추가 · 시리즈 상세 → 아이템 추가 · 앨범 → 앨범/담기": "IP list → add IP · IP detail → add series · Series detail → add item · Albums → add album/items",
    "이전 화면으로": "Go back",
    "시리즈·IP·앨범 상세에서 뒤로가기": "Back from series, IP, or album detail",
    "모달 닫기": "Close modal",
    "모달이 열려있을 때 (모달 자체 처리)": "When a modal is open",
    "내보내기 (Export)": "Export",
    "전체 도감 데이터를 JSON 파일로 저장합니다": "Save all Dogam data as a JSON file",
    "JSON 내보내기": "Export JSON",
    "불러오기 (Import)": "Import",
    "이전에 내보낸 JSON 파일로 복원합니다 · 현재 데이터가 덮어씌워집니다": "Restore from an exported JSON file · current data will be overwritten",
    "JSON 불러오기": "Import JSON",

    "소셜 로그인": "Social login",
    "아이디로 시작": "Use ID",
    "소셜 계정으로 로그인하면 데이터가 서버에 안전하게 저장됩니다.": "Sign in with a social account to safely store your data on the server.",
    "카카오로 계속하기": "Continue with Kakao",
    "Google로 계속하기": "Continue with Google",
    "아이디": "ID",
    "비밀번호": "Password",
    "로그인": "Log in",
    "로그인 중…": "Logging in...",
    "계정이 없으신가요?": "Don't have an account?",
    "회원가입": "Sign up",
    "신규 가입이 비활성화되어 있습니다": "New sign-ups are disabled",
    "아이디 (영문·숫자·밑줄, 3~20자)": "ID (letters, numbers, underscore, 3-20 chars)",
    "영문 소문자, 숫자, 밑줄(_)만 사용 가능합니다": "Use lowercase letters, numbers, and underscores only",
    "닉네임 (표시 이름)": "Nickname (display name)",
    "비밀번호 (8자 이상)": "Password (8+ characters)",
    "비밀번호 확인": "Confirm password",
    "가입 중…": "Signing up...",
    "가입하기": "Create account",
    "이미 계정이 있으신가요?": "Already have an account?",
    "로그인 시 서비스 이용약관 및 개인정보처리방침에 동의합니다.": "By signing in, you agree to the Terms of Service and Privacy Policy.",

    "현재 신규 가입이 비활성화되어 있습니다. 관리자에게 문의하세요.": "New sign-ups are currently disabled. Please contact an administrator.",
    "해당 소셜 로그인이 설정되지 않았습니다.": "This social login is not configured.",
    "소셜 로그인에 실패했습니다. 다시 시도해주세요.": "Social login failed. Please try again.",
    "아이디와 비밀번호를 입력해주세요": "Please enter your ID and password.",
    "로그인에 실패했습니다": "Login failed.",
    "서버 오류가 발생했습니다": "A server error occurred.",
    "아이디를 입력해주세요": "Please enter an ID.",
    "닉네임을 입력해주세요": "Please enter a nickname.",
    "비밀번호를 입력해주세요": "Please enter a password.",
    "비밀번호가 일치하지 않습니다": "Passwords do not match.",
    "회원가입에 실패했습니다": "Sign-up failed.",

    "✓ 내보내기 완료": "✓ Export complete",
    "✓ 데이터 불러오기 완료": "✓ Data imported",
    "올바른 도감 파일이 아닙니다": "This is not a valid Dogam file.",
    "파일을 읽을 수 없습니다": "Could not read the file.",
    "✓ IP 추가됨": "✓ IP added",
    "✓ 시리즈 추가됨": "✓ Series added",
    "✓ 저장됨": "✓ Saved",

    "Tweaks · 도감": "Tweaks · Dogam",
    "레이아웃": "Layout",
    "표시": "Display",
    "액센트": "Accent"
  };

  const RULES = [
    [/^(\d+) 시리즈$/, "$1 series"],
    [/^(\d+) 아이템$/, "$1 items"],
    [/^(\d+) 앨범$/, "$1 albums"],
    [/^보유( ×\d+)?$/, "Owned$1"],
    [/^미보유$/, "Missing"],
    [/^저장됨 · (\d+)개 레어도 일괄 반영$/, "Saved · $1 rarities updated"],
    [/^✓ 저장됨 · (\d+)개 레어도 일괄 반영$/, "✓ Saved · $1 rarities updated"]
  ];

  const getLanguage = () => normalizeLanguage(window.__dogamLanguage || readStoredLanguage());
  const setLanguage = (language, opts = {}) => {
    const next = normalizeLanguage(language);
    window.__dogamLanguage = next;
    if (opts.persist !== false) {
      try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    }
    try { document.documentElement.lang = next; } catch (e) {}
    try { document.title = translate("도감 — Dogam", next); } catch (e) {}
    return next;
  };

  const translate = (value, forcedLanguage) => {
    const lang = normalizeLanguage(forcedLanguage || getLanguage());
    if (lang !== "en" || typeof value !== "string" || value.length === 0) return value;
    const leading = value.match(/^\s*/)?.[0] || "";
    const trailing = value.match(/\s*$/)?.[0] || "";
    const core = value.trim();
    if (!core) return value;
    let out = EN[core];
    if (!out) {
      for (const [re, replacement] of RULES) {
        if (re.test(core)) { out = core.replace(re, replacement); break; }
      }
    }
    return out ? leading + out + trailing : value;
  };

  const translateChild = (child) => {
    if (typeof child === "string") return translate(child);
    if (Array.isArray(child)) return child.map(translateChild);
    return child;
  };

  const translateProps = (props) => {
    if (!props) return props;
    let next = props;
    for (const key of PROP_KEYS) {
      if (typeof props[key] === "string") {
        if (next === props) next = { ...props };
        next[key] = translate(props[key]);
      }
    }
    return next;
  };

  if (window.React && !window.React.__dogamI18nPatched) {
    const originalCreateElement = window.React.createElement;
    window.React.createElement = function (type, props, ...children) {
      return originalCreateElement.call(
        this,
        type,
        translateProps(props),
        ...children.map(translateChild)
      );
    };
    window.React.__dogamI18nPatched = true;
  }

  window.DogamI18n = {
    STORAGE_KEY,
    options: [["ko", "한국어"], ["en", "English"]],
    normalizeLanguage,
    getLanguage,
    setLanguage,
    t: translate,
  };

  setLanguage(window.__dogamLanguage, { persist: false });
})();