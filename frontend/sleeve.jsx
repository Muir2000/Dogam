// sleeve.jsx — 슬리브 DB 탭
// 슬리브·탑로더·자석케이스·앨범 관리 + 카드 호환 레이어 + 조합(키트)

const { useState: _uSsl, useMemo: _uMsl, useEffect: _uEsl, useRef: _uRsl, useCallback: _uCBsl } = React;

/* ═══════════════════════════════════════════
   상수 & 헬퍼
═══════════════════════════════════════════ */
const SL_GOLD = "#c9a84c";
const SL_BLUE = "#4a9eff";
const SL_GRN  = "#4ecb71";
const SL_VIO  = "#a78bfa";
const SL_RED  = "#e05555";

const SL_MATERIALS = ["PP","CPP","OPP","PET","PVC","아크릴","가죽","종이","패브릭","기타"];
const SL_ITEM_TYPES = [
  { value:"sleeve",        label:"슬리브",     icon:"🃏" },
  { value:"toploader",     label:"탑로더",     icon:"📦" },
  { value:"magnetic_case", label:"자석케이스", icon:"🧲" },
  { value:"album",         label:"앨범",       icon:"📒" },
];
const SL_TR_L = { transparent:"투명", translucent:"반투명(무색)", opaque:"불투명" };
const SL_MF_L = { none:"—", back_only:"뒷면만", both_sides:"양면" };
const SL_BD_L = { none:"—", solid_color:"단색", artwork:"그림/패턴" };

function slTypeMeta(t) { return SL_ITEM_TYPES.find(x => x.value === t) || SL_ITEM_TYPES[0]; }
function slTypeColor(t) {
  if (t === "toploader")     return SL_BLUE;
  if (t === "magnetic_case") return SL_GRN;
  if (t === "album")         return SL_VIO;
  return SL_GOLD;
}

/** 슬리브 크기(w,h)가 카드 규격 레이어 중 어디에 해당하는지 판별 */
function slGetLayers(w, h, std) {
  if (!std || !Array.isArray(std.layers) || !std.layers.length) return [];
  const wn = Number(w), hn = Number(h);
  if (!wn || !hn) return [];
  const cw = Number(std.w), ch = Number(std.h);
  if (!cw || !ch) return [];
  if (wn < cw || hn < ch) {
    return [{ id:"X", label:"미호환", color:SL_RED, desc:`카드(${cw}×${ch}mm)보다 작음` }];
  }
  const out = std.layers.filter(l => {
    const wMin = Number(l.wMin), wMax = Number(l.wMax);
    const hMin = Number(l.hMin), hMax = Number(l.hMax);
    if (!Number.isFinite(wMin) || !Number.isFinite(wMax)) return false;
    return wn >= wMin && wn <= wMax && hn >= hMin && hn <= hMax;
  });
  return out.length ? out : [{ id:"X", label:"미호환", color:SL_RED, desc:`범위 초과 (${wn}×${hn}mm)` }];
}

function slGetRepPrice(s) {
  if (s.purchaseSources?.length) {
    const min = s.purchaseSources.reduce((a,p) => p.priceAmount < a.priceAmount ? p : a, s.purchaseSources[0]);
    return { total: Number(min.priceAmount)||0, per: min.quantity ? min.priceAmount/min.quantity : null, qty: min.quantity };
  }
  return { total: Number(s.priceAmount)||0, per: s.quantity ? s.priceAmount/s.quantity : null, qty: s.quantity };
}

function slAlbumMult(sided) {
  if (sided === "double") return 2;
  if (sided === "single") return 1;
  return 0;
}

function slParsePocketLayout(str) {
  if (!str || typeof str !== "string") return 0;
  const t = str.trim().toLowerCase().replace(/\s/g,"");
  const m = t.match(/^(\d+)x(\d+)$/);
  if (m) return Number(m[1]) * Number(m[2]);
  const n = Number(t);
  return n > 0 && !Number.isNaN(n) ? n : 0;
}

function slIdGen() { return `sl-${Date.now()}-${Math.random().toString(36).slice(2,6)}`; }
function csIdGen() { return `cs-${Date.now()}-${Math.random().toString(36).slice(2,6)}`; }
function kitIdGen(){ return `kit-${Date.now()}-${Math.random().toString(36).slice(2,6)}`; }

/* ═══════════════════════════════════════════
   내장 카드 규격 초기 데이터 (data.jsx에서 INITIAL_DB에 삽입)
═══════════════════════════════════════════ */
const SL_BUILTIN_STANDARDS = [
  { id:"cs-ygo", key:"ygo", label:"유희왕", emoji:"⚔️", w:59, h:86, color:"#c9a84c", desc:"유희왕 오피셜 카드 (59×86mm)", isBuiltin:true, sort_order:1,
    layers:[
      { id:"ly-ygo-0", label:"이너 (0중)", color:SL_GRN,  wMin:60, wMax:62, hMin:87, hMax:89, range:"W 60–62 / H 87–89mm", desc:"카드에 밀착 — 이너 슬리브용", sort_order:0 },
      { id:"ly-ygo-1", label:"1중 직접",   color:SL_GOLD, wMin:62, wMax:67, hMin:88, hMax:93, range:"W 62–67 / H 88–93mm", desc:"카드에 단독 장착",              sort_order:1 },
      { id:"ly-ygo-2", label:"2중 outer",  color:SL_BLUE, wMin:64, wMax:71, hMin:90, hMax:97, range:"W 64–71 / H 90–97mm", desc:"이너(~62×88) 위에 장착",       sort_order:2 },
    ]
  },
  { id:"cs-std", key:"std", label:"매직 / 포켓몬 (표준)", emoji:"🔮", w:63, h:88, color:"#4a9eff", desc:"Magic: The Gathering / 포켓몬 TCG 표준 (63×88mm)", isBuiltin:true, sort_order:2,
    layers:[
      { id:"ly-std-0", label:"이너 (0중)", color:SL_GRN,  wMin:64, wMax:66, hMin:89, hMax:91,  range:"W 64–66 / H 89–91mm",  desc:"카드에 밀착 — 이너용", sort_order:0 },
      { id:"ly-std-1", label:"1중 직접",   color:SL_GOLD, wMin:66, wMax:70, hMin:91, hMax:95,  range:"W 66–70 / H 91–95mm",  desc:"카드에 단독 장착",     sort_order:1 },
      { id:"ly-std-2", label:"2중 outer",  color:SL_BLUE, wMin:68, wMax:74, hMin:93, hMax:100, range:"W 68–74 / H 93–100mm", desc:"이너 위에 장착",        sort_order:2 },
    ]
  },
  { id:"cs-mini", key:"mini", label:"미니 유럽 (스몰)", emoji:"🃏", w:44, h:68, color:SL_GRN, desc:"미니 카드 유럽 사이즈 (44×68mm)", isBuiltin:true, sort_order:3,
    layers:[
      { id:"ly-mini-0", label:"이너 (0중)", color:SL_GRN,  wMin:45, wMax:46, hMin:69, hMax:70, range:"W 45–46 / H 69–70mm", desc:"카드에 밀착", sort_order:0 },
      { id:"ly-mini-1", label:"1중 직접",   color:SL_GOLD, wMin:46, wMax:50, hMin:70, hMax:74, range:"W 46–50 / H 70–74mm", desc:"단독 장착",   sort_order:1 },
      { id:"ly-mini-2", label:"2중 outer",  color:SL_BLUE, wMin:48, wMax:54, hMin:72, hMax:78, range:"W 48–54 / H 72–78mm", desc:"이너 위에",   sort_order:2 },
    ]
  },
  { id:"cs-tarot", key:"tarot", label:"타로 카드", emoji:"🌙", w:70, h:121, color:SL_VIO, desc:"표준 타로 카드 (70×121mm)", isBuiltin:true, sort_order:4,
    layers:[
      { id:"ly-tarot-0", label:"이너 (0중)", color:SL_GRN,  wMin:71, wMax:73, hMin:122, hMax:124, range:"W 71–73 / H 122–124mm", desc:"카드에 밀착", sort_order:0 },
      { id:"ly-tarot-1", label:"1중 직접",   color:SL_GOLD, wMin:73, wMax:78, hMin:123, hMax:129, range:"W 73–78 / H 123–129mm", desc:"단독 장착",   sort_order:1 },
      { id:"ly-tarot-2", label:"2중 outer",  color:SL_BLUE, wMin:75, wMax:82, hMin:125, hMax:133, range:"W 75–82 / H 125–133mm", desc:"이너 위에",   sort_order:2 },
    ]
  },
];
Object.assign(window, { SL_BUILTIN_STANDARDS });

/* ═══════════════════════════════════════════
   CSS 주입 (한 번만)
═══════════════════════════════════════════ */
if (typeof document !== "undefined" && !document.getElementById("sl-styles")) {
  const sty = document.createElement("style");
  sty.id = "sl-styles";
  sty.textContent = `
    .sl-ly { display:inline-flex; align-items:center; padding:2px 8px; border-radius:20px;
             font-size:.68rem; font-weight:600; border:1px solid; white-space:nowrap; }
    .sl-tab { height:40px; padding:0 14px; display:inline-flex; align-items:center; gap:5px;
              font-size:.8rem; font-weight:600; border:none; background:none; border-bottom:2px solid transparent;
              cursor:pointer; transition:all .14s; font-family:inherit; white-space:nowrap; }
    .sl-inp { width:100%; padding:7px 10px; border-radius:7px; font-family:inherit; font-size:.85rem;
              outline:none; transition:border-color .14s; box-sizing:border-box; }
    .sl-sel { width:100%; padding:7px 10px; border-radius:7px; font-family:inherit; font-size:.85rem;
              appearance:none; cursor:pointer; outline:none; box-sizing:border-box;
              background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='5'%3E%3Cpath d='M0 0l4.5 5 4.5-5z' fill='%23686880'/%3E%3C/svg%3E");
              background-repeat:no-repeat; background-position:right 10px center; padding-right:28px; }
    .sl-fld label { display:block; font-size:.67rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; margin-bottom:4px; }
    .sl-chip { display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:20px;
               font-size:.72rem; font-weight:600; border:1px solid; white-space:nowrap; }
    .sl-trow { display:flex; align-items:center; gap:6px; padding:5px 8px; border-radius:6px; cursor:pointer; transition:background .1s; }
    .sl-trow:hover { background: rgba(201,168,76,.06); }
    .sl-trow.on  { background: rgba(201,168,76,.08); }
    .sl-std-badge { display:inline-flex; align-items:center; padding:2px 9px; border-radius:20px;
                    font-size:.68rem; font-weight:600; border:1px solid; }
    @keyframes sl-fadeIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:none} }
    .sl-col-pop { position:absolute; top:calc(100% + 6px); right:0; z-index:120; min-width:230px;
                  border-radius:10px; padding:14px 16px; animation:sl-fadeIn .14s ease; }
    .sl-col-pop-grid { display:grid; grid-template-columns:1fr 1fr; gap:2px 8px; }
    .sl-col-pop label { display:flex; align-items:center; gap:7px; padding:3px 2px; cursor:pointer;
                        font-size:.78rem; user-select:none; border-radius:5px; }
    .sl-col-pop label:hover { background:rgba(201,168,76,.08); }
    .sl-col-pop-title { font-size:.64rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
                        margin-bottom:6px; padding-bottom:5px; }
  `;
  document.head.appendChild(sty);
}

/* ═══════════════════════════════════════════
   공통 소형 컴포넌트
═══════════════════════════════════════════ */
function SlLayers({ w, h, std }) {
  if (!std) return null;
  const lys = slGetLayers(w, h, std);
  return (
    <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
      {lys.map((l,i) => (
        <span key={i} className="sl-ly" style={{ color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>
          {l.label}
        </span>
      ))}
    </div>
  );
}

function SlField({ label, children, span }) {
  const T = window.__theme || window.T;
  return (
    <div className="sl-fld" style={{ gridColumn: span ? "1/-1" : undefined }}>
      <label style={{ color: T.sub }}>{label}</label>
      {children}
    </div>
  );
}

function SlInput({ value, onChange, placeholder, type="text", min, step, style={} }) {
  const T = window.__theme || window.T;
  return (
    <input type={type} min={min} step={step} value={value ?? ""} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} className="sl-inp"
      style={{ background:T.sur2, border:`1px solid ${T.border}`, color:T.text, ...style }}
      onFocus={e => e.target.style.borderColor = SL_GOLD}
      onBlur={e => e.target.style.borderColor = T.border}
    />
  );
}

function SlSelect({ value, onChange, options, style={} }) {
  const T = window.__theme || window.T;
  return (
    <select value={value ?? ""} onChange={e => onChange(e.target.value)} className="sl-sel"
      style={{ background:T.sur2, border:`1px solid ${T.border}`, color:T.text, ...style }}
    >
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  );
}

function SlSectionTitle({ label }) {
  const T = window.__theme || window.T;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, margin:"16px 0 10px", fontSize:".7rem",
      fontWeight:700, letterSpacing:".1em", textTransform:"uppercase", color:T.sub }}>
      {label}
      <div style={{ flex:1, height:1, background:T.border }}/>
    </div>
  );
}

/* ═══════════════════════════════════════════
   테이블 열 메타 & 셀 렌더러
═══════════════════════════════════════════ */
const SL_TABLE_COL_META = [
  { id:"brand",        label:"브랜드",       w:"90px",  sortK:"brand"  },
  { id:"inner_size",   label:"내부 크기",    w:"110px", sortK:"size"   },
  { id:"thickness",    label:"두께(pt)",     w:"76px",  sortK:null     },
  { id:"material",     label:"소재",         w:"85px",  sortK:null     },
  { id:"transparency", label:"투명도",       w:"78px",  sortK:null     },
  { id:"matte_finish", label:"매트",         w:"66px",  sortK:null     },
  { id:"back_design",  label:"뒷면 디자인",  w:"92px",  sortK:null     },
  { id:"inner_color",  label:"내부 색",      w:"90px",  sortK:null     },
  { id:"outer_color",  label:"외부 색",      w:"90px",  sortK:null     },
  { id:"outer_size",   label:"외부 크기",    w:"110px", sortK:null     },
  { id:"pocket_extra", label:"포켓(앨범)",   w:"80px",  sortK:null     },
  { id:"note",         label:"노트",         w:"150px", sortK:null     },
  { id:"compat",       label:"호환",         w:"130px", sortK:null     },
  { id:"price",        label:"가격",         w:"92px",  sortK:"price"  },
];
const SL_DEFAULT_TABLE_COLS = ["brand","inner_size","thickness","compat","price"];

function SlTableCell({ sl, colId, listStd }) {
  const T = window.__theme || window.T;
  const rep = slGetRepPrice(sl);
  if (colId==="brand") return sl.brand
    ? <span className="sl-chip" style={{ background:SL_GOLD+"1a", color:SL_GOLD, borderColor:SL_GOLD+"44", fontSize:10 }}>{sl.brand}</span>
    : <span style={{ color:T.muted }}>—</span>;
  if (colId==="inner_size") return (
    <div>
      <div style={{ fontFamily:"ui-monospace, monospace", fontSize:".82rem", color:SL_GOLD }}>{sl.width&&sl.height?`${sl.width}×${sl.height}`:"—"}</div>
      {sl.itemType==="album"&&sl.pocketCount&&<div style={{ fontSize:".66rem", color:SL_VIO, marginTop:1 }}>포켓 {sl.pocketCount}</div>}
      {sl.outerWidth&&sl.outerHeight&&<div style={{ fontSize:".66rem", color:T.muted, marginTop:1 }}>외 {sl.outerWidth}×{sl.outerHeight}</div>}
    </div>
  );
  if (colId==="thickness") return <span style={{ fontSize:".82rem", color:SL_BLUE, fontFamily:"ui-monospace, monospace" }}>{sl.thicknessPt?`${sl.thicknessPt}pt`:"—"}</span>;
  if (colId==="material") return <span style={{ fontSize:".8rem", color:T.text }}>{sl.material||"—"}</span>;
  if (colId==="transparency") return <span style={{ fontSize:".78rem", color:T.sub }}>{SL_TR_L[sl.transparency]||sl.transparency||"—"}</span>;
  if (colId==="matte_finish") return <span style={{ fontSize:".78rem", color:T.sub }}>{SL_MF_L[sl.matteFinish]||sl.matteFinish||"—"}</span>;
  if (colId==="back_design") return <span style={{ fontSize:".78rem", color:T.sub }}>{SL_BD_L[sl.backDesignType]||sl.backDesignType||"—"}</span>;
  if (colId==="inner_color") {
    const hx=sl.innerColorHex, lb=sl.innerColorLabel;
    if (!hx&&!lb) return <span style={{ color:T.muted }}>—</span>;
    return <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>
      {hx&&<span style={{ width:11, height:11, borderRadius:3, background:hx, border:`1px solid ${T.border}`, flexShrink:0 }}/>}
      <span style={{ fontSize:".75rem" }}>{[hx,lb].filter(Boolean).join(" ")}</span>
    </span>;
  }
  if (colId==="outer_color") {
    const hx=sl.outerColorHex, lb=sl.outerColorLabel;
    if (!hx&&!lb) return <span style={{ color:T.muted }}>—</span>;
    return <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>
      {hx&&<span style={{ width:11, height:11, borderRadius:3, background:hx, border:`1px solid ${T.border}`, flexShrink:0 }}/>}
      <span style={{ fontSize:".75rem" }}>{[hx,lb].filter(Boolean).join(" ")}</span>
    </span>;
  }
  if (colId==="outer_size") return sl.outerWidth&&sl.outerHeight
    ? <span style={{ fontFamily:"ui-monospace, monospace", fontSize:".8rem", color:T.sub }}>{sl.outerWidth}×{sl.outerHeight}</span>
    : <span style={{ color:T.muted }}>—</span>;
  if (colId==="pocket_extra") return sl.itemType==="album"&&sl.pocketCount
    ? <span style={{ fontSize:".82rem", color:SL_VIO, fontWeight:600 }}>{sl.pocketCount}장</span>
    : <span style={{ color:T.muted }}>—</span>;
  if (colId==="note") return sl.note
    ? <span style={{ fontSize:".72rem", color:T.sub, display:"block", maxWidth:148, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }} title={sl.note}>{sl.note}</span>
    : <span style={{ color:T.muted }}>—</span>;
  if (colId==="compat") {
    if (!listStd) return null;
    const lys = slGetLayers(sl.width, sl.height, listStd);
    return <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
      {lys.length
        ? lys.map((l,i) => <span key={i} className="sl-ly" style={{ fontSize:".6rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)
        : <span style={{ fontSize:".72rem", color:SL_RED }}>미호환</span>}
    </div>;
  }
  if (colId==="price") return (
    <div>
      <div style={{ fontWeight:700, color:SL_GRN, fontSize:".82rem" }}>{rep.total?`₩${rep.total.toLocaleString()}`:"—"}</div>
      {rep.per&&<div style={{ fontSize:".67rem", color:T.muted }}>₩{rep.per.toFixed(0)}/장</div>}
    </div>
  );
  return <span style={{ color:T.muted }}>—</span>;
}

/* ═══════════════════════════════════════════
   판매처 편집기 (SleeveEditModal 내부)
═══════════════════════════════════════════ */
function SlPurchaseEditor({ sources, onChange }) {
  const T = window.__theme || window.T;
  const add = () => onChange([...sources, { id:slIdGen(), storeName:"", priceAmount:"", quantity:"", url:"", note:"" }]);
  const upd = (i, k, v) => onChange(sources.map((s,idx) => idx===i ? {...s,[k]:v} : s));
  const del = (i) => onChange(sources.filter((_,idx) => idx!==i));

  return (
    <div>
      {sources.map((ps, i) => (
        <div key={ps.id} style={{ background:T.bg||T.sur3, border:`1px solid ${T.border}`, borderRadius:8, padding:"10px 12px", marginBottom:8 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 90px 60px auto", gap:7, alignItems:"end" }}>
            <SlField label="판매처명">
              <SlInput value={ps.storeName} onChange={v => upd(i,"storeName",v)} placeholder="예: 쿠팡, 알리익스프레스"/>
            </SlField>
            <SlField label="가격 (₩)">
              <SlInput value={ps.priceAmount} onChange={v => upd(i,"priceAmount",v)} type="number" placeholder="5000"/>
            </SlField>
            <SlField label="수량">
              <SlInput value={ps.quantity} onChange={v => upd(i,"quantity",v)} type="number" placeholder="100"/>
            </SlField>
            <button onClick={() => del(i)} style={{ padding:"6px 9px", borderRadius:7, background:"transparent",
              border:`1px solid ${SL_RED}55`, color:SL_RED, cursor:"pointer", fontFamily:"inherit", fontSize:13, alignSelf:"end", marginBottom:0 }}>
              ✕
            </button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, marginTop:6 }}>
            <SlField label="URL">
              <SlInput value={ps.url} onChange={v => upd(i,"url",v)} placeholder="https://..."/>
            </SlField>
            <SlField label="메모">
              <SlInput value={ps.note} onChange={v => upd(i,"note",v)} placeholder="특이사항, 후기 등"/>
            </SlField>
          </div>
        </div>
      ))}
      <button onClick={add} style={{ width:"100%", padding:"8px", borderRadius:8, background:"transparent",
        border:`1px dashed ${T.border}`, color:T.sub, cursor:"pointer", fontSize:12, fontFamily:"inherit", transition:"all .14s" }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = SL_GOLD; e.currentTarget.style.color = SL_GOLD; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.sub; }}>
        + 판매처 추가
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════
   슬리브 추가 / 편집 모달
═══════════════════════════════════════════ */
function SleeveEditModal({ sleeve, onClose, onSave, sleeveBrands, sleeveMaterials }) {
  const T = window.__theme || window.T;
  const isEdit = !!sleeve?.id;
  const blank = { id:"", name:"", brand:"", width:"", height:"", material:"",
    itemType:"sleeve", thicknessPt:"", thicknessMm:"", outerWidth:"", outerHeight:"",
    uvProtection:false, pocketCount:"", pocketLayout:"", pageCount:"", pocketsPerPage:"",
    sheetSidedness:"double", pageBacking:"", loadingStyle:"", binderStyle:"", ringCount:"", ringLayoutNote:"",
    transparency:"transparent", matteFinish:"none", backDesignType:"none",
    innerColorHex:"", innerColorLabel:"", outerColorHex:"", outerColorLabel:"",
    note:"", image:null, purchaseSources:[] };
  const [form, setForm] = _uSsl(() => sleeve ? { ...blank, ...sleeve,
    width: sleeve.width ?? "", height: sleeve.height ?? "",
    thicknessPt: sleeve.thicknessPt ?? "", thicknessMm: sleeve.thicknessMm ?? "",
    outerWidth: sleeve.outerWidth ?? "", outerHeight: sleeve.outerHeight ?? "",
    pocketCount: sleeve.pocketCount ?? "", pageCount: sleeve.pageCount ?? "",
    pocketsPerPage: sleeve.pocketsPerPage ?? "", ringCount: sleeve.ringCount ?? "",
  } : blank);
  const [errors, setErrors] = _uSsl([]);
  const tryFillAlbumCapacity = (f) => {
    if (f.itemType !== "album") return f;
    const p = Number(f.pocketCount), pg = Number(f.pageCount), ppg = Number(f.pocketsPerPage);
    const sides = f.sheetSidedness === "single" ? 1 : 2;
    if (!p && pg && ppg) return { ...f, pocketCount: String(pg * ppg * sides) };
    if (p && !pg && ppg) return { ...f, pageCount: String(Math.round(p / (ppg * sides))) };
    if (p && pg && !ppg) return { ...f, pocketsPerPage: String(Math.round(p / (pg * sides))) };
    return f;
  };
  const ALBUM_CAP_KEYS = new Set(["pocketCount","pageCount","pocketsPerPage","sheetSidedness"]);
  const set = (k, v) => setForm(f => {
    const next = {...f, [k]:v};
    return ALBUM_CAP_KEYS.has(k) ? tryFillAlbumCapacity(next) : next;
  });
  const it = form.itemType;

  const validate = () => {
    const e = [];
    if (!String(form.name||"").trim()) e.push("name");
    if (!Number(form.width) || !Number(form.height)) e.push("size");
    if ((it==="toploader"||it==="magnetic_case") && !Number(form.thicknessPt)) e.push("pt");
    if (it==="album" && !Number(form.pocketCount)) e.push("pocket");
    setErrors(e);
    return !e.length;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({
      ...form,
      id: form.id || slIdGen(),
      width: Number(form.width), height: Number(form.height),
      thicknessPt: form.thicknessPt ? Number(form.thicknessPt) : null,
      thicknessMm: form.thicknessMm ? Number(form.thicknessMm) : null,
      outerWidth: form.outerWidth ? Number(form.outerWidth) : null,
      outerHeight: form.outerHeight ? Number(form.outerHeight) : null,
      pocketCount: form.pocketCount ? Number(form.pocketCount) : null,
      pageCount: form.pageCount ? Number(form.pageCount) : null,
      pocketsPerPage: form.pocketsPerPage ? Number(form.pocketsPerPage) : null,
      ringCount: form.ringCount ? Number(form.ringCount) : null,
      purchaseSources: form.purchaseSources.map((s,i) => ({...s,
        priceAmount: Number(s.priceAmount)||0, quantity: Number(s.quantity)||0, sort_order:i })),
    });
  };

  _uEsl(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const errSet = new Set(errors);
  const inpStyle = (k) => ({ borderColor: errSet.has(k) ? SL_RED : undefined });

  return (
    <div onMouseDown={e => e.target===e.currentTarget && onClose()}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.78)", backdropFilter:"blur(6px)",
        zIndex:250, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div onMouseDown={e => e.stopPropagation()}
        style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:16, width:"100%",
          maxWidth:580, maxHeight:"90vh", display:"flex", flexDirection:"column", overflow:"hidden",
          boxShadow:SHADOW.pop, animation:"sl-fadeIn .2s ease" }}>

        {/* 헤더 */}
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <span style={{ fontSize:18 }}>{slTypeMeta(it).icon}</span>
          <span style={{ flex:1, fontSize:15, fontWeight:800, color:T.text, letterSpacing:-.2 }}>
            {isEdit ? "슬리브 편집" : "슬리브 추가"}
          </span>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.sub, fontSize:18, cursor:"pointer" }}>✕</button>
        </div>

        {/* 바디 */}
        <div style={{ flex:1, overflowY:"auto", padding:"16px 20px", display:"flex", flexDirection:"column", gap:0 }}>

          {/* 이미지 — 최상단 */}
          <SlSectionTitle label="이미지"/>
          <div style={{ marginBottom:14 }}>
            {window.ImageInput && React.createElement(window.ImageInput, {
              value: form.image, onChange: v => set("image",v),
              accent: slTypeColor(it), height: 160,
            })}
          </div>

          {/* 유형 선택 */}
          <div style={{ display:"flex", gap:5, marginBottom:14 }}>
            {SL_ITEM_TYPES.map(tp => (
              <button key={tp.value} onClick={() => set("itemType", tp.value)} style={{
                flex:1, padding:"6px 4px", borderRadius:8, fontSize:11, fontWeight:700, cursor:"pointer",
                background: it===tp.value ? slTypeColor(tp.value)+"22" : "transparent",
                border: `1px solid ${it===tp.value ? slTypeColor(tp.value) : T.border}`,
                color: it===tp.value ? slTypeColor(tp.value) : T.sub,
                fontFamily:"inherit", transition:"all .14s",
              }}>{tp.icon} {tp.label}</button>
            ))}
          </div>

          {/* 기본 정보 */}
          <SlSectionTitle label="기본 정보"/>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:4 }}>
            <SlField label={`이름 ${errSet.has("name")?"⚠":""}`} span>
              <SlInput value={form.name} onChange={v => set("name",v)} placeholder="제품명" style={inpStyle("name")}/>
            </SlField>
            <SlField label="브랜드">
              <SlSelect value={form.brand} onChange={v => set("brand",v)}
                options={[{value:"",label:"— 브랜드 선택 —"}, ...(sleeveBrands||[]).map(b=>({value:b,label:b}))]}/>
            </SlField>
            <SlField label="소재">
              <SlSelect value={form.material} onChange={v => set("material",v)}
                options={[{value:"",label:"— 소재 선택 —"}, ...(sleeveMaterials||SL_MATERIALS).map(m=>({value:m,label:m}))]}/>
            </SlField>
          </div>

          {/* 크기 */}
          <SlSectionTitle label={`내부 크기 (mm) ${errSet.has("size")?"⚠ 필수":""}`}/>
          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:12 }}>
            <SlInput value={form.width} onChange={v => set("width",v)} type="number" placeholder="가로 W" style={{ flex:1, ...inpStyle("size") }}/>
            <span style={{ color:T.muted, fontWeight:700 }}>×</span>
            <SlInput value={form.height} onChange={v => set("height",v)} type="number" placeholder="세로 H" style={{ flex:1, ...inpStyle("size") }}/>
            <span style={{ color:T.sub, fontSize:12 }}>mm</span>
          </div>

          {/* 외부 크기 */}
          <SlSectionTitle label="외부 크기 (선택)"/>
          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:12 }}>
            <SlInput value={form.outerWidth} onChange={v => set("outerWidth",v)} type="number" placeholder="가로 W" style={{ flex:1 }}/>
            <span style={{ color:T.muted, fontWeight:700 }}>×</span>
            <SlInput value={form.outerHeight} onChange={v => set("outerHeight",v)} type="number" placeholder="세로 H" style={{ flex:1 }}/>
            <span style={{ color:T.sub, fontSize:12 }}>mm</span>
          </div>

          {/* 탑로더·자석케이스 전용 */}
          {(it==="toploader"||it==="magnetic_case") && <>
            <SlSectionTitle label={`두께 ${errSet.has("pt")?"⚠ 필수":""}`}/>
            <div style={{ display:"flex", gap:10, marginBottom:12 }}>
              <SlField label="허용 두께 (pt)">
                <SlInput value={form.thicknessPt} onChange={v => set("thicknessPt",v)} type="number" placeholder="35" style={inpStyle("pt")}/>
              </SlField>
              <SlField label="제품 두께 (mm)">
                <SlInput value={form.thicknessMm} onChange={v => set("thicknessMm",v)} type="number" placeholder="3.5"/>
              </SlField>
            </div>
          </>}

          {/* 슬리브 외관 */}
          {it==="sleeve" && <>
            <SlSectionTitle label="슬리브 외관"/>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:12 }}>
              <SlField label="투명도">
                <SlSelect value={form.transparency} onChange={v => set("transparency",v)} options={[
                  {value:"transparent",label:"투명"},{value:"translucent",label:"반투명(무색)"},{value:"opaque",label:"불투명"}
                ]}/>
              </SlField>
              <SlField label="매트 처리">
                <SlSelect value={form.matteFinish} onChange={v => set("matteFinish",v)} options={[
                  {value:"none",label:"—"},{value:"back_only",label:"뒷면만"},{value:"both_sides",label:"양면"}
                ]}/>
              </SlField>
              <SlField label="뒷면 디자인">
                <SlSelect value={form.backDesignType} onChange={v => set("backDesignType",v)} options={[
                  {value:"none",label:"—"},{value:"solid_color",label:"단색"},{value:"artwork",label:"그림/패턴"}
                ]}/>
              </SlField>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:12 }}>
              <SlField label="내부 색상 (hex)">
                <div style={{ display:"flex", gap:6 }}>
                  <input type="color" value={form.innerColorHex||"#000000"} onChange={e => set("innerColorHex",e.target.value)}
                    style={{ width:36, height:34, border:`1px solid ${T.border}`, borderRadius:6, padding:2, cursor:"pointer", background:T.bg||T.sur3 }}/>
                  <SlInput value={form.innerColorHex} onChange={v => set("innerColorHex",v)} placeholder="#rrggbb" style={{ flex:1 }}/>
                </div>
              </SlField>
              <SlField label="내부 색 라벨">
                <SlInput value={form.innerColorLabel} onChange={v => set("innerColorLabel",v)} placeholder="예: 투명, 빨강"/>
              </SlField>
              <SlField label="외부 색상 (hex)">
                <div style={{ display:"flex", gap:6 }}>
                  <input type="color" value={form.outerColorHex||"#000000"} onChange={e => set("outerColorHex",e.target.value)}
                    style={{ width:36, height:34, border:`1px solid ${T.border}`, borderRadius:6, padding:2, cursor:"pointer", background:T.bg||T.sur3 }}/>
                  <SlInput value={form.outerColorHex} onChange={v => set("outerColorHex",v)} placeholder="#rrggbb" style={{ flex:1 }}/>
                </div>
              </SlField>
              <SlField label="외부 색 라벨">
                <SlInput value={form.outerColorLabel} onChange={v => set("outerColorLabel",v)} placeholder="예: 투명, 검정"/>
              </SlField>
            </div>
          </>}

          {/* 앨범 전용 */}
          {it==="album" && <>
            <SlSectionTitle label={`앨범 수용 ${errSet.has("pocket")?"⚠ 필수":""}`}/>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:12 }}>
              <SlField label="총 수용 장수">
                <SlInput value={form.pocketCount} onChange={v => set("pocketCount",v)} type="number" placeholder="360" style={inpStyle("pocket")}/>
              </SlField>
              <SlField label="면 구성">
                <SlSelect value={form.sheetSidedness} onChange={v => set("sheetSidedness",v)} options={[
                  {value:"double",label:"양면"},{value:"single",label:"단면"}
                ]}/>
              </SlField>
              <SlField label="시트 장수">
                <SlInput value={form.pageCount} onChange={v => set("pageCount",v)} type="number" placeholder="30"/>
              </SlField>
              <SlField label="면당 포켓 수">
                <SlInput value={form.pocketsPerPage} onChange={v => set("pocketsPerPage",v)} type="number" placeholder="9"/>
              </SlField>
              <SlField label="포켓 배치">
                <SlInput value={form.pocketLayout} onChange={v => set("pocketLayout",v)} placeholder="예: 3x3, 4x3"/>
              </SlField>
              <SlField label="적재 방식">
                <SlSelect value={form.loadingStyle} onChange={v => set("loadingStyle",v)} options={[
                  {value:"",label:"—"},{value:"side",label:"사이드 로딩"},{value:"top",label:"탑 로딩"}
                ]}/>
              </SlField>
              <SlField label="바인더 형태">
                <SlSelect value={form.binderStyle} onChange={v => set("binderStyle",v)} options={[
                  {value:"",label:"—"},{value:"ring",label:"링"},{value:"zipper",label:"지퍼"},{value:"fixed",label:"고정형"}
                ]}/>
              </SlField>
              <SlField label="링 개수">
                <SlInput value={form.ringCount} onChange={v => set("ringCount",v)} type="number" placeholder="4"/>
              </SlField>
              <SlField label="링 배치 메모">
                <SlInput value={form.ringLayoutNote} onChange={v => set("ringLayoutNote",v)} placeholder="예: 상단 2 + 하단 2"/>
              </SlField>
              <SlField label="페이지 뒷면 처리" span>
                <SlSelect value={form.pageBacking} onChange={v => set("pageBacking",v)} options={[
                  {value:"",label:"—"},{value:"clear",label:"투명"},{value:"black",label:"블랙아웃"},{value:"printed",label:"인쇄"}
                ]}/>
              </SlField>
            </div>
          </>}

          {/* UV 보호 (공통) */}
          {it !== "album" && (
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
              <input type="checkbox" id="sl-uv" checked={!!form.uvProtection} onChange={e => set("uvProtection",e.target.checked)} style={{ cursor:"pointer" }}/>
              <label htmlFor="sl-uv" style={{ fontSize:13, color:T.sub, cursor:"pointer" }}>UV 보호</label>
            </div>
          )}

          {/* 메모 */}
          <SlSectionTitle label="메모"/>
          <textarea value={form.note} onChange={e => set("note",e.target.value)}
            placeholder="특이사항, 사용 소감 등..." rows={2}
            style={{ ...makeINP(window.__theme||window.T), resize:"vertical", lineHeight:1.5, marginBottom:12 }}/>

          {/* 판매처 */}
          <SlSectionTitle label="판매처 / 가격"/>
          <SlPurchaseEditor sources={form.purchaseSources} onChange={v => set("purchaseSources",v)}/>
        </div>

        {/* 푸터 */}
        <div style={{ padding:"12px 20px", borderTop:`1px solid ${T.border}`, display:"flex", gap:8, flexShrink:0, background:T.sur }}>
          <div style={{ flex:1 }}/>
          <button onClick={onClose} style={{ padding:"9px 16px", borderRadius:8, background:"transparent",
            border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>취소</button>
          <button onClick={handleSave} style={{ padding:"9px 18px", borderRadius:8,
            background: slTypeColor(it), color:"#0a0a14", border:"none", cursor:"pointer", fontSize:13, fontWeight:700, fontFamily:"inherit" }}>
            {isEdit ? "저장하기" : "추가하기"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   슬리브 상세 패널
═══════════════════════════════════════════ */
function SleeveDetailPanel({ sleeve, cardStandards, listStdKey, onClose, onEdit, onDelete }) {
  const T = window.__theme || window.T;
  const [zoomImg, setZoomImg] = _uSsl(null);
  const [activeStdKey, setActiveStdKey] = _uSsl(listStdKey || cardStandards?.[0]?.key || "");
  const std = cardStandards.find(s => s.key === activeStdKey) || cardStandards[0];
  const layers = std ? slGetLayers(sleeve.width, sleeve.height, std) : [];
  const repPrice = slGetRepPrice(sleeve);
  const it = sleeve.itemType || "sleeve";
  const tc = slTypeColor(it);

  _uEsl(() => {
    const handler = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const Spec = ({ label, value, sub, mono }) => (
    <div style={{ background:T.sur2, padding:"10px 14px", borderRadius:0 }}>
      <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:3 }}>{label}</div>
      <div style={{ fontSize:".9rem", fontWeight:600, color: mono ? tc : T.text, fontFamily: mono ? "ui-monospace, monospace" : "inherit" }}>{value||"—"}</div>
      {sub && <div style={{ fontSize:".68rem", color:T.muted, marginTop:2 }}>{sub}</div>}
    </div>
  );

  return (
    <>
      {zoomImg && (
        <div onClick={() => setZoomImg(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.88)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", cursor:"zoom-out" }}>
          <img src={zoomImg} alt="" style={{ maxWidth:"90vw", maxHeight:"90vh", objectFit:"contain", borderRadius:8 }} onClick={e => e.stopPropagation()}/>
        </div>
      )}
      {/* 팝업 오버레이 */}
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.55)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:T.sur, borderRadius:14, border:`1px solid ${T.border}`, overflow:"hidden", animation:"sl-fadeIn .18s ease", width:"100%", maxWidth:480, maxHeight:"90vh", display:"flex", flexDirection:"column" }}>
        {/* 헤더 */}
        <div style={{ padding:"14px 18px", display:"flex", alignItems:"flex-start", gap:12, borderBottom:`1px solid ${T.border}`, background:T.sur2 }}>
          {sleeve.image ? (
            <img src={sleeve.image} alt="" onClick={() => setZoomImg(sleeve.image)} style={{ width:54, height:72, objectFit:"cover", borderRadius:7, border:`1px solid ${T.border}`, cursor:"zoom-in", flexShrink:0 }}/>
          ) : (
            <div style={{ width:54, height:72, borderRadius:7, border:`1px dashed ${T.border}`, background:T.sur3, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, flexShrink:0 }}>
              {slTypeMeta(it).icon}
            </div>
          )}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:15, fontWeight:800, color:T.text, lineHeight:1.3 }}>{sleeve.name}</div>
            <div style={{ marginTop:5, display:"flex", gap:5, flexWrap:"wrap" }}>
              <span className="sl-chip" style={{ background:tc+"22", color:tc, borderColor:tc+"55" }}>
                {slTypeMeta(it).icon} {slTypeMeta(it).label}
              </span>
              {sleeve.brand && <span className="sl-chip" style={{ background:SL_GOLD+"1a", color:SL_GOLD, borderColor:SL_GOLD+"44" }}>{sleeve.brand}</span>}
              {sleeve.material && <span className="sl-chip" style={{ background:T.sur3, color:T.sub, borderColor:T.border }}>{sleeve.material}</span>}
              {sleeve.uvProtection && <span className="sl-chip" style={{ background:SL_GRN+"22", color:SL_GRN, borderColor:SL_GRN+"44" }}>UV 보호</span>}
            </div>
          </div>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.sub, fontSize:18, cursor:"pointer", flexShrink:0 }}>✕</button>
        </div>

        {/* 본문 */}
        <div style={{ padding:"16px 18px", overflowY:"auto", flex:1 }}>
          {/* 스펙 그리드 */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:1, background:T.border, borderRadius:9, overflow:"hidden", marginBottom:16 }}>
            <Spec label="내부 크기" value={sleeve.width&&sleeve.height?`${sleeve.width} × ${sleeve.height}`:"—"} sub="mm" mono/>
            <Spec label="소재" value={sleeve.material}/>
            {(sleeve.outerWidth||sleeve.outerHeight) && (
              <Spec label="외부 크기" value={`${sleeve.outerWidth||"?"} × ${sleeve.outerHeight||"?"}`} sub="mm" mono/>
            )}
            {(it==="toploader"||it==="magnetic_case") && (
              <Spec label="허용 두께" value={sleeve.thicknessPt?`${sleeve.thicknessPt}pt`:undefined}
                sub={sleeve.thicknessMm?`제품 ${sleeve.thicknessMm}mm`:undefined}/>
            )}
            <Spec label="최저가" value={repPrice.total ? `₩${repPrice.total.toLocaleString()}` : "—"}
              sub={repPrice.qty ? `${repPrice.qty}장` : undefined}/>
            <Spec label="장당 단가" value={repPrice.per ? `₩${repPrice.per.toFixed(1)}` : "—"}/>
          </div>

          {/* 호환 규격 선택 */}
          {cardStandards.length > 0 && (
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:6 }}>
                호환 규격 기준
              </div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
                {cardStandards.map(s => (
                  <button key={s.key} onClick={() => setActiveStdKey(s.key)} style={{
                    padding:"3px 10px", borderRadius:20, border:`1px solid ${activeStdKey===s.key ? s.color : T.border}`,
                    background: activeStdKey===s.key ? s.color+"22" : "transparent",
                    color: activeStdKey===s.key ? s.color : T.sub,
                    fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"inherit",
                  }}>{s.emoji} {s.label}</button>
                ))}
              </div>
            </div>
          )}

          {/* 호환 레이어 */}
          {std && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:8 }}>
                호환 레이어 ({std.emoji} {std.label})
              </div>
              {layers.length ? (
                <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                  {layers.map((l,i) => (
                    <div key={i} style={{ display:"flex", alignItems:"flex-start", gap:10, background:T.sur2, borderRadius:8, padding:"10px 12px", border:`1px solid ${T.border}` }}>
                      <span className="sl-ly" style={{ color:l.color, borderColor:l.color+"55", background:l.color+"14", flexShrink:0 }}>{l.label}</span>
                      <div>
                        {l.range && <div style={{ fontSize:".72rem", color:T.muted }}>{l.range}</div>}
                        {l.desc && <div style={{ fontSize:".75rem", color:T.sub, marginTop:2 }}>{l.desc}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize:".8rem", color:SL_RED, padding:"8px 12px", background:SL_RED+"11", borderRadius:8, border:`1px solid ${SL_RED}33` }}>
                  선택한 규격에 맞지 않습니다
                </div>
              )}
            </div>
          )}

          {/* 외관 */}
          {it==="sleeve" && (sleeve.transparency || sleeve.backDesignType || sleeve.innerColorHex || sleeve.outerColorHex || sleeve.matteFinish) && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:8 }}>슬리브 외관</div>
              <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                {sleeve.transparency && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 12px", background:T.sur2, borderRadius:8 }}>
                  <span style={{ fontSize:".78rem", color:T.sub }}>투명도</span>
                  <span style={{ fontSize:".82rem", fontWeight:600 }}>{SL_TR_L[sleeve.transparency]||sleeve.transparency}</span>
                </div>}
                {sleeve.matteFinish && sleeve.matteFinish!=="none" && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 12px", background:T.sur2, borderRadius:8 }}>
                  <span style={{ fontSize:".78rem", color:T.sub }}>매트</span>
                  <span style={{ fontSize:".82rem", fontWeight:600 }}>{SL_MF_L[sleeve.matteFinish]||sleeve.matteFinish}</span>
                </div>}
                {sleeve.backDesignType && sleeve.backDesignType!=="none" && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 12px", background:T.sur2, borderRadius:8 }}>
                  <span style={{ fontSize:".78rem", color:T.sub }}>뒷면 디자인</span>
                  <span style={{ fontSize:".82rem", fontWeight:600 }}>{SL_BD_L[sleeve.backDesignType]||sleeve.backDesignType}</span>
                </div>}
                {(sleeve.innerColorHex||sleeve.innerColorLabel) && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 12px", background:T.sur2, borderRadius:8 }}>
                  <span style={{ fontSize:".78rem", color:T.sub }}>내부 색</span>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>
                    {sleeve.innerColorHex && <span style={{ width:12, height:12, borderRadius:3, background:sleeve.innerColorHex, border:`1px solid ${T.border}` }}/>}
                    <span style={{ fontSize:".78rem" }}>{[sleeve.innerColorHex,sleeve.innerColorLabel].filter(Boolean).join(" ")}</span>
                  </span>
                </div>}
                {(sleeve.outerColorHex||sleeve.outerColorLabel) && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 12px", background:T.sur2, borderRadius:8 }}>
                  <span style={{ fontSize:".78rem", color:T.sub }}>외부 색</span>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>
                    {sleeve.outerColorHex && <span style={{ width:12, height:12, borderRadius:3, background:sleeve.outerColorHex, border:`1px solid ${T.border}` }}/>}
                    <span style={{ fontSize:".78rem" }}>{[sleeve.outerColorHex,sleeve.outerColorLabel].filter(Boolean).join(" ")}</span>
                  </span>
                </div>}
              </div>
            </div>
          )}

          {/* 앨범 */}
          {it==="album" && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:8 }}>앨범</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:1, background:T.border, borderRadius:9, overflow:"hidden", marginBottom:8 }}>
                {sleeve.pocketCount && <Spec label="총 수용" value={sleeve.pocketCount} sub="장"/>}
                {sleeve.pageCount && <Spec label="시트 장수" value={sleeve.pageCount}/>}
                {sleeve.pocketsPerPage && <Spec label="면당 포켓" value={sleeve.pocketsPerPage}/>}
                {sleeve.sheetSidedness && <Spec label="면 구성" value={sleeve.sheetSidedness==="double"?"양면":"단면"}/>}
                {sleeve.loadingStyle && <Spec label="적재 방식" value={sleeve.loadingStyle==="side"?"사이드 로딩":"탑 로딩"}/>}
                {sleeve.binderStyle && <Spec label="바인더" value={{"ring":"링","zipper":"지퍼","fixed":"고정형"}[sleeve.binderStyle]||sleeve.binderStyle}/>}
                {sleeve.ringCount && <Spec label="링 개수" value={sleeve.ringCount}/>}
                {sleeve.pocketLayout && <Spec label="포켓 배치" value={sleeve.pocketLayout}/>}
                {sleeve.pageBacking && <Spec label="뒷면 처리" value={{"clear":"투명","black":"블랙아웃","printed":"인쇄"}[sleeve.pageBacking]||sleeve.pageBacking}/>}
              </div>
              {sleeve.ringLayoutNote && (
                <div style={{ fontSize:".78rem", color:T.sub, padding:"8px 10px", background:T.sur2, borderRadius:8, border:`1px solid ${T.border}` }}>
                  <span style={{ color:T.muted, marginRight:6 }}>링 배치:</span>{sleeve.ringLayoutNote}
                </div>
              )}
            </div>
          )}

          {/* 판매처 */}
          {sleeve.purchaseSources?.length > 0 && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:T.sub, marginBottom:8 }}>판매처</div>
              <div style={{ border:`1px solid ${T.border}`, borderRadius:8, overflow:"hidden" }}>
                {sleeve.purchaseSources.map((ps,i) => (
                  <div key={i} style={{ padding:"8px 12px", borderBottom: i<sleeve.purchaseSources.length-1 ? `1px solid ${T.border}` : "none" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ flex:1, fontSize:".83rem", fontWeight:600 }}>{ps.storeName||"(이름 없음)"}</span>
                      <span style={{ color:SL_GRN, fontWeight:700, fontSize:".85rem" }}>
                        {ps.priceAmount ? `₩${Number(ps.priceAmount).toLocaleString()}` : "—"}
                      </span>
                      {ps.quantity && <span style={{ fontSize:".72rem", color:T.muted }}>{ps.quantity}장</span>}
                      {ps.url && (/^https?:\/\//i.test(ps.url)
                        ? <a href={ps.url} target="_blank" rel="noopener noreferrer" style={{ fontSize:".72rem", color:SL_BLUE, textDecoration:"none" }}>링크</a>
                        : <span style={{ fontSize:".72rem", color:SL_BLUE }} title={ps.url}>링크</span>)}
                    </div>
                    {ps.note && <div style={{ fontSize:".72rem", color:T.sub, marginTop:4, fontStyle:"italic" }}>{ps.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 메모 */}
          {sleeve.note && (
            <div style={{ background:T.sur2, borderLeft:`2px solid ${SL_GOLD}`, borderRadius:"0 8px 8px 0",
              padding:"10px 14px", fontSize:".82rem", color:T.sub, lineHeight:1.6, fontStyle:"italic", marginBottom:16 }}>
              {sleeve.note}
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div style={{ padding:"10px 18px", borderTop:`1px solid ${T.border}`, display:"flex", gap:7, background:T.sur }}>
          <button onClick={onEdit} style={{ flex:1, padding:"8px", borderRadius:8, background:`${tc}22`, border:`1px solid ${tc}44`,
            color:tc, cursor:"pointer", fontSize:12, fontWeight:700, fontFamily:"inherit" }}>편집</button>
          <button onClick={onDelete} style={{ padding:"8px 14px", borderRadius:8, background:"transparent",
            border:`1px solid ${SL_RED}55`, color:SL_RED, cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>삭제</button>
        </div>
      </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════
   카드 규격 편집 모달
═══════════════════════════════════════════ */
function SlCardStdModal({ std, onClose, onSave }) {
  const T = window.__theme || window.T;
  const isEdit = !!std?.id;
  const blank = { key:"", label:"", emoji:"🃏", w:"", h:"", color:SL_GOLD, desc:"", sort_order:999, layers:[] };
  const [form, setForm] = _uSsl(() => std ? {
    ...blank, ...std,
    w: std.w ?? "", h: std.h ?? "",
    layers: (std.layers||[]).map(l => ({...l, _key: l.id||Date.now()+Math.random()})),
  } : blank);
  const set = (k, v) => setForm(f => ({...f, [k]:v}));
  const addLayer = (preset) => setForm(f => ({...f, layers:[...f.layers, {
    _key:Date.now(), label:preset?.label||"", color:preset?.color||SL_GRN,
    wMin:"", wMax:"", hMin:"", hMax:"", range:"", desc:"", sort_order:f.layers.length
  }]}));
  const setLayer = (idx,k,v) => setForm(f => ({...f, layers:f.layers.map((l,i)=>i===idx?{...l,[k]:v}:l)}));
  const delLayer = (idx) => setForm(f => ({...f, layers:f.layers.filter((_,i)=>i!==idx)}));

  const handleSave = () => {
    if (!form.label.trim()||!form.w||!form.h) { alert("이름과 카드 크기는 필수입니다"); return; }
    onSave({
      ...form,
      id: form.id || csIdGen(),
      key: form.key||form.id||csIdGen(),
      w: Number(form.w), h: Number(form.h), sort_order: Number(form.sort_order)||999,
      isBuiltin: !!form.isBuiltin,
      layers: form.layers.filter(l=>l.label).map((l,i)=>({
        id: l.id||csIdGen(), label:l.label, color:l.color,
        wMin:Number(l.wMin)||0, wMax:Number(l.wMax)||0, hMin:Number(l.hMin)||0, hMax:Number(l.hMax)||0,
        range: l.range||`W ${l.wMin}–${l.wMax} / H ${l.hMin}–${l.hMax}mm`,
        desc:l.desc, sort_order:i,
      })),
    });
  };

  _uEsl(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const PRESETS = [{label:"이너 (0중)",color:SL_GRN},{label:"1중 직접",color:SL_GOLD},{label:"2중 outer",color:SL_BLUE}];

  return (
    <div onMouseDown={e=>e.target===e.currentTarget&&onClose()}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.78)", backdropFilter:"blur(6px)",
        zIndex:270, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div onMouseDown={e=>e.stopPropagation()} style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:14, width:"100%",
        maxWidth:560, maxHeight:"88vh", overflow:"hidden", display:"flex", flexDirection:"column",
        boxShadow:SHADOW.pop, animation:"sl-fadeIn .2s ease" }}>
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <span style={{ flex:1, fontSize:14, fontWeight:800, color:T.text }}>
            {isEdit ? "카드 규격 편집" : "새 카드 규격 추가"}
          </span>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.sub, fontSize:18, cursor:"pointer" }}>✕</button>
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"16px 18px" }}>
          <SlSectionTitle label="기본 정보"/>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:12 }}>
            <SlField label="규격 이름" span>
              <SlInput value={form.label} onChange={v=>set("label",v)} placeholder="예: 뱅가드 표준"/>
            </SlField>
            <SlField label="이모지">
              <SlInput value={form.emoji} onChange={v=>set("emoji",v)} placeholder="🃏"/>
            </SlField>
            <SlField label="강조 색상">
              <div style={{ display:"flex", gap:6 }}>
                <input type="color" value={form.color} onChange={e=>set("color",e.target.value)} style={{ width:36, height:34, border:`1px solid ${T.border}`, borderRadius:6, padding:2, cursor:"pointer", background:T.bg||T.sur3 }}/>
                <SlInput value={form.color} onChange={v=>set("color",v)} style={{ flex:1 }}/>
              </div>
            </SlField>
          </div>

          <SlSectionTitle label="기준 카드 크기 (mm)"/>
          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:12 }}>
            <SlInput value={form.w} onChange={v=>set("w",v)} type="number" placeholder="가로 W" style={{ flex:1 }}/>
            <span style={{ color:T.muted, fontWeight:700 }}>×</span>
            <SlInput value={form.h} onChange={v=>set("h",v)} type="number" placeholder="세로 H" style={{ flex:1 }}/>
            <span style={{ color:T.sub, fontSize:12 }}>mm</span>
          </div>
          <SlField label="설명">
            <SlInput value={form.desc} onChange={v=>set("desc",v)} placeholder="예: 유희왕 오피셜 카드 (59×86mm)" style={{ marginBottom:12 }}/>
          </SlField>

          <SlSectionTitle label="호환 레이어"/>
          <div style={{ display:"flex", gap:6, marginBottom:10 }}>
            {PRESETS.map((p,i) => (
              <button key={i} onClick={() => addLayer(p)} style={{ padding:"4px 10px", borderRadius:7, fontSize:11, fontWeight:700,
                background:`${p.color}18`, border:`1px solid ${p.color}55`, color:p.color, cursor:"pointer", fontFamily:"inherit" }}>
                + {p.label}
              </button>
            ))}
            <button onClick={() => addLayer()} style={{ padding:"4px 10px", borderRadius:7, fontSize:11, fontWeight:700,
              background:T.sur2, border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontFamily:"inherit" }}>
              + 직접 입력
            </button>
          </div>
          {form.layers.map((l,idx) => (
            <div key={l._key||idx} style={{ background:T.sur2, border:`1px solid ${T.border}`, borderRadius:8, padding:"10px 12px", marginBottom:8 }}>
              <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:8 }}>
                <input type="color" value={l.color} onChange={e=>setLayer(idx,"color",e.target.value)} style={{ width:28, height:28, borderRadius:"50%", border:`1px solid ${T.border}`, padding:2, cursor:"pointer", background:T.bg||T.sur3, flexShrink:0 }}/>
                <SlInput value={l.label} onChange={v=>setLayer(idx,"label",v)} placeholder="레이어 이름" style={{ flex:1 }}/>
                <button onClick={()=>delLayer(idx)} style={{ padding:"4px 8px", borderRadius:6, background:"transparent", border:`1px solid ${SL_RED}55`, color:SL_RED, cursor:"pointer", fontSize:12 }}>×</button>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                  <div style={{ fontSize:".65rem", color:T.muted, marginBottom:4 }}>가로 범위 (mm)</div>
                  <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                    <SlInput value={l.wMin} onChange={v=>setLayer(idx,"wMin",v)} type="number" placeholder="최소" style={{ flex:1 }}/>
                    <span style={{ color:T.dim||T.muted }}>–</span>
                    <SlInput value={l.wMax} onChange={v=>setLayer(idx,"wMax",v)} type="number" placeholder="최대" style={{ flex:1 }}/>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:".65rem", color:T.muted, marginBottom:4 }}>세로 범위 (mm)</div>
                  <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                    <SlInput value={l.hMin} onChange={v=>setLayer(idx,"hMin",v)} type="number" placeholder="최소" style={{ flex:1 }}/>
                    <span style={{ color:T.dim||T.muted }}>–</span>
                    <SlInput value={l.hMax} onChange={v=>setLayer(idx,"hMax",v)} type="number" placeholder="최대" style={{ flex:1 }}/>
                  </div>
                </div>
                <div style={{ gridColumn:"1/-1" }}>
                  <SlInput value={l.desc} onChange={v=>setLayer(idx,"desc",v)} placeholder="설명 (예: 카드에 밀착 — 이너 슬리브용)"/>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ padding:"12px 18px", borderTop:`1px solid ${T.border}`, display:"flex", gap:8, flexShrink:0, background:T.sur }}>
          <div style={{ flex:1 }}/>
          <button onClick={onClose} style={{ padding:"8px 14px", borderRadius:8, background:"transparent", border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>취소</button>
          <button onClick={handleSave} style={{ padding:"8px 18px", borderRadius:8, background:SL_GOLD, color:"#0a0a14", border:"none", cursor:"pointer", fontSize:13, fontWeight:700, fontFamily:"inherit" }}>
            {isEdit ? "저장" : "추가"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   조합(키트) 편집 모달
═══════════════════════════════════════════ */
function SlKitEditModal({ kit, sleeves, cardStandards, onClose, onSave }) {
  const T = window.__theme || window.T;
  const isEdit = !!kit?.id;
  const [form, setForm] = _uSsl(() => kit ? {
    ...kit, lines: (kit.lines||[]).map(l=>({...l, qty:String(l.qty||1), unitPriceOverride:l.unitPriceOverride!=null?String(l.unitPriceOverride):""}))
  } : { id:"", name:"", cardStdKey: cardStandards[0]?.key||"", note:"", lines:[] });
  const [search, setSearch] = _uSsl("");
  const set = (k,v) => setForm(f => ({...f,[k]:v}));
  const std = cardStandards.find(s => s.key===form.cardStdKey)||cardStandards[0];

  const addLine = (sl) => {
    if (form.lines.find(l=>l.sleeveId===sl.id)) return;
    setForm(f => ({...f, lines:[...f.lines, { id:slIdGen(), sleeveId:sl.id, qty:"1", unitPriceOverride:"" }]}));
  };
  const updLine = (i,k,v) => setForm(f => ({...f, lines:f.lines.map((l,idx)=>idx===i?{...l,[k]:v}:l)}));
  const delLine = (i) => setForm(f => ({...f, lines:f.lines.filter((_,idx)=>idx!==i)}));

  const totalCost = form.lines.reduce((sum, l) => {
    const sl = sleeves.find(s=>s.id===l.sleeveId);
    if (!sl) return sum;
    const rep = slGetRepPrice(sl);
    const price = l.unitPriceOverride!==""&&l.unitPriceOverride!=null ? Number(l.unitPriceOverride) : rep.total;
    return sum + price * (Number(l.qty)||1);
  }, 0);

  const kitWarnings = _uMsl(() => {
    const warns = [];
    for (let i = 0; i < form.lines.length - 1; i++) {
      const slA = sleeves.find(s => s.id === form.lines[i].sleeveId);
      const slB = sleeves.find(s => s.id === form.lines[i+1].sleeveId);
      if (!slA || !slB) continue;
      if ((Number(slA.width)||0) > (Number(slB.width)||0) || (Number(slA.height)||0) > (Number(slB.height)||0)) {
        warns.push(`${i+1}번 「${slA.name}」 → ${i+2}번 「${slB.name}」: 이너→아우터 크기 순서 확인`);
      }
    }
    return warns;
  }, [form.lines, sleeves]);

  _uEsl(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const filtered = sleeves.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return s.name?.toLowerCase().includes(q) || s.brand?.toLowerCase().includes(q);
  });

  const handleSave = () => {
    if (!form.name.trim()) { alert("조합 이름은 필수입니다"); return; }
    onSave({
      ...form,
      id: form.id || kitIdGen(),
      lines: form.lines.map((l,i) => ({
        id: l.id||slIdGen(), sleeveId:l.sleeveId,
        qty: Number(l.qty)||1,
        unitPriceOverride: l.unitPriceOverride!==""&&l.unitPriceOverride!=null ? Number(l.unitPriceOverride) : null,
        sort_order:i,
      })),
    });
  };

  return (
    <div onMouseDown={e=>e.target===e.currentTarget&&onClose()}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.78)", backdropFilter:"blur(6px)",
        zIndex:260, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div onMouseDown={e=>e.stopPropagation()} style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:14, width:"100%",
        maxWidth:640, maxHeight:"90vh", display:"flex", flexDirection:"column", overflow:"hidden",
        boxShadow:SHADOW.pop, animation:"sl-fadeIn .2s ease" }}>
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <span style={{ flex:1, fontSize:14, fontWeight:800, color:T.text }}>
            {isEdit ? "조합 편집" : "새 조합 추가"}
          </span>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.sub, fontSize:18, cursor:"pointer" }}>✕</button>
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"16px 18px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr auto", gap:10, marginBottom:12 }}>
            <SlField label="조합 이름">
              <SlInput value={form.name} onChange={v=>set("name",v)} placeholder="예: 유희왕 풀 프로텍션 세트"/>
            </SlField>
            <SlField label="기준 카드 규격">
              <SlSelect value={form.cardStdKey} onChange={v=>set("cardStdKey",v)}
                options={cardStandards.map(s=>({value:s.key,label:`${s.emoji} ${s.label}`}))}
                style={{ width:"auto", minWidth:140 }}/>
            </SlField>
          </div>

          <SlSectionTitle label="슬리브 구성"/>
          {/* 선택된 줄 */}
          {form.lines.length > 0 && (
            <div style={{ border:`1px solid ${T.border}`, borderRadius:8, overflow:"hidden", marginBottom:10 }}>
              {form.lines.map((line,i) => {
                const sl = sleeves.find(s=>s.id===line.sleeveId);
                if (!sl) return null;
                const rep = slGetRepPrice(sl);
                const lys = std ? slGetLayers(sl.width, sl.height, std) : [];
                const bad = lys.some(l=>l.id==="X");
                return (
                  <div key={line.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 12px",
                    borderBottom:i<form.lines.length-1?`1px solid ${T.border}`:"none",
                    background: bad ? `${SL_RED}08` : "transparent" }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:".85rem", fontWeight:600, color: bad ? SL_RED : T.text }}>{sl.name}</div>
                      <div style={{ display:"flex", gap:4, marginTop:3, flexWrap:"wrap" }}>
                        {lys.map((l,j) => <span key={j} className="sl-ly" style={{ fontSize:".6rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)}
                        {sl.brand && <span style={{ fontSize:".68rem", color:T.muted }}>{sl.brand}</span>}
                        {sl.width&&sl.height && <span style={{ fontSize:".68rem", color:SL_GOLD, fontFamily:"ui-monospace, monospace" }}>{sl.width}×{sl.height}</span>}
                      </div>
                    </div>
                    <div style={{ display:"flex", gap:6, alignItems:"center", flexShrink:0 }}>
                      <div style={{ display:"flex", flexDirection:"column", gap:2, alignItems:"center" }}>
                        <div style={{ fontSize:".6rem", color:T.muted, fontWeight:600, letterSpacing:".04em" }}>수량</div>
                        <SlInput value={line.qty} onChange={v=>updLine(i,"qty",v)} type="number" min="1"
                          style={{ width:52, textAlign:"center", padding:"4px 6px" }}/>
                      </div>
                      <div style={{ display:"flex", flexDirection:"column", gap:2, alignItems:"center" }}>
                        <div style={{ fontSize:".6rem", color:T.muted, fontWeight:600, letterSpacing:".04em" }}>단가(₩)</div>
                        <SlInput value={line.unitPriceOverride} onChange={v=>updLine(i,"unitPriceOverride",v)} type="number"
                          placeholder="기본가" style={{ width:72, textAlign:"center", padding:"4px 6px" }}/>
                      </div>
                      <button onClick={()=>delLine(i)} style={{ background:"transparent", border:"none", color:SL_RED, cursor:"pointer", fontSize:16, lineHeight:1, marginTop:14 }}>✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 적층 순서 경고 */}
          {kitWarnings.length > 0 && (
            <div style={{ marginBottom:8, padding:"8px 12px", background:SL_RED+"11", border:`1px solid ${SL_RED}33`, borderRadius:8 }}>
              {kitWarnings.map((w,i) => (
                <div key={i} style={{ fontSize:".74rem", color:SL_RED, display:"flex", alignItems:"flex-start", gap:6 }}>
                  <span style={{ flexShrink:0 }}>⚠</span><span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* 적층 미리보기 */}
          {form.lines.length >= 2 && (() => {
            const T2 = window.__theme || window.T;
            const sized = form.lines.map(l => sleeves.find(s=>s.id===l.sleeveId)).filter(s=>s&&s.width&&s.height);
            if (sized.length < 2) return null;
            const maxW = Math.max(...sized.map(s=>Number(s.width)));
            const maxH = Math.max(...sized.map(s=>Number(s.height)));
            const svgW = 200, svgH = 110, pad = 10;
            const scale = Math.min((svgW-pad*2)/maxW, (svgH-pad*2)/maxH);
            const palette = [SL_GRN, SL_GOLD, SL_BLUE, SL_VIO, SL_RED];
            return (
              <div style={{ textAlign:"center", marginBottom:10, padding:"8px", background:T2.sur2, borderRadius:8, border:`1px solid ${T2.border}` }}>
                <div style={{ fontSize:".65rem", color:T2.muted, marginBottom:6 }}>적층 크기 미리보기</div>
                <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} style={{ display:"block", margin:"0 auto" }}>
                  {[...sized].reverse().map((s,i) => {
                    const ri = sized.length-1-i;
                    const w = Number(s.width)*scale, h = Number(s.height)*scale;
                    const x = svgW/2 - w/2, y = svgH/2 - h/2;
                    const color = palette[ri % palette.length];
                    return <rect key={ri} x={x} y={y} width={w} height={h} fill={color+"18"} stroke={color} strokeWidth={1.5} rx={2}/>;
                  })}
                </svg>
                <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:4, flexWrap:"wrap" }}>
                  {sized.map((s,i) => (
                    <span key={i} style={{ fontSize:".62rem", color:palette[i%palette.length] }}>
                      {i+1}. {s.name} ({s.width}×{s.height})
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* 슬리브 선택 */}
          <div style={{ fontSize:".7rem", fontWeight:700, letterSpacing:".06em", textTransform:"uppercase", color:T.sub, marginBottom:6 }}>슬리브 추가</div>
          <SlInput value={search} onChange={setSearch} placeholder="이름 또는 브랜드 검색..." style={{ marginBottom:6 }}/>
          <div style={{ maxHeight:160, overflowY:"auto", border:`1px solid ${T.border}`, borderRadius:8, background:T.sur2 }}>
            {filtered.length === 0 && <div style={{ padding:"12px 14px", fontSize:".8rem", color:T.muted, textAlign:"center" }}>검색 결과 없음</div>}
            {filtered.map(sl => {
              const already = !!form.lines.find(l=>l.sleeveId===sl.id);
              const lys = std ? slGetLayers(sl.width, sl.height, std) : [];
              return (
                <div key={sl.id} onClick={()=>!already&&addLine(sl)}
                  style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 12px",
                    borderBottom:`1px solid ${T.border}`, cursor:already?"default":"pointer",
                    opacity:already?0.4:1 }}
                  onMouseEnter={e=>{ if(!already) e.currentTarget.style.background=`${SL_GOLD}08`; }}
                  onMouseLeave={e=>{ e.currentTarget.style.background="transparent"; }}>
                  <span style={{ fontSize:12 }}>{slTypeMeta(sl.itemType||"sleeve").icon}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:".8rem", fontWeight:600, color:T.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{sl.name}</div>
                    <div style={{ fontSize:".68rem", color:T.muted }}>{sl.brand} {sl.width&&sl.height?`· ${sl.width}×${sl.height}mm`:""}</div>
                  </div>
                  <div style={{ display:"flex", gap:3 }}>
                    {lys.slice(0,2).map((l,j)=><span key={j} className="sl-ly" style={{ fontSize:".6rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)}
                  </div>
                  {already && <span style={{ fontSize:10, color:T.muted }}>추가됨</span>}
                </div>
              );
            })}
          </div>

          {/* 가격 합계 */}
          {form.lines.length > 0 && (
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:12,
              padding:"10px 14px", background:T.sur2, borderRadius:8, border:`1px solid ${T.border}` }}>
              <span style={{ fontSize:".8rem", color:T.sub }}>예상 총 가격 (카탈로그 기준)</span>
              <span style={{ fontFamily:"ui-monospace, monospace", fontSize:".95rem", fontWeight:700, color:SL_GOLD }}>
                {totalCost > 0 ? `₩${totalCost.toLocaleString()}` : "—"}
              </span>
            </div>
          )}

          <SlSectionTitle label="메모"/>
          <textarea value={form.note} onChange={e=>set("note",e.target.value)} rows={2}
            placeholder="사용 방법, 카드 규격, 구매 링크 등..."
            style={{ ...makeINP(window.__theme||window.T), resize:"vertical", lineHeight:1.5 }}/>
        </div>

        <div style={{ padding:"12px 18px", borderTop:`1px solid ${T.border}`, display:"flex", gap:8, flexShrink:0, background:T.sur }}>
          <div style={{ flex:1 }}/>
          <button onClick={onClose} style={{ padding:"8px 14px", borderRadius:8, background:"transparent", border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>취소</button>
          <button onClick={handleSave} style={{ padding:"8px 18px", borderRadius:8, background:SL_GOLD, color:"#0a0a14", border:"none", cursor:"pointer", fontSize:13, fontWeight:700, fontFamily:"inherit" }}>
            {isEdit ? "저장" : "추가"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   카탈로그 탭 (메인 목록)
═══════════════════════════════════════════ */
function SleeveCatalogTab({ sleeves, cardStandards, sleeveBrands, sleeveMaterials, dispatch, showToast }) {
  const T = window.__theme || window.T;
  const [search, setSearch] = _uSsl("");
  const [filterType, setFilterType] = _uSsl("");
  const [listStdKey, setListStdKey] = _uSsl(cardStandards[0]?.key||"");
  const [sortKey, setSortKey] = _uSsl("name");
  const [sortDir, setSortDir] = _uSsl("asc");
  const [selected, setSelected] = _uSsl(null);
  const [editModal, setEditModal] = _uSsl(null);
  const [view, setView] = _uSsl("list");
  const [filterLayer, setFilterLayer] = _uSsl("");
  const [tableCols, setTableCols] = _uSsl([...SL_DEFAULT_TABLE_COLS]);
  const [colPopOpen, setColPopOpen] = _uSsl(false);
  const colPopRef = _uRsl(null);
  _uEsl(() => setFilterLayer(""), [listStdKey]);
  _uEsl(() => {
    if (!colPopOpen) return;
    const handler = e => { if (colPopRef.current && !colPopRef.current.contains(e.target)) setColPopOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [colPopOpen]);
  const toggleTableCol = id => setTableCols(cols => cols.includes(id) ? cols.filter(c=>c!==id) : [...cols, id]);
  const handleColSort = k => {
    if (!k) return;
    if (sortKey === k) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(k); setSortDir("asc"); }
  };

  const listStd = cardStandards.find(s => s.key===listStdKey);

  const filtered = _uMsl(() => {
    let list = [...sleeves];
    if (filterType) list = list.filter(s => (s.itemType||"sleeve") === filterType);
    if (filterLayer && listStd) {
      if (filterLayer === "__incompat__") {
        list = list.filter(s => slGetLayers(s.width, s.height, listStd).length === 0);
      } else {
        list = list.filter(s => slGetLayers(s.width, s.height, listStd).some(l => l.label === filterLayer));
      }
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(s =>
        s.name?.toLowerCase().includes(q) || s.brand?.toLowerCase().includes(q) ||
        s.material?.toLowerCase().includes(q) || s.note?.toLowerCase().includes(q)
      );
    }
    list.sort((a,b) => {
      let av, bv;
      if (sortKey==="name")  { av=a.name||""; bv=b.name||""; }
      else if (sortKey==="brand") { av=a.brand||""; bv=b.brand||""; }
      else if (sortKey==="size")  { av=(Number(a.width)||0)*(Number(a.height)||0); bv=(Number(b.width)||0)*(Number(b.height)||0); }
      else if (sortKey==="price") { av=slGetRepPrice(a).total; bv=slGetRepPrice(b).total; }
      else { av=a.name||""; bv=b.name||""; }
      const cmp = typeof av==="string" ? av.localeCompare(bv) : (av-bv);
      return sortDir==="asc" ? cmp : -cmp;
    });
    return list;
  }, [sleeves, search, filterType, sortKey, sortDir]);

  const stats = _uMsl(() => {
    const prices = sleeves.map(s => slGetRepPrice(s)).filter(p => p.per != null);
    return {
      count: sleeves.length,
      brands: new Set(sleeves.map(s => s.brand).filter(Boolean)).size,
      cheapest: prices.length ? Math.min(...prices.map(p => p.per)) : null,
      filtered: filtered.length,
    };
  }, [sleeves, filtered]);

  const handleSave = (data) => {
    const isEdit = sleeves.some(s=>s.id===data.id);
    dispatch({ type: isEdit ? "UPD_SLEEVE" : "ADD_SLEEVE", payload: data });
    showToast(isEdit ? "✓ 저장됨" : "✓ 슬리브 추가됨", "success");
    setEditModal(null);
    setSelected(data.id);
  };
  const handleDelete = (sl) => {
    if (!confirm(`「${sl.name}」을 삭제할까요?`)) return;
    dispatch({ type:"DEL_SLEEVE", payload:sl.id });
    showToast("삭제됨", "info");
    if (selected===sl.id) setSelected(null);
  };

  const selectedSleeve = selected ? sleeves.find(s=>s.id===selected) : null;

  return (
    <div>
      <div>
        {/* 스탯 그리드 */}
        {sleeves.length > 0 && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:9, marginBottom:16 }}>
            {[
              { label:"등록 아이템", value:stats.count,   sub:"종류" },
              { label:"브랜드",     value:stats.brands,   sub:"제조사" },
              { label:"최저 단가",  value:stats.cheapest ? `₩${Number(stats.cheapest).toFixed(1)}` : "—", sub:"1장당" },
              { label:"검색 결과",  value:stats.filtered, sub:"현재 필터" },
            ].map(({ label, value, sub }) => (
              <div key={label} style={{ background:T.sur, border:`1px solid ${T.border}`,
                borderRadius:9, padding:"11px 15px" }}>
                <div style={{ fontSize:".65rem", color:T.muted, textTransform:"uppercase",
                  letterSpacing:".09em", marginBottom:2 }}>{label}</div>
                <div style={{ fontSize:"1.2rem", fontWeight:700, color:T.text, letterSpacing:-.4 }}>{value}</div>
                <div style={{ fontSize:".68rem", color:T.muted, marginTop:1 }}>{sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* 타입 필터 + 추가 버튼 */}
        <div style={{ display:"flex", gap:6, marginBottom:10, flexWrap:"wrap", alignItems:"center" }}>
          <FilterBtn label="전체" active={filterType===""} onClick={()=>setFilterType("")} count={sleeves.length}/>
          {SL_ITEM_TYPES.map(t => {
            const cnt = sleeves.filter(s=>(s.itemType||"sleeve")===t.value).length;
            if (cnt === 0) return null;
            return (
              <FilterBtn key={t.value}
                label={`${t.icon} ${t.label}`}
                active={filterType===t.value}
                onClick={()=>setFilterType(t.value)}
                color={slTypeColor(t.value)}
                count={cnt}
              />
            );
          })}
          <div style={{ flex:1 }}/>
          <BtnGhost label="+ 추가" size="sm" onClick={()=>setEditModal("add")}/>
        </div>

        {/* 컨트롤 바 — 검색 */}
        <div style={{ display:"flex", gap:8, marginBottom:10, flexWrap:"wrap", alignItems:"center" }}>
          <div style={{ position:"relative", flex:"1 1 160px", minWidth:130 }}>
            <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:T.muted, fontSize:12, pointerEvents:"none" }}>🔍</span>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="이름, 브랜드, 소재..."
              style={{ ...makeINP(T), paddingLeft:28 }}
              onFocus={e=>e.target.style.borderColor=SL_GOLD} onBlur={e=>e.target.style.borderColor=T.border}/>
          </div>
          {cardStandards.length > 0 && (
            <select value={listStdKey} onChange={e=>setListStdKey(e.target.value)} className="sl-sel"
              style={{ background:T.sur2, border:`1px solid ${T.border}`, color:T.text, width:"auto", minWidth:120 }}>
              {cardStandards.map(s => <option key={s.key} value={s.key}>{s.emoji} {s.label}</option>)}
            </select>
          )}
          {/* 열 선택 팝업 */}
          <div ref={colPopRef} style={{ position:"relative" }}>
            <button onClick={()=>setColPopOpen(o=>!o)}
              style={{ height:32, padding:"0 10px", borderRadius:7, background:colPopOpen?`${SL_GOLD}22`:T.sur2,
                border:`1px solid ${colPopOpen?SL_GOLD:T.border}`, color:colPopOpen?SL_GOLD:T.sub,
                cursor:"pointer", fontSize:11, fontWeight:700, fontFamily:"inherit", whiteSpace:"nowrap" }}>
              열 표시 ▾
            </button>
            {colPopOpen && (
              <div className="sl-col-pop" onClick={e=>e.stopPropagation()}
                style={{ background:T.sur, border:`1px solid ${T.border}`,
                  boxShadow:SHADOW.lg }}>
                <div className="sl-col-pop-title" style={{ color:T.sub, borderBottom:`1px solid ${T.border}` }}>
                  테이블 열 선택
                </div>
                <div className="sl-col-pop-grid">
                  {SL_TABLE_COL_META.map(m => (
                    <label key={m.id} style={{ color:tableCols.includes(m.id)?T.text:T.muted }}>
                      <input type="checkbox" checked={tableCols.includes(m.id)} onChange={()=>toggleTableCol(m.id)}
                        style={{ accentColor:SL_GOLD, cursor:"pointer" }}/>
                      {m.label}
                    </label>
                  ))}
                </div>
                <div style={{ marginTop:10, display:"flex", gap:6 }}>
                  <button onClick={()=>setTableCols([...SL_DEFAULT_TABLE_COLS])}
                    style={{ flex:1, padding:"4px 0", borderRadius:6, fontSize:10, fontWeight:700,
                      background:T.sur2, border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontFamily:"inherit" }}>
                    기본값 복원
                  </button>
                  <button onClick={()=>setTableCols(SL_TABLE_COL_META.map(m=>m.id))}
                    style={{ flex:1, padding:"4px 0", borderRadius:6, fontSize:10, fontWeight:700,
                      background:T.sur2, border:`1px solid ${T.border}`, color:T.sub, cursor:"pointer", fontFamily:"inherit" }}>
                    전체 선택
                  </button>
                </div>
              </div>
            )}
          </div>
          <div style={{ display:"flex", gap:2 }}>
            {[["list","☰"],["grid","⊞"]].map(([v,ic]) => (
              <button key={v} onClick={()=>setView(v)} style={{ padding:"5px 9px", borderRadius:6, fontSize:14,
                background:view===v?`${SL_GOLD}22`:"transparent", border:`1px solid ${view===v?SL_GOLD:T.border}`,
                color:view===v?SL_GOLD:T.sub, cursor:"pointer" }}>{ic}</button>
            ))}
          </div>
        </div>

        {/* 호환 필터 */}
        {listStd && (listStd.layers||[]).length > 0 && (
          <div style={{ display:"flex", gap:5, marginBottom:14, flexWrap:"wrap", alignItems:"center" }}>
            <span style={{ fontSize:".68rem", color:T.muted, marginRight:2, whiteSpace:"nowrap" }}>호환 필터:</span>
            <FilterBtn label="전체" active={filterLayer===""} onClick={()=>setFilterLayer("")}/>
            {(listStd.layers||[]).map(l => (
              <FilterBtn key={l.id||l.label}
                label={l.label}
                active={filterLayer===l.label}
                onClick={()=>setFilterLayer(l.label)}
                color={l.color}
                count={sleeves.filter(s => slGetLayers(s.width,s.height,listStd).some(ly=>ly.label===l.label)).length||undefined}
              />
            ))}
            <FilterBtn label="미호환"
              active={filterLayer==="__incompat__"}
              onClick={()=>setFilterLayer("__incompat__")}
              color={SL_RED}
              count={sleeves.filter(s => slGetLayers(s.width,s.height,listStd).length===0).length||undefined}
            />
            {filterLayer && (
              <button onClick={()=>setFilterLayer("")}
                style={{ padding:"2px 8px", fontSize:".68rem", borderRadius:6, cursor:"pointer", fontFamily:"inherit",
                  border:`1px solid ${T.border}`, background:"transparent", color:T.muted }}>
                해제
              </button>
            )}
          </div>
        )}

        {/* 빈 상태 */}
        {filtered.length === 0 && (
          <div style={{ border:`1px dashed ${T.border}`, borderRadius:12 }}>
            {sleeves.length === 0
              ? <Empty icon="🃏" title="슬리브가 없어요" sub="+ 추가 버튼으로 첫 슬리브를 등록해보세요"
                  cta={<BtnPrimary label="+ 첫 슬리브 추가" color={SL_GOLD} onClick={()=>setEditModal("add")}/>}/>
              : <Empty icon="🔍" title="검색 결과 없음" sub="다른 검색어나 필터를 시도해보세요"/>
            }
          </div>
        )}

        {/* 리스트 뷰 */}
        {view==="list" && filtered.length > 0 && (() => {
          const colMeta = tableCols.map(id => SL_TABLE_COL_META.find(m=>m.id===id)).filter(Boolean);
          const gridTemplate = `4px 44px 1fr ${colMeta.map(m=>m.w).join(" ")}`;
          return (
            <div style={{ border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden", overflowX:"auto" }}>
              {/* 헤더 */}
              <div style={{ display:"grid", gridTemplateColumns:gridTemplate, minWidth:"max-content",
                padding:"8px 14px", background:T.sur2, borderBottom:`1px solid ${T.border}` }}>
                <div/><div/>
                {/* 이름 열 — 항상 정렬 가능 */}
                <div onClick={()=>handleColSort("name")}
                  style={{ fontSize:10, fontWeight:700, letterSpacing:".08em", textTransform:"uppercase",
                    color:sortKey==="name"?SL_GOLD:T.muted, paddingLeft:10, cursor:"pointer",
                    display:"flex", alignItems:"center", gap:4, userSelect:"none" }}>
                  이름 / 브랜드
                  {sortKey==="name" && <span style={{ fontSize:11 }}>{sortDir==="asc"?"↑":"↓"}</span>}
                </div>
                {colMeta.map(m => (
                  <div key={m.id} onClick={m.sortK ? ()=>handleColSort(m.sortK) : undefined}
                    style={{ fontSize:10, fontWeight:700, letterSpacing:".08em", textTransform:"uppercase",
                      color: m.sortK && sortKey===m.sortK ? SL_GOLD : T.muted,
                      cursor: m.sortK ? "pointer" : "default",
                      display:"flex", alignItems:"center", gap:3, userSelect:"none" }}>
                    {m.label}
                    {m.sortK && sortKey===m.sortK && <span style={{ fontSize:11 }}>{sortDir==="asc"?"↑":"↓"}</span>}
                  </div>
                ))}
              </div>
              {/* 행 */}
              {filtered.map(sl => {
                const lys = listStd ? slGetLayers(sl.width, sl.height, listStd) : [];
                const isSel = selected===sl.id;
                const tc = slTypeColor(sl.itemType||"sleeve");
                return (
                  <div key={sl.id} onClick={()=>setSelected(isSel?null:sl.id)}
                    style={{ display:"grid", gridTemplateColumns:gridTemplate, minWidth:"max-content",
                      borderBottom:`1px solid ${T.border}`, alignItems:"center",
                      background:isSel?`${SL_GOLD}08`:"transparent", cursor:"pointer", transition:"background .1s" }}
                    onMouseEnter={e=>{ if(!isSel) e.currentTarget.style.background=`${SL_GOLD}05`; }}
                    onMouseLeave={e=>{ if(!isSel) e.currentTarget.style.background="transparent"; }}>
                    <div style={{ alignSelf:"stretch", background:isSel?SL_GOLD:"transparent", transition:"background .15s" }}/>
                    <div style={{ display:"flex", alignItems:"center", padding:"10px 0" }}>
                      {sl.image
                        ? <img src={sl.image} alt="" style={{ width:34, height:46, objectFit:"cover", borderRadius:4, border:`1px solid ${T.border}` }}/>
                        : <div style={{ width:34, height:46, borderRadius:4, border:`1px dashed ${T.border}`, background:T.sur3, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>{slTypeMeta(sl.itemType||"sleeve").icon}</div>
                      }
                    </div>
                    <div style={{ minWidth:0, padding:"10px 14px 10px 10px" }}>
                      <div style={{ fontSize:".85rem", fontWeight:600, color:T.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{sl.name}</div>
                      <div style={{ display:"flex", gap:4, marginTop:3, flexWrap:"wrap" }}>
                        <span className="sl-chip" style={{ background:`${tc}14`, color:tc, borderColor:`${tc}44`, fontSize:10 }}>{slTypeMeta(sl.itemType||"sleeve").label}</span>
                        {lys.slice(0,2).map((l,j) => <span key={j} className="sl-ly" style={{ fontSize:".62rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)}
                      </div>
                    </div>
                    {colMeta.map(m => (
                      <div key={m.id} style={{ padding:"0 6px" }}>
                        <SlTableCell sl={sl} colId={m.id} listStd={listStd}/>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* 카드 그리드 뷰 */}
        {view==="grid" && filtered.length > 0 && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(190px, 1fr))", gap:12 }}>
            {filtered.map(sl => {
              const lys = listStd ? slGetLayers(sl.width, sl.height, listStd) : [];
              const rep = slGetRepPrice(sl);
              const isSel = selected===sl.id;
              const tc = slTypeColor(sl.itemType||"sleeve");
              return (
                <div key={sl.id} onClick={()=>setSelected(isSel?null:sl.id)}
                  className="dogam-card"
                  style={{ background:T.sur, border:`2px solid ${isSel?SL_GOLD:T.border}`, borderRadius:12,
                    overflow:"hidden", cursor:"pointer", position:"relative",
                    transition:"border-color .15s, box-shadow .15s",
                    boxShadow:isSel?`0 0 0 2px ${SL_GOLD}33`:"none" }}>
                  {sl.image
                    ? <img src={sl.image} alt="" style={{ width:"100%", height:96, objectFit:"cover", display:"block", background:T.sur2 }}/>
                    : <div style={{ width:"100%", height:72, background:`linear-gradient(135deg, ${tc}18, ${T.sur2})`,
                        display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, color:T.muted }}>
                        {slTypeMeta(sl.itemType||"sleeve").icon}
                      </div>
                  }
                  <div style={{ padding:"10px 12px" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                      <span style={{ fontSize:".85rem", fontWeight:700, color:T.text, flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{sl.name}</span>
                      <span style={{ fontFamily:"ui-monospace, monospace", fontSize:".72rem", color:SL_GOLD, flexShrink:0, marginLeft:4 }}>
                        {sl.width&&sl.height?`${sl.width}×${sl.height}`:""}
                      </span>
                    </div>
                    {sl.brand && <div style={{ fontSize:".72rem", color:T.sub, marginBottom:5 }}>{sl.brand}</div>}
                    <div style={{ display:"flex", flexWrap:"wrap", gap:3, marginTop:4 }}>
                      {lys.map((l,j)=><span key={j} className="sl-ly" style={{ fontSize:".62rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)}
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", marginTop:8, paddingTop:8, borderTop:`1px solid ${T.border}` }}>
                      <span style={{ fontSize:".72rem", color:tc }}>{slTypeMeta(sl.itemType||"sleeve").label}</span>
                      <span style={{ fontSize:".8rem", fontWeight:700, color:SL_GRN }}>
                        {rep.total ? `₩${rep.total.toLocaleString()}` : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 상세 팝업 */}
      {selectedSleeve && (
        <SleeveDetailPanel
          sleeve={selectedSleeve}
          cardStandards={cardStandards}
          listStdKey={listStdKey}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditModal(selectedSleeve); setSelected(null); }}
          onDelete={() => handleDelete(selectedSleeve)}
        />
      )}

      {editModal && (
        <SleeveEditModal
          sleeve={editModal==="add" ? null : editModal}
          onClose={()=>setEditModal(null)}
          onSave={handleSave}
          sleeveBrands={sleeveBrands||[]}
          sleeveMaterials={sleeveMaterials||[]}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   조합(키트) 탭
═══════════════════════════════════════════ */
function SleeveKitsTab({ kits, sleeves, cardStandards, dispatch, showToast }) {
  const T = window.__theme || window.T;
  const [editModal, setEditModal] = _uSsl(null);
  const [expanded, setExpanded] = _uSsl(null);

  const handleSave = (data) => {
    const isEdit = kits.some(k=>k.id===data.id);
    dispatch({ type: isEdit ? "UPD_SLEEVE_KIT" : "ADD_SLEEVE_KIT", payload:data });
    showToast(isEdit?"✓ 저장됨":"✓ 조합 추가됨", "success");
    setEditModal(null);
  };
  const handleDelete = (kit) => {
    if (!confirm(`「${kit.name}」 조합을 삭제할까요?`)) return;
    dispatch({ type:"DEL_SLEEVE_KIT", payload:kit.id });
    showToast("삭제됨", "info");
    if (expanded===kit.id) setExpanded(null);
  };

  return (
    <div>
      <SectionHeader title="조합" subtitle={`${kits.length}개`} cta={
        <BtnGhost label="+ 조합 추가" size="sm" onClick={()=>setEditModal("add")}/>
      }/>
      <div style={{ fontSize:12, color:T.sub, marginBottom:14, lineHeight:1.5 }}>
        슬리브 적층 조합을 관리합니다. 이너→아우터 순서로 구성해 카드 호환성과 가격을 한눈에 확인하세요.
      </div>

      {kits.length === 0 && (
        <div style={{ border:`1px dashed ${T.border}`, borderRadius:12 }}>
          <Empty icon="🧩" title="조합이 없어요" sub="슬리브를 조합해 적층 구성과 가격을 계산해보세요"
            cta={<BtnPrimary label="+ 첫 조합 만들기" color={SL_GOLD} onClick={()=>setEditModal("add")}/>}/>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {kits.map(kit => {
          const std = cardStandards.find(s=>s.key===kit.cardStdKey)||cardStandards[0];
          const isExp = expanded===kit.id;
          const totalCost = (kit.lines||[]).reduce((sum,l) => {
            const sl = sleeves.find(s=>s.id===l.sleeveId);
            if (!sl) return sum;
            const rep = slGetRepPrice(sl);
            const price = l.unitPriceOverride!=null ? Number(l.unitPriceOverride) : rep.total;
            return sum + price * (Number(l.qty)||1);
          }, 0);

          return (
            <div key={kit.id}
              style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden",
                transition:"border-color .15s" }}
              onMouseEnter={e=>e.currentTarget.style.borderColor=`${SL_GOLD}55`}
              onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
              <div style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 16px", cursor:"pointer" }}
                onClick={()=>setExpanded(isExp?null:kit.id)}>
                <div style={{ width:36, height:36, borderRadius:8, background:`${SL_GOLD}18`,
                  border:`1px solid ${SL_GOLD}33`, display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:18, flexShrink:0 }}>🧩</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:".9rem", fontWeight:700, color:T.text }}>{kit.name}</div>
                  <div style={{ display:"flex", gap:8, marginTop:3 }}>
                    {std && <span style={{ fontSize:".72rem", color:std.color }}>{std.emoji} {std.label}</span>}
                    <span style={{ fontSize:".72rem", color:T.muted }}>{(kit.lines||[]).length}개 슬리브</span>
                    {totalCost > 0 && <span style={{ fontSize:".72rem", color:SL_GRN, fontWeight:700 }}>₩{totalCost.toLocaleString()}</span>}
                  </div>
                </div>
                <div style={{ display:"flex", gap:6, flexShrink:0, alignItems:"center" }}>
                  <BtnGhost label="편집" size="sm" onClick={e=>{e.stopPropagation();setEditModal(kit);}}/>
                  <BtnGhost label="삭제" size="sm" danger onClick={e=>{e.stopPropagation();handleDelete(kit);}}/>
                  <span style={{ color:T.muted, fontSize:14 }}>{isExp?"▲":"▼"}</span>
                </div>
              </div>

              {isExp && (
                <div style={{ padding:"0 16px 14px", borderTop:`1px solid ${T.border}` }}>
                  {(kit.lines||[]).length === 0 && <div style={{ fontSize:".8rem", color:T.muted, paddingTop:10 }}>구성된 슬리브가 없습니다.</div>}
                  {(kit.lines||[]).map((line,i) => {
                    const sl = sleeves.find(s=>s.id===line.sleeveId);
                    if (!sl) return null;
                    const lys = std ? slGetLayers(sl.width, sl.height, std) : [];
                    const bad = lys.some(l=>l.id==="X");
                    const rep = slGetRepPrice(sl);
                    const price = line.unitPriceOverride!=null ? Number(line.unitPriceOverride) : rep.total;
                    return (
                      <div key={line.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0",
                        borderBottom:i<(kit.lines.length-1)?`1px solid ${T.border}`:"none" }}>
                        <span style={{ fontSize:".72rem", color:T.muted, width:18, textAlign:"center", flexShrink:0 }}>{i+1}</span>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:".85rem", fontWeight:600, color:bad?SL_RED:T.text }}>{sl.name}</div>
                          <div style={{ display:"flex", gap:3, marginTop:3, flexWrap:"wrap" }}>
                            {lys.map((l,j)=><span key={j} className="sl-ly" style={{ fontSize:".62rem", color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>{l.label}</span>)}
                            {sl.width&&sl.height&&<span style={{ fontSize:".68rem", color:SL_GOLD, fontFamily:"ui-monospace, monospace" }}>{sl.width}×{sl.height}mm</span>}
                          </div>
                        </div>
                        <div style={{ textAlign:"right", flexShrink:0 }}>
                          <div style={{ fontSize:".82rem", color:T.muted }}>×{line.qty}</div>
                          <div style={{ fontSize:".8rem", fontWeight:700, color:SL_GRN }}>
                            {price>0?`₩${(price*Number(line.qty)).toLocaleString()}`:"—"}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {kit.note && (
                    <div style={{ fontSize:".78rem", color:T.sub, marginTop:8, lineHeight:1.6,
                      paddingTop:8, borderTop:`1px solid ${T.border}`,
                      borderLeft:`2px solid ${SL_GOLD}`, paddingLeft:10, fontStyle:"italic" }}>
                      {kit.note}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editModal && (
        <SlKitEditModal
          kit={editModal==="add"?null:editModal}
          sleeves={sleeves}
          cardStandards={cardStandards}
          onClose={()=>setEditModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   설정 탭 (카드 규격 관리)
═══════════════════════════════════════════ */
function SleeveSettingsTab({ cardStandards, sleeveBrands, sleeveMaterials, dispatch, showToast }) {
  const T = window.__theme || window.T;
  const [stdModal, setStdModal] = _uSsl(null);
  const [newBrand, setNewBrand] = _uSsl("");
  const [newMaterial, setNewMaterial] = _uSsl("");

  const handleSave = (data) => {
    const isEdit = cardStandards.some(s=>s.id===data.id);
    dispatch({ type: isEdit ? "UPD_CARD_STD" : "ADD_CARD_STD", payload:data });
    showToast(isEdit?"✓ 저장됨":"✓ 규격 추가됨", "success");
    setStdModal(null);
  };
  const handleDelete = (std) => {
    if (std.isBuiltin) { alert("내장 규격은 삭제할 수 없습니다"); return; }
    if (!confirm(`「${std.label}」 규격을 삭제할까요?`)) return;
    dispatch({ type:"DEL_CARD_STD", payload:std.id });
    showToast("삭제됨", "info");
  };

  const addBrand = () => {
    const v = newBrand.trim();
    if (!v) return;
    if ((sleeveBrands||[]).includes(v)) { showToast("이미 존재하는 브랜드입니다", "info"); return; }
    dispatch({ type:"ADD_SLEEVE_BRAND", payload:v });
    setNewBrand("");
    showToast("✓ 브랜드 추가됨", "success");
  };
  const addMaterial = () => {
    const v = newMaterial.trim();
    if (!v) return;
    if ((sleeveMaterials||[]).includes(v)) { showToast("이미 존재하는 소재입니다", "info"); return; }
    dispatch({ type:"ADD_SLEEVE_MATERIAL", payload:v });
    setNewMaterial("");
    showToast("✓ 소재 추가됨", "success");
  };

  const TagList = ({ items, onDelete, color }) => (
    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
      {(items||[]).map(item => (
        <span key={item} style={{ display:"inline-flex", alignItems:"center", gap:4,
          padding:"3px 8px 3px 10px", borderRadius:20, fontSize:12,
          background:(color||SL_GOLD)+"18", border:`1px solid ${(color||SL_GOLD)}44`,
          color:(color||SL_GOLD) }}>
          {item}
          <button onClick={() => onDelete(item)} style={{ background:"none", border:"none",
            cursor:"pointer", color:(color||SL_GOLD), fontSize:13, lineHeight:1,
            padding:"0 1px", opacity:.7, fontFamily:"inherit" }}
            title={`${item} 삭제`}>×</button>
        </span>
      ))}
      {(!items||items.length===0) && (
        <span style={{ fontSize:12, color:T.muted }}>항목 없음</span>
      )}
    </div>
  );

  return (
    <div>
      {/* 브랜드/제조사 관리 */}
      <SectionHeader title="브랜드 / 제조사" subtitle={`${(sleeveBrands||[]).length}개`}/>
      <div style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:10, padding:"14px 16px", marginBottom:20 }}>
        <TagList
          items={sleeveBrands}
          color={SL_GOLD}
          onDelete={v => { dispatch({ type:"DEL_SLEEVE_BRAND", payload:v }); showToast("삭제됨","info"); }}
        />
        <div style={{ display:"flex", gap:8, marginTop:12 }}>
          <input value={newBrand} onChange={e=>setNewBrand(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&addBrand()}
            placeholder="새 브랜드 이름..." style={{ ...makeINP(T), flex:1 }}
            onFocus={e=>e.target.style.borderColor=SL_GOLD}
            onBlur={e=>e.target.style.borderColor=T.border}/>
          <button onClick={addBrand} disabled={!newBrand.trim()} style={{
            padding:"7px 14px", borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer",
            background:newBrand.trim()?SL_GOLD+"22":"transparent",
            border:`1px solid ${newBrand.trim()?SL_GOLD:T.border}`,
            color:newBrand.trim()?SL_GOLD:T.muted, fontFamily:"inherit",
            opacity:newBrand.trim()?1:.5, transition:"all .14s" }}>+ 추가</button>
        </div>
      </div>

      {/* 소재 관리 */}
      <SectionHeader title="소재" subtitle={`${(sleeveMaterials||[]).length}개`}/>
      <div style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:10, padding:"14px 16px", marginBottom:20 }}>
        <TagList
          items={sleeveMaterials}
          color={SL_BLUE}
          onDelete={v => { dispatch({ type:"DEL_SLEEVE_MATERIAL", payload:v }); showToast("삭제됨","info"); }}
        />
        <div style={{ display:"flex", gap:8, marginTop:12 }}>
          <input value={newMaterial} onChange={e=>setNewMaterial(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&addMaterial()}
            placeholder="새 소재 이름... (예: TPU)" style={{ ...makeINP(T), flex:1 }}
            onFocus={e=>e.target.style.borderColor=SL_BLUE}
            onBlur={e=>e.target.style.borderColor=T.border}/>
          <button onClick={addMaterial} disabled={!newMaterial.trim()} style={{
            padding:"7px 14px", borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer",
            background:newMaterial.trim()?SL_BLUE+"22":"transparent",
            border:`1px solid ${newMaterial.trim()?SL_BLUE:T.border}`,
            color:newMaterial.trim()?SL_BLUE:T.muted, fontFamily:"inherit",
            opacity:newMaterial.trim()?1:.5, transition:"all .14s" }}>+ 추가</button>
        </div>
      </div>

      {/* 카드 규격 관리 */}
      <SectionHeader title="카드 규격" subtitle={`${cardStandards.length}개`} cta={
        <BtnGhost label="+ 규격 추가" size="sm" onClick={()=>setStdModal("add")}/>
      }/>
      <div style={{ fontSize:12, color:T.sub, marginBottom:14, lineHeight:1.5 }}>
        카드 규격에 따른 슬리브 호환 레이어를 정의합니다.
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {cardStandards.map(std => (
          <div key={std.id} style={{ background:T.sur, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden", position:"relative" }}>
            <div style={{ position:"absolute", left:0, top:0, bottom:0, width:3, background:std.color||SL_GOLD }}/>
            <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 16px 12px 18px",
              background:`linear-gradient(135deg, ${(std.color||SL_GOLD)}11, ${T.sur})` }}>
              <span style={{ fontSize:20 }}>{std.emoji}</span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, color:std.color||SL_GOLD, fontSize:".9rem" }}>{std.label}</div>
                <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap", marginTop:3 }}>
                  <span style={{ fontSize:".72rem", color:T.muted, fontFamily:"ui-monospace, monospace" }}>
                    {std.w}×{std.h}mm
                  </span>
                  {std.brand && (
                    <span style={{ fontSize:".68rem", padding:"1px 7px", borderRadius:20,
                      background:SL_GOLD+"18", border:`1px solid ${SL_GOLD}44`, color:SL_GOLD }}>
                      {std.brand}
                    </span>
                  )}
                  {std.material && (
                    <span style={{ fontSize:".68rem", padding:"1px 7px", borderRadius:20,
                      background:SL_BLUE+"18", border:`1px solid ${SL_BLUE}44`, color:SL_BLUE }}>
                      {std.material}
                    </span>
                  )}
                  {std.isBuiltin && (
                    <span style={{ fontSize:".65rem", padding:"1px 6px", background:T.sur3, borderRadius:20,
                      border:`1px solid ${T.border}`, color:T.muted }}>내장</span>
                  )}
                </div>
              </div>
              <span style={{ fontSize:".72rem", color:T.muted, marginRight:4, flexShrink:0 }}>{(std.layers||[]).length}개 레이어</span>
              <BtnGhost label="편집" size="sm" onClick={()=>setStdModal(std)}/>
              {!std.isBuiltin && (
                <BtnGhost label="삭제" size="sm" danger onClick={()=>handleDelete(std)}/>
              )}
            </div>
            <div style={{ padding:"10px 16px 10px 18px", display:"flex", flexWrap:"wrap", gap:6 }}>
              {(std.layers||[]).map((l,i) => (
                <span key={i} className="sl-ly" style={{ color:l.color, borderColor:l.color+"55", background:l.color+"14" }}>
                  {l.label}
                  {l.wMin&&l.wMax ? <span style={{ marginLeft:5, opacity:.6, fontSize:".6rem" }}>{l.wMin}–{l.wMax}×{l.hMin}–{l.hMax}</span> : ""}
                </span>
              ))}
            </div>
            {std.desc && <div style={{ padding:"0 16px 10px 18px", fontSize:".75rem", color:T.muted }}>{std.desc}</div>}
          </div>
        ))}
      </div>

      {stdModal && (
        <SlCardStdModal
          std={stdModal==="add"?null:stdModal}
          onClose={()=>setStdModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   메인 SleeveTab
═══════════════════════════════════════════ */
const SleeveTab = ({ db, dispatch, showToast }) => {
  const T = window.__theme || window.T;
  const [subTab, setSubTab] = _uSsl("catalog");

  const sleeves        = db.sleeves        || [];
  const sleeveKits     = db.sleeveKits     || [];
  const cardStandards  = db.cardStandards  || [];
  const sleeveBrands   = db.sleeveBrands   || [];
  const sleeveMaterials = db.sleeveMaterials || [];

  const subTabs = [
    ["catalog",  "🃏", "카탈로그", sleeves.length],
    ["kits",     "🧩", "조합",     sleeveKits.length],
    ["settings", "⚙",  "카드 규격", cardStandards.length],
  ];

  return (
    <div>
      {/* 서브 탭 */}
      <nav style={{ display:"flex", gap:4, padding:4, borderRadius:10, background:T.sur,
        border:`1px solid ${T.border}`, marginBottom:20, width:"fit-content" }}>
        {subTabs.map(([id, ic, label, cnt]) => {
          const on = subTab === id;
          return (
            <button key={id} onClick={()=>setSubTab(id)} style={{
              display:"inline-flex", alignItems:"center", gap:5,
              padding:"6px 12px", borderRadius:7,
              background:on?T.sur2:"transparent",
              border:"none", color:on?T.text:T.sub,
              fontSize:12, fontWeight:700, cursor:"pointer",
              fontFamily:"inherit", transition:"background .15s, color .15s" }}>
              <span>{ic}</span>
              <span className="dogam-tab-text">{label}</span>
              {cnt > 0 && <span style={{ fontSize:10, background:`${SL_GOLD}22`, color:SL_GOLD, borderRadius:20, padding:"1px 6px" }}>{cnt}</span>}
            </button>
          );
        })}
      </nav>

      {subTab==="catalog"  && <SleeveCatalogTab  sleeves={sleeves} cardStandards={cardStandards} sleeveBrands={sleeveBrands} sleeveMaterials={sleeveMaterials} dispatch={dispatch} showToast={showToast}/>}
      {subTab==="kits"     && <SleeveKitsTab     kits={sleeveKits} sleeves={sleeves} cardStandards={cardStandards} dispatch={dispatch} showToast={showToast}/>}
      {subTab==="settings" && <SleeveSettingsTab cardStandards={cardStandards} sleeveBrands={sleeveBrands} sleeveMaterials={sleeveMaterials} dispatch={dispatch} showToast={showToast}/>}
    </div>
  );
};

Object.assign(window, { SleeveTab, SL_BUILTIN_STANDARDS, slGetLayers });
