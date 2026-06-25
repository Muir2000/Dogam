// 메인 App — 상태 관리, 라우팅, 모달 호스팅, Tweaks

// 슬리브 탭 에러 경계
class SleeveErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(e) { return { error: e }; }
  componentDidCatch(e, info) { console.error("[SleeveTab 오류]", e, info); }
  render() {
    const T = window.__theme || window.T;
    if (this.state.error) {
      return (
        <div style={{ position:"fixed", top:0, left:0, right:0, bottom:0, zIndex:99999,
          background:"rgba(8,8,16,.96)", display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center", padding:32 }}>
          <div style={{ fontSize:20, fontWeight:700, color:"#ef4444", marginBottom:16 }}>🚨 슬리브 탭 렌더 오류</div>
          <pre style={{ fontSize:12, color:"#e0e0f0", textAlign:"left",
            background:"#131326", padding:16, borderRadius:8, overflow:"auto",
            border:"1px solid #ef444433", maxHeight:400, maxWidth:700, width:"100%" }}>
            {String(this.state.error)}
          </pre>
          <div style={{ fontSize:12, color:"#8888aa", marginTop:16 }}>
            F12 → Console 탭에서 전체 스택 트레이스를 확인하세요.
          </div>
          <button onClick={()=>this.setState({error:null})}
            style={{marginTop:12,padding:"6px 16px",borderRadius:8,background:"#ef4444",
              color:"#fff",border:"none",cursor:"pointer",fontFamily:"inherit",fontSize:13}}>
            닫기
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "dark",
  "density": "normal",
  "viewMode": "grid",
  "groupVariants": false,
  "accentColor": "#facc15",
  "showNumbers": true,
  "showTags": true,
  "showPrice": true,
  "currency": "원",
  "language": "ko",
  "novelEffects": true
}/*EDITMODE-END*/;

// 외관/표시 옵션 목록 — 설정 화면과 Tweaks 패널이 공유(중복 제거·단일 소스)
const OPT_DENSITY  = [["compact", "조밀"], ["normal", "보통"], ["spacious", "여유"]];
const OPT_VIEWMODE = [["grid", "그리드"], ["list", "리스트"], ["card", "카드"]];
const OPT_LANGUAGE = window.DogamI18n?.options || [["ko", "한국어"], ["en", "English"]];
const TWEAKS_STORAGE_KEY = "dogam_tweaks";

// 리듀서
const reducer = (db, action) => {
  switch (action.type) {
    case "INIT": return action.payload;

    // IP
    case "ADD_IP": return { ...db, ips: [...db.ips, { ...action.payload, id: action.payload.id ?? `ip-${Date.now()}` }] };
    case "UPD_IP": return { ...db, ips: db.ips.map(x => x.id === action.payload.id ? action.payload : x) };
    case "UPD_IP_PROPAGATE": {
      // payload: { ip, renames: {oldName: newName}, deletes: [name] }
      // 레어도 이름 변경 시 같은 IP의 아이템과 시리즈 풀에도 전파
      const { ip, renames = {}, deletes = [] } = action.payload;
      const renameMap = renames || {};
      const delSet = new Set(deletes || []);
      const hasRenames = Object.keys(renameMap).length > 0;
      const hasDeletes = delSet.size > 0;

      const items = (hasRenames)
        ? db.items.map(i => {
            if (i.ipId !== ip.id || !i.rarity) return i;
            if (renameMap[i.rarity]) return { ...i, rarity: renameMap[i.rarity] };
            return i;
          })
        : db.items;

      const series = (hasRenames || hasDeletes)
        ? db.series.map(s => {
            if (s.ipId !== ip.id) return s;
            const next = (s.rarities || [])
              .map(r => renameMap[r] || r)
              .filter(r => !delSet.has(r));
            return { ...s, rarities: next };
          })
        : db.series;

      return {
        ...db,
        ips: db.ips.map(x => x.id === ip.id ? ip : x),
        items, series,
      };
    }
    case "DEL_IP": {
      const ipId = action.payload;
      const seriesIds = db.series.filter(s => s.ipId === ipId).map(s => s.id);
      const itemIds = db.items.filter(i => i.ipId === ipId).map(i => i.id);
      return {
        ...db,
        ips: db.ips.filter(x => x.id !== ipId),
        series: db.series.filter(s => s.ipId !== ipId),
        items: db.items.filter(i => i.ipId !== ipId),
        albumRefs: db.albumRefs.filter(r => !itemIds.includes(r.itemId)),
      };
    }

    // Series
    case "ADD_SERIES": return { ...db, series: [...db.series, { ...action.payload, id: action.payload.id ?? `sr-${Date.now()}` }] };
    case "UPD_SERIES": return { ...db, series: db.series.map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_SERIES": {
      const sid = action.payload;
      const itemIds = db.items.filter(i => i.seriesId === sid).map(i => i.id);
      return {
        ...db,
        series: db.series.filter(s => s.id !== sid),
        items: db.items.filter(i => i.seriesId !== sid),
        albumRefs: db.albumRefs.filter(r => !itemIds.includes(r.itemId)),
      };
    }

    // Item
    case "ADD_ITEM": return { ...db, items: [...db.items, { ...action.payload, id: action.payload.id ?? `it-${Date.now()}` }] };
    case "ADD_ITEMS": {
      // 이미 존재하는 id는 제외 — 대량추가 반복/재동기화 시 중복 누적 방지
      const have = new Set(db.items.map(x => x.id));
      const fresh = (action.payload || []).filter(p => !p || p.id == null || !have.has(p.id));
      return { ...db, items: [...db.items, ...fresh] };
    }
    case "UPD_ITEM": return { ...db, items: db.items.map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_ITEM": {
      const iid = action.payload;
      return {
        ...db,
        items: db.items.filter(i => i.id !== iid),
        albumRefs: db.albumRefs.filter(r => r.itemId !== iid),
      };
    }
    case "TOGGLE_OWNED": {
      const it = action.payload;
      return {
        ...db,
        items: db.items.map(i => i.id === it.id ? {
          ...i,
          owned: !i.owned,
          quantity: !i.owned ? Math.max(i.quantity || 1, 1) : 0,
          acquiredDate: !i.owned ? (i.acquiredDate || new Date().toISOString().slice(0, 10)) : null,
          condition: !i.owned ? (i.condition || "미개봉") : "",
        } : i),
      };
    }

    // Album
    case "ADD_ALBUM": return { ...db, albums: [...db.albums, { ...action.payload, id: action.payload.id ?? `al-${Date.now()}` }] };
    case "UPD_ALBUM": return { ...db, albums: db.albums.map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_ALBUM": {
      const aid = action.payload;
      return {
        ...db,
        albums: db.albums.filter(a => a.id !== aid),
        albumRefs: db.albumRefs.filter(r => r.albumId !== aid),
      };
    }
    case "ADD_ALBUM_REFS": {
      const { albumId, itemIds } = action.payload;
      const newRefs = itemIds.map(itemId => ({ id: `ar-${Date.now()}-${itemId}`, albumId, itemId }));
      return { ...db, albumRefs: [...db.albumRefs, ...newRefs] };
    }
    case "DEL_ALBUM_REF": return { ...db, albumRefs: db.albumRefs.filter(r => r.id !== action.payload) };
    case "ADD_REFS_SYNCED": {
      // 낙관적 임시 refs 를 서버 refs(실제 id)로 치환
      const { albumId, itemIds, refs } = action.payload;
      const idset = new Set(itemIds);
      const kept = db.albumRefs.filter(r => !(r.albumId === albumId && idset.has(r.itemId)));
      return { ...db, albumRefs: [...kept, ...(refs || [])] };
    }

    // Sleeve
    case "ADD_SLEEVE": return { ...db, sleeves: [...(db.sleeves||[]), action.payload] };
    case "UPD_SLEEVE": return { ...db, sleeves: (db.sleeves||[]).map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_SLEEVE": return { ...db, sleeves: (db.sleeves||[]).filter(x => x.id !== action.payload) };

    // Sleeve Kit
    case "ADD_SLEEVE_KIT": return { ...db, sleeveKits: [...(db.sleeveKits||[]), action.payload] };
    case "UPD_SLEEVE_KIT": return { ...db, sleeveKits: (db.sleeveKits||[]).map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_SLEEVE_KIT": return { ...db, sleeveKits: (db.sleeveKits||[]).filter(x => x.id !== action.payload) };

    // Card Standard
    case "ADD_CARD_STD": return { ...db, cardStandards: [...(db.cardStandards||[]), action.payload] };
    case "UPD_CARD_STD": return { ...db, cardStandards: (db.cardStandards||[]).map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_CARD_STD": return { ...db, cardStandards: (db.cardStandards||[]).filter(x => x.id !== action.payload) };

    // Set (시리즈 템플릿) — entries 를 객체에 중첩 보관
    case "ADD_SET": return { ...db, sets: [...(db.sets||[]), { ...action.payload, id: action.payload.id ?? `set-${Date.now()}` }] };
    case "UPD_SET": return { ...db, sets: (db.sets||[]).map(x => x.id === action.payload.id ? action.payload : x) };
    case "DEL_SET": return { ...db, sets: (db.sets||[]).filter(x => x.id !== action.payload) };

    // Sleeve Brands
    case "ADD_SLEEVE_BRAND": {
      const list = db.sleeveBrands || [];
      if (list.includes(action.payload)) return db;
      return { ...db, sleeveBrands: [...list, action.payload] };
    }
    case "DEL_SLEEVE_BRAND": return { ...db, sleeveBrands: (db.sleeveBrands||[]).filter(b => b !== action.payload) };

    // Sleeve Materials
    case "ADD_SLEEVE_MATERIAL": {
      const list = db.sleeveMaterials || [];
      if (list.includes(action.payload)) return db;
      return { ...db, sleeveMaterials: [...list, action.payload] };
    }
    case "DEL_SLEEVE_MATERIAL": return { ...db, sleeveMaterials: (db.sleeveMaterials||[]).filter(m => m !== action.payload) };

    default: return db;
  }
};

/* ═══════════════════════════════════════════
   API 레이어
═══════════════════════════════════════════ */
const API_BASE = "/api";
const LS_AT = "dogam_access_token";
const LS_RT = "dogam_refresh_token";

// 접두사 id("it-123") → 숫자 db id(123)
const idNum = (id) => Number(String(id).replace(/^[a-z]+-/, ""));
const _post = (obj) => ({ method: "POST", body: JSON.stringify(obj) });
const _put  = (obj) => ({ method: "PUT",  body: JSON.stringify(obj) });
const _del  = ()    => ({ method: "DELETE" });

// OAuth 콜백 토큰 추출 (페이지 로드 시 1회)
(function extractOAuthTokens() {
  const params = new URLSearchParams(window.location.search);
  // 토큰은 fragment(#)로 전달됨 — 쿼리스트링보다 노출 위험이 낮음
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const at = hashParams.get("access_token");
  const rt = hashParams.get("refresh_token");
  const err = params.get("auth_error");
  if (at) {
    localStorage.setItem(LS_AT, at);
    if (rt) localStorage.setItem(LS_RT, rt);
    history.replaceState(null, "", window.location.pathname);
  }
  if (err) {
    console.warn("[Auth] OAuth error:", err);
    history.replaceState(null, "", window.location.pathname);
  }
})();

let _onUnauthorized = null; // App 컴포넌트에서 주입

async function tryRefreshToken() {
  const rt = localStorage.getItem(LS_RT);
  if (!rt) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: rt }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem(LS_AT, data.access_token);
    if (data.refresh_token) localStorage.setItem(LS_RT, data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

async function apiFetch(path, opts = {}, retry = true) {
  const token = localStorage.getItem(LS_AT);
  const headers = {
    ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {}),
  };
  const res = await fetch(API_BASE + path, { ...opts, headers });
  if (res.status === 401 && retry) {
    const refreshed = await tryRefreshToken();
    if (refreshed) return apiFetch(path, opts, false);
    localStorage.removeItem(LS_AT);
    localStorage.removeItem(LS_RT);
    _onUnauthorized?.();
    return null;
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) return res.json();
  return null;
}

// 다른 스크립트(atoms.jsx 의 이미지 업로드 등)에서 재사용 — 401 자동 갱신 포함
window.apiFetch = apiFetch;

const useTweaksLocal = (defaults) => {
  const [tweaks, setTweaks] = React.useState(() => {
    let stored = {};
    let storedLanguage = null;
    const normalizeLanguage = window.DogamI18n?.normalizeLanguage || ((v) => v === "en" ? "en" : "ko");
    try {
      stored = JSON.parse(localStorage.getItem(TWEAKS_STORAGE_KEY) || "{}");
      storedLanguage = localStorage.getItem(window.DogamI18n?.STORAGE_KEY || "dogam_language");
    } catch {}
    const language = normalizeLanguage(stored.language || storedLanguage || defaults.language);
    return { ...defaults, ...stored, language };
  });
  const setTweak = React.useCallback((kOrObj, v) => {
    setTweaks(prev => {
      const edits = typeof kOrObj === "string" ? { [kOrObj]: v } : kOrObj;
      const next = { ...prev, ...edits };
      try { localStorage.setItem(TWEAKS_STORAGE_KEY, JSON.stringify(next)); } catch {}
      if (Object.prototype.hasOwnProperty.call(edits, "language")) {
        window.DogamI18n?.setLanguage(next.language);
      }
      try { window.parent.postMessage({ type: "__edit_mode_set_keys", edits }, "*"); } catch {}
      return next;
    });
  }, []);
  return [tweaks, setTweak];
};

const App = () => {
  // ── 인증 상태 ───────────────────────────────────────────
  const [authUser, setAuthUser] = React.useState(null);   // null=확인중, false=미로그인, object=로그인
  const [authLoading, setAuthLoading] = React.useState(true);

  React.useEffect(() => {
    _onUnauthorized = () => setAuthUser(false);
    const token = localStorage.getItem(LS_AT);
    if (!token) { setAuthLoading(false); setAuthUser(false); return; }
    apiFetch("/auth/me")
      .then(user => { if (user) setAuthUser(user); else setAuthUser(false); })
      .catch(() => setAuthUser(false))
      .finally(() => setAuthLoading(false));
    return () => { _onUnauthorized = null; };
  }, []);

  // ── DB 상태 ─────────────────────────────────────────────
  const [db, setDb] = React.useState(() => window.INITIAL_DB);
  const dispatch = React.useCallback((action) => {
    setDb(prev => reducer(prev, action));
  }, []);

  // 로그인 후 서버에서 초기 데이터 로드
  React.useEffect(() => {
    if (!authUser) return;
    apiFetch("/db")
      .then(serverDb => {
        if (serverDb) dispatch({ type: "INIT", payload: serverDb });
      })
      .catch(e => console.error("[DB load]", e));
  }, [authUser]);

  const [tweaks, setTweak] = useTweaksLocal(TWEAK_DEFAULTS);

  // 테마 적용
  const theme = useMemo(() => {
    const base = tweaks.theme === "light" ? T_LIGHT : T;
    return { ...base, accent: tweaks.accentColor || base.accent };
  }, [tweaks.theme, tweaks.accentColor]);
  window.__theme = theme;
  window.__currency = tweaks.currency ?? "원";
  window.__dogamLanguage = window.DogamI18n?.normalizeLanguage(tweaks.language) || "ko";
  React.useEffect(() => {
    window.DogamI18n?.setLanguage(tweaks.language);
  }, [tweaks.language]);

  // 네비게이션 상태
  const [tab, setTab] = React.useState("master"); // master / album / sleeve
  const [openIp, setOpenIp] = React.useState(null);
  const [openSeries, setOpenSeries] = React.useState(null);
  const [openAlbum, setOpenAlbum] = React.useState(null);
  const [modal, setModal] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [showSettings, setShowSettings] = React.useState(false);
  const [showAdmin, setShowAdmin] = React.useState(false);
  const [showHelp, setShowHelp] = React.useState(false);

  // ── 해시 라우팅 (#/u/{code}/...) — 사용자 네임스페이스 + 딥링크·뒤로가기·새로고침 ──
  //  공유·권한 기반: 모든 경로 앞에 사용자 공개 식별자(code=authUser.publicId)를 붙인다.
  //  #/u/{code}/                          마스터(홈)
  //  #/u/{code}/ip/{ipId}                 IP 상세
  //  #/u/{code}/ip/{ipId}/series/{srId}   시리즈 상세
  //  #/u/{code}/albums · /albums/{alId}   앨범
  //  #/u/{code}/sleeve                    슬리브
  //  · 레거시(#/ip/.. 등 코드 없는 해시)는 내 코드로 자동 교체.
  //  · 타인 코드 열람 = 권한 없음 → 내 도감으로 안내(실제 공유 조회는 후속). 설정/관리자/모달은 미라우팅.
  //  · 코드는 "식별자"이지 "비밀"이 아님 — 접근은 백엔드의 명시적 권한(현재 본인 전용)으로만 판정.
  const [hydrated, setHydrated] = React.useState(false);
  const [viewUserCode, setViewUserCode] = React.useState(null); // URL의 u/{code} (없으면 레거시=내것)
  const [shareToken, setShareToken] = React.useState(null);     // #/s/album/{token} 공유 보기(능력 링크)
  const myCode = authUser && authUser.publicId;                  // 내 공개 식별자
  const buildHash = React.useCallback(() => {
    const base = myCode ? `#/u/${myCode}` : "#";
    if (tab === "album")  return openAlbum ? `${base}/albums/${openAlbum}` : `${base}/albums`;
    if (tab === "sleeve") return `${base}/sleeve`;
    if (openSeries)       return `${base}/ip/${openIp || ""}/series/${openSeries}`;
    if (openIp)           return `${base}/ip/${openIp}`;
    return `${base}/`;
  }, [tab, openIp, openSeries, openAlbum, myCode]);
  const applyHash = React.useCallback(() => {
    let p = (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    // 공유 링크(#/s/album/{token}) — 능력 링크: 사용자 네임스페이스/권한 게이트와 무관
    if (p[0] === "s" && p[1] === "album" && p[2]) { setShareToken(p[2]); return; }
    setShareToken(null);
    let code = null;
    if (p[0] === "u" && p[1]) { code = p[1]; p = p.slice(2); }   // 사용자 네임스페이스 추출
    setViewUserCode(code);
    let nTab = "master", nIp = null, nSeries = null, nAlbum = null;
    if (p[0] === "sleeve") nTab = "sleeve";
    else if (p[0] === "albums") { nTab = "album"; if (p[1]) nAlbum = p[1]; }
    else if (p[0] === "ip") { nTab = "master"; if (p[1]) nIp = p[1]; if (p[2] === "series" && p[3]) nSeries = p[3]; }
    setTab(nTab); setOpenIp(nIp); setOpenSeries(nSeries); setOpenAlbum(nAlbum);
  }, []);
  // 최초 로드: 해시 → 상태
  React.useEffect(() => { applyHash(); setHydrated(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 뒤로/앞으로(해시 변경) → 상태
  React.useEffect(() => {
    const onHash = () => applyHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [applyHash]);
  // 상태 → 해시(기록). 내 코드를 알아야(authUser 로드 후) 기록. 타인 코드 열람 중엔 URL 보존.
  React.useEffect(() => {
    if (!hydrated || !myCode) return;
    if (shareToken) return;                              // 공유 보기 중엔 URL 유지
    if (viewUserCode && viewUserCode !== myCode) return; // 권한 없음 화면이 URL 유지
    const want = buildHash(), cur = location.hash || "";
    if (cur === want) return;
    try {
      // 레거시(#/ip/..)·최초·코드 없는 해시 → 내 네임스페이스로 교체(히스토리 미오염)
      if (!cur || cur === "#" || !/^#\/u\//.test(cur)) history.replaceState(null, "", want);
      else location.hash = want;
    } catch (e) { try { location.hash = want; } catch (e2) {} }
  }, [hydrated, buildHash, myCode, viewUserCode, shareToken]);

  const showToast = (msg, kind = "info") => {
    setToast({ msg, kind, id: Date.now() });
    setTimeout(() => setToast(null), 2200);
  };

  // 권한 기반 — 타인 공개 코드 열람은 아직 미지원(실제 공유 조회는 후속).
  // 코드를 알아도 백엔드는 본인 데이터만 제공하므로, 내 코드와 다르면 내 도감으로 안내한다.
  React.useEffect(() => {
    if (shareToken || !myCode || !viewUserCode || viewUserCode === myCode) return;
    showToast("공유 도감은 아직 준비 중입니다. 내 도감으로 이동합니다.", "info");
    setViewUserCode(myCode);
    setTab("master"); setOpenIp(null); setOpenSeries(null); setOpenAlbum(null);
  }, [myCode, viewUserCode, shareToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // 공유 페이지에서 로그인 → 로그인 완료 후 원래 공유 링크로 복귀
  React.useEffect(() => {
    if (!authUser) return;
    let ret = null; try { ret = sessionStorage.getItem("dogam_share_return"); } catch (e) {}
    if (ret) { try { sessionStorage.removeItem("dogam_share_return"); } catch (e) {} if (location.hash !== ret) location.hash = ret; }
  }, [authUser]);

  // 보유 토글 시 토스트
  // 최신 db 스냅샷 참조 (레어도 전파 영속화 등에서 사용)
  const dbRef = React.useRef(db);
  dbRef.current = db;

  // 레어도 rename/delete 를 자식 시리즈·아이템에 영속화 (best-effort)
  const persistPropagation = React.useCallback(async (ip, renames = {}, deletes = []) => {
    const cur = dbRef.current;
    const rmap = renames || {};
    const dset = new Set(deletes || []);
    if (Object.keys(rmap).length === 0 && dset.size === 0) return;
    for (const it of cur.items.filter(i => i.ipId === ip.id && i.rarity && rmap[i.rarity])) {
      await apiFetch(`/items/${idNum(it.id)}`, _put({ ...it, rarity: rmap[it.rarity] })).catch(() => {});
    }
    for (const s of cur.series.filter(x => x.ipId === ip.id)) {
      const next = (s.rarities || []).map(r => rmap[r] || r).filter(r => !dset.has(r));
      if (JSON.stringify(next) !== JSON.stringify(s.rarities || [])) {
        await apiFetch(`/series/${idNum(s.id)}`, _put({ ...s, rarities: next })).catch(() => {});
      }
    }
  }, []);

  // API 동기화 디스패처 — 모든 컬렉션 변경을 백엔드에 저장(새로고침 후에도 유지)
  // 생성: POST await 후 서버 객체(실제 id)로 dispatch / 수정·삭제: 낙관적 dispatch 후 동기화
  const enhancedDispatch = React.useCallback(async (action) => {
    const { type, payload } = action;
    if (type === "TOGGLE_OWNED") {
      const willOwn = !payload.owned;
      showToast(willOwn ? `✓ "${payload.name}" 도감에 추가` : `"${payload.name}" 보유 해제`, willOwn ? "success" : "info");
    }

    try {
      switch (type) {
        // ── 생성 (서버 id 사용) ──────────────────────────────
        case "ADD_IP":     { const s = await apiFetch("/ips",    _post(payload)); dispatch({ type, payload: s || payload }); return; }
        case "ADD_SERIES": { const s = await apiFetch("/series", _post(payload)); dispatch({ type, payload: s || payload }); return; }
        case "ADD_ITEM":   { const s = await apiFetch("/items",  _post(payload)); dispatch({ type, payload: s || payload }); return; }
        case "ADD_ALBUM":  { const s = await apiFetch("/albums", _post(payload)); dispatch({ type, payload: s || payload }); return; }
        case "ADD_SET":    { const s = await apiFetch("/sets",   _post(payload)); dispatch({ type, payload: s || payload }); return; }
        case "ADD_ITEMS":  dispatch(action); return; // payload 는 이미 서버 아이템 (벌크 모달이 저장)

        case "ADD_ALBUM_REFS": {
          dispatch(action); // 낙관적 (임시 id)
          const refs = await apiFetch("/albums/refs", _post({ albumId: payload.albumId, itemIds: payload.itemIds }));
          if (Array.isArray(refs)) dispatch({ type: "ADD_REFS_SYNCED", payload: { albumId: payload.albumId, itemIds: payload.itemIds, refs } });
          return;
        }

        // ── 수정 (낙관적 후 동기화) ──────────────────────────
        case "UPD_IP":      dispatch(action); await apiFetch(`/ips/${idNum(payload.id)}`,    _put(payload)); return;
        case "UPD_SERIES":  dispatch(action); await apiFetch(`/series/${idNum(payload.id)}`, _put(payload)); return;
        case "UPD_ITEM":    dispatch(action); await apiFetch(`/items/${idNum(payload.id)}`,  _put(payload)); return;
        case "UPD_ALBUM":   dispatch(action); await apiFetch(`/albums/${idNum(payload.id)}`, _put(payload)); return;
        case "TOGGLE_OWNED":dispatch(action); await apiFetch(`/items/${idNum(payload.id)}/toggle-owned`, { method: "PATCH" }); return;
        case "UPD_SET":     dispatch(action); await apiFetch(`/sets/${idNum(payload.id)}`,   _put(payload)); return;
        case "UPD_IP_PROPAGATE": {
          dispatch(action);
          await apiFetch(`/ips/${idNum(payload.ip.id)}`, _put(payload.ip));
          await persistPropagation(payload.ip, payload.renames, payload.deletes);
          return;
        }

        // ── 삭제 (낙관적 후 동기화, 서버 cascade) ────────────
        case "DEL_IP":        dispatch(action); await apiFetch(`/ips/${idNum(payload)}`,        _del()); return;
        case "DEL_SERIES":    dispatch(action); await apiFetch(`/series/${idNum(payload)}`,     _del()); return;
        case "DEL_ITEM":      dispatch(action); await apiFetch(`/items/${idNum(payload)}`,      _del()); return;
        case "DEL_ALBUM":     dispatch(action); await apiFetch(`/albums/${idNum(payload)}`,     _del()); return;
        case "DEL_ALBUM_REF": dispatch(action); await apiFetch(`/albums/refs/${idNum(payload)}`,_del()); return;
        case "DEL_SET":       dispatch(action); await apiFetch(`/sets/${idNum(payload)}`,        _del()); return;

        // 슬리브/키트/규격 등은 아직 로컬만 (후속 영속화 대상)
        default: dispatch(action); return;
      }
    } catch (e) {
      console.error("[sync]", type, e);
      showToast("저장에 실패했어요. 서버와 다시 동기화합니다.", "error");
      apiFetch("/db").then(srv => { if (srv) dispatch({ type: "INIT", payload: srv }); }).catch(() => {});
    }
  }, [dispatch, showToast, persistPropagation]);

  const currentIp = db.ips.find(i => i.id === openIp);
  const currentSeries = db.series.find(s => s.id === openSeries);
  const currentAlbum = db.albums.find(a => a.id === openAlbum);

  // 모달 닫기 핸들러
  const closeModal = () => setModal(null);

  // 글로벌 단축키 — N: 새 항목 추가, Esc: 뒤로가기
  React.useEffect(() => {
    const onKey = (e) => {
      if (modal || showSettings || showHelp) return;
      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        if (tab === "master") {
          if (openSeries && currentSeries) setModal({ type: "item-add", parentSeries: currentSeries, parentIp: currentIp });
          else if (openIp && currentIp)    setModal({ type: "series-add", parentIp: currentIp });
          else                              setModal({ type: "ip-add" });
        } else if (tab === "album") {
          if (openAlbum && currentAlbum) setModal({ type: "album-pick", item: currentAlbum });
          else                            setModal({ type: "album-add" });
        }
      }
      if (e.key === "Escape") {
        if (openSeries)     setOpenSeries(null);
        else if (openIp)    setOpenIp(null);
        else if (openAlbum) setOpenAlbum(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modal, showSettings, showHelp, tab, openIp, openSeries, openAlbum, currentIp, currentSeries, currentAlbum]);

  // 페이지 라벨 (mention용)
  const screenLabel = useMemo(() => {
    if (tab === "sleeve") return "슬리브 DB";
    if (tab === "album") {
      if (currentAlbum) return `Album / ${currentAlbum.name}`;
      return "Album / List";
    }
    if (currentSeries && currentIp) return `${currentIp.name} / ${currentSeries.name}`;
    if (currentIp) return `${currentIp.name} / IP detail`;
    return "Home (IP list)";
  }, [tab, currentAlbum, currentSeries, currentIp]);

  const SleeveTabComp = typeof window.SleeveTab === "function" ? window.SleeveTab : null;

  // ── 인증 게이트 ─────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="dogam-app-root" style={{ display:"flex", alignItems:"center", justifyContent:"center",
        background:"#0c0c14", color:"#e4e0d4", flexDirection:"column", gap:12, fontFamily:"'Noto Sans KR',sans-serif" }}>
        <div style={{ fontSize:32 }}>◈</div>
        <div style={{ fontSize:13, color:"#686880" }}>로딩 중...</div>
      </div>
    );
  }

  // ── 공유 보기(능력 링크) — 로그인 게이트 우회(비로그인 열람 허용) ──
  if (shareToken && window.SharedAlbumView) {
    return <window.SharedAlbumView token={shareToken} authUser={authUser || null}
      apiFetch={apiFetch} showToast={showToast}
      onExit={() => { setShareToken(null); location.hash = myCode ? `#/u/${myCode}/` : "#/"; }}
      onRequestLogin={() => { try { sessionStorage.setItem("dogam_share_return", location.hash); } catch (e) {} location.hash = "#/"; }}/>;
  }

  if (!authUser) {
    return <LoginScreen onLogin={user => setAuthUser(user)}/>;
  }

  return (
    <div data-screen-label={screenLabel} className="dogam-app-root" style={{
      display: "flex",
      flexDirection: "column",
      background: theme.bg,
      color: theme.text,
      fontFamily: "'Noto Sans KR', 'Pretendard', -apple-system, sans-serif",
    }}>
      {/* 상단 헤더 */}
      <Header tab={tab} setTab={(t) => { setTab(t); setShowSettings(false); setShowAdmin(false); }}
        onLogoClick={() => { setOpenIp(null); setOpenSeries(null); setOpenAlbum(null); setTab("master"); setShowSettings(false); setShowAdmin(false); }}
        accent={theme.accent} db={db}
        onOpenSettings={() => { setShowSettings(true); setShowAdmin(false); }}
        onOpenAdmin={() => { setShowAdmin(true); setShowSettings(false); }}
        onOpenHelp={() => setShowHelp(true)}
        authUser={authUser}
        onLogout={async () => {
          const rt = localStorage.getItem(LS_RT);
          await apiFetch("/auth/logout", { method:"DELETE", body: JSON.stringify({ refresh_token: rt }) }).catch(()=>{});
          localStorage.removeItem(LS_AT);
          localStorage.removeItem(LS_RT);
          setAuthUser(false);
        }}
      />

      {/* 본문 */}
      <main className="dogam-main" style={{
        flex: 1,
        maxWidth: 1440,
        width: "100%",
        margin: "0 auto",
        padding: "18px 24px 40px",
      }}>
        {showAdmin ? (
          window.AdminView ? (
            <window.AdminView
              api={apiFetch}
              authUser={authUser}
              showToast={showToast}
              onClose={() => setShowAdmin(false)}
            />
          ) : (
            <div style={{padding:48, textAlign:"center", color:"#ef4444", fontSize:15}}>
              ❌ admin.jsx 로드 실패
            </div>
          )
        ) : showSettings ? (
          <SettingsView
            db={db}
            setModal={setModal}
            tweaks={tweaks}
            setTweak={setTweak}
            onClose={() => setShowSettings(false)}
            dispatch={dispatch}
            showToast={showToast}
          />
        ) : tab === "master" ? (
          openSeries && currentSeries ? (
            <SeriesDetailView
              series={currentSeries} ip={currentIp} db={db}
              dispatch={enhancedDispatch}
              onBack={() => setOpenSeries(null)}
              setModal={setModal}
              density={tweaks.density}
              viewMode={tweaks.viewMode === "group" ? "grid" : tweaks.viewMode}
              onSetViewMode={(v) => setTweak("viewMode", v)}
              groupVariants={tweaks.groupVariants || tweaks.viewMode === "group"}
              onSetGroupVariants={(b) => setTweak({ groupVariants: b, viewMode: tweaks.viewMode === "group" ? "grid" : tweaks.viewMode })}
              showNumbers={tweaks.showNumbers}
              showTags={tweaks.showTags}
              showPrice={tweaks.showPrice}
              currency={tweaks.currency}
            />
          ) : openIp && currentIp ? (
            <IpDetailView
              ip={currentIp} db={db}
              onBack={() => setOpenIp(null)}
              onOpenSeries={(id) => setOpenSeries(id)}
              setModal={setModal}
              density={tweaks.density}
              showNumbers={tweaks.showNumbers}
              showTags={tweaks.showTags}
              showPrice={tweaks.showPrice}
              currency={tweaks.currency}
            />
          ) : (
            <MasterTab db={db} dispatch={enhancedDispatch}
              onOpenIp={(id) => setOpenIp(id)}
              onOpenSeries={(id) => setOpenSeries(id)}
              setModal={setModal}
            />
          )
        ) : tab === "sleeve" ? (
          SleeveTabComp ? (
            <SleeveErrorBoundary>
              <SleeveTabComp db={db} dispatch={enhancedDispatch} showToast={showToast}/>
            </SleeveErrorBoundary>
          ) : (
            <div style={{padding:48, textAlign:"center", color:"#ef4444", fontSize:15}}>
              ❌ sleeve.jsx 로드 실패<br/>
              <span style={{fontSize:12, color:"#8888aa"}}>
                브라우저 F12 → Console 탭에서 오류를 확인하세요
              </span>
            </div>
          )
        ) : (
          openAlbum && currentAlbum ? (
            <AlbumDetailView album={currentAlbum} db={db} dispatch={enhancedDispatch}
              onBack={() => setOpenAlbum(null)}
              setModal={setModal}
              density={tweaks.density}
              showNumbers={tweaks.showNumbers}
              showTags={tweaks.showTags}
              showPrice={tweaks.showPrice}
              currency={tweaks.currency}
              showToast={showToast}
            />
          ) : (
            <AlbumTab db={db} onOpenAlbum={(id) => setOpenAlbum(id)} setModal={setModal}/>
          )
        )}
      </main>

      {/* 모달 라우터 */}
      <ModalRouter
        modal={modal}
        closeModal={closeModal}
        db={db}
        dispatch={enhancedDispatch}
        setModal={setModal}
        showToast={showToast}
      />

      {/* 인앱 위키(도움말) */}
      {showHelp && window.WikiView && (
        <window.WikiView onClose={() => setShowHelp(false)}/>
      )}

      {/* 토스트 */}
      {toast && (
        <Toast key={toast.id} msg={toast.msg} kind={toast.kind} accent={theme.accent}/>
      )}

      {/* Tweaks */}
      <DogamTweaks tweaks={tweaks} setTweak={setTweak}/>

      {/* 글로벌 스타일 */}
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(.96) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        @keyframes toastIn {
          from { opacity: 0; transform: translate(-50%, 20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes ownedPop {
          0% { transform: scale(1); }
          40% { transform: scale(1.06); box-shadow: 0 0 0 6px ${theme.accent}33; }
          100% { transform: scale(1); }
        }
        .dogam-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,.35);
          border-color: ${theme.borderHi} !important;
        }
        .dogam-ip-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 32px rgba(0,0,0,.35);
        }
        .dogam-album-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(0,0,0,.35);
        }
        ::selection { background: ${theme.accent}55; }
        input::placeholder, textarea::placeholder { color: ${theme.muted}; }
        select { background: ${theme.sur2}; color: ${theme.text}; }
        /* 스크롤바 */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${theme.border}; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: ${theme.borderHi}; }
      `}</style>
    </div>
  );
};

// ============ 로그인 화면 ============
const LoginScreen = ({ onLogin }) => {
  const [tab, setTab] = React.useState("social");       // "social" | "local"
  const [localMode, setLocalMode] = React.useState("login"); // "login" | "register"
  const [error, setError] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const [loginId, setLoginId] = React.useState("");
  const [loginPw, setLoginPw] = React.useState("");

  const [regId, setRegId] = React.useState("");
  const [regNick, setRegNick] = React.useState("");
  const [regPw, setRegPw] = React.useState("");
  const [regPw2, setRegPw2] = React.useState("");

  const [regOpen, setRegOpen] = React.useState(true);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ae = params.get("auth_error");
    if (ae) {
      if (ae === "registration_closed") setError("현재 신규 가입이 비활성화되어 있습니다. 관리자에게 문의하세요.");
      else if (ae.endsWith("_not_configured")) setError("해당 소셜 로그인이 설정되지 않았습니다.");
      else setError("소셜 로그인에 실패했습니다. 다시 시도해주세요.");
      history.replaceState(null, "", window.location.pathname);
    }
    // 가입 정책 조회 — 닫혀 있으면 회원가입 UI 숨김
    fetch(`${API_BASE}/auth/registration-status`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setRegOpen(d.mode !== "closed"); })
      .catch(() => {});
  }, []);

  const handleAuthResult = async (data) => {
    localStorage.setItem(LS_AT, data.access_token);
    if (data.refresh_token) localStorage.setItem(LS_RT, data.refresh_token);
    const user = await apiFetch("/auth/me");
    if (user) onLogin(user);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !loginPw) { setError("아이디와 비밀번호를 입력해주세요"); return; }
    setError(null); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginId.trim(), password: loginPw }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "로그인에 실패했습니다"); return; }
      await handleAuthResult(data);
    } catch { setError("서버 오류가 발생했습니다"); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    if (!regId.trim()) { setError("아이디를 입력해주세요"); return; }
    if (!regNick.trim()) { setError("닉네임을 입력해주세요"); return; }
    if (!regPw) { setError("비밀번호를 입력해주세요"); return; }
    if (regPw !== regPw2) { setError("비밀번호가 일치하지 않습니다"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: regId.trim(), nickname: regNick.trim(), password: regPw }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "회원가입에 실패했습니다"); return; }
      await handleAuthResult(data);
    } catch { setError("서버 오류가 발생했습니다"); }
    finally { setLoading(false); }
  };

  const inp = {
    width:"100%", padding:"10px 12px", borderRadius:8, border:"1px solid #2a2a38",
    background:"#0c0c14", color:"#e4e0d4", fontSize:14, fontFamily:"inherit",
    outline:"none", boxSizing:"border-box", transition:"border-color .15s",
  };
  const focusGold = e => { e.target.style.borderColor = "#facc15"; };
  const blurGray  = e => { e.target.style.borderColor = "#2a2a38"; };

  return (
    <div className="dogam-app-root" style={{ display:"flex", alignItems:"center", justifyContent:"center",
      background:"#0c0c14", fontFamily:"'Noto Sans KR','Pretendard',sans-serif", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380, background:"#131318", border:"1px solid #222230",
        borderRadius:16, padding:"32px 28px", boxShadow:"0 20px 60px rgba(0,0,0,.5)" }}>

        {/* 로고 */}
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:24 }}>
          <div style={{ width:40, height:40, borderRadius:10, background:"linear-gradient(135deg,#facc15,#facc1588)",
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, fontWeight:900, color:"#0a0a14" }}>◈</div>
          <div>
            <div style={{ fontSize:18, fontWeight:800, color:"#e4e0d4", letterSpacing:-.3 }}>도감</div>
            <div style={{ fontSize:10, color:"#686880", fontWeight:600, letterSpacing:1, textTransform:"uppercase" }}>DOGAM</div>
          </div>
        </div>

        {/* 탭 선택 */}
        <div style={{ display:"flex", borderRadius:8, background:"#0c0c14", padding:3, marginBottom:20, border:"1px solid #222230" }}>
          {[["social","소셜 로그인"],["local","아이디로 시작"]].map(([key, label]) => (
            <button key={key} onClick={() => { setTab(key); setError(null); }}
              style={{ flex:1, padding:"7px 0", borderRadius:6, border:"none", cursor:"pointer",
                fontFamily:"inherit", fontSize:13, fontWeight:700, transition:"all .14s",
                background: tab===key ? "#1c1c28" : "transparent",
                color: tab===key ? "#facc15" : "#686880",
                boxShadow: tab===key ? "0 1px 4px rgba(0,0,0,.4)" : "none" }}>
              {label}
            </button>
          ))}
        </div>

        {/* 에러 */}
        {error && (
          <div style={{ padding:"10px 12px", borderRadius:8, background:"rgba(224,85,85,.12)",
            border:"1px solid rgba(224,85,85,.3)", color:"#e05555", fontSize:13, marginBottom:16 }}>
            {error}
          </div>
        )}

        {/* ── 소셜 탭 ── */}
        {tab === "social" && (
          <>
            <div style={{ fontSize:13, color:"#686880", marginBottom:18, lineHeight:1.6 }}>
              소셜 계정으로 로그인하면 데이터가 서버에 안전하게 저장됩니다.
            </div>
            <a href="/api/auth/kakao"
              style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10,
                width:"100%", padding:"12px 0", borderRadius:10, background:"#FEE500", color:"#000",
                fontWeight:700, fontSize:15, textDecoration:"none", marginBottom:10,
                transition:"opacity .15s", boxSizing:"border-box" }}
              onMouseEnter={e=>e.currentTarget.style.opacity=".85"}
              onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
              <span style={{ fontSize:18 }}>💬</span>카카오로 계속하기
            </a>
            <a href="/api/auth/google"
              style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10,
                width:"100%", padding:"12px 0", borderRadius:10, background:"#fff", color:"#333",
                fontWeight:700, fontSize:15, textDecoration:"none", border:"1px solid #e0e0e0",
                transition:"opacity .15s", boxSizing:"border-box" }}
              onMouseEnter={e=>e.currentTarget.style.opacity=".85"}
              onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
              <span style={{ fontSize:18 }}>🔵</span>Google로 계속하기
            </a>
          </>
        )}

        {/* ── 아이디 로그인 탭 ── */}
        {tab === "local" && localMode === "login" && (
          <form onSubmit={handleLogin}>
            <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:14 }}>
              <input value={loginId} onChange={e=>setLoginId(e.target.value)}
                placeholder="아이디" autoFocus autoComplete="username"
                style={inp} onFocus={focusGold} onBlur={blurGray}/>
              <input value={loginPw} onChange={e=>setLoginPw(e.target.value)}
                placeholder="비밀번호" type="password" autoComplete="current-password"
                style={inp} onFocus={focusGold} onBlur={blurGray}/>
            </div>
            <button type="submit" disabled={loading}
              style={{ width:"100%", padding:"11px 0", borderRadius:10, border:"none",
                background:"#facc15", color:"#0a0a14", fontWeight:700, fontSize:15,
                cursor:loading?"not-allowed":"pointer", opacity:loading?.7:1, fontFamily:"inherit" }}>
              {loading ? "로그인 중…" : "로그인"}
            </button>
            <div style={{ marginTop:16, textAlign:"center", fontSize:13, color:"#686880" }}>
              {regOpen ? (
                <>계정이 없으신가요?{" "}
                <button type="button" onClick={() => { setLocalMode("register"); setError(null); }}
                  style={{ background:"none", border:"none", color:"#facc15", fontWeight:700,
                    cursor:"pointer", fontFamily:"inherit", fontSize:13, padding:0 }}>
                  회원가입
                </button></>
              ) : (
                <span style={{ color:"#46465e" }}>신규 가입이 비활성화되어 있습니다</span>
              )}
            </div>
          </form>
        )}

        {/* ── 회원가입 탭 ── */}
        {tab === "local" && localMode === "register" && regOpen && (
          <form onSubmit={handleRegister}>
            <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:14 }}>
              <div>
                <input value={regId} onChange={e=>setRegId(e.target.value)}
                  placeholder="아이디 (영문·숫자·밑줄, 3~20자)" autoFocus autoComplete="username"
                  style={inp} onFocus={focusGold} onBlur={blurGray}/>
                <div style={{ fontSize:11, color:"#46465e", marginTop:4, paddingLeft:2 }}>
                  영문 소문자, 숫자, 밑줄(_)만 사용 가능합니다
                </div>
              </div>
              <input value={regNick} onChange={e=>setRegNick(e.target.value)}
                placeholder="닉네임 (표시 이름)" autoComplete="nickname"
                style={inp} onFocus={focusGold} onBlur={blurGray}/>
              <input value={regPw} onChange={e=>setRegPw(e.target.value)}
                placeholder="비밀번호 (8자 이상)" type="password" autoComplete="new-password"
                style={inp} onFocus={focusGold} onBlur={blurGray}/>
              <input value={regPw2} onChange={e=>setRegPw2(e.target.value)}
                placeholder="비밀번호 확인" type="password" autoComplete="new-password"
                style={{ ...inp, borderColor: regPw2 && regPw !== regPw2 ? "#e05555" : "#2a2a38" }}
                onFocus={focusGold} onBlur={blurGray}/>
            </div>
            <button type="submit" disabled={loading}
              style={{ width:"100%", padding:"11px 0", borderRadius:10, border:"none",
                background:"#facc15", color:"#0a0a14", fontWeight:700, fontSize:15,
                cursor:loading?"not-allowed":"pointer", opacity:loading?.7:1, fontFamily:"inherit" }}>
              {loading ? "가입 중…" : "가입하기"}
            </button>
            <div style={{ marginTop:16, textAlign:"center", fontSize:13, color:"#686880" }}>
              이미 계정이 있으신가요?{" "}
              <button type="button" onClick={() => { setLocalMode("login"); setError(null); }}
                style={{ background:"none", border:"none", color:"#facc15", fontWeight:700,
                  cursor:"pointer", fontFamily:"inherit", fontSize:13, padding:0 }}>
                로그인
              </button>
            </div>
          </form>
        )}

        <div style={{ marginTop:24, fontSize:11, color:"#46465e", textAlign:"center", lineHeight:1.6 }}>
          로그인 시 서비스 이용약관 및 개인정보처리방침에 동의합니다.
        </div>
      </div>
    </div>
  );
};

// ============ 헤더 ============
const Header = ({ tab, setTab, onLogoClick, accent, db, onOpenSettings, onOpenAdmin, onOpenHelp, authUser, onLogout }) => {
  const theme = window.__theme || T;
  const allItems = db.items;
  const owned = allItems.filter(i => i.owned).length;

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 50,
      flexShrink: 0,
      background: `${theme.bg}ee`,
      backdropFilter: "blur(12px)",
      WebkitBackdropFilter: "blur(12px)",
      borderBottom: `1px solid ${theme.border}`,
    }}>
      <div className="dogam-header-inner" style={{
        maxWidth: 1440, margin: "0 auto",
        padding: "0 24px",
        height: 54,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 12,
      }}>
        <button onClick={onLogoClick} style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "transparent", border: "none", padding: 0,
          cursor: "pointer", fontFamily: "inherit",
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: `linear-gradient(135deg, ${accent}, ${accent}aa)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#0a0a14", fontSize: 18, fontWeight: 900,
            boxShadow: `0 4px 12px ${accent}44`,
          }}>◈</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <span style={{ fontSize: 16, fontWeight: 800, color: theme.text, letterSpacing: -0.3, lineHeight: 1 }}>도감</span>
            <span className="dogam-logo-sub" style={{ fontSize: 9, color: theme.muted, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>DOGAM</span>
          </div>
        </button>

        {/* 탭 전환 */}
        <nav style={{
          display: "flex", gap: 4,
          padding: 4, borderRadius: 10,
          background: theme.sur,
          border: `1px solid ${theme.border}`,
        }}>
          {[
            ["master", "🗂", "마스터"],
            ["album", "📚", "앨범"],
            ["sleeve", "🃏", "슬리브"],
          ].map(([k, ic, n]) => (
            <button key={k} onClick={() => setTab(k)} style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              padding: "6px 12px", borderRadius: 7,
              background: tab === k ? theme.sur2 : "transparent",
              border: "none",
              color: tab === k ? theme.text : theme.sub,
              fontSize: 12, fontWeight: 700, cursor: "pointer",
              fontFamily: "inherit",
              transition: "background .15s, color .15s",
            }}>
              <span>{ic}</span>
              <span className="dogam-tab-text">{n}</span>
            </button>
          ))}
        </nav>

        {/* 우측: 통계 + 설정 */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div className="dogam-header-stats" style={{
            display: "flex", alignItems: "center", gap: 8,
            fontSize: 11, color: theme.sub,
            padding: "6px 10px", borderRadius: 8,
            background: theme.sur, border: `1px solid ${theme.border}`,
          }}>
            <span style={{ color: accent, fontSize: 13, fontWeight: 800 }}>{owned}</span>
            <span style={{ color: theme.muted }}>/ {allItems.length}</span>
          </div>
          {authUser && window.NotificationBell && <window.NotificationBell authUser={authUser} accent={accent}/>}
          {authUser?.role === "master" && (
            <button onClick={onOpenAdmin} title="관리자" style={{
              width: 32, height: 32, borderRadius: 8,
              background: `${accent}18`, border: `1px solid ${accent}55`,
              color: accent, cursor: "pointer", fontFamily: "inherit",
              fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center",
              transition: "color .15s, background .15s, border-color .15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = `${accent}28`; }}
            onMouseLeave={e => { e.currentTarget.style.background = `${accent}18`; }}
            >👑</button>
          )}
          <button onClick={onOpenHelp} title="도움말 · 위키" style={{
            width: 32, height: 32, borderRadius: 8,
            background: theme.sur, border: `1px solid ${theme.border}`,
            color: theme.sub, cursor: "pointer", fontFamily: "inherit",
            fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center",
            transition: "color .15s, background .15s, border-color .15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.color = theme.text; e.currentTarget.style.borderColor = theme.borderHi; }}
          onMouseLeave={e => { e.currentTarget.style.color = theme.sub; e.currentTarget.style.borderColor = theme.border; }}
          >📖</button>
          <button onClick={onOpenSettings} title="설정" style={{
            width: 32, height: 32, borderRadius: 8,
            background: theme.sur, border: `1px solid ${theme.border}`,
            color: theme.sub, cursor: "pointer", fontFamily: "inherit",
            fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center",
            transition: "color .15s, background .15s, border-color .15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.color = theme.text; e.currentTarget.style.borderColor = theme.borderHi; }}
          onMouseLeave={e => { e.currentTarget.style.color = theme.sub; e.currentTarget.style.borderColor = theme.border; }}
          >⚙</button>
          {authUser && (
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              {authUser.avatarUrl
                ? <img src={authUser.avatarUrl} alt="" style={{ width:28, height:28, borderRadius:"50%", border:`1px solid ${theme.border}`, objectFit:"cover" }}/>
                : <div style={{ width:28, height:28, borderRadius:"50%", background:theme.sur2, border:`1px solid ${theme.border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13 }}>👤</div>
              }
              <button onClick={onLogout} title="로그아웃" style={{
                padding:"4px 10px", borderRadius:7, background:"transparent",
                border:`1px solid ${theme.border}`, color:theme.muted,
                cursor:"pointer", fontSize:11, fontFamily:"inherit",
              }}>로그아웃</button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 520px) {
          .dogam-tab-text { display: none; }
        }
      `}</style>
    </header>
  );
};

// ============ 설정 페이지 ============
const SettingSection = ({ title, icon, children }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      background: theme.sur,
      border: `1px solid ${theme.border}`,
      borderRadius: 14,
      overflow: "hidden",
      marginBottom: 16,
    }}>
      <div style={{
        padding: "12px 18px",
        borderBottom: `1px solid ${theme.border}`,
        display: "flex", alignItems: "center", gap: 8,
        background: theme.sur2,
      }}>
        <span style={{ fontSize: 15 }}>{icon}</span>
        <span style={{ fontSize: 14, fontWeight: 800, color: theme.text, letterSpacing: -0.2 }}>{title}</span>
      </div>
      <div style={{ padding: "0 18px" }}>{children}</div>
    </div>
  );
};

const SettingRow = ({ label, hint, children, last }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      gap: 16, padding: "12px 0",
      borderBottom: last ? "none" : `1px solid ${theme.border}`,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: theme.text }}>{label}</div>
        {hint && <div style={{ fontSize: 11, color: theme.muted, marginTop: 2, lineHeight: 1.4 }}>{hint}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
};

const SettingsView = ({ db, setModal, tweaks, setTweak, onClose, dispatch, showToast }) => {
  const theme = window.__theme || T;
  const importRef = React.useRef(null);
  const [settingsTab, setSettingsTab] = React.useState("appearance");

  const exportDb = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dogam-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
    showToast("✓ 내보내기 완료", "success");
  };

  const importDb = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.ips && data.series && data.items) {
          dispatch({ type: "INIT", payload: {
            albums: [], albumRefs: [],
            sleeves: [], sleeveKits: [],
            cardStandards: window.SL_BUILTIN_STANDARDS || [],
            sets: [],
            ...data,
          } });
          showToast("✓ 데이터 불러오기 완료", "success");
          onClose();
        } else {
          showToast("올바른 도감 파일이 아닙니다", "error");
        }
      } catch {
        showToast("파일을 읽을 수 없습니다", "error");
      }
    };
    r.readAsText(file);
  };

  const RadioGroup = ({ value, onChange, options }) => (
    <div style={{ display: "flex", gap: 4 }}>
      {options.map(([v, n]) => (
        <button key={v} onClick={() => onChange(v)} style={{
          padding: "6px 11px", borderRadius: 7,
          background: value === v ? `${theme.accent}22` : theme.sur2,
          border: `1px solid ${value === v ? theme.accent : theme.border}`,
          color: value === v ? theme.accent : theme.sub,
          fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
          transition: "all .15s",
        }}>{n}</button>
      ))}
    </div>
  );

  const TABS = [
    { id: "appearance", icon: "🎨", label: "외관" },
    { id: "rarity",     icon: "✨", label: "레어도" },
    { id: "share",      icon: "🔗", label: "공유" },
    { id: "shortcuts",  icon: "⌨",  label: "단축키" },
    { id: "data",       icon: "💾", label: "데이터" },
  ];

  return (
    <div>
      {/* 페이지 헤더 */}
      <div style={{ marginBottom: 20 }}>
        <button onClick={onClose} style={{
          background: "transparent", border: "none", color: theme.sub,
          cursor: "pointer", fontSize: 12, padding: 0, marginBottom: 10,
          display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "inherit",
        }}>‹ 돌아가기</button>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: theme.text, letterSpacing: -0.6, margin: 0 }}>설정</h1>
          <span style={{ fontSize: 12, color: theme.muted }}>도감 환경 설정</span>
        </div>
      </div>

      {/* 탭 바 */}
      <div style={{
        display: "flex", gap: 2,
        borderBottom: `1px solid ${theme.border}`,
        marginBottom: 20,
      }}>
        {TABS.map(({ id, icon, label }) => {
          const active = settingsTab === id;
          return (
            <button key={id} onClick={() => setSettingsTab(id)} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "9px 14px",
              background: "transparent", border: "none",
              borderBottom: active ? `2px solid ${theme.accent}` : "2px solid transparent",
              marginBottom: -1,
              color: active ? theme.accent : theme.sub,
              fontSize: 13, fontWeight: active ? 700 : 600,
              cursor: "pointer", fontFamily: "inherit",
              transition: "color .15s",
            }}>
              <span style={{ fontSize: 14 }}>{icon}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* 탭 콘텐츠 */}
      {settingsTab === "share" && (window.ShareManager ? <window.ShareManager showToast={showToast}/> : null)}
      {settingsTab === "appearance" && (
        <SettingSection title="외관" icon="🎨">
          <SettingRow label="언어" hint="앱 표시 언어">
            <RadioGroup value={tweaks.language || "ko"} onChange={v => setTweak("language", v)}
              options={OPT_LANGUAGE}/>
          </SettingRow>
          <SettingRow label="테마" hint="앱 전체 배경 모드">
            <RadioGroup value={tweaks.theme} onChange={v => setTweak("theme", v)}
              options={[["dark","다크"],["light","라이트"]]}/>
          </SettingRow>
          <SettingRow label="액센트 컬러" hint="버튼·진행바·강조색에 적용">
            <div style={{ display: "flex", gap: 8 }}>
              {["#facc15","#4a9eff","#c084fc","#f472b6","#4ade80"].map(c => (
                <button key={c} onClick={() => setTweak("accentColor", c)} style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: c, border: "none", cursor: "pointer", padding: 0,
                  outline: tweaks.accentColor === c ? `2px solid ${c}` : "none",
                  outlineOffset: 3, transition: "outline .1s",
                }}/>
              ))}
            </div>
          </SettingRow>
          <SettingRow label="아이템 밀도" hint="시리즈 상세 카드 크기">
            <RadioGroup value={tweaks.density} onChange={v => setTweak("density", v)}
              options={OPT_DENSITY}/>
          </SettingRow>
          <SettingRow label="시리즈 뷰" hint="그리드 · 리스트 · 카드">
            <RadioGroup value={tweaks.viewMode === "group" ? "grid" : tweaks.viewMode} onChange={v => setTweak("viewMode", v)}
              options={OPT_VIEWMODE}/>
          </SettingRow>
          <SettingRow label="변형 그룹 묶기" hint="같은 번호의 레어도 변형을 한 그룹으로 (그리드·리스트 공통)">
            <Toggle value={tweaks.groupVariants || tweaks.viewMode === "group"}
              onChange={b => setTweak({ groupVariants: b, viewMode: tweaks.viewMode === "group" ? "grid" : tweaks.viewMode })}
              color={theme.accent}/>
          </SettingRow>
          <SettingRow label="번호 표시" hint="카드에 시리즈 번호 오버레이">
            <Toggle value={tweaks.showNumbers} onChange={v => setTweak("showNumbers", v)} color={theme.accent}/>
          </SettingRow>
          <SettingRow label="태그 표시" hint="카드 하단 태그 목록">
            <Toggle value={tweaks.showTags} onChange={v => setTweak("showTags", v)} color={theme.accent}/>
          </SettingRow>
          <SettingRow label="가격 표시" hint="카드 및 리스트에 가격 표시">
            <Toggle value={tweaks.showPrice} onChange={v => setTweak("showPrice", v)} color={theme.accent}/>
          </SettingRow>
          <SettingRow label="화폐 단위" hint="가격 앞뒤에 붙는 통화 기호">
            <RadioGroup value={tweaks.currency} onChange={v => setTweak("currency", v)}
              options={[["원","원"],["₩","₩"],["$","$"],["¥","¥"]]}/>
          </SettingRow>
          <SettingRow label="호버 효과" hint="카드 마우스오버 애니메이션" last>
            <Toggle value={tweaks.novelEffects} onChange={v => setTweak("novelEffects", v)} color={theme.accent}/>
          </SettingRow>
        </SettingSection>
      )}

      {settingsTab === "rarity" && (
        <SettingSection title="레어도 관리" icon="✨">
          <div style={{ padding: "14px 0 4px" }}>
            <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5, marginBottom: 14 }}>
              IP별 레어도 풀과 색상·아이콘·가중치·효과를 관리합니다.
              레어도명 변경 시 해당 IP의 아이템에 자동 반영됩니다.
            </div>
            <RarityTab db={db} setModal={setModal} compact/>
          </div>
        </SettingSection>
      )}

      {settingsTab === "shortcuts" && (
        <SettingSection title="단축키" icon="⌨">
          <div style={{ padding: "14px 0" }}>
            <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.6, marginBottom: 16 }}>
              텍스트 입력 중이거나 모달이 열려있을 때는 단축키가 비활성화됩니다.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {[
                ["N", "새 항목 추가", "IP 목록 → IP 추가 · IP 상세 → 시리즈 추가 · 시리즈 상세 → 아이템 추가 · 앨범 → 앨범/담기"],
                ["Esc", "이전 화면으로", "시리즈·IP·앨범 상세에서 뒤로가기"],
                ["Esc", "모달 닫기", "모달이 열려있을 때 (모달 자체 처리)"],
              ].map(([key, desc, ctx], i, arr) => (
                <div key={i} style={{
                  display: "grid", gridTemplateColumns: "72px 1fr 1fr",
                  gap: 16, padding: "12px 0", alignItems: "start",
                  borderBottom: i < arr.length - 1 ? `1px solid ${theme.border}` : "none",
                }}>
                  <div>
                    <kbd style={{
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      minWidth: 36, padding: "4px 10px", borderRadius: 6,
                      background: theme.sur2, border: `1px solid ${theme.borderHi}`,
                      fontSize: 11, fontWeight: 800, fontFamily: "ui-monospace, monospace",
                      color: theme.text, letterSpacing: 0.3,
                      boxShadow: `0 2px 0 ${theme.border}`,
                    }}>{key}</kbd>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.text }}>{desc}</div>
                  <div style={{ fontSize: 11, color: theme.muted, lineHeight: 1.5 }}>{ctx}</div>
                </div>
              ))}
            </div>
          </div>
        </SettingSection>
      )}

      {settingsTab === "data" && (
        <SettingSection title="데이터" icon="💾">
          <SettingRow label="내보내기 (Export)" hint="전체 도감 데이터를 JSON 파일로 저장합니다">
            <BtnGhost label="JSON 내보내기" size="sm" onClick={exportDb}/>
          </SettingRow>
          <SettingRow label="불러오기 (Import)" hint="이전에 내보낸 JSON 파일로 복원합니다 · 현재 데이터가 덮어씌워집니다" last>
            <BtnGhost label="JSON 불러오기" size="sm" onClick={() => importRef.current?.click()}/>
          </SettingRow>
          <input ref={importRef} type="file" accept=".json,application/json" style={{ display: "none" }}
            onChange={(e) => { importDb(e.target.files?.[0]); e.target.value = ""; }}/>
        </SettingSection>
      )}
    </div>
  );
};

// ============ 모달 라우터 ============
const ModalRouter = ({ modal, closeModal, db, dispatch, setModal, showToast }) => {
  if (!modal) return null;

  const ip = modal.item?.ipId ? db.ips.find(x => x.id === modal.item.ipId) : modal.parentIp;
  const series = modal.item?.seriesId ? db.series.find(x => x.id === modal.item.seriesId) : modal.parentSeries;

  switch (modal.type) {
    case "ip-add":
      return <IpModal onClose={closeModal}
        onSave={(p) => { dispatch({ type: "ADD_IP", payload: p }); closeModal(); showToast("✓ IP 추가됨", "success"); }}/>;
    case "ip-edit":
      return <IpModal ip={modal.item} onClose={closeModal}
        onSave={(p, propagation) => {
          dispatch({ type: "UPD_IP_PROPAGATE", payload: { ip: p, ...(propagation || {}) } });
          closeModal();
          const r = propagation?.renames || {};
          const renameCount = Object.keys(r).length;
          showToast(renameCount > 0 ? `✓ 저장됨 · ${renameCount}개 레어도 일괄 반영` : "✓ 저장됨", "success");
        }}
        onDelete={() => { setModal({ type: "confirm-del-ip", item: modal.item }); }}
      />;

    case "series-add":
      return <SeriesModal ip={modal.parentIp} onClose={closeModal}
        onSave={(p, ipPatch) => {
          if (ipPatch) dispatch({ type: "UPD_IP", payload: ipPatch });
          dispatch({ type: "ADD_SERIES", payload: { ...p, ipId: modal.parentIp.id } });
          closeModal();
          showToast("✓ 시리즈 추가됨", "success");
        }}/>;
    case "series-edit":
      return <SeriesModal series={modal.item} ip={modal.parentIp} onClose={closeModal}
        onSave={(p, ipPatch) => {
          if (ipPatch) dispatch({ type: "UPD_IP", payload: ipPatch });
          dispatch({ type: "UPD_SERIES", payload: p });
          closeModal();
          showToast("✓ 저장됨", "success");
        }}
        onDelete={() => setModal({ type: "confirm-del-series", item: modal.item })}
      />;

    case "set-lib":
      return window.SetLibraryModal
        ? <window.SetLibraryModal db={db} onClose={closeModal} showToast={showToast}
            onEdit={(s) => setModal({ type: "set-edit", item: s })}
            onNew={() => setModal({ type: "set-edit" })}
            onApply={(s) => setModal({ type: "set-apply", item: s })}
            onImport={(p) => { dispatch({ type: "ADD_SET", payload: p }); showToast("✓ 세트를 가져왔어요", "success"); }}/>
        : null;
    case "set-apply":
      return window.ApplySetWizard
        ? <window.ApplySetWizard db={db} api={apiFetch} dispatch={dispatch}
            set={modal.item} targetSeries={modal.parentSeries}
            showToast={showToast} onClose={closeModal}/>
        : null;
    case "set-edit":
      return window.SetEditModal
        ? <window.SetEditModal set={modal.item} api={apiFetch} showToast={showToast} onClose={closeModal}
            onSave={(p) => {
              if (modal.item) dispatch({ type: "UPD_SET", payload: { ...modal.item, ...p } });
              else dispatch({ type: "ADD_SET", payload: p });
              closeModal();
              showToast("✓ 세트 저장됨", "success");
            }}/>
        : null;

    case "item-add":
      return <ItemEditModal ip={modal.parentIp} series={modal.parentSeries} allItems={db.items} sets={db.sets}
        onClose={closeModal}
        onSave={(p) => { dispatch({ type: "ADD_ITEM", payload: p }); closeModal(); showToast("✓ 아이템 추가됨", "success"); }}
      />;
    case "item-bulk":
      return window.BulkAddModal
        ? <window.BulkAddModal parentIp={modal.parentIp} parentSeries={modal.parentSeries} sets={db.sets}
            api={apiFetch} dispatch={dispatch} closeModal={closeModal} showToast={showToast}/>
        : null;
    case "item-edit":
      return <ItemEditModal item={modal.item} ip={ip} series={series} allItems={db.items} sets={db.sets}
        onClose={closeModal}
        onSave={(p) => { dispatch({ type: "UPD_ITEM", payload: p }); closeModal(); showToast("✓ 저장됨", "success"); }}
        onDelete={() => setModal({ type: "confirm-del-item", item: modal.item })}
      />;
    case "item-bulk-edit": {
      const seriesItems = db.items.filter(i => i.seriesId === modal.parentSeries?.id);
      return <BulkEditModal items={seriesItems} ip={modal.parentIp}
        onClose={closeModal}
        onApply={(idsArr, patch, addTags) => {
          const sel = new Set(idsArr);
          let n = 0;
          db.items.forEach(it => {
            if (!sel.has(it.id)) return;
            const tags = (addTags && addTags.length)
              ? [...new Set([...(it.tags || []), ...addTags])]
              : it.tags;
            dispatch({ type: "UPD_ITEM", payload: { ...it, ...patch, tags } });
            n++;
          });
          closeModal();
          showToast(`✓ ${n}개 수정됨`, "success");
        }}
      />;
    }

    case "item-detail":
      return <ItemDetailModal item={modal.item} ip={ip} series={series}
        onClose={closeModal}
        onEdit={() => setModal({ type: "item-edit", item: modal.item })}
        onToggleOwned={(it) => { dispatch({ type: "TOGGLE_OWNED", payload: it }); setModal({ type: "item-detail", item: { ...it, owned: !it.owned, quantity: !it.owned ? (it.quantity||1) : 0 }}); }}
        onDelete={() => setModal({ type: "confirm-del-item", item: modal.item })}
        onAddToAlbum={() => setModal({ type: "select-album", item: modal.item })}
      />;

    case "group-variants":
      return window.GroupVariantsModal
        ? <window.GroupVariantsModal db={db} itemIds={modal.itemIds} ip={ip} series={series}
            density={modal.density} showNumbers={modal.showNumbers} showTags={modal.showTags} showPrice={modal.showPrice} currency={modal.currency}
            onClose={closeModal}
            onDetail={(it) => setModal({ type: "item-detail", item: it })}
            onToggleOwned={(it) => dispatch({ type: "TOGGLE_OWNED", payload: it })}/>
        : null;

    case "album-add":
      return <AlbumModal onClose={closeModal}
        onSave={(p) => { dispatch({ type: "ADD_ALBUM", payload: p }); closeModal(); showToast("✓ 앨범 만들기 완료", "success"); }}/>;
    case "album-edit":
      return <AlbumModal album={modal.item} onClose={closeModal}
        onSave={(p) => { dispatch({ type: "UPD_ALBUM", payload: p }); closeModal(); showToast("✓ 저장됨", "success"); }}
        onDelete={() => setModal({ type: "confirm-del-album", item: modal.item })}
      />;
    case "album-share":
      return window.AlbumShareModal
        ? <window.AlbumShareModal album={modal.item} api={apiFetch} showToast={showToast} onClose={closeModal}/>
        : null;
    case "album-pick":
      return <AlbumPickerModal db={db} album={modal.item}
        onClose={closeModal}
        onAdd={(itemIds) => { dispatch({ type: "ADD_ALBUM_REFS", payload: { albumId: modal.item.id, itemIds } }); showToast(`✓ ${itemIds.length}개 담김`, "success"); }}
      />;
    case "select-album":
      return <SelectAlbumModal db={db} item={modal.item} onClose={closeModal}
        onSelect={(albumId) => {
          const exists = db.albumRefs.find(r => r.albumId === albumId && r.itemId === modal.item.id);
          if (exists) { showToast("이미 담겨있어요", "info"); }
          else {
            dispatch({ type: "ADD_ALBUM_REFS", payload: { albumId, itemIds: [modal.item.id] } });
            const a = db.albums.find(x => x.id === albumId);
            showToast(`✓ 「${a?.name}」에 담음`, "success");
          }
          closeModal();
        }}
      />;

    case "confirm-del-ip":
      return <ConfirmModal title="IP 삭제"
        message={`「${modal.item.name}」을 삭제하면 하위 시리즈 ${db.series.filter(s=>s.ipId===modal.item.id).length}개, 아이템 ${db.items.filter(i=>i.ipId===modal.item.id).length}개가 함께 삭제됩니다.\n\n계속하시겠어요?`}
        confirmLabel="삭제" danger
        onConfirm={() => { dispatch({ type: "DEL_IP", payload: modal.item.id }); showToast("삭제됨", "info"); }}
        onClose={closeModal}/>;
    case "confirm-del-series":
      return <ConfirmModal title="시리즈 삭제"
        message={`「${modal.item.name}」을 삭제하면 수록 아이템 ${db.items.filter(i=>i.seriesId===modal.item.id).length}개가 함께 삭제됩니다.`}
        confirmLabel="삭제" danger
        onConfirm={() => { dispatch({ type: "DEL_SERIES", payload: modal.item.id }); showToast("삭제됨", "info"); }}
        onClose={closeModal}/>;
    case "confirm-del-item":
      return <ConfirmModal title="아이템 삭제"
        message={`「${modal.item.name}」을 삭제할까요?`}
        confirmLabel="삭제" danger
        onConfirm={() => { dispatch({ type: "DEL_ITEM", payload: modal.item.id }); showToast("삭제됨", "info"); }}
        onClose={closeModal}/>;
    case "confirm-del-album":
      return <ConfirmModal title="앨범 삭제"
        message={`「${modal.item.name}」을 삭제할까요?\n앨범만 삭제되고 아이템 원본은 유지됩니다.`}
        confirmLabel="삭제" danger
        onConfirm={() => { dispatch({ type: "DEL_ALBUM", payload: modal.item.id }); showToast("삭제됨", "info"); }}
        onClose={closeModal}/>;

    default: return null;
  }
};

// ============ 앨범 선택 (1개) ============
const SelectAlbumModal = ({ db, item, onClose, onSelect }) => {
  const theme = window.__theme || T;
  return (
    <Overlay onClose={onClose}>
      <MH title="어느 앨범에 담을까요?" subtitle={item.name} onClose={onClose}/>
      <MB>
        {db.albums.length === 0 && <Empty icon="📚" title="앨범이 없어요" sub="먼저 앨범을 만드세요"/>}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {db.albums.map(a => {
            const isIn = db.albumRefs.some(r => r.albumId === a.id && r.itemId === item.id);
            return (
              <button key={a.id} onClick={() => onSelect(a.id)} disabled={isIn} style={{
                padding: "12px 14px", borderRadius: 8,
                background: theme.sur2, border: `1px solid ${theme.border}`,
                color: isIn ? theme.muted : theme.text,
                fontSize: 13, fontWeight: 600,
                cursor: isIn ? "not-allowed" : "pointer", textAlign: "left", fontFamily: "inherit",
                display: "flex", justifyContent: "space-between", alignItems: "center",
                opacity: isIn ? 0.5 : 1,
              }}>
                <span>📚 {a.name}</span>
                {isIn && <span style={{ fontSize: 10, color: theme.muted }}>이미 담김</span>}
              </button>
            );
          })}
        </div>
      </MB>
      <MF>
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
      </MF>
    </Overlay>
  );
};

// ============ Toast ============
const Toast = ({ msg, kind, accent }) => {
  const theme = window.__theme || T;
  const c = kind === "success" ? "#4ade80" : kind === "error" ? "#ef4444" : accent;
  return (
    <div style={{
      position: "fixed", bottom: 24, left: "50%",
      transform: "translateX(-50%)",
      padding: "10px 18px", borderRadius: 999,
      background: theme.sur, color: theme.text,
      border: `1px solid ${c}66`,
      fontSize: 12, fontWeight: 700,
      boxShadow: `0 8px 24px rgba(0,0,0,.5), 0 0 0 1px ${c}22`,
      zIndex: 200,
      animation: "toastIn .25s cubic-bezier(.22,.61,.36,1)",
      maxWidth: "calc(100vw - 40px)",
      textAlign: "center",
    }}>{msg}</div>
  );
};

// ============ Tweaks 패널 ============
const DogamTweaks = ({ tweaks, setTweak }) => {
  return (
    <TweaksPanel title="Tweaks · 도감">
      <TweakSection title="외관">
        <TweakRadio label="언어" value={tweaks.language || "ko"} onChange={v => setTweak("language", v)}
          options={OPT_LANGUAGE}/>
        <TweakRadio label="테마" value={tweaks.theme} onChange={v => setTweak("theme", v)}
          options={[["dark","다크"],["light","라이트"]]}/>
        <TweakColor label="액센트" value={tweaks.accentColor} onChange={v => setTweak("accentColor", v)}
          options={["#facc15","#4a9eff","#c084fc","#f472b6","#4ade80"]}/>
      </TweakSection>
      <TweakSection title="레이아웃">
        <TweakRadio label="아이템 밀도" value={tweaks.density} onChange={v => setTweak("density", v)}
          options={OPT_DENSITY}/>
        <TweakRadio label="시리즈 뷰" value={tweaks.viewMode === "group" ? "grid" : tweaks.viewMode} onChange={v => setTweak("viewMode", v)}
          options={OPT_VIEWMODE}/>
        <TweakToggle label="변형 그룹 묶기" value={tweaks.groupVariants || tweaks.viewMode === "group"}
          onChange={b => setTweak({ groupVariants: b, viewMode: tweaks.viewMode === "group" ? "grid" : tweaks.viewMode })}/>
      </TweakSection>
      <TweakSection title="표시">
        <TweakToggle label="번호 표시" value={tweaks.showNumbers} onChange={v => setTweak("showNumbers", v)}/>
        <TweakToggle label="태그 표시" value={tweaks.showTags} onChange={v => setTweak("showTags", v)}/>
        <TweakToggle label="가격 표시" value={tweaks.showPrice} onChange={v => setTweak("showPrice", v)}/>
        <TweakRadio label="화폐 단위" value={tweaks.currency} onChange={v => setTweak("currency", v)}
          options={[{value:"원",label:"원"},{value:"₩",label:"₩"},{value:"$",label:"$"},{value:"¥",label:"¥"}]}/>
        <TweakToggle label="호버 효과" value={tweaks.novelEffects} onChange={v => setTweak("novelEffects", v)}/>
      </TweakSection>
    </TweaksPanel>
  );
};

// ============ 마운트 ============
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App/>);
