/* ============================================================
   WikiView — 인앱 위키 문서 뷰어
   /wiki/manifest.json + /wiki/<file>.md 를 fetch → marked 로 렌더(단일 소스 재사용).
   개발모드(/wiki 미서빙) 시 안내 메시지로 graceful degrade.
   ============================================================ */
const WikiView = ({ onClose }) => {
  const T = window.__theme || {};
  const accent = T.accent || "#facc15";
  const [pages, setPages] = React.useState(null);   // null=로딩, []=실패
  const [cur, setCur] = React.useState(null);        // 현재 파일
  const [html, setHtml] = React.useState("");
  const [err, setErr] = React.useState("");
  const contentRef = React.useRef(null);

  const renderMd = (md) =>
    (window.marked && typeof window.marked.parse === "function")
      ? window.marked.parse(md)
      : "<pre style='white-space:pre-wrap'>" + md.replace(/[&<]/g, c => (c === "&" ? "&amp;" : "&lt;")) + "</pre>";

  const load = (file) => {
    setCur(file); setHtml("");
    fetch("/wiki/" + encodeURIComponent(file))
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then(md => { setHtml(renderMd(md)); if (contentRef.current) contentRef.current.scrollTop = 0; })
      .catch(() => setHtml("<p>문서를 불러오지 못했어요.</p>"));
  };

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose && onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  React.useEffect(() => {
    fetch("/wiki/manifest.json")
      .then(r => { if (!r.ok) throw new Error("manifest " + r.status); return r.json(); })
      .then(m => { const ps = (m && m.pages) || []; setPages(ps); if (ps[0]) load(ps[0].file); })
      .catch(() => { setPages([]); setErr("위키 문서는 배포(도커) 환경에서 제공돼요. 개발 모드에서는 /wiki/ 가 서빙되지 않을 수 있어요."); });
  }, []); // eslint-disable-line

  // 본문 링크 가로채기: 위키 .md → 뷰어 내 전환, 그 외 → 새 탭
  const onContentClick = (e) => {
    const a = e.target.closest && e.target.closest("a");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (!href || href.startsWith("#")) return;
    const tail = decodeURIComponent(href.split("#")[0].split("/").pop() || "");
    const hit = (pages || []).find(p => p.file === tail);
    e.preventDefault();
    if (hit && /\.md$/i.test(href)) { load(hit.file); return; }
    if (/^https?:/i.test(href)) window.open(href, "_blank", "noopener");
  };

  const wikiCSS = `
    .wiki-content { color:${T.text || "#e6e6f0"}; font-size:14px; line-height:1.75; word-break:break-word; }
    .wiki-content h1 { font-size:24px; font-weight:800; margin:4px 0 14px; border-bottom:1px solid ${T.border || "#333"}; padding-bottom:8px; }
    .wiki-content h2 { font-size:19px; font-weight:800; margin:26px 0 10px; }
    .wiki-content h3 { font-size:16px; font-weight:700; margin:20px 0 8px; color:${T.sub || "#aab"}; }
    .wiki-content p { margin:9px 0; }
    .wiki-content a { color:${accent}; text-decoration:none; }
    .wiki-content a:hover { text-decoration:underline; }
    .wiki-content ul,.wiki-content ol { margin:8px 0; padding-left:22px; }
    .wiki-content li { margin:3px 0; }
    .wiki-content code { background:${T.sur2 || T.sur || "#222"}; padding:1px 6px; border-radius:5px; font-family:ui-monospace,'SF Mono',Menlo,monospace; font-size:12.5px; color:${accent}; }
    .wiki-content pre { background:${T.sur2 || T.sur || "#1a1a22"}; border:1px solid ${T.border || "#333"}; border-radius:10px; padding:12px 14px; overflow:auto; margin:12px 0; }
    .wiki-content pre code { background:none; padding:0; color:${T.text || "#ddd"}; font-size:12px; line-height:1.6; }
    .wiki-content table { border-collapse:collapse; width:100%; margin:12px 0; font-size:13px; display:block; overflow-x:auto; }
    .wiki-content th,.wiki-content td { border:1px solid ${T.border || "#333"}; padding:6px 10px; text-align:left; }
    .wiki-content th { background:${T.sur2 || T.sur || "#222"}; font-weight:700; }
    .wiki-content blockquote { margin:12px 0; padding:6px 14px; border-left:3px solid ${accent}; background:${accent}11; border-radius:0 8px 8px 0; color:${T.sub || "#aab"}; }
    .wiki-content hr { border:none; border-top:1px solid ${T.border || "#333"}; margin:20px 0; }
    .wiki-content img { max-width:100%; border-radius:8px; }
  `;

  return (
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.78)", backdropFilter: "blur(6px)",
        zIndex: 120, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <style>{wikiCSS}</style>
      <div onMouseDown={e => e.stopPropagation()} style={{
        background: T.sur || "#14141c", border: `1px solid ${T.border || "#333"}`, borderRadius: 16,
        width: "100%", maxWidth: 1000, height: "88vh", display: "flex", flexDirection: "column", overflow: "hidden",
        boxShadow: "0 24px 60px rgba(0,0,0,.6)",
      }}>
        {/* 헤더 */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: `1px solid ${T.border || "#333"}` }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: T.text }}>📖 도감 위키</span>
          <div style={{ flex: 1 }}/>
          <button onClick={onClose} style={{ width: 28, height: 28, background: "transparent", border: "none", color: T.sub, cursor: "pointer", fontSize: 16, fontFamily: "inherit" }}>✕</button>
        </div>
        {/* 본문: 좌측 목차 + 우측 문서 */}
        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          <nav style={{ width: 210, flexShrink: 0, borderRight: `1px solid ${T.border || "#333"}`, overflowY: "auto", padding: 10, background: T.sur2 || "transparent" }}>
            {pages === null && <div style={{ color: T.muted, fontSize: 12, padding: 8 }}>불러오는 중…</div>}
            {pages && pages.length === 0 && <div style={{ color: T.muted, fontSize: 12, padding: 8, lineHeight: 1.6 }}>{err}</div>}
            {(pages || []).map(p => (
              <button key={p.file} onClick={() => load(p.file)} style={{
                display: "block", width: "100%", textAlign: "left", padding: "8px 10px", marginBottom: 2,
                borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13,
                background: cur === p.file ? `${accent}22` : "transparent",
                color: cur === p.file ? accent : (T.sub || "#aab"),
                fontWeight: cur === p.file ? 700 : 500,
              }}>{p.title}</button>
            ))}
          </nav>
          <div ref={contentRef} onClick={onContentClick} style={{ flex: 1, overflowY: "auto", padding: "20px 28px" }}>
            {pages && pages.length === 0
              ? <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.7 }}>{err}</div>
              : <div className="wiki-content" dangerouslySetInnerHTML={{ __html: html }}/>}
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { WikiView });
