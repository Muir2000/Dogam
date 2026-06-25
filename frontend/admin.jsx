/* ============================================================
   AdminView — 마스터 전용 관리자 패널
   props: api(=apiFetch), authUser, showToast, onClose
   탭: 대시보드 / 멤버 / 가입 정책 / 감사 로그
   (계정 관리 전용 — 타인 컬렉션 내용은 다루지 않음)
   ============================================================ */
const AdminView = ({ api, authUser, showToast, onClose }) => {
  const T = window.__theme || {};
  const accent = T.accent || "#facc15";
  const [tab, setTab] = React.useState("dashboard");

  const TABS = [
    { id: "dashboard", icon: "📊", label: "대시보드" },
    { id: "members",   icon: "👥", label: "멤버 관리" },
    { id: "policy",    icon: "🚪", label: "가입 정책" },
    { id: "audit",     icon: "📜", label: "감사 로그" },
  ];

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      {/* 헤더 */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:22 }}>👑</span>
          <div>
            <div style={{ fontSize:18, fontWeight:800, color:T.text, letterSpacing:-.3 }}>관리자</div>
            <div style={{ fontSize:11, color:T.muted }}>마스터: {authUser?.nickname}</div>
          </div>
        </div>
        <button onClick={onClose} style={btn(T, false)}>← 닫기</button>
      </div>

      {/* 탭 */}
      <div style={{ display:"flex", gap:4, marginBottom:18, flexWrap:"wrap" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            display:"inline-flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:9,
            background: tab===t.id ? `${accent}18` : T.sur,
            border:`1px solid ${tab===t.id ? accent : T.border}`,
            color: tab===t.id ? accent : T.sub,
            fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit",
          }}>
            <span>{t.icon}</span><span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "dashboard" && <Dashboard api={api} T={T} accent={accent}/>}
      {tab === "members"   && <Members api={api} T={T} accent={accent} authUser={authUser} showToast={showToast}/>}
      {tab === "policy"    && <Policy api={api} T={T} accent={accent} showToast={showToast}/>}
      {tab === "audit"     && <Audit api={api} T={T} accent={accent}/>}
    </div>
  );
};

/* ── 공통 스타일 헬퍼 ─────────────────────────────────────── */
function btn(T, primary, accent) {
  return primary
    ? { padding:"7px 13px", borderRadius:8, border:"none", background:accent || "#facc15",
        color:"#0a0a14", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }
    : { padding:"7px 13px", borderRadius:8, border:`1px solid ${T.border}`, background:T.sur,
        color:T.sub, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" };
}
function card(T) {
  return { background:T.sur, border:`1px solid ${T.border}`, borderRadius:14, padding:"16px 18px" };
}
function fmtBytes(n) {
  if (!n) return "0 B";
  const u = ["B","KB","MB","GB","TB"]; let i = 0; let v = n;
  while (v >= 1024 && i < u.length-1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 10 || i===0 ? 0 : 1)} ${u[i]}`;
}
function fmtDate(s) { return s ? String(s).slice(0,16).replace("T"," ") : "—"; }

/* ════════════ 대시보드 ════════════ */
const Dashboard = ({ api, T, accent }) => {
  const [data, setData] = React.useState(null);
  const [err, setErr] = React.useState(null);
  React.useEffect(() => {
    api("/admin/stats").then(setData).catch(e => setErr(e.message || "로드 실패"));
  }, []);

  if (err) return <div style={{ color:"#ef4444", padding:24 }}>⚠ {err}</div>;
  if (!data) return <div style={{ color:T.muted, padding:24 }}>로딩 중…</div>;

  const Stat = ({ label, value, sub }) => (
    <div style={card(T)}>
      <div style={{ fontSize:11, color:T.muted, fontWeight:600, marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:800, color:T.text, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:T.sub, marginTop:6 }}>{sub}</div>}
    </div>
  );

  const grid = { display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(150px, 1fr))", gap:12, marginBottom:16 };

  return (
    <div>
      <div style={{ fontSize:13, fontWeight:700, color:T.sub, margin:"0 0 10px" }}>사용자</div>
      <div style={grid}>
        <Stat label="전체 사용자" value={data.users.total} sub={`마스터 ${data.users.masters} · 정지 ${data.users.suspended}`}/>
        <Stat label="로컬 / 소셜" value={`${data.users.local} / ${data.users.oauth}`}/>
        <Stat label="최근 7일 가입" value={data.signups.last7d} sub={`30일 ${data.signups.last30d}`}/>
        <Stat label="활성 세션" value={data.activeSessions}/>
      </div>

      <div style={{ fontSize:13, fontWeight:700, color:T.sub, margin:"6px 0 10px" }}>콘텐츠 (전체 합계)</div>
      <div style={grid}>
        <Stat label="IP" value={data.content.ips}/>
        <Stat label="시리즈" value={data.content.series}/>
        <Stat label="아이템" value={data.content.items}/>
        <Stat label="앨범" value={data.content.albums}/>
        <Stat label="슬리브" value={data.content.sleeves}/>
        <Stat label="슬리브 키트" value={data.content.sleeveKits}/>
        <Stat label="업로드 용량" value={fmtBytes(data.uploads.bytes)}/>
      </div>
    </div>
  );
};

/* ════════════ 멤버 관리 ════════════ */
const Members = ({ api, T, accent, authUser, showToast }) => {
  const [list, setList] = React.useState(null);
  const [q, setQ] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);

  const load = React.useCallback((query) => {
    setErr(null);
    api(`/admin/members?limit=200&q=${encodeURIComponent(query ?? "")}`)
      .then(d => setList(d.members || []))
      .catch(e => setErr(e.message || "로드 실패"));
  }, [api]);

  React.useEffect(() => { load(""); }, [load]);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); showToast(okMsg, "success"); load(q); }
    catch (e) { showToast(e.message || "실패", "error"); }
    finally { setBusy(false); }
  };

  const onTransfer = (m) => {
    if (!window.confirm(`'${m.nickname}' 님에게 마스터를 이양합니다.\n당신은 일반 사용자로 전환되며 관리자 권한을 잃습니다. 계속할까요?`)) return;
    act(() => api(`/admin/members/${m.id}/role`, { method:"PATCH", body: JSON.stringify({ role:"master" }) }),
      "마스터를 이양했습니다");
  };
  const onSuspend = (m) => {
    const next = m.status === "suspended" ? "active" : "suspended";
    if (next === "suspended" && !window.confirm(`'${m.nickname}' 계정을 정지하시겠습니까? 즉시 로그아웃됩니다.`)) return;
    act(() => api(`/admin/members/${m.id}/status`, { method:"PATCH", body: JSON.stringify({ status: next }) }),
      next === "suspended" ? "정지되었습니다" : "정지를 해제했습니다");
  };
  const onResetPw = (m) => {
    const pw = window.prompt(`'${m.nickname}' 의 새 비밀번호 (8자 이상)`);
    if (pw == null) return;
    if (pw.length < 8) { showToast("비밀번호는 8자 이상이어야 합니다", "error"); return; }
    act(() => api(`/admin/members/${m.id}/reset-password`, { method:"POST", body: JSON.stringify({ newPassword: pw }) }),
      "비밀번호를 초기화했습니다");
  };
  const onDelete = (m) => {
    if (!window.confirm(`'${m.nickname}' 계정과 모든 데이터(IP·아이템·앨범·슬리브·업로드)를 영구 삭제합니다.\n되돌릴 수 없습니다. 계속할까요?`)) return;
    act(() => api(`/admin/members/${m.id}`, { method:"DELETE" }), "삭제되었습니다");
  };

  if (err) return <div style={{ color:"#ef4444", padding:24 }}>⚠ {err}</div>;

  const th = { textAlign:"left", padding:"8px 10px", fontSize:11, color:T.muted, fontWeight:700, borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap" };
  const td = { padding:"10px", fontSize:12, color:T.text, borderBottom:`1px solid ${T.border}`, verticalAlign:"middle" };

  return (
    <div>
      <div style={{ display:"flex", gap:8, marginBottom:12 }}>
        <input value={q} onChange={e=>setQ(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter") load(q); }}
          placeholder="닉네임 · 아이디 · 이메일 검색"
          style={{ flex:1, maxWidth:320, padding:"8px 12px", borderRadius:8, border:`1px solid ${T.border}`,
            background:T.sur, color:T.text, fontSize:13, fontFamily:"inherit", outline:"none" }}/>
        <button onClick={()=>load(q)} style={btn(T, true, accent)}>검색</button>
        {q && <button onClick={()=>{ setQ(""); load(""); }} style={btn(T, false)}>초기화</button>}
      </div>

      {!list ? <div style={{ color:T.muted, padding:24 }}>로딩 중…</div> : (
        <div style={{ ...card(T), padding:0, overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:760 }}>
            <thead>
              <tr>
                <th style={th}>닉네임</th><th style={th}>아이디/이메일</th><th style={th}>가입</th>
                <th style={th}>역할</th><th style={th}>상태</th><th style={th}>항목</th>
                <th style={th}>가입일</th><th style={th}>관리</th>
              </tr>
            </thead>
            <tbody>
              {list.map(m => {
                const isMe = m.id === authUser?.id;
                const isMaster = m.role === "master";
                return (
                  <tr key={m.id} style={{ opacity: m.status==="suspended" ? .55 : 1 }}>
                    <td style={td}>
                      <span style={{ fontWeight:700 }}>{m.nickname}</span>
                      {isMe && <span style={{ marginLeft:6, fontSize:10, color:accent }}>(나)</span>}
                    </td>
                    <td style={{ ...td, color:T.sub }}>{m.username || m.email || "—"}</td>
                    <td style={{ ...td, color:T.sub }}>{m.provider}</td>
                    <td style={td}>
                      <span style={{ padding:"2px 8px", borderRadius:20, fontSize:11, fontWeight:700,
                        background: isMaster ? `${accent}22` : T.sur2, color: isMaster ? accent : T.sub,
                        border:`1px solid ${isMaster ? accent : T.border}` }}>
                        {isMaster ? "마스터" : "일반"}
                      </span>
                    </td>
                    <td style={td}>
                      <span style={{ color: m.status==="suspended" ? "#ef4444" : "#4ecb71", fontWeight:700, fontSize:11 }}>
                        {m.status==="suspended" ? "정지" : "활성"}
                      </span>
                    </td>
                    <td style={{ ...td, color:T.sub }}>{m.itemCount}</td>
                    <td style={{ ...td, color:T.muted, whiteSpace:"nowrap" }}>{fmtDate(m.createdAt)}</td>
                    <td style={td}>
                      <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                        {!isMaster && (
                          <button disabled={busy} onClick={()=>onTransfer(m)} style={miniBtn(T, accent)} title="마스터 이양">이양</button>
                        )}
                        {!isMaster && !isMe && (
                          <button disabled={busy} onClick={()=>onSuspend(m)} style={miniBtn(T)}>
                            {m.status==="suspended" ? "해제" : "정지"}
                          </button>
                        )}
                        {m.provider === "local" && (
                          <button disabled={busy} onClick={()=>onResetPw(m)} style={miniBtn(T)} title="비밀번호 초기화">PW</button>
                        )}
                        {!isMaster && !isMe && (
                          <button disabled={busy} onClick={()=>onDelete(m)} style={miniBtn(T, null, "#ef4444")}>삭제</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr><td colSpan={8} style={{ ...td, textAlign:"center", color:T.muted, padding:24 }}>결과 없음</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
function miniBtn(T, accent, danger) {
  return {
    padding:"4px 9px", borderRadius:6, fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"inherit",
    background:"transparent",
    border:`1px solid ${danger || accent || T.border}`,
    color: danger || accent || T.sub,
  };
}

/* ════════════ 가입 정책 ════════════ */
const Policy = ({ api, T, accent, showToast }) => {
  const [mode, setMode] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    api("/admin/settings").then(d => setMode(d.registration_mode)).catch(()=>setMode("open"));
  }, []);

  const set = async (m) => {
    setBusy(true);
    try {
      await api("/admin/settings", { method:"PATCH", body: JSON.stringify({ registration_mode: m }) });
      setMode(m); showToast("가입 정책을 변경했습니다", "success");
    } catch (e) { showToast(e.message || "실패", "error"); }
    finally { setBusy(false); }
  };

  if (mode == null) return <div style={{ color:T.muted, padding:24 }}>로딩 중…</div>;

  const Opt = ({ value, title, desc }) => (
    <button disabled={busy} onClick={()=>set(value)} style={{
      display:"block", width:"100%", textAlign:"left", padding:"14px 16px", borderRadius:12,
      background: mode===value ? `${accent}14` : T.sur,
      border:`1px solid ${mode===value ? accent : T.border}`,
      cursor:"pointer", fontFamily:"inherit", marginBottom:10,
    }}>
      <div style={{ fontSize:14, fontWeight:800, color: mode===value ? accent : T.text }}>
        {mode===value ? "● " : "○ "}{title}
      </div>
      <div style={{ fontSize:12, color:T.sub, marginTop:4 }}>{desc}</div>
    </button>
  );

  return (
    <div style={{ maxWidth:520 }}>
      <Opt value="open"   title="개방 — 누구나 가입 가능" desc="소셜 로그인·아이디 회원가입이 모두 열려 있습니다."/>
      <Opt value="closed" title="차단 — 신규 가입 비활성화" desc="기존 사용자는 계속 로그인할 수 있지만 새 계정은 만들 수 없습니다."/>
      <div style={{ fontSize:11, color:T.muted, marginTop:6, lineHeight:1.6 }}>
        ※ 최초 1명(마스터)은 정책과 무관하게 항상 가입할 수 있습니다.
      </div>
    </div>
  );
};

/* ════════════ 감사 로그 ════════════ */
const ACTION_LABEL = {
  "user.bootstrap_master": "마스터 지정(최초)",
  "user.transfer_master":  "마스터 이양",
  "user.suspend":          "계정 정지",
  "user.unsuspend":        "정지 해제",
  "user.reset_password":   "비밀번호 초기화",
  "user.delete":           "계정 삭제",
  "settings.update":       "설정 변경",
};
const Audit = ({ api, T, accent }) => {
  const [data, setData] = React.useState(null);
  const [page, setPage] = React.useState(1);
  const [err, setErr] = React.useState(null);
  React.useEffect(() => {
    api(`/admin/audit?limit=50&page=${page}`).then(setData).catch(e=>setErr(e.message||"로드 실패"));
  }, [page]);

  if (err) return <div style={{ color:"#ef4444", padding:24 }}>⚠ {err}</div>;
  if (!data) return <div style={{ color:T.muted, padding:24 }}>로딩 중…</div>;

  const th = { textAlign:"left", padding:"8px 10px", fontSize:11, color:T.muted, fontWeight:700, borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap" };
  const td = { padding:"9px 10px", fontSize:12, color:T.text, borderBottom:`1px solid ${T.border}`, verticalAlign:"top" };
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));

  return (
    <div>
      <div style={{ ...card(T), padding:0, overflowX:"auto" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", minWidth:720 }}>
          <thead>
            <tr>
              <th style={th}>시각</th><th style={th}>행위</th><th style={th}>주체</th>
              <th style={th}>대상</th><th style={th}>상세</th><th style={th}>IP</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map(e => (
              <tr key={e.id}>
                <td style={{ ...td, color:T.muted, whiteSpace:"nowrap" }}>{fmtDate(e.createdAt)}</td>
                <td style={td}><span style={{ fontWeight:700 }}>{ACTION_LABEL[e.action] || e.action}</span></td>
                <td style={{ ...td, color:T.sub }}>{e.actorNickname || e.actorId || "—"}</td>
                <td style={{ ...td, color:T.sub }}>{e.targetNickname || e.targetUserId || "—"}</td>
                <td style={{ ...td, color:T.muted, fontSize:11, maxWidth:240, wordBreak:"break-all" }}>{e.detail || "—"}</td>
                <td style={{ ...td, color:T.muted, fontSize:11 }}>{e.ip || "—"}</td>
              </tr>
            ))}
            {data.entries.length === 0 && (
              <tr><td colSpan={6} style={{ ...td, textAlign:"center", color:T.muted, padding:24 }}>기록 없음</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginTop:12 }}>
        <button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} style={btn(T,false)}>‹ 이전</button>
        <span style={{ fontSize:12, color:T.sub }}>{page} / {totalPages}</span>
        <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)} style={btn(T,false)}>다음 ›</button>
      </div>
    </div>
  );
};

Object.assign(window, { AdminView });
