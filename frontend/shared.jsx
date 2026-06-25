/* ============================================================
   앨범 공유 — 링크(토큰) 기반 읽기전용 뷰어 + 댓글 + (편집자) 제한 편집
   · SharedAlbumView : #/s/album/{token} 진입 시 렌더(로그인 게이트 우회, 비로그인 열람)
   · AlbumShareModal : 소유자용 링크 생성/단계설정/복사/해제 (setModal "album-share")
   재사용(window): Overlay/MH/MB/MF, ItemPlaceholder, RarityBadge, Empty, makeINP, R, SHADOW
   ============================================================ */

/* ── 작은 스타일 헬퍼(런타임 호출 — window.R 사용) ── */
const _shBtn = (accent, disabled) => ({
  padding: "9px 14px", borderRadius: window.R.sm, border: "none", background: accent,
  color: "#0a0a14", fontSize: 13, fontWeight: 700, fontFamily: "inherit",
  cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1, whiteSpace: "nowrap",
});
const _shGhost = (T) => ({
  padding: "8px 12px", borderRadius: window.R.sm, border: `1px solid ${T.border}`,
  background: "transparent", color: T.sub, fontSize: 12, fontWeight: 600,
  cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
});

// 클립보드 복사 — 비보안 컨텍스트(HTTP, navigator.clipboard 미지원)에서도 동작하도록 폴백 포함
function _legacyCopy(text) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed"; ta.style.top = "-9999px"; ta.setAttribute("readonly", "");
    document.body.appendChild(ta); ta.focus(); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}
function _copyText(text, showToast) {
  if (!text) return;
  const done = () => showToast && showToast("링크를 복사했어요", "success");
  const fail = () => showToast && showToast("복사 실패 — 링크를 직접 선택해 복사해 주세요", "error");
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, () => { _legacyCopy(text) ? done() : fail(); });
  } else {
    _legacyCopy(text) ? done() : fail();
  }
}

const _PermBadge = ({ perm }) => {
  const T = window.__theme || window.T;
  const map = { viewer: "뷰어 · 보기 전용", commenter: "댓글 · 보기+댓글", editor: "편집 · 보기+댓글+편집" };
  return (
    <span style={{ fontSize: 11, fontWeight: 800, color: T.accent, border: `1px solid ${T.accent}66`,
      borderRadius: window.R.pill, padding: "2px 10px", whiteSpace: "nowrap" }}>{map[perm] || "공유"}</span>
  );
};

/* ── 그리드 카드 (읽기전용, 클릭 시 상세) ── */
const _SharedItemCard = ({ item, currency, commentCount = 0, onOpen }) => {
  const T = window.__theme || window.T;
  const ipColor = T.accent;
  return (
    <div onClick={() => onOpen?.(item)} style={{
      background: T.sur, border: `1px solid ${item.owned ? ipColor + "33" : T.border}`,
      borderRadius: window.R.md, overflow: "hidden", position: "relative", boxShadow: window.SHADOW.sm,
      cursor: "pointer",
    }}>
      <div style={{ position: "relative" }}>
        <window.ItemPlaceholder item={item} ip={null} owned={item.owned} h={108}/>
        {!item.owned && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.55)" }}/>}
        {item.rarity && (
          <div style={{ position: "absolute", top: 6, left: 6 }}>
            <window.RarityBadge ip={null} name={item.rarity} solid size="sm"/>
          </div>
        )}
        {commentCount > 0 && (
          <div style={{ position: "absolute", bottom: 6, left: 6, padding: "1px 7px", borderRadius: window.R.pill,
            background: "rgba(0,0,0,.7)", color: "#fff", fontSize: 10, fontWeight: 700 }}>💬 {commentCount}</div>
        )}
        {item.owned && item.quantity > 1 && (
          <div style={{ position: "absolute", bottom: 6, right: 6, padding: "1px 6px", borderRadius: 4,
            background: "rgba(0,0,0,.7)", color: T.text, fontSize: 10, fontWeight: 700 }}>×{item.quantity}</div>
        )}
      </div>
      <div style={{ padding: "8px 10px 10px" }}>
        {item.sequence != null && item.sequence !== "" && (
          <div style={{ fontFamily: "ui-monospace, monospace", fontSize: 9, color: ipColor, opacity: 0.85, fontWeight: 700 }}>{item.sequence}</div>
        )}
        <div style={{ fontSize: 12, fontWeight: 700, color: item.owned ? T.text : T.sub, lineHeight: 1.3,
          wordBreak: "keep-all", overflowWrap: "anywhere" }}>{item.name || "–"}</div>
        {item.price > 0 && (
          <div style={{ fontSize: 10, color: ipColor, fontWeight: 700, marginTop: 2, opacity: 0.85 }}>
            {(item.price.toLocaleString ? item.price.toLocaleString() : item.price)}{currency || "원"}
          </div>
        )}
      </div>
    </div>
  );
};

/* ── 리스트 행 (읽기전용, 클릭 시 상세) ── */
const _SharedItemRow = ({ item, currency, commentCount = 0, onOpen }) => {
  const T = window.__theme || window.T;
  const ipColor = T.accent;
  return (
    <div onClick={() => onOpen?.(item)} style={{
      display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
      background: T.sur, border: `1px solid ${item.owned ? ipColor + "33" : T.border}`,
      borderRadius: window.R.sm, cursor: "pointer",
    }}>
      <div style={{ width: 34, height: 46, borderRadius: window.R.chip, overflow: "hidden", flexShrink: 0 }}>
        <window.ItemPlaceholder item={item} ip={null} owned={item.owned} h={46}/>
      </div>
      {item.sequence != null && item.sequence !== "" && (
        <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11, color: ipColor, fontWeight: 700, flexShrink: 0 }}>{item.sequence}</span>
      )}
      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: item.owned ? T.text : T.sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.name || "–"}</span>
      {commentCount > 0 && <span style={{ fontSize: 11, color: T.muted, flexShrink: 0 }}>💬 {commentCount}</span>}
      {item.rarity && <window.RarityBadge ip={null} name={item.rarity} size="sm"/>}
      {item.price > 0 && <span style={{ fontSize: 11, color: ipColor, fontWeight: 700, flexShrink: 0 }}>{(item.price.toLocaleString ? item.price.toLocaleString() : item.price)}{currency || "원"}</span>}
    </div>
  );
};

/* ── 아이템 상세(뷰어·댓글 공통) + 댓글(commenter 이상) ── */
const _SharedItemModal = ({ token, item, canComment, isLoggedIn, authUser, apiFetch, showToast, onClose, onCountChange, onRequestLogin }) => {
  const T = window.__theme || window.T;
  const Overlay = window.Overlay, MH = window.MH, MB = window.MB;
  const [comments, setComments] = React.useState(canComment ? null : []); // null=loading
  const [draft, setDraft] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [lightbox, setLightbox] = React.useState(false); // 이미지 크게 보기
  React.useEffect(() => {
    if (!canComment) return;
    apiFetch(`/share/album/${token}/comments?itemId=${encodeURIComponent(item.id)}`)
      .then((c) => setComments(Array.isArray(c) ? c : []))
      .catch(() => setComments([]));
  }, [token, item.id, canComment, apiFetch]);

  const post = async () => {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    try {
      const c = await apiFetch(`/share/album/${token}/comments`, { method: "POST", body: JSON.stringify({ body, itemId: item.id }) });
      setComments((cs) => [...(cs || []), c]); setDraft(""); onCountChange?.(item.id, 1);
    } catch (e) { showToast?.(e.message || "댓글 등록에 실패했어요", "error"); }
    finally { setBusy(false); }
  };
  const del = async (cm) => {
    try {
      await apiFetch(`/share/album/${token}/comments/${cm.id}`, { method: "DELETE" });
      setComments((cs) => (cs || []).filter((x) => x.id !== cm.id)); onCountChange?.(item.id, -1);
    } catch (e) { showToast?.(e.message || "삭제에 실패했어요", "error"); }
  };
  const cur = window.__currency || "원";
  if (!Overlay) return null;
  return (
    <Overlay onClose={onClose}>
      <MH title={item.name || "아이템"} subtitle={item.rarity || ""} accent={T.accent} onClose={onClose}/>
      <MB>
        <div onClick={() => { if (item.image) setLightbox(true); }}
          style={{ position: "relative", borderRadius: window.R.md, overflow: "hidden", border: `1px solid ${T.border}`, cursor: item.image ? "zoom-in" : "default" }}>
          <window.ItemPlaceholder item={item} ip={null} owned={item.owned} h={220} fit="contain"/>
          {item.image && (
            <div style={{ position: "absolute", bottom: 8, right: 8, padding: "2px 8px", borderRadius: window.R.pill,
              background: "rgba(0,0,0,.6)", color: "#fff", fontSize: 11, fontWeight: 700, pointerEvents: "none" }}>🔍 크게 보기</div>
          )}
        </div>
        {lightbox && item.image && window.LightboxModal && (
          <window.LightboxModal item={item} ip={null} onClose={() => setLightbox(false)}/>
        )}
        {/* 상세 정보 — 뷰어·댓글 모두 열람 가능 */}
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: T.sub }}>
          {item.sequence != null && item.sequence !== "" && <span>번호 <b style={{ color: T.text }}>{item.sequence}</b></span>}
          {item.character && <span>캐릭터 <b style={{ color: T.text }}>{item.character}</b></span>}
          {item.type && <span>종류 <b style={{ color: T.text }}>{item.type}</b></span>}
          <span>{item.owned ? <b style={{ color: T.accent }}>보유{item.quantity > 1 ? ` ×${item.quantity}` : ""}</b> : <span style={{ color: T.muted }}>미보유</span>}</span>
          {item.price > 0 && <span>가격 <b style={{ color: T.text }}>{(item.price.toLocaleString ? item.price.toLocaleString() : item.price)}{cur}</b></span>}
        </div>
        {Array.isArray(item.tags) && item.tags.length > 0 && (
          <div style={{ fontSize: 11, color: T.muted }}>{item.tags.map((t) => `#${t}`).join(" ")}</div>
        )}
        {canComment && (
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: T.text, marginBottom: 8 }}>댓글 {comments ? comments.length : ""}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
              {comments === null && <div style={{ fontSize: 12, color: T.muted }}>불러오는 중…</div>}
              {comments && comments.map((cm) => (
                <div key={cm.id} style={{ background: T.sur2, border: `1px solid ${T.border}`, borderRadius: window.R.sm, padding: "8px 10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{cm.author || "익명"}</span>
                    {isLoggedIn && cm.authorId === authUser.id && (
                      <button onClick={() => del(cm)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 11, fontFamily: "inherit" }}>삭제</button>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: T.text, marginTop: 3, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{cm.body}</div>
                </div>
              ))}
              {comments && comments.length === 0 && <div style={{ fontSize: 12, color: T.muted }}>첫 댓글을 남겨보세요.</div>}
            </div>
            {isLoggedIn ? (
              <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="이 아이템에 댓글…" rows={2} style={{ ...window.makeINP(T), resize: "vertical", lineHeight: 1.5 }}/>
                <button onClick={post} disabled={busy || !draft.trim()} style={_shBtn(T.accent, busy || !draft.trim())}>등록</button>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: T.sub, padding: "10px 12px", background: T.sur2, borderRadius: window.R.sm, border: `1px dashed ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span>댓글을 남기려면 로그인이 필요해요.</span>
                {onRequestLogin && <button onClick={onRequestLogin} style={_shBtn(T.accent)}>로그인</button>}
              </div>
            )}
          </div>
        )}
      </MB>
    </Overlay>
  );
};

/* (편집자 아이템 추가 피커 제거 — 1.13.2. 아이템 추가는 소유자가 마스터에서 직접.) */

/* ════════════ 공유 앨범 뷰어 ════════════ */
const SharedAlbumView = ({ token, authUser, apiFetch, showToast, onExit, onRequestLogin }) => {
  const T = window.__theme || window.T;
  const [state, setState] = React.useState({ loading: true, error: null, data: null });
  const [comments, setComments] = React.useState([]);
  const [draft, setDraft] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [openItem, setOpenItem] = React.useState(null);   // 아이템 상세 모달
  const [counts, setCounts] = React.useState({});          // 아이템별 댓글 수
  const [search, setSearch] = React.useState("");
  const [ownedFilter, setOwnedFilter] = React.useState("all");
  const [sortKey, setSortKey] = React.useState("sequence");
  const [sortDir, setSortDir] = React.useState("asc");
  const [viewMode, setViewMode] = React.useState("grid");
  const isLoggedIn = !!authUser;

  const load = React.useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    apiFetch(`/share/album/${token}`)
      .then((d) => { setState({ loading: false, error: null, data: d }); setComments(d.comments || []); setCounts(d.commentCounts || {}); })
      .catch((e) => setState({ loading: false, error: e.message || "불러오지 못했어요", data: null }));
  }, [token, apiFetch]);
  React.useEffect(load, [load]);

  const data = state.data;
  const perm = data && data.permission;
  const canComment = perm === "commenter";
  const currency = window.__currency || "원";
  const allItems = data ? data.items : [];
  const stat = { total: allItems.length, owned: allItems.filter((i) => i.owned).length };
  const activeLanguage = window.DogamI18n?.getLanguage?.() || "ko";
  const filtered = React.useMemo(() => {
    let list = allItems;
    if (ownedFilter === "owned") list = list.filter((i) => i.owned);
    else if (ownedFilter === "missing") list = list.filter((i) => !i.owned);
    const q = search.trim();
    const matchesSearch = window.DogamI18n?.matchesSearch || ((values, query) => {
      const needle = String(query || "").toLowerCase();
      return values.some(v => String(v ?? "").toLowerCase().includes(needle));
    });
    if (q) list = list.filter((i) => matchesSearch([i.name, i.character, String(i.sequence ?? ""), i.rarity, i.type, ...(i.tags || [])], q, activeLanguage));
    return window.sortItemsByKey ? window.sortItemsByKey(list, sortKey, sortDir, () => null, (it) => String(it.sequence ?? "")) : list;
  }, [allItems, ownedFilter, search, sortKey, sortDir, activeLanguage]);

  const postComment = async () => {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    try {
      const c = await apiFetch(`/share/album/${token}/comments`, { method: "POST", body: JSON.stringify({ body }) });
      setComments((cs) => [...cs, c]); setDraft("");
    } catch (e) { showToast?.(e.message || "댓글 등록에 실패했어요", "error"); }
    finally { setBusy(false); }
  };
  const delComment = async (cm) => {
    try {
      await apiFetch(`/share/album/${token}/comments/${cm.id}`, { method: "DELETE" });
      setComments((cs) => cs.filter((x) => x.id !== cm.id));
    } catch (e) { showToast?.(e.message || "삭제에 실패했어요", "error"); }
  };
  const onCountChange = (itemId, delta) => setCounts((c) => ({ ...c, [itemId]: Math.max(0, (c[itemId] || 0) + delta) }));

  return (
    <div style={{ minHeight: "100dvh", background: T.bg, color: T.text, fontFamily: "'Noto Sans KR', 'Pretendard', sans-serif" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "18px 20px 60px" }}>
        <button onClick={onExit} style={{ ..._shGhost(T), marginBottom: 14 }}>‹ 나가기</button>

        {state.loading && <div style={{ textAlign: "center", padding: 60, color: T.sub, fontSize: 13 }}>불러오는 중…</div>}

        {!state.loading && state.error && (
          window.Empty
            ? <window.Empty icon="🔒" title="열 수 없는 링크예요" sub={state.error}/>
            : <div style={{ textAlign: "center", padding: 48, color: T.sub }}>🔒 {state.error}</div>
        )}

        {data && (
          <>
            {/* 헤더 */}
            <div style={{ background: T.sur, border: `1px solid ${T.border}`, borderRadius: window.R.lg, padding: 18, marginBottom: 16, boxShadow: window.SHADOW.sm }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: T.text, letterSpacing: -0.5 }}>{data.album.name || "앨범"}</h1>
                <_PermBadge perm={perm}/>
                <div style={{ flex: 1 }}/>
                {!isLoggedIn && onRequestLogin && <button onClick={onRequestLogin} style={_shBtn(T.accent)}>로그인</button>}
              </div>
              <div style={{ fontSize: 12, color: T.sub, marginTop: 6 }}>
                {data.owner.nickname ? `${data.owner.nickname} 님의 공유 앨범` : "공유 앨범"} · {data.items.length}개
              </div>
              {data.album.note && <div style={{ fontSize: 12, color: T.sub, marginTop: 8, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{data.album.note}</div>}
            </div>

            {openItem && (
              <_SharedItemModal token={token} item={openItem} canComment={canComment} isLoggedIn={isLoggedIn}
                authUser={authUser} apiFetch={apiFetch} showToast={showToast}
                onClose={() => setOpenItem(null)} onCountChange={onCountChange} onRequestLogin={onRequestLogin}/>
            )}

            {/* 컨트롤 — 검색 · 보유필터 · 정렬 · 보기 */}
            {data.items.length > 0 && (
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="이름·캐릭터·번호 검색"
                  style={{ ...window.makeINP(T), flex: 1, minWidth: 150, maxWidth: 260 }}/>
                {window.OwnedFilter && <window.OwnedFilter value={ownedFilter} onChange={setOwnedFilter} stat={stat} color={T.accent}/>}
                {window.SortControl && <window.SortControl sortKey={sortKey} sortDir={sortDir} onKeyChange={setSortKey} onToggleDir={() => setSortDir((d) => d === "asc" ? "desc" : "asc")}/>}
                {window.ViewToggle && <window.ViewToggle value={viewMode} onChange={setViewMode} modes={[["grid", "⊞", "그리드"], ["list", "☰", "리스트"]]}/>}
              </div>
            )}

            {/* 목록 */}
            {data.items.length === 0 ? (
              window.Empty ? <window.Empty icon="📭" title="아직 아이템이 없어요"/> : <div style={{ color: T.muted, textAlign: "center", padding: 40 }}>아직 아이템이 없어요</div>
            ) : filtered.length === 0 ? (
              window.Empty ? <window.Empty icon="🔍" title="결과가 없어요" sub="검색·필터를 조정해 보세요"/> : <div style={{ color: T.muted, textAlign: "center", padding: 40 }}>결과가 없어요</div>
            ) : viewMode === "list" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {filtered.map((it) => (
                  <_SharedItemRow key={it._refId || it.id} item={it} currency={currency} commentCount={counts[it.id] || 0} onOpen={() => setOpenItem(it)}/>
                ))}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
                {filtered.map((it) => (
                  <_SharedItemCard key={it._refId || it.id} item={it} currency={currency} commentCount={counts[it.id] || 0} onOpen={() => setOpenItem(it)}/>
                ))}
              </div>
            )}

            {/* 앨범 단위 댓글 (commenter 링크만) */}
            {canComment && (
              <div style={{ marginTop: 26 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: T.text, marginBottom: 10 }}>댓글 {comments.length}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
                  {comments.map((cm) => (
                    <div key={cm.id} style={{ background: T.sur, border: `1px solid ${T.border}`, borderRadius: window.R.sm, padding: "10px 12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{cm.author || "익명"}</span>
                        {isLoggedIn && cm.authorId === authUser.id && (
                          <button onClick={() => delComment(cm)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 11, fontFamily: "inherit" }}>삭제</button>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: T.text, marginTop: 4, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{cm.body}</div>
                    </div>
                  ))}
                  {comments.length === 0 && <div style={{ fontSize: 12, color: T.muted }}>첫 댓글을 남겨보세요.</div>}
                </div>
                {isLoggedIn ? (
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="댓글 입력…" rows={2}
                      style={{ ...window.makeINP(T), resize: "vertical", lineHeight: 1.5 }}/>
                    <button onClick={postComment} disabled={busy || !draft.trim()} style={_shBtn(T.accent, busy || !draft.trim())}>등록</button>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: T.sub, padding: "10px 12px", background: T.sur2, borderRadius: window.R.sm, border: `1px dashed ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span>댓글을 남기려면 로그인이 필요해요.</span>
                    {onRequestLogin && <button onClick={onRequestLogin} style={_shBtn(T.accent)}>로그인</button>}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/* ════════════ 소유자용 공유 관리 모달 ════════════ */
const AlbumShareModal = ({ album, api, showToast, onClose }) => {
  const T = window.__theme || window.T;
  const Overlay = window.Overlay, MH = window.MH, MB = window.MB, MF = window.MF;
  const albumNum = String(album.id).replace(/^[a-z]+-/, "");
  const [share, setShare] = React.useState(undefined); // undefined=loading, null=없음, {token,permission,expiresAt,viewCount}
  const [perm, setPerm] = React.useState("viewer");
  const [expiry, setExpiry] = React.useState("none"); // keep | none | 7 | 30
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    api(`/albums/${albumNum}/share`)
      .then((s) => { setShare(s || null); if (s && s.permission) setPerm(s.permission); if (s && s.expiresAt) setExpiry("keep"); })
      .catch(() => setShare(null));
  }, [albumNum, api]);

  const computeExpiresAt = () => {
    if (expiry === "keep") return (share && share.expiresAt) || null;
    if (expiry === "none") return null;
    return new Date(Date.now() + Number(expiry) * 86400000).toISOString();
  };

  const shareUrl = share ? `${location.origin}${location.pathname}#/s/album/${share.token}` : "";

  const save = async () => {
    setBusy(true);
    try {
      const s = await api(`/albums/${albumNum}/share`, { method: "POST", body: JSON.stringify({ permission: perm, expiresAt: computeExpiresAt() }) });
      setShare(s); if (s && s.permission) setPerm(s.permission); setExpiry(s && s.expiresAt ? "keep" : "none");
      showToast?.(share ? "✓ 공유 설정을 적용했어요" : "✓ 공유 링크를 만들었어요", "success");
    } catch (e) { showToast?.(e.message || "실패했어요", "error"); }
    finally { setBusy(false); }
  };
  const revoke = async () => {
    setBusy(true);
    try { await api(`/albums/${albumNum}/share`, { method: "DELETE" }); setShare(null); showToast?.("공유를 해제했어요", "info"); }
    catch (e) { showToast?.(e.message || "실패했어요", "error"); }
    finally { setBusy(false); }
  };
  const copy = () => _copyText(shareUrl, showToast);

  const LEVELS = [
    ["viewer", "뷰어", "링크만 있으면 누구나 보기 (상세 열람 가능)"],
    ["commenter", "댓글", "보기 + 로그인 후 댓글"],
  ];

  if (!Overlay) return null;
  return (
    <Overlay onClose={onClose}>
      <MH title="앨범 공유" subtitle={album.name} accent={T.accent} onClose={onClose}/>
      <MB>
        <div style={{ fontSize: 12, color: T.sub, lineHeight: 1.6 }}>
          링크를 받은 사람은 <b style={{ color: T.text }}>보기는 로그인 없이</b> 가능하고(상세 열람 포함), 댓글은 로그인이 필요합니다.
          아래 단계가 이 링크의 <b style={{ color: T.text }}>최대 권한</b>입니다.
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {LEVELS.map(([v, label, desc]) => (
            <label key={v} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: window.R.sm, cursor: "pointer",
              background: perm === v ? `${T.accent}18` : T.sur2, border: `1px solid ${perm === v ? T.accent : T.border}`,
            }}>
              <input type="radio" name="share-perm" checked={perm === v} onChange={() => setPerm(v)}/>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>{label}</div>
                <div style={{ fontSize: 11, color: T.sub }}>{desc}</div>
              </div>
            </label>
          ))}
        </div>

        {/* 만료 */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.sub, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>만료</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[["none", "만료 없음"], ["7", "7일"], ["30", "30일"], ...((share && share.expiresAt) ? [["keep", "현재 유지"]] : [])].map(([v, label]) => (
              <button key={v} type="button" onClick={() => setExpiry(v)} style={{
                padding: "6px 12px", borderRadius: window.R.pill, fontFamily: "inherit", fontSize: 12, fontWeight: 600, cursor: "pointer",
                background: expiry === v ? `${T.accent}22` : "transparent",
                border: `1px solid ${expiry === v ? T.accent : T.border}`, color: expiry === v ? T.accent : T.sub,
              }}>{label}</button>
            ))}
          </div>
        </div>

        {share && (share.expiresAt || share.viewCount != null) && (
          <div style={{ fontSize: 11, color: T.muted, display: "flex", gap: 14 }}>
            {share.expiresAt && <span>만료일 <b style={{ color: (Date.parse(share.expiresAt) < Date.now()) ? "#ef4444" : T.sub }}>{new Date(share.expiresAt).toLocaleDateString()}</b></span>}
            <span>조회수 <b style={{ color: T.sub }}>{share.viewCount || 0}</b></span>
          </div>
        )}

        {share && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: T.sub, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>공유 링크</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} style={{ ...window.makeINP(T), fontSize: 12 }}/>
              <button onClick={copy} style={_shBtn(T.accent)}>복사</button>
            </div>
          </div>
        )}
        {share === undefined && <div style={{ fontSize: 12, color: T.muted }}>불러오는 중…</div>}
      </MB>
      <MF>
        {share && <button onClick={revoke} disabled={busy} style={{ ..._shGhost(T), color: "#ef4444", borderColor: "#ef444455" }}>공유 해제</button>}
        <div style={{ flex: 1 }}/>
        <button onClick={onClose} style={_shGhost(T)}>닫기</button>
        <button onClick={save} disabled={busy} style={_shBtn(T.accent, busy)}>{share ? "단계 적용" : "링크 생성"}</button>
      </MF>
    </Overlay>
  );
};

/* ════════════ 알림 벨 (헤더) ════════════ */
const NotificationBell = ({ authUser, accent }) => {
  const T = window.__theme || window.T;
  const api = window.apiFetch;
  const [count, setCount] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const [list, setList] = React.useState(null);
  React.useEffect(() => {
    if (!api) return;
    api("/notifications/unread-count").then((r) => setCount((r && r.count) || 0)).catch(() => {});
  }, []);
  const toggle = async () => {
    const next = !open; setOpen(next);
    if (next) {
      setList(null);
      try { setList((await api("/notifications")) || []); } catch { setList([]); }
      if (count > 0) { api("/notifications/read").catch(() => {}); setCount(0); }
    }
  };
  const go = (n) => {
    setOpen(false);
    if (n.albumId && authUser && authUser.publicId) location.hash = `#/u/${authUser.publicId}/albums/${n.albumId}`;
  };
  const c = accent || T.accent;
  return (
    <div style={{ position: "relative" }}>
      <button onClick={toggle} title="알림" style={{
        width: 32, height: 32, borderRadius: window.R.sm, position: "relative",
        background: T.sur, border: `1px solid ${T.border}`, color: T.sub, cursor: "pointer",
        fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit",
      }}>
        🔔
        {count > 0 && <span style={{ position: "absolute", top: -4, right: -4, minWidth: 16, height: 16, padding: "0 4px",
          borderRadius: window.R.pill, background: "#ef4444", color: "#fff", fontSize: 10, fontWeight: 800,
          display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>{count > 9 ? "9+" : count}</span>}
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 60 }}/>
          <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 320, maxWidth: "85vw", maxHeight: 380, overflowY: "auto",
            background: T.sur, border: `1px solid ${T.borderHi}`, borderRadius: window.R.md, boxShadow: window.SHADOW.lg, zIndex: 61, padding: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: T.text, padding: "6px 8px" }}>알림</div>
            {list === null && <div style={{ fontSize: 12, color: T.muted, padding: 12, textAlign: "center" }}>불러오는 중…</div>}
            {list && list.length === 0 && <div style={{ fontSize: 12, color: T.muted, padding: 16, textAlign: "center" }}>새 알림이 없어요.</div>}
            {list && list.map((n) => (
              <button key={n.id} type="button" onClick={() => go(n)} style={{
                display: "block", width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: window.R.sm,
                background: n.read ? "transparent" : `${c}14`, border: "none", cursor: "pointer", fontFamily: "inherit", marginBottom: 2,
              }}>
                <div style={{ fontSize: 12, color: T.text }}>
                  <b>{n.actor || "누군가"}</b> 님이 <b style={{ color: c }}>{n.albumName || "앨범"}</b>{n.itemId ? "의 아이템" : ""}에 댓글
                </div>
                {n.excerpt && <div style={{ fontSize: 11, color: T.sub, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>“{n.excerpt}”</div>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/* ════════════ 공유 관리 일람 (설정) ════════════ */
const ShareManager = ({ showToast }) => {
  const T = window.__theme || window.T;
  const api = window.apiFetch;
  const [list, setList] = React.useState(null);
  React.useEffect(() => { api("/share/mine").then((l) => setList(l || [])).catch(() => setList([])); }, []);
  const revoke = async (it) => {
    const num = String(it.albumId).replace(/^[a-z]+-/, "");
    try { await api(`/albums/${num}/share`, { method: "DELETE" }); setList((l) => l.filter((x) => x.albumId !== it.albumId)); } catch (e) {}
  };
  const copy = (token) => _copyText(`${location.origin}${location.pathname}#/s/album/${token}`, showToast);
  const PERM = { viewer: "뷰어", commenter: "댓글", editor: "편집" };
  return (
    <div style={{ background: T.sur, border: `1px solid ${T.border}`, borderRadius: window.R.lg, overflow: "hidden" }}>
      <div style={{ padding: "12px 18px", borderBottom: `1px solid ${T.border}`, background: T.sur2, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 15 }}>🔗</span>
        <span style={{ fontSize: 14, fontWeight: 800, color: T.text }}>내가 공유한 앨범</span>
      </div>
      <div style={{ padding: "4px 18px 12px" }}>
        {list === null && <div style={{ fontSize: 12, color: T.muted, padding: 16, textAlign: "center" }}>불러오는 중…</div>}
        {list && list.length === 0 && <div style={{ fontSize: 12, color: T.muted, padding: 16, textAlign: "center" }}>공유한 앨범이 없어요. 앨범 상세에서 🔗 로 공유를 만들 수 있어요.</div>}
        {list && list.map((it, i) => (
          <div key={it.albumId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", borderBottom: i === list.length - 1 ? "none" : `1px solid ${T.border}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.text, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 180 }}>{it.albumName || "(이름 없음)"}</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: T.accent, border: `1px solid ${T.accent}55`, borderRadius: window.R.pill, padding: "1px 7px" }}>{PERM[it.permission] || it.permission}</span>
                {it.expired && <span style={{ fontSize: 10, fontWeight: 700, color: "#ef4444", border: "1px solid #ef444455", borderRadius: window.R.pill, padding: "1px 7px" }}>만료됨</span>}
              </div>
              <div style={{ fontSize: 11, color: T.muted, marginTop: 3, display: "flex", gap: 12, flexWrap: "wrap" }}>
                <span>조회 {it.viewCount || 0}</span>
                <span>댓글 {it.commentCount || 0}</span>
                {it.expiresAt && <span>만료 {new Date(it.expiresAt).toLocaleDateString()}</span>}
              </div>
            </div>
            <button onClick={() => copy(it.token)} style={_shGhost(T)}>복사</button>
            <button onClick={() => revoke(it)} style={{ ..._shGhost(T), color: "#ef4444", borderColor: "#ef444455" }}>해제</button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ════════════ 소유자용 앨범 댓글 (앨범 상세에 표시 — 공유 링크 없이 열람) ════════════ */
const AlbumOwnerComments = ({ album, showToast }) => {
  const T = window.__theme || window.T;
  const api = window.apiFetch;
  const albumNum = String(album.id).replace(/^[a-z]+-/, "");
  const [comments, setComments] = React.useState(null); // null=loading
  const [draft, setDraft] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!api) return;
    api(`/albums/${albumNum}/comments`).then((c) => setComments(Array.isArray(c) ? c : [])).catch(() => setComments([]));
  }, [albumNum]);

  // 댓글이 하나도 없으면 섹션 자체를 숨김(비공유·무댓글 앨범 깔끔하게)
  if (!comments || comments.length === 0) return null;

  const del = async (cm) => {
    try { await api(`/albums/${albumNum}/comments/${cm.id}`, { method: "DELETE" }); setComments((cs) => cs.filter((x) => x.id !== cm.id)); }
    catch (e) { showToast?.(e.message || "삭제에 실패했어요", "error"); }
  };
  const reply = async () => {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    try { const c = await api(`/albums/${albumNum}/comments`, { method: "POST", body: JSON.stringify({ body }) }); setComments((cs) => [c, ...cs]); setDraft(""); }
    catch (e) { showToast?.(e.message || "등록에 실패했어요", "error"); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ marginTop: 20, background: T.sur, border: `1px solid ${T.border}`, borderRadius: window.R.lg, padding: 16, boxShadow: window.SHADOW.sm }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: T.text, marginBottom: 10 }}>💬 공유 앨범 댓글 {comments.length}</div>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-start", marginBottom: 12 }}>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="댓글에 답글 달기…" rows={2}
          style={{ ...window.makeINP(T), resize: "vertical", lineHeight: 1.5 }}/>
        <button onClick={reply} disabled={busy || !draft.trim()} style={_shBtn(T.accent, busy || !draft.trim())}>등록</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {comments.map((cm) => (
          <div key={cm.id} style={{ background: T.sur2, border: `1px solid ${T.border}`, borderRadius: window.R.sm, padding: "8px 10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>
                {cm.author || "익명"}
                {cm.itemName && <span style={{ fontSize: 11, fontWeight: 600, color: T.accent, marginLeft: 6 }}>· {cm.itemName}</span>}
              </span>
              <button onClick={() => del(cm)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 11, fontFamily: "inherit" }}>삭제</button>
            </div>
            <div style={{ fontSize: 13, color: T.text, marginTop: 3, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{cm.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

Object.assign(window, { SharedAlbumView, AlbumShareModal, NotificationBell, ShareManager, AlbumOwnerComments });
