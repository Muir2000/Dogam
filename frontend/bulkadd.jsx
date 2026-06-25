/* ============================================================
   BulkAddModal — 아이템 대량 추가
   props: parentIp, parentSeries, api(=apiFetch), dispatch(=enhancedDispatch),
          closeModal, showToast
   탭: 빠른 입력(연속) / 링크 가져오기(크롤링 + 레어도 매핑)
   ============================================================ */
const TYPES = ["카드", "피규어", "굿즈"];

const BulkAddModal = ({ parentIp, parentSeries, sets, api, dispatch, closeModal, showToast }) => {
  const T = window.__theme || {};
  const accent = parentIp?.color || T.accent || "#facc15";
  const [tab, setTab] = React.useState("quick");
  const [rows, setRows] = React.useState([]);   // 스테이징 목록
  const [saving, setSaving] = React.useState(false);

  const rarityOptions = React.useMemo(() => {
    const base = parentSeries?.rarities
      || (typeof window.getRarityNames === "function" ? window.getRarityNames(parentIp) : parentIp?.rarities)
      || [];
    return (Array.isArray(base) ? base : []).map(r => (typeof r === "string" ? r : r?.name)).filter(Boolean);
  }, [parentIp, parentSeries]);

  // 세트 엔트리 자동완성 인덱스 (빠른 입력 이름 채움용)
  const setSugg = React.useMemo(
    () => (typeof window.setEntryIndex === "function" ? window.setEntryIndex(sets, parentIp?.name) : []),
    [sets, parentIp]
  );

  const addRows = (newRows) => setRows(rs => [...rs, ...newRows]);
  const updateRow = (i, patch) => setRows(rs => rs.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  const removeRow = (i) => setRows(rs => rs.filter((_, idx) => idx !== i));

  const commit = async () => {
    if (rows.length === 0) { showToast("추가할 항목이 없어요", "info"); return; }
    setSaving(true);
    try {
      const items = rows.map(r => ({
        ipId: parentIp.id, seriesId: parentSeries?.id || null,
        name: (r.name || "").trim(), rarity: r.rarity || "", type: r.type || "카드",
        sequence: r.sequence || "", number: Number(r.sequence) || 0,
        source: r.source || "", memo: r.memo || "",
        image: r.image || "",
        owned: !!r.owned, quantity: r.owned ? 1 : 0,
        condition: r.owned ? "미개봉" : "", tags: [],
      }));
      const res = await api("/items/bulk", {
        method: "POST",
        body: JSON.stringify({ ipId: parentIp.id, seriesId: parentSeries?.id || null, items }),
      });
      const created = (res && res.items) || [];
      if (created.length) dispatch({ type: "ADD_ITEMS", payload: created });
      showToast(`✓ ${created.length}개 추가됨`, "success");
      closeModal();
    } catch (e) {
      showToast(e.message || "저장에 실패했어요", "error");
    } finally {
      setSaving(false);
    }
  };

  const Overlay = window.Overlay, MH = window.MH, MB = window.MB, MF = window.MF;

  return (
    <Overlay onClose={closeModal} wide>
      <MH title="대량 추가" subtitle={[parentIp?.name, parentSeries?.name].filter(Boolean).join(" · ")} accent={accent} onClose={closeModal}/>
      <MB>
        {/* 탭 */}
        <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
          {[["quick", "⌨ 빠른 입력"], ["import", "🔗 링크 가져오기"]].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} style={tabBtn(T, accent, tab === k)}>{label}</button>
          ))}
        </div>

        {tab === "quick"
          ? <QuickTab T={T} accent={accent} rarityOptions={rarityOptions} hasSeries={!!parentSeries} onAdd={addRows} setSugg={setSugg} rows={rows}/>
          : <ImportTab T={T} accent={accent} api={api} rarityOptions={rarityOptions} onAdd={addRows} showToast={showToast}
              parentIp={parentIp} dispatch={dispatch} closeModal={closeModal}/>}

        {/* 스테이징 목록 */}
        <StagedList T={T} accent={accent} rows={rows} rarityOptions={rarityOptions} onUpdate={updateRow} onRemove={removeRow} onClear={() => setRows([])}/>
      </MB>
      <MF>
        <div style={{ flex: 1, fontSize: 12, color: T.sub }}>{rows.length}개 대기 중</div>
        <button onClick={closeModal} style={ghostBtn(T)}>취소</button>
        <button onClick={commit} disabled={saving || rows.length === 0} style={primaryBtn(accent, saving || rows.length === 0)}>
          {saving ? "저장 중…" : `${rows.length}개 저장`}
        </button>
      </MF>
    </Overlay>
  );
};

/* ════════════ 빠른 입력 ════════════ */
const QuickTab = ({ T, accent, rarityOptions, hasSeries, onAdd, setSugg, rows }) => {
  const [name, setName] = React.useState("");
  const [rarity, setRarity] = React.useState(rarityOptions[0] || "");
  const [type, setType] = React.useState("카드");
  const [seq, setSeq] = React.useState("");
  const [owned, setOwned] = React.useState(false);
  const [prefix, setPrefix] = React.useState("");
  const [autoSeq, setAutoSeq] = React.useState(true);
  const nameRef = React.useRef(null);

  // 이름 입력 → 세트 엔트리 정확 일치 시 레어도/종류/번호 자동 채움
  const onName = (v) => {
    setName(v);
    const hit = (setSugg || []).find(e => e.name === v);
    if (hit) {
      if (hit.rarity) setRarity(hit.rarity);
      if (hit.type) setType(hit.type);
      if (hit.sequence != null && hit.sequence !== "") setSeq(String(hit.sequence));
    }
  };

  const add = () => {
    const nm = (prefix + name).trim();
    if (!nm) { nameRef.current && nameRef.current.focus(); return; }
    // 같은 이름이 이미 대기 목록에 있으면 그 sequence 재사용 → 그룹(번호 기준)으로 묶임
    const dup = (rows || []).find(r => (r.name || "").trim().toLowerCase() === nm.toLowerCase());
    const useSeq = dup ? (dup.sequence ?? "") : seq;
    onAdd([{ name: nm, rarity, type, sequence: useSeq, owned }]);
    setName("");
    // 자동 증가는 새 이름일 때만 (기존 이름 재사용 시 번호 유지)
    if (!dup && autoSeq && seq !== "" && !Number.isNaN(Number(seq))) setSeq(String(Number(seq) + 1));
    nameRef.current && nameRef.current.focus();
  };
  const onKey = (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } };

  return (
    <div style={panel(T)}>
      {/* 공통 옵션 */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <label style={miniLabel(T)}>이름 접두사
          <input value={prefix} onChange={e => setPrefix(e.target.value)} placeholder="예: HERO " style={inp(T, 120)}/>
        </label>
        <label style={miniLabel(T)}>
          <input type="checkbox" checked={autoSeq} onChange={e => setAutoSeq(e.target.checked)}/> 번호 자동 증가
        </label>
      </div>

      {/* 입력 행 */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <input ref={nameRef} value={name} onChange={e => onName(e.target.value)} onKeyDown={onKey}
          placeholder="이름 (Enter 로 연속 추가)" autoFocus list="set-names-quick" style={{ ...inp(T), flex: 2, minWidth: 160 }}/>
        {(setSugg || []).length > 0 && (
          <datalist id="set-names-quick">{setSugg.map(e => <option key={e.name} value={e.name}/>)}</datalist>
        )}
        <select value={rarity} onChange={e => setRarity(e.target.value)} style={inp(T, 110)}>
          <option value="">레어도</option>
          {rarityOptions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={type} onChange={e => setType(e.target.value)} style={inp(T, 90)}>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {hasSeries && (
          <input value={seq} onChange={e => setSeq(e.target.value)} onKeyDown={onKey}
            placeholder="번호" type="number" style={inp(T, 80)}/>
        )}
        <label style={{ ...miniLabel(T), gap: 4 }}>
          <input type="checkbox" checked={owned} onChange={e => setOwned(e.target.checked)}/> 보유
        </label>
        <button onClick={add} style={primaryBtn(accent, false)}>추가</button>
      </div>
    </div>
  );
};

/* ════════════ 링크 가져오기 ════════════ */
const ImportTab = ({ T, accent, api, rarityOptions, onAdd, showToast, parentIp, dispatch, closeModal }) => {
  const [url, setUrl] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null); // {title, items, supported}
  const [picked, setPicked] = React.useState({});   // index -> bool
  const [rmap, setRmap] = React.useState({});        // rarityRaw -> mapped

  const autoMap = (raw) => {
    if (!raw) return "";
    const hit = rarityOptions.find(o => o === raw || o.includes(raw) || raw.includes(o));
    return hit || raw;
  };

  const load = async () => {
    if (!url.trim()) return;
    setLoading(true); setResult(null);
    try {
      const r = await api("/import/preview", { method: "POST", body: JSON.stringify({ url: url.trim() }) });
      const items = (r && r.items) || [];
      setResult({ title: r?.title || "", items, supported: !!r?.supported });
      const pick = {}; items.forEach((_, i) => pick[i] = true);
      setPicked(pick);
      const m = {};
      [...new Set(items.map(it => it.rarityRaw).filter(Boolean))].forEach(raw => { m[raw] = autoMap(raw); });
      setRmap(m);
      if (items.length === 0) showToast("카드 목록을 찾지 못했어요", "info");
    } catch (e) {
      showToast(e.message || "가져오기에 실패했어요", "error");
    } finally {
      setLoading(false);
    }
  };

  const distinctRaw = result ? [...new Set(result.items.map(it => it.rarityRaw).filter(Boolean))] : [];

  const addSelected = () => {
    if (!result) return;
    const chosen = result.items.filter((_, i) => picked[i]);
    if (chosen.length === 0) { showToast("선택된 항목이 없어요", "info"); return; }
    // 같은 이름끼리 같은 sequence 부여 → 그룹(번호 기준)으로 묶임.
    // 실제 number 우선(첫 항목 기준), 번호 없는 이름은 최대번호+1부터 카운터(충돌 방지).
    const nameKey = (it) => (it.name || it.code || "").trim().toLowerCase();
    const nums = chosen.map(it => Number(it.number)).filter(n => Number.isFinite(n));
    let auto = (nums.length ? Math.max(...nums) : 0) + 1;
    const seqByName = new Map();
    for (const it of chosen) {
      const k = nameKey(it);
      if (seqByName.has(k)) continue;
      const n = Number(it.number);
      seqByName.set(k, Number.isFinite(n) ? String(n) : String(auto++));
    }
    onAdd(chosen.map(it => ({
      name: it.name || it.code || "",
      rarity: (it.rarityRaw && rmap[it.rarityRaw]) || "",
      type: it.type || "카드",
      sequence: seqByName.get(nameKey(it)) || "",
      source: it.code || "",
      memo: it.code ? `코드: ${it.code}` : "",
      image: it.image || "",
      owned: false,
    })));
    showToast(`${chosen.length}개를 목록에 담았어요`, "success");
    setResult(null); setUrl(""); setPicked({});
  };

  // P6: 크롤링 결과를 재사용 가능한 세트로 영구 저장 (dispatch ADD_SET → POST /sets)
  const saveAsSet = () => {
    if (!result) return;
    const chosen = result.items.filter((_, i) => picked[i]);
    if (chosen.length === 0) { showToast("선택된 항목이 없어요", "info"); return; }
    const rarityNames = [...new Set(chosen.map(it => (it.rarityRaw && rmap[it.rarityRaw]) || it.rarityRaw).filter(Boolean))];
    const payload = {
      setKey: `set-${Date.now()}`,
      ipName: parentIp?.name || "",
      name: result.title || "가져온 세트",
      category: "카드",
      sourceUrl: url,
      rarities: rarityNames.map(n => ({ name: n, color: null, icon: null, weight: 1, frame: "none", effects: [], effect: "none" })),
      entries: chosen.map((it, i) => ({
        name: it.name || it.code || "",
        rarity: (it.rarityRaw && rmap[it.rarityRaw]) || it.rarityRaw || "",
        type: it.type || "카드", code: it.code || "",
        sequence: it.number != null ? Number(it.number) : null,
        image: it.image || "", sortOrder: i,
      })),
    };
    dispatch({ type: "ADD_SET", payload });
    showToast(`✓ "${payload.name}" 세트로 저장됨`, "success");
    closeModal?.();
  };

  return (
    <div style={panel(T)}>
      <div style={{ display: "flex", gap: 6 }}>
        <input value={url} onChange={e => setUrl(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") load(); }}
          placeholder="상품 페이지 URL (예: tcgshop 상품 상세)" style={{ ...inp(T), flex: 1 }}/>
        <button onClick={load} disabled={loading} style={primaryBtn(accent, loading)}>{loading ? "불러오는 중…" : "불러오기"}</button>
      </div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 6 }}>
        tcgshop.co.kr 지원 · 그 외 사이트는 표/카드코드 기반으로 시도합니다.
      </div>

      {result && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, color: T.sub, marginBottom: 8 }}>
            {result.title && <b style={{ color: T.text }}>{result.title}</b>} · {result.items.length}개 인식
            {!result.supported && <span style={{ color: "#e0a155" }}> · 범용 추출(검토 권장)</span>}
          </div>

          {/* 레어도 매핑 */}
          {distinctRaw.length > 0 && (
            <div style={{ ...subPanel(T), marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.sub, marginBottom: 6 }}>레어도 매핑</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {distinctRaw.map(raw => (
                  <label key={raw} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: T.text }}>
                    <span style={{ color: T.muted }}>{raw}→</span>
                    <select value={rmap[raw] ?? ""} onChange={e => setRmap(m => ({ ...m, [raw]: e.target.value }))} style={inp(T, 120)}>
                      <option value="">(원문 유지: {raw})</option>
                      {rarityOptions.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 인식 목록 */}
          <div style={{ maxHeight: 220, overflowY: "auto", ...subPanel(T) }}>
            {result.items.map((it, i) => (
              <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 12, color: T.text, borderBottom: `1px solid ${T.border}` }}>
                <input type="checkbox" checked={!!picked[i]} onChange={e => setPicked(p => ({ ...p, [i]: e.target.checked }))}/>
                {it.image
                  ? <img src={it.image} alt="" style={{ width: 22, height: 30, objectFit: "cover", borderRadius: 3, border: `1px solid ${T.border}` }}/>
                  : <span style={{ width: 22, display: "inline-block" }}/>}
                {it.code && <code style={{ color: accent, fontSize: 11 }}>{it.code}</code>}
                <span style={{ flex: 1 }}>{it.name || <span style={{ color: T.muted }}>(이름 없음)</span>}</span>
                {it.rarityRaw && <span style={{ fontSize: 11, color: T.muted }}>{it.rarityRaw}</span>}
              </label>
            ))}
            {result.items.length === 0 && <div style={{ color: T.muted, fontSize: 12, padding: 8 }}>인식된 카드가 없습니다.</div>}
          </div>

          <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end", gap: 6 }}>
            <button onClick={saveAsSet} style={ghostBtn(T)} title="크롤링 결과를 재사용 가능한 세트로 저장">📚 세트로 저장</button>
            <button onClick={addSelected} style={primaryBtn(accent, false)}>선택 항목 목록에 담기</button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ════════════ 스테이징 목록 ════════════ */
const StagedList = ({ T, accent, rows, rarityOptions, onUpdate, onRemove, onClear }) => {
  if (rows.length === 0) {
    return <div style={{ ...panel(T), color: T.muted, fontSize: 12, textAlign: "center" }}>
      추가할 아이템을 입력하거나 링크에서 가져오세요. 여기 목록에 쌓인 뒤 한 번에 저장됩니다.
    </div>;
  }
  // 같은 번호(sequence)를 공유하는 행 = 한 그룹. 좌측 색 바로 묶음 표시.
  const seqCount = {};
  rows.forEach(r => { const s = String(r.sequence ?? "").trim(); if (s) seqCount[s] = (seqCount[s] || 0) + 1; });
  const groupCount = Object.values(seqCount).filter(n => n > 1).length;
  return (
    <div style={{ ...panel(T), marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: T.sub }}>
          대기 목록 ({rows.length}){groupCount > 0 && <span style={{ color: accent, marginLeft: 6 }}>· 그룹 {groupCount}</span>}
        </span>
        <button onClick={onClear} style={ghostBtn(T)}>모두 비우기</button>
      </div>
      <div style={{ maxHeight: 240, overflowY: "auto" }}>
        {rows.map((r, i) => {
          const s = String(r.sequence ?? "").trim();
          const grouped = s && seqCount[s] > 1;
          return (
          <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", padding: "4px 0 4px 6px", borderBottom: `1px solid ${T.border}`, borderLeft: grouped ? `3px solid ${accent}` : "3px solid transparent" }}>
            <span style={{ width: 22, textAlign: "right", color: grouped ? accent : T.muted, fontSize: 11 }} title={grouped ? "같은 번호끼리 한 그룹" : undefined}>{grouped ? "▦" : (i + 1)}</span>
            <input value={r.name} onChange={e => onUpdate(i, { name: e.target.value })} style={{ ...inp(T), flex: 2, minWidth: 120 }}/>
            <select value={r.rarity || ""} onChange={e => onUpdate(i, { rarity: e.target.value })} style={inp(T, 110)}>
              <option value="">레어도</option>
              {[...new Set([...rarityOptions, r.rarity].filter(Boolean))].map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            <input value={r.sequence || ""} onChange={e => onUpdate(i, { sequence: e.target.value })} placeholder="번호" type="number" style={inp(T, 70)}/>
            <span style={{ fontSize: 11, color: T.muted, width: 40 }}>{r.type}</span>
            <button onClick={() => onRemove(i)} style={{ ...ghostBtn(T), color: "#ef4444", padding: "4px 8px" }}>✕</button>
          </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── 스타일 헬퍼 ─────────────────────────────────────────── */
function inp(T, w) {
  return {
    padding: "8px 10px", borderRadius: 7, border: `1px solid ${T.border}`,
    background: T.sur2 || T.sur, color: T.text, fontSize: 13, fontFamily: "inherit",
    outline: "none", boxSizing: "border-box", ...(w ? { width: w } : {}),
  };
}
function panel(T) { return { background: T.sur, border: `1px solid ${T.border}`, borderRadius: 12, padding: 14 }; }
function subPanel(T) { return { background: T.sur2 || T.sur, border: `1px solid ${T.border}`, borderRadius: 10, padding: 10 }; }
function miniLabel(T) { return { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: T.sub }; }
function tabBtn(T, accent, on) {
  return {
    padding: "7px 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    fontSize: 13, fontWeight: 700, background: on ? `${accent}18` : T.sur,
    border: `1px solid ${on ? accent : T.border}`, color: on ? accent : T.sub,
  };
}
function primaryBtn(accent, disabled) {
  return {
    padding: "8px 14px", borderRadius: 8, border: "none", background: accent,
    color: "#0a0a14", fontSize: 13, fontWeight: 700, fontFamily: "inherit",
    cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1,
  };
}
function ghostBtn(T) {
  return {
    padding: "8px 12px", borderRadius: 8, border: `1px solid ${T.border}`,
    background: "transparent", color: T.sub, fontSize: 12, fontWeight: 600,
    cursor: "pointer", fontFamily: "inherit",
  };
}

Object.assign(window, { BulkAddModal });
