/* ============================================================
   세트(Set) — 시리즈 템플릿 라이브러리 / 편집 (P1+P2)
   - SetLibraryModal : 내장+개인 세트 목록(검색·카테고리), 새 세트/편집 진입
   - SetEditModal    : 세트 메타 + 엔트리 목록 편집 (내장은 읽기전용)
   재사용: Overlay/MH/MB/MF(modals.jsx), Input/Textarea/Fld/BtnPrimary/BtnGhost/Chip(atoms.jsx)
   ============================================================ */
const SET_CATEGORIES = ["카드", "포카", "피규어", "굿즈", "기타"];
const SET_TYPES = ["카드", "피규어", "굿즈", "사진", "기타"];

/* ── 작은 스타일 헬퍼 (bulkadd.jsx 와 동일 톤) ── */
function _sInp(T, w) {
  return {
    padding: "8px 10px", borderRadius: 7, border: `1px solid ${T.border}`,
    background: T.sur2 || T.sur, color: T.text, fontSize: 13, fontFamily: "inherit",
    outline: "none", boxSizing: "border-box", ...(w ? { width: w } : {}),
  };
}
function _rarityNames(rarities) {
  return (Array.isArray(rarities) ? rarities : [])
    .map(r => (typeof r === "string" ? r : r?.name)).filter(Boolean);
}
/** 이름 배열 → RarityDef[] (기존 정의가 있으면 보존, 없으면 최소 정의 생성) */
function _namesToRarities(names, existing) {
  const byName = {};
  (Array.isArray(existing) ? existing : []).forEach(r => {
    const n = typeof r === "string" ? r : r?.name;
    if (n) byName[n] = (typeof r === "string" ? { name: n } : r);
  });
  return names.map(n => byName[n] || {
    name: n, color: null, icon: null, weight: 1, frame: "none", effects: [], effect: "none",
  });
}
function _idNum(id) { return Number(String(id).replace(/^[a-z]+-/, "")); }

/* ── P5: 세트 엔트리 자동완성 인덱스 ──
   db.sets 의 모든 엔트리를 평탄화. ipName 이 주어지면 우선 필터(빈 결과면 전체 폴백).
   같은 이름은 1건으로 dedup(첫 항목 우선). 반환: [{name,rarity,type,sequence,code,character,image,setName}] */
function setEntryIndex(sets, ipName) {
  const all = (Array.isArray(sets) ? sets : []).flatMap(s =>
    (s.entries || []).map(e => ({
      name: e.name || "", rarity: e.rarity || "", type: e.type || "카드",
      sequence: e.sequence ?? "", code: e.code || "", character: e.character || "",
      image: e.image || "", setName: s.name || "", ipName: s.ipName || "",
    }))
  ).filter(e => e.name);
  const scoped = ipName ? all.filter(e => e.ipName === ipName) : all;
  const src = scoped.length ? scoped : all;
  const seen = new Set(); const out = [];
  for (const e of src) { if (seen.has(e.name)) continue; seen.add(e.name); out.push(e); }
  return out;
}

/* ── P4: 세트 → 공유용 JSON 빌드 ── */
function buildSetExport(set) {
  return {
    format: "dogam-set", schemaVersion: 1, exportedAt: new Date().toISOString(),
    set: {
      setKey: set.setKey || "", ipName: set.ipName || "", name: set.name || "",
      code: set.code || "", description: set.description || "", category: set.category || "카드",
      version: set.version || 1, author: set.author || "", sourceUrl: set.sourceUrl || "",
      rarities: set.rarities || [], numberPattern: set.numberPattern || null, tags: set.tags || [],
    },
    entries: (set.entries || []).map(e => ({
      name: e.name || "", character: e.character || "", rarity: e.rarity || "",
      type: e.type || "카드", code: e.code || "", sequence: e.sequence ?? null,
      image: e.image || "", price: e.price || "", notes: e.notes || "",
    })),
  };
}
/* ── P4: 가져온 JSON 검증 → ADD_SET 페이로드 ── (실패 시 throw) */
function parseSetImport(data) {
  if (!data || data.format !== "dogam-set") throw new Error("도감 세트 파일이 아닙니다");
  if (Number(data.schemaVersion) > 1) throw new Error("지원하지 않는 버전입니다 (앱 업데이트 필요)");
  const s = data.set || {};
  if (!s.name) throw new Error("세트 이름이 없습니다");
  const entries = Array.isArray(data.entries) ? data.entries : [];
  if (entries.length > 1000) throw new Error("항목이 너무 많습니다 (최대 1000)");
  return {
    setKey: s.setKey || `set-${Date.now()}`, ipName: s.ipName || "", name: s.name,
    code: s.code || "", description: s.description || "", category: s.category || "카드",
    author: s.author || "", sourceUrl: s.sourceUrl || "", version: Number(s.version) || 1,
    rarities: Array.isArray(s.rarities) ? s.rarities : [],
    numberPattern: s.numberPattern || null, tags: Array.isArray(s.tags) ? s.tags : [],
    entries: entries.map((e, i) => ({
      name: e.name || "", character: e.character || "", rarity: e.rarity || "",
      type: e.type || "카드", code: e.code || "", sequence: e.sequence ?? null,
      image: e.image || "", price: e.price || "", notes: e.notes || "", sortOrder: i,
    })),
  };
}
function downloadJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ════════════════ 세트 라이브러리 ════════════════ */
const SetLibraryModal = ({ db, onClose, onEdit, onNew, onApply, onImport, showToast }) => {
  const T = window.__theme || {};
  const accent = T.accent || "#facc15";
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const fileRef = React.useRef(null);

  const doImport = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = (e) => {
      try { onImport?.(parseSetImport(JSON.parse(e.target.result))); }
      catch (err) { showToast?.(err.message || "가져오기에 실패했어요", "error"); }
    };
    r.readAsText(file);
  };

  const sets = Array.isArray(db?.sets) ? db.sets : [];
  const filtered = React.useMemo(() => {
    const kw = q.trim().toLowerCase();
    return sets.filter(s => {
      if (cat && (s.category || "카드") !== cat) return false;
      if (!kw) return true;
      return [s.name, s.ipName, s.code].filter(Boolean).some(v => String(v).toLowerCase().includes(kw));
    });
  }, [sets, q, cat]);

  const Overlay = window.Overlay, MH = window.MH, MB = window.MB, MF = window.MF;

  return (
    <Overlay onClose={onClose} wide>
      <MH title="세트 라이브러리" subtitle={`${sets.length}개 · 시리즈 템플릿`} accent={accent} onClose={onClose}
        right={<button onClick={onNew} style={{ ...primaryBtnS(accent), padding: "6px 12px" }}>+ 새 세트</button>}/>
      <MB>
        {/* 검색 / 카테고리 */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="이름·IP·코드 검색"
            style={{ ..._sInp(T), flex: 1, minWidth: 160 }}/>
          <select value={cat} onChange={e => setCat(e.target.value)} style={_sInp(T, 110)}>
            <option value="">전체</option>
            {SET_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* 그리드 */}
        {filtered.length === 0 ? (
          <div style={{ color: T.muted, fontSize: 13, textAlign: "center", padding: "28px 0" }}>
            세트가 없습니다. <b style={{ color: T.sub }}>+ 새 세트</b>로 만들어 보세요.
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 10 }}>
            {filtered.map(s => (
              <div key={s.id} style={{
                background: T.sur2 || T.sur, border: `1px solid ${T.border}`, borderRadius: 12, padding: 12,
                display: "flex", flexDirection: "column", gap: 6,
              }}>
                <div onClick={() => onEdit(s)} style={{ cursor: "pointer", display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: T.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name || "(이름 없음)"}</span>
                    {s.isBuiltin && <span style={{ fontSize: 10, fontWeight: 700, color: accent, border: `1px solid ${accent}55`, borderRadius: 5, padding: "1px 5px" }}>내장</span>}
                  </div>
                  <div style={{ fontSize: 11, color: T.sub }}>
                    {[s.ipName, s.category || "카드"].filter(Boolean).join(" · ")}
                    {s.code ? <span style={{ color: T.muted }}> · {s.code}</span> : null}
                  </div>
                  <div style={{ fontSize: 11, color: T.muted }}>{(s.entryCount ?? (s.entries || []).length)}개 항목</div>
                </div>
                <div style={{ display: "flex", gap: 6, marginTop: 2 }}>
                  <button onClick={() => onApply?.(s)} style={{ ...primaryBtnS(accent), flex: 1, padding: "6px 0", fontSize: 12 }}>▶ 적용</button>
                  <button onClick={() => onEdit(s)} style={{ ...ghostBtnS(T), padding: "6px 10px" }}>{s.isBuiltin ? "보기" : "편집"}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </MB>
      <MF>
        <button onClick={() => fileRef.current?.click()} style={ghostBtnS(T)}>⬆ 가져오기</button>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: "none" }}
          onChange={e => { doImport(e.target.files?.[0]); e.target.value = ""; }}/>
        <div style={{ flex: 1 }}/>
        <button onClick={onClose} style={ghostBtnS(T)}>닫기</button>
      </MF>
    </Overlay>
  );
};

/* ════════════════ 세트 편집 ════════════════ */
const SetEditModal = ({ set, onClose, onSave, api, showToast }) => {
  const T = window.__theme || {};
  const accent = T.accent || "#facc15";
  const readonly = !!set?.isBuiltin;

  const [name, setName] = React.useState(set?.name || "");
  const [ipName, setIpName] = React.useState(set?.ipName || "");
  const [code, setCode] = React.useState(set?.code || "");
  const [category, setCategory] = React.useState(set?.category || "카드");
  const [description, setDescription] = React.useState(set?.description || "");
  const [sourceUrl, setSourceUrl] = React.useState(set?.sourceUrl || "");
  const [rarityText, setRarityText] = React.useState(_rarityNames(set?.rarities).join(", "));
  const [entries, setEntries] = React.useState(
    (set?.entries || []).map(e => ({
      name: e.name || "", rarity: e.rarity || "", type: e.type || "카드",
      code: e.code || "", sequence: e.sequence != null ? String(e.sequence) : "",
    }))
  );

  const rarityOpts = React.useMemo(
    () => rarityText.split(",").map(s => s.trim()).filter(Boolean),
    [rarityText]
  );

  const addEntry = () => setEntries(es => [...es, { name: "", rarity: rarityOpts[0] || "", type: "카드", code: "", sequence: "" }]);
  const updEntry = (i, patch) => setEntries(es => es.map((e, idx) => idx === i ? { ...e, ...patch } : e));
  const delEntry = (i) => setEntries(es => es.filter((_, idx) => idx !== i));

  // 링크 가져오기(크롤링) → 엔트리·레어도·메타 자동 채움 (대량추가 모달과 동일한 /import/preview 사용)
  const [impOpen, setImpOpen] = React.useState(false);
  const [impUrl, setImpUrl] = React.useState("");
  const [importing, setImporting] = React.useState(false);
  const runImport = async () => {
    const u = impUrl.trim();
    if (!u || !api) return;
    setImporting(true);
    try {
      const r = await api("/import/preview", { method: "POST", body: JSON.stringify({ url: u }) });
      const items = (r && r.items) || [];
      if (items.length === 0) { showToast?.("카드 목록을 찾지 못했어요", "info"); return; }
      // 중복(코드 또는 이름+번호) 제외하고 엔트리에 추가
      const keyOf = (e) => e.code ? `c:${String(e.code).toLowerCase()}`
        : `n:${String(e.name || "").toLowerCase()}|${e.sequence ?? ""}`;
      const have = new Set(entries.map(keyOf));
      const mapped = items.map(it => ({
        name: it.name || it.code || "", rarity: it.rarityRaw || "", type: it.type || "카드",
        code: it.code || "", sequence: it.number != null ? String(it.number) : "",
      })).filter(e => e.name || e.code);
      const fresh = mapped.filter(e => !have.has(keyOf(e)));
      setEntries(es => [...es, ...fresh]);
      // 인식된 레어도를 세트 레어도 풀에 합집합으로 추가
      const rawR = [...new Set(items.map(it => it.rarityRaw).filter(Boolean))];
      if (rawR.length) setRarityText(prev => {
        const cur = prev.split(",").map(s => s.trim()).filter(Boolean);
        rawR.forEach(rr => { if (!cur.includes(rr)) cur.push(rr); });
        return cur.join(", ");
      });
      // 비어있는 메타 자동 채움
      if (!name.trim() && r?.title) setName(r.title);
      if (!sourceUrl.trim()) setSourceUrl(u);
      const dup = mapped.length - fresh.length;
      showToast?.(`✓ ${fresh.length}개 항목 추가${dup > 0 ? ` (중복 ${dup} 제외)` : ""}`, "success");
      setImpOpen(false); setImpUrl("");
    } catch (e) {
      showToast?.(e.message || "가져오기에 실패했어요", "error");
    } finally {
      setImporting(false);
    }
  };

  const save = () => {
    if (readonly) return;
    if (!name.trim()) return;
    const payload = {
      setKey: set?.setKey || `set-${Date.now()}`,
      ipName: ipName.trim(), name: name.trim(), code: code.trim(),
      category, description: description.trim(), sourceUrl: sourceUrl.trim(),
      rarities: _namesToRarities(rarityOpts, set?.rarities),
      entries: entries
        .filter(e => (e.name || "").trim())
        .map((e, i) => ({
          name: e.name.trim(), rarity: e.rarity || "", type: e.type || "카드",
          code: (e.code || "").trim(), sequence: e.sequence === "" ? null : Number(e.sequence),
          sortOrder: i,
        })),
    };
    onSave(payload);
  };

  const Overlay = window.Overlay, MH = window.MH, MB = window.MB, MF = window.MF;
  const Fld = window.Fld, Input = window.Input, Textarea = window.Textarea;

  return (
    <Overlay onClose={onClose} wide>
      <MH title={set ? (readonly ? "세트 보기 (내장)" : "세트 편집") : "새 세트"}
        subtitle={readonly ? "내장 세트는 수정할 수 없습니다 · 복제 후 편집은 후속 지원" : "시리즈 템플릿"}
        accent={accent} onClose={onClose}/>
      <MB>
        {/* 메타 */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Fld label="세트 이름" required>
            <Input value={name} onChange={setName} placeholder="예: 퀀텀 큐브" disabled={readonly}/>
          </Fld>
          <Fld label="IP 이름" hint="적용 시 매칭/생성">
            <Input value={ipName} onChange={setIpName} placeholder="예: 유희왕" disabled={readonly}/>
          </Fld>
          <Fld label="세트 코드">
            <Input value={code} onChange={setCode} placeholder="예: QCCU" disabled={readonly}/>
          </Fld>
          <Fld label="카테고리">
            <select value={category} onChange={e => setCategory(e.target.value)} disabled={readonly} style={_sInp(T)}>
              {SET_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Fld>
        </div>
        <Fld label="레어도" hint="쉼표로 구분 (예: N, R, SR, UR)">
          <Input value={rarityText} onChange={setRarityText} placeholder="N, R, SR, UR" disabled={readonly}/>
        </Fld>
        <Fld label="설명">
          <Textarea value={description} onChange={setDescription} placeholder="세트 설명 (선택)" rows={2}/>
        </Fld>

        {/* 엔트리 목록 */}
        <div style={{ background: T.sur, border: `1px solid ${T.border}`, borderRadius: 12, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: T.sub }}>항목 ({entries.length})</span>
            {!readonly && (
              <div style={{ display: "flex", gap: 6 }}>
                {api && (
                  <button onClick={() => setImpOpen(o => !o)}
                    style={{ ...ghostBtnS(T), ...(impOpen ? { borderColor: accent, color: accent } : {}) }}>🔗 링크 가져오기</button>
                )}
                <button onClick={addEntry} style={ghostBtnS(T)}>+ 항목 추가</button>
              </div>
            )}
          </div>
          {!readonly && api && impOpen && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10, padding: 10, background: T.sur2 || T.sur, border: `1px solid ${T.border}`, borderRadius: 10 }}>
              <div style={{ display: "flex", gap: 6 }}>
                <input value={impUrl} onChange={e => setImpUrl(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") runImport(); }}
                  placeholder="상품 페이지 URL (예: tcgshop 상품 상세)" style={{ ..._sInp(T), flex: 1 }}/>
                <button onClick={runImport} disabled={importing || !impUrl.trim()}
                  style={primaryBtnS(accent, importing || !impUrl.trim())}>{importing ? "불러오는 중…" : "불러오기"}</button>
              </div>
              <div style={{ fontSize: 11, color: T.muted }}>
                tcgshop.co.kr 지원 · 그 외는 표/카드코드 기반 시도. 불러온 항목은 아래 목록에 추가되어 저장 전 수정할 수 있어요.
              </div>
            </div>
          )}
          {entries.length === 0 ? (
            <div style={{ color: T.muted, fontSize: 12, textAlign: "center", padding: "12px 0" }}>
              항목이 없습니다.{!readonly && " 위 + 항목 추가로 카드를 넣으세요."}
            </div>
          ) : (
            <div style={{ maxHeight: 260, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
              {entries.map((e, i) => (
                <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ width: 20, textAlign: "right", color: T.muted, fontSize: 11 }}>{i + 1}</span>
                  <input value={e.name} onChange={ev => updEntry(i, { name: ev.target.value })} placeholder="이름"
                    disabled={readonly} style={{ ..._sInp(T), flex: 2, minWidth: 110 }}/>
                  <select value={e.rarity} onChange={ev => updEntry(i, { rarity: ev.target.value })}
                    disabled={readonly} style={_sInp(T, 100)}>
                    <option value="">레어도</option>
                    {[...new Set([...rarityOpts, e.rarity].filter(Boolean))].map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <select value={e.type} onChange={ev => updEntry(i, { type: ev.target.value })}
                    disabled={readonly} style={_sInp(T, 84)}>
                    {SET_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input value={e.code} onChange={ev => updEntry(i, { code: ev.target.value })} placeholder="코드"
                    disabled={readonly} style={_sInp(T, 100)}/>
                  <input value={e.sequence} onChange={ev => updEntry(i, { sequence: ev.target.value })} placeholder="번호"
                    type="number" disabled={readonly} style={_sInp(T, 64)}/>
                  {!readonly && <button onClick={() => delEntry(i)} style={{ ...ghostBtnS(T), color: "#ef4444", padding: "4px 8px" }}>✕</button>}
                </div>
              ))}
            </div>
          )}
        </div>
      </MB>
      <MF>
        {set && (
          <button onClick={() => downloadJSON(buildSetExport(set), `${(set.name || "set").replace(/[\\/:*?"<>|]/g, "_")}.dogamset.json`)}
            style={ghostBtnS(T)}>⬇ 내보내기</button>
        )}
        <div style={{ flex: 1, fontSize: 12, color: T.sub }}>{entries.filter(e => (e.name || "").trim()).length}개 항목</div>
        <button onClick={onClose} style={ghostBtnS(T)}>{readonly ? "닫기" : "취소"}</button>
        {!readonly && (
          <button onClick={save} disabled={!name.trim()} style={primaryBtnS(accent, !name.trim())}>
            {set ? "저장" : "세트 만들기"}
          </button>
        )}
      </MF>
    </Overlay>
  );
};

/* ════════════════ 세트 적용 마법사 (P3 + P6 재적용 diff) ════════════════ */
const ApplySetWizard = ({ db, api, dispatch, set, targetSeries, onClose, showToast }) => {
  const T = window.__theme || {};
  const accent = T.accent || "#facc15";
  const mode = targetSeries ? "update" : "new";

  const srcRarities = React.useMemo(() => _rarityNames(set?.rarities), [set]);
  const matchIps = React.useMemo(
    () => (db?.ips || []).filter(ip => ip.name === set?.ipName),
    [db, set]
  );
  const [ipChoice, setIpChoice] = React.useState(
    mode === "update" ? targetSeries.ipId : (matchIps[0]?.id || "__new__")
  );
  const [seriesName, setSeriesName] = React.useState(set?.name || "");
  const [rmap, setRmap] = React.useState({});
  const [busy, setBusy] = React.useState(false);

  // 대상 IP(기존)의 레어도 — 매핑 대상
  const destIp = React.useMemo(() => {
    const id = mode === "update" ? targetSeries.ipId : ipChoice;
    return (db?.ips || []).find(ip => ip.id === id);
  }, [db, ipChoice, mode, targetSeries]);
  const destRarities = React.useMemo(() => _rarityNames(destIp?.rarities), [destIp]);
  const showMapping = (mode === "update" || ipChoice !== "__new__") && destRarities.length > 0;

  React.useEffect(() => {
    if (!showMapping) { setRmap({}); return; }
    const m = {};
    srcRarities.forEach(raw => {
      const hit = destRarities.find(o => o === raw) || destRarities.find(o => o.includes(raw) || raw.includes(o));
      m[raw] = hit || "";
    });
    setRmap(m);
  }, [showMapping, destIp]); // eslint-disable-line

  const apply = async () => {
    setBusy(true);
    let createdIpId = null, createdSeriesId = null;
    try {
      // 1) IP 확정
      let ipId;
      if (mode === "update") ipId = targetSeries.ipId;
      else if (ipChoice === "__new__") {
        const ipObj = await api("/ips", { method: "POST", body: JSON.stringify({
          name: set.ipName || set.name, color: "#4a9eff", rarities: set.rarities || [],
        }) });
        ipId = (ipObj && ipObj.id) || null;
        createdIpId = ipId;
      } else ipId = ipChoice;
      if (!ipId) throw new Error("IP를 확정하지 못했어요");

      // 2) 시리즈 확정
      let seriesId;
      if (mode === "update") seriesId = targetSeries.id;
      else {
        const seriesObj = await api("/series", { method: "POST", body: JSON.stringify({
          ipId, name: (seriesName.trim() || set.name), rarities: set.rarities || [],
          numberPattern: set.numberPattern || undefined, tags: set.tags || [],
          appliedSet: { setKey: set.setKey, version: set.version || 1 },
        }) });
        seriesId = (seriesObj && seriesObj.id) || null;
        createdSeriesId = seriesId;
      }
      if (!seriesId) throw new Error("시리즈를 만들지 못했어요");

      // 3) 엔트리 → 아이템 (update 모드는 신규만)
      let entries = set.entries || [];
      if (mode === "update") {
        const existing = (db.items || []).filter(i => i.seriesId === targetSeries.id);
        const have = new Set(existing.map(x =>
          (x.code || x.source) ? `c:${x.code || x.source}` : `n:${x.name}|${x.sequence ?? x.number ?? ""}`));
        entries = entries.filter(e => !have.has(e.code ? `c:${e.code}` : `n:${e.name}|${e.sequence ?? ""}`));
        if (entries.length === 0) {
          if (createdSeriesId) { try { await api(`/series/${_idNum(createdSeriesId)}`, { method: "DELETE" }); } catch (_) {} }
          showToast?.("추가할 신규 항목이 없어요", "info"); onClose(); return;
        }
      }
      const items = entries.map(e => ({
        ipId, seriesId,
        name: e.name, character: e.character || "", rarity: rmap[e.rarity] || e.rarity || "",
        type: e.type || "카드", sequence: e.sequence ?? "", number: Number(e.sequence) || 0,
        source: e.code || "", memo: e.code ? `코드: ${e.code}` : "", image: e.image || "",
        tags: [], owned: false, quantity: 0,
      }));

      // 4) 일괄 추가 (실패 시 새로 만든 시리즈/IP 롤백)
      try {
        if (items.length) await api("/items/bulk", { method: "POST", body: JSON.stringify({ ipId, seriesId, items }) });
      } catch (err) {
        if (createdSeriesId) { try { await api(`/series/${_idNum(createdSeriesId)}`, { method: "DELETE" }); } catch (_) {} }
        if (createdIpId)     { try { await api(`/ips/${_idNum(createdIpId)}`, { method: "DELETE" }); } catch (_) {} }
        throw err;
      }

      // 5) update 모드: 시리즈의 appliedSet 버전 갱신
      if (mode === "update") {
        try {
          await api(`/series/${_idNum(targetSeries.id)}`, { method: "PUT",
            body: JSON.stringify({ ...targetSeries, appliedSet: { setKey: set.setKey, version: set.version || 1 } }) });
        } catch (_) {}
      }

      // 6) 전체 재동기화
      const srv = await api("/db");
      if (srv) dispatch({ type: "INIT", payload: srv });
      showToast?.(mode === "update"
        ? `✓ ${items.length}개 신규 항목 추가됨`
        : `✓ "${seriesName.trim() || set.name}" 시리즈로 적용됨 (${items.length}개)`, "success");
      onClose();
    } catch (e) {
      showToast?.(e.message || "적용에 실패했어요", "error");
      setBusy(false);
    }
  };

  const Overlay = window.Overlay, MH = window.MH, MB = window.MB, MF = window.MF;

  return (
    <Overlay onClose={onClose}>
      <MH title={mode === "update" ? "세트 업데이트" : "세트 적용"}
        subtitle={`${set?.name || ""} · ${(set?.entries || []).length}개 항목`} accent={accent} onClose={onClose}/>
      <MB>
        {mode === "update" ? (
          <div style={{ ...panelS(T), fontSize: 12, color: T.sub }}>
            <b style={{ color: T.text }}>{targetSeries.name}</b> 시리즈에 세트의 <b style={{ color: accent }}>신규 항목만</b> 추가합니다.
            (코드·이름+번호 기준 중복 제외)
          </div>
        ) : (
          <>
            <div>
              <div style={labelS(T)}>대상 IP</div>
              <select value={ipChoice} onChange={e => setIpChoice(e.target.value)} style={{ ..._sInp(T), width: "100%" }}>
                {(db?.ips || []).map(ip => <option key={ip.id} value={ip.id}>{ip.name}{ip.name === set?.ipName ? " (매칭)" : ""}</option>)}
                <option value="__new__">+ 새 IP 만들기: {set?.ipName || set?.name}</option>
              </select>
            </div>
            <div>
              <div style={labelS(T)}>시리즈 이름</div>
              <input value={seriesName} onChange={e => setSeriesName(e.target.value)} placeholder={set?.name}
                style={{ ..._sInp(T), width: "100%" }}/>
            </div>
          </>
        )}

        {/* 레어도 매핑 */}
        {showMapping && srcRarities.length > 0 && (
          <div style={panelS(T)}>
            <div style={{ ...labelS(T), marginBottom: 6 }}>레어도 매핑 → {destIp?.name}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {srcRarities.map(raw => (
                <label key={raw} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: T.text }}>
                  <span style={{ color: T.muted }}>{raw}→</span>
                  <select value={rmap[raw] ?? ""} onChange={e => setRmap(m => ({ ...m, [raw]: e.target.value }))} style={_sInp(T, 110)}>
                    <option value="">(원문 유지: {raw})</option>
                    {destRarities.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}
        {mode === "new" && ipChoice === "__new__" && (
          <div style={{ fontSize: 11, color: T.muted }}>새 IP는 세트의 레어도 풀({srcRarities.join(", ") || "없음"})로 생성됩니다.</div>
        )}
      </MB>
      <MF>
        <div style={{ flex: 1 }}/>
        <button onClick={onClose} style={ghostBtnS(T)} disabled={busy}>취소</button>
        <button onClick={apply} style={primaryBtnS(accent, busy)} disabled={busy}>
          {busy ? "적용 중…" : (mode === "update" ? "신규 항목 추가" : "시리즈로 적용")}
        </button>
      </MF>
    </Overlay>
  );
};

/* ── 버튼/패널 스타일 ── */
function panelS(T) { return { background: T.sur, border: `1px solid ${T.border}`, borderRadius: 12, padding: 12 }; }
function labelS(T) { return { fontSize: 11, fontWeight: 700, color: T.sub, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 }; }
function primaryBtnS(accent, disabled) {
  return {
    padding: "8px 14px", borderRadius: 8, border: "none", background: accent,
    color: "#0a0a14", fontSize: 13, fontWeight: 700, fontFamily: "inherit",
    cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1,
  };
}
function ghostBtnS(T) {
  return {
    padding: "8px 12px", borderRadius: 8, border: `1px solid ${T.border}`,
    background: "transparent", color: T.sub, fontSize: 12, fontWeight: 600,
    cursor: "pointer", fontFamily: "inherit",
  };
}

Object.assign(window, { SetLibraryModal, SetEditModal, ApplySetWizard, setEntryIndex });
