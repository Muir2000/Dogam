// Dogam i18n runtime. Language packs live in frontend/lang/*.jsx.
(function () {
  const STORAGE_KEY = "dogam_language";
  const BASE_LANGUAGE = "ko";
  const BASE_LABEL = "한국어";
  const PROP_KEYS = ["title", "placeholder", "aria-label", "alt"];
  const PACKS = window.DOGAM_LANGUAGE_PACKS || {};
  const ruleCache = new Map();

  const normalizeLanguage = (value) => (value && PACKS[value]) ? value : BASE_LANGUAGE;
  const readStoredLanguage = () => {
    try { return normalizeLanguage(localStorage.getItem(STORAGE_KEY)); }
    catch (e) { return BASE_LANGUAGE; }
  };
  const getPack = (language) => PACKS[normalizeLanguage(language || window.__dogamLanguage)];
  const getOptions = () => [[BASE_LANGUAGE, BASE_LABEL], ...Object.keys(PACKS).sort().map((code) => [code, PACKS[code].label || code])];

  window.__dogamLanguage = normalizeLanguage(window.__dogamLanguage || readStoredLanguage());

  const compileRules = (language) => {
    const code = normalizeLanguage(language);
    if (ruleCache.has(code)) return ruleCache.get(code);
    const pack = getPack(code);
    const rules = (pack?.rules || []).map(([pattern, replacement, flags]) => {
      try { return [new RegExp(pattern, flags), replacement]; }
      catch (e) { console.warn("[DogamI18n] invalid rule", pattern, e); return null; }
    }).filter(Boolean);
    ruleCache.set(code, rules);
    return rules;
  };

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

  const applyRules = (core, language) => {
    for (const [re, replacement] of compileRules(language)) {
      if (re.test(core)) return core.replace(re, replacement);
    }
    return null;
  };

  const translateExact = (core, language) => {
    const pack = getPack(language);
    return pack?.ui?.[core] || pack?.data?.[core] || null;
  };

  const translate = (value, forcedLanguage) => {
    const lang = normalizeLanguage(forcedLanguage || getLanguage());
    if (lang === BASE_LANGUAGE || typeof value !== "string" || value.length === 0) return value;
    const leading = value.match(/^\s*/)?.[0] || "";
    const trailing = value.match(/\s*$/)?.[0] || "";
    const core = value.trim();
    if (!core) return value;
    const out = translateExact(core, lang) || applyRules(core, lang);
    return out ? leading + out + trailing : value;
  };

  const translateData = (value, forcedLanguage) => {
    const lang = normalizeLanguage(forcedLanguage || getLanguage());
    if (lang === BASE_LANGUAGE || value == null) return value;
    const core = String(value);
    return getPack(lang)?.data?.[core] || translate(core, lang);
  };

  const normalizeSearchText = (value) => String(value ?? "").normalize("NFKC").trim().toLowerCase();
  const unique = (list) => [...new Set(list.filter((v) => v != null && String(v).trim() !== "").map(String))];
  const searchCandidates = (value, forcedLanguage) => {
    if (value == null || value === "") return [];
    const lang = normalizeLanguage(forcedLanguage || getLanguage());
    const raw = String(value);
    const pack = getPack(lang);
    const aliases = pack?.search?.aliases || {};
    return unique([
      raw,
      translate(raw, lang),
      translateData(raw, lang),
      ...(aliases[raw] || []),
      ...(aliases[translate(raw, lang)] || [])
    ]);
  };

  const matchesSearch = (values, query, forcedLanguage) => {
    const q = normalizeSearchText(query);
    if (!q) return true;
    return (Array.isArray(values) ? values : [values]).some((value) =>
      searchCandidates(value, forcedLanguage).some((candidate) => normalizeSearchText(candidate).includes(q))
    );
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
      return originalCreateElement.call(this, type, translateProps(props), ...children.map(translateChild));
    };
    window.React.__dogamI18nPatched = true;
  }

  window.DogamI18n = {
    STORAGE_KEY,
    baseLanguage: BASE_LANGUAGE,
    packs: PACKS,
    options: getOptions(),
    normalizeLanguage,
    getLanguage,
    setLanguage,
    t: translate,
    tData: translateData,
    searchCandidates,
    matchesSearch,
  };

  setLanguage(window.__dogamLanguage, { persist: false });
})();