// 도감 디자인 시스템 토큰 + 헬퍼

const T = {
  bg:     "#080810",
  sur:    "#0d0d1e",
  sur2:   "#131326",
  sur3:   "#181830",
  border: "#1e1e38",
  borderHi: "#2a2a4a",
  muted:  "#555570",
  sub:    "#8888aa",
  text:   "#e0e0f0",
  textHi: "#f5f5fc",   // 순백(#fff) 대신 살짝 톤다운 — 눈부심↓, 정제감↑ (StyleSeed: 순백/순흑 회피)
  accent: "#facc15",
};

// 라이트 모드 토큰 (Tweaks로 전환 가능)
const T_LIGHT = {
  bg:     "#f7f6f1",
  sur:    "#ffffff",
  sur2:   "#f0eee8",
  sur3:   "#e9e6dd",
  border: "#dedbd0",
  borderHi: "#c8c4b6",
  muted:  "#a8a594",
  sub:    "#6d6a5b",
  text:   "#1c1b14",
  textHi: "#16150f",   // 순흑(#000) 대신 가장 짙은 회흑 — 정제된 검정 (StyleSeed: 순백/순흑 회피)
  accent: "#d97706",
};

// ============ 디자인 토큰 (StyleSeed 규칙을 다크 테마에 맞게 변환) ============
// 모서리 스케일 — "하나의 둥글기 + 중첩 법칙(안쪽 = 바깥 − padding)"의 실용형.
//   chip(작은 칩/스와치) < sm(컨트롤: 버튼·인풋) < md(카드·패널) < lg(모달·히어로) · pill(완전 둥근)
const R = { chip: 6, sm: 8, md: 12, lg: 16, pill: 999 };
// 그림자 — 은은한 단계형. 다크 테마라 4%는 보이지 않으므로 현행 과한 그림자(.5~.6)를 정제한 값.
//   (라이트모드 StyleSeed 원칙 "≤8%·보이면 과함"을 다크에 맞게 적응: 스크림과 함께 최소한으로)
const SHADOW = {
  sm:  "0 1px 2px rgba(0,0,0,.20)",
  md:  "0 4px 14px rgba(0,0,0,.22)",
  lg:  "0 10px 28px rgba(0,0,0,.30)",
  pop: "0 16px 44px rgba(0,0,0,.42)",   // 모달/팝오버 — 백드롭 스크림과 함께 띄움
};
// 모션 — "seed 1개를 제품 전체에 고정". Dogam은 부드러운 ease(silk 계열)로 통일.
const MOTION = { dur: ".2s", durSlow: ".4s", ease: "cubic-bezier(.22,.61,.36,1)" };

// 아이템 종류별 색상
const CC = {
  카드:   "#4a9eff",
  피규어: "#c084fc",
  굿즈:   "#4ade80",
  사진:   "#fb923c",
  기타:   "#94a3b8",
};

const CI = { 카드:"🃏", 피규어:"🎲", 굿즈:"🧲", 사진:"📷", 기타:"📦" };

const IP_COLORS = [
  "#4a9eff","#c084fc","#4ade80","#fb923c",
  "#f472b6","#facc15","#e879f9","#34d399","#94a3b8",
];

// 진행 바 그라디언트
const PROGRESS_GRAD = "linear-gradient(90deg, #4a9eff, #c084fc, #4ade80)";

// 레어도 → 색상 매핑 (시각적 위계)
const RARITY_COLOR = {
  "N":      "#94a3b8",
  "노멀":   "#94a3b8",
  "R":      "#60a5fa",
  "레어":   "#60a5fa",
  "SR":     "#c084fc",
  "슈퍼레어": "#c084fc",
  "UR":     "#facc15",
  "울트라레어": "#facc15",
  "SE":     "#f472b6",
  "시크릿": "#f472b6",
  "홀로그램": "#f472b6",
  "EX":     "#fb923c",
  "한정":   "#fb923c",
};

const rarityColor = (r) => RARITY_COLOR[r] || "#8888aa";

// ============ 레어도 메타 헬퍼 ============
// IP.rarities는 [{name, color?, icon?, weight, frame, effect}] 형태
// 누락된 경우 합리적 기본값으로 보강
const _RARITY_DEFAULT = { color: null, icon: null, weight: 1, frame: "none", effect: "none" };

// IP에서 특정 레어도 이름의 메타 객체 조회 (없으면 기본값)
const getRarityMeta = (ip, name) => {
  if (!name) return null;
  const list = ip?.rarities || [];
  // 이전 포맷 (문자열 배열) 호환
  if (typeof list[0] === "string") {
    return { name, ..._RARITY_DEFAULT };
  }
  const found = list.find(r => r && r.name === name);
  if (found) return { name, ..._RARITY_DEFAULT, ...found };
  return { name, ..._RARITY_DEFAULT };
};

// 효과적 색상 (메타 명시 > 이름 매핑)
const getRarityColor = (ip, name) => {
  const meta = getRarityMeta(ip, name);
  return meta?.color || rarityColor(name);
};

// 효과적 가중치 (기본 1)
const getRarityWeight = (ip, name) => getRarityMeta(ip, name)?.weight ?? 1;

// 레어도 이름 목록 (객체/문자열 양쪽 지원)
const getRarityNames = (ip) => {
  const list = ip?.rarities || [];
  if (list.length === 0) return [];
  if (typeof list[0] === "string") return list;
  return list.map(r => r.name).filter(Boolean);
};

// ============ 프레임 스타일 ============
// frame: none / simple / ornate / legendary
const getFrameStyle = (color, level) => {
  if (!level || level === "none") return null;
  const c = color || "#888";
  if (level === "simple") {
    return { boxShadow: `inset 0 0 0 1px ${c}66`, borderRadius: "inherit" };
  }
  if (level === "ornate") {
    return {
      boxShadow: `inset 0 0 0 2px ${c}, inset 0 0 16px ${c}44`,
      borderRadius: "inherit",
    };
  }
  if (level === "legendary") {
    return {
      boxShadow: `inset 0 0 0 2px ${c}, inset 0 0 24px ${c}66, 0 0 18px ${c}55`,
      borderRadius: "inherit",
    };
  }
  return null;
};

// ============ 시각 효과 헬퍼 ============
// 레어도의 effects: 신규는 string[], 레거시는 effect: string (단일).
// 항상 배열로 정규화 — 'none' 만 들어있으면 빈 배열로 취급.
const getRarityEffects = (meta) => {
  if (!meta) return [];
  let arr = [];
  if (Array.isArray(meta.effects)) arr = [...meta.effects];
  else if (typeof meta.effect === "string" && meta.effect && meta.effect !== "none") arr = [meta.effect];
  return arr.filter(e => e && e !== "none");
};

// ============ CSS 선언 파서 ============
// "background: red; opacity: .5" → { background: "red", opacity: ".5" }
// $color 같은 변수는 vars에서 치환
const parseCSSDecl = (css, vars = {}) => {
  if (!css || typeof css !== "string") return null;
  // /* ... */ 주석 제거
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // 변수 치환 — $name 또는 ${name}
  const substituted = cleaned.replace(/\$\{?([a-zA-Z_][a-zA-Z0-9_]*)\}?/g, (m, k) =>
    vars[k] != null ? String(vars[k]) : m
  );
  const out = {};
  substituted.split(";").forEach(rule => {
    const idx = rule.indexOf(":");
    if (idx < 0) return;
    const key = rule.slice(0, idx).trim();
    const val = rule.slice(idx + 1).trim();
    if (!key || !val) return;
    // -- 로 시작하면 CSS 변수, 그대로 두면 React가 처리
    if (key.startsWith("--")) { out[key] = val; return; }
    // kebab-case → camelCase
    const ck = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    out[ck] = val;
  });
  return Object.keys(out).length ? out : null;
};

// ============ 고급 커스텀 CSS — 스코프된 실제 CSS 주입 ============
// customCSS 에 중괄호가 있으면 "리치 모드"(실제 CSS). &=이 카드, &::before/::after, @keyframes 지원.
// 모든 셀렉터를 레어도별 고유 클래스 하위로 스코핑 + @keyframes 네임스페이스 → 전역 누출 차단.
const isRichCSS = (css) => typeof css === "string" && /\{/.test(css);

// djb2 → base36
const _hashCSS = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

// 주석 제거 + $color 치환 + 위험 토큰 방어 제거(CSS는 JS 실행 불가하나 보수적)
const _preCSS = (css, vars = {}) =>
  String(css || "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\$\{?([a-zA-Z_][a-zA-Z0-9_]*)\}?/g, (m, k) => (vars[k] != null ? String(vars[k]) : m))
    .replace(/@import[^;]*;?/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/expression\s*\(/gi, "");

// 최상위 "prelude { body }" 블록 분리(중첩 brace 포함)
const _topCSSBlocks = (css) => {
  const blocks = [];
  let depth = 0, start = 0, preludeEnd = -1;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "{") { if (depth === 0) preludeEnd = i; depth++; }
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const prelude = css.slice(start, preludeEnd).trim();
        const body = css.slice(preludeEnd + 1, i).trim();
        if (prelude) blocks.push({ prelude, body });
        start = i + 1;
      }
    }
  }
  return blocks;
};

const _escRe = (s) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");

// 리치 customCSS → { className, css }  (className = 치환후 내용 해시 → 동일 내용 자동 dedup)
const scopeRarityCSS = (rawCSS, color) => {
  if (!isRichCSS(rawCSS)) return null;
  const pre = _preCSS(rawCSS, { color });
  const cls = "dogam-rcss-" + _hashCSS(pre);
  const sel = "." + cls;
  const blocks = _topCSSBlocks(pre);
  // @keyframes 이름 → 네임스페이스 맵
  const kfMap = {};
  for (const b of blocks) {
    const m = /^@keyframes\s+([A-Za-z_][\w-]*)/.exec(b.prelude);
    if (m) kfMap[m[1]] = cls + "-" + m[1];
  }
  const out = [];
  for (const b of blocks) {
    const kf = /^@keyframes\s+([A-Za-z_][\w-]*)/.exec(b.prelude);
    if (kf) { out.push(`@keyframes ${kfMap[kf[1]]} {\n${b.body}\n}`); continue; }
    if (/^@/.test(b.prelude)) continue; // @media 등 기타 at-rule은 v1 미지원 → 무시
    const scopedSel = b.prelude.split(",").map(s => {
      s = s.trim();
      if (!s) return "";
      return s.includes("&") ? s.replace(/&/g, sel) : sel + " " + s;
    }).filter(Boolean).join(", ");
    let body = b.body;
    for (const oldN of Object.keys(kfMap)) {
      body = body.replace(new RegExp("\\b" + _escRe(oldN) + "\\b", "g"), kfMap[oldN]);
    }
    out.push(`${scopedSel} {\n${body}\n}`);
  }
  return { className: cls, css: out.join("\n") };
};

// 동기: 클래스명만 계산
const rarityCSSClass = (rawCSS, color) => {
  const r = scopeRarityCSS(rawCSS, color);
  return r ? r.className : null;
};

// 주입: 관리용 <style>에 스코프별 1회 추가(멱등). className 반환.
const ensureRarityCSS = (rawCSS, color) => {
  const r = scopeRarityCSS(rawCSS, color);
  if (!r) return null;
  if (typeof document === "undefined") return r.className;
  let el = document.getElementById("dogam-rarity-customcss");
  if (!el) {
    el = document.createElement("style");
    el.id = "dogam-rarity-customcss";
    document.head.appendChild(el);
  }
  const seen = el.__scopes || (el.__scopes = new Set());
  if (!seen.has(r.className)) {
    seen.add(r.className);
    el.appendChild(document.createTextNode(`\n/* ${r.className} */\n${r.css}\n`));
  }
  return r.className;
};

// ============ 가중 진행도 ============
// items: [{rarity, owned}], ip: IP — 가중치 기반 수집률 (희귀 아이템 더 높게)
const getWeightedStat = (items, ip) => {
  if (!items.length) return { total: 0, owned: 0, pct: 0, weighted: 0 };
  let totalW = 0, ownedW = 0;
  for (const i of items) {
    const w = getRarityWeight(ip, i.rarity);
    totalW += w;
    if (i.owned) ownedW += w;
  }
  return {
    total: items.length,
    owned: items.filter(i => i.owned).length,
    pct: items.length ? Math.round(items.filter(i => i.owned).length / items.length * 100) : 0,
    weightedPct: totalW ? Math.round(ownedW / totalW * 100) : 0,
    totalWeight: totalW,
    ownedWeight: ownedW,
  };
};

// ============ 레어도 프리셋 ============
const RARITY_PRESETS = {
  "TCG 표준": [
    { name: "N",  icon: "·", weight: 1,  frame: "none",      effect: "none",    color: "#94a3b8" },
    { name: "R",  icon: "◆", weight: 2,  frame: "simple",    effect: "none",    color: "#60a5fa" },
    { name: "SR", icon: "★", weight: 5,  frame: "ornate",    effect: "sparkle", color: "#c084fc" },
    { name: "UR", icon: "✦", weight: 12, frame: "ornate",    effect: "holo",    color: "#facc15" },
    { name: "SE", icon: "◈", weight: 30, frame: "legendary", effect: "holo",    color: "#f472b6" },
  ],
  "K-Pop 포카": [
    { name: "일반",       icon: "·", weight: 1,  frame: "none",      effect: "none",    color: "#94a3b8" },
    { name: "한정",       icon: "◆", weight: 3,  frame: "simple",    effect: "none",    color: "#fb923c" },
    { name: "트레이딩",   icon: "★", weight: 4,  frame: "simple",    effect: "sparkle", color: "#60a5fa" },
    { name: "럭드",       icon: "✦", weight: 10, frame: "ornate",    effect: "sparkle", color: "#c084fc" },
    { name: "폴라로이드", icon: "◈", weight: 20, frame: "legendary", effect: "holo",    color: "#f472b6" },
  ],
  "포켓몬 카드": [
    { name: "C",   icon: "·", weight: 1,  frame: "none",      effect: "none",    color: "#94a3b8" },
    { name: "U",   icon: "◇", weight: 2,  frame: "none",      effect: "none",    color: "#60a5fa" },
    { name: "R",   icon: "◆", weight: 4,  frame: "simple",    effect: "none",    color: "#4ade80" },
    { name: "RR",  icon: "★", weight: 8,  frame: "ornate",    effect: "sparkle", color: "#c084fc" },
    { name: "SR",  icon: "✦", weight: 16, frame: "ornate",    effect: "holo",    color: "#facc15" },
    { name: "AR",  icon: "✦", weight: 22, frame: "ornate",    effect: "sparkle", color: "#e879f9" },
    { name: "SAR", icon: "◈", weight: 35, frame: "legendary", effect: "holo",    color: "#fb923c" },
    { name: "HR",  icon: "◈", weight: 40, frame: "legendary", effect: "holo",    color: "#f472b6" },
  ],
  "심플 (S/A/B/C)": [
    { name: "S", icon: "◈", weight: 8,  frame: "ornate",    effect: "holo",    color: "#facc15" },
    { name: "A", icon: "★", weight: 4,  frame: "simple",    effect: "sparkle", color: "#c084fc" },
    { name: "B", icon: "◆", weight: 2,  frame: "none",      effect: "none",    color: "#60a5fa" },
    { name: "C", icon: "·", weight: 1,  frame: "none",      effect: "none",    color: "#94a3b8" },
  ],
};

// 번호 패턴 적용
const genNum = (pat, seq) => {
  if (!pat || (!pat.prefix && !pat.suffix)) return seq != null ? String(seq) : "";
  const n = pat.digits > 0 ? String(seq).padStart(pat.digits, "0") : String(seq);
  return `${pat.prefix || ""}${n}${pat.suffix || ""}`;
};

// 통계
const getStat = (items) => {
  const total = items.length;
  const owned = items.filter(i => i.owned).length;
  return { total, owned, pct: total ? Math.round(owned / total * 100) : 0 };
};

// 인풋 기본 스타일 생성 (테마 인자)
const makeINP = (theme) => ({
  background: theme.sur2,
  border: `1px solid ${theme.border}`,
  borderRadius: 8,
  padding: "10px 12px",
  color: theme.text,
  fontSize: 13,
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
  fontFamily: "inherit",
});

Object.assign(window, {
  T, T_LIGHT, R, SHADOW, MOTION, CC, CI, IP_COLORS, PROGRESS_GRAD,
  RARITY_COLOR, rarityColor, genNum, getStat, makeINP,
  getRarityMeta, getRarityColor, getRarityWeight, getRarityNames,
  getFrameStyle, getWeightedStat, RARITY_PRESETS,
  getRarityEffects, parseCSSDecl,
  isRichCSS, scopeRarityCSS, rarityCSSClass, ensureRarityCSS,
});
