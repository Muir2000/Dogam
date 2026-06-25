// 모달 컴포넌트들 — Overlay, MH, MB, MF + 기능별 모달

const { useState: _useStateM, useEffect: _useEffM, useMemo: _useMemoM, useRef: _useRefM } = React;

// ============ 모달 셸 ============
const Overlay = ({ children, onClose, wide, sheet }) => {
  const theme = window.__theme || T;
  _useEffM(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,.78)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        zIndex: 100,
        display: "flex",
        alignItems: sheet ? "flex-end" : "center",
        justifyContent: "center",
        padding: sheet ? 0 : 16,
        animation: "fadeIn .18s ease-out",
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          background: theme.sur,
          border: `1px solid ${theme.border}`,
          borderRadius: sheet ? `${R.lg}px ${R.lg}px 0 0` : R.lg,
          width: "100%",
          maxWidth: wide ? 720 : 540,
          maxHeight: sheet ? "92vh" : "90vh",
          display: "flex", flexDirection: "column",
          overflow: "hidden",
          boxShadow: SHADOW.pop,
          animation: sheet ? "slideUp .22s cubic-bezier(.22,.61,.36,1)" : "popIn .22s cubic-bezier(.22,.61,.36,1)",
        }}
      >
        {children}
      </div>
    </div>
  );
};

// 모달 헤더
const MH = ({ title, subtitle, accent, onClose, onBack, right }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "16px 18px",
      borderBottom: `1px solid ${theme.border}`,
      background: accent ? `linear-gradient(180deg, ${accent}11, transparent)` : "transparent",
    }}>
      {onBack && (
        <button onClick={onBack} style={{
          background: "transparent", border: "none", color: theme.sub,
          cursor: "pointer", fontSize: 22, padding: 0, lineHeight: 1, width: 24,
        }}>‹</button>
      )}
      {accent && <div style={{ width: 4, height: 18, background: accent, borderRadius: 2 }}/>}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: theme.text, letterSpacing: -0.2 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>{subtitle}</div>}
      </div>
      {right}
      {onClose && (
        <button onClick={onClose} style={{
          width: 28, height: 28,
          background: "transparent", border: "none", color: theme.sub,
          cursor: "pointer", fontSize: 16, padding: 0,
          display: "inline-flex", alignItems: "center", justifyContent: "center",
        }}>✕</button>
      )}
    </div>
  );
};

const MB = ({ children, noPad }) => (
  <div style={{
    flex: 1, overflow: "auto",
    padding: noPad ? 0 : 18,
    display: "flex", flexDirection: "column", gap: 14,
  }}>{children}</div>
);

const MF = ({ children }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "flex", gap: 8, padding: "12px 18px",
      borderTop: `1px solid ${theme.border}`,
      background: theme.sur,
    }}>{children}</div>
  );
};

// ============ 색상 도트 선택기 ============
const ColorDot = ({ color, selected, onClick, size = 28 }) => (
  <button onClick={onClick} style={{
    width: size, height: size, borderRadius: "50%",
    background: color, border: "none", cursor: "pointer",
    padding: 0, position: "relative",
    outline: selected ? `2px solid ${color}` : "none",
    outlineOffset: 3,
    transition: "transform .1s",
  }}
  onMouseDown={e => e.currentTarget.style.transform = "scale(.92)"}
  onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
  onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
  >
    {selected && <span style={{
      position: "absolute", inset: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 14, color: "#0a0a14", fontWeight: 900,
    }}>✓</span>}
  </button>
);

// ============ 레어도 태그 인풋 ============
const RarityInput = ({ value = [], onChange, suggestions = [] }) => {
  const theme = window.__theme || T;
  const [draft, setDraft] = _useStateM("");
  const add = () => {
    const t = draft.trim();
    if (!t || value.includes(t)) return;
    onChange([...value, t]);
    setDraft("");
  };
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        {value.map(r => (
          <span key={r} style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            padding: "4px 8px", borderRadius: 6,
            background: `${rarityColor(r)}22`,
            border: `1px solid ${rarityColor(r)}44`,
            color: rarityColor(r),
            fontSize: 11, fontWeight: 700,
          }}>
            {r}
            <button onClick={() => onChange(value.filter(x => x !== r))} style={{
              background: "none", border: "none", color: "inherit",
              cursor: "pointer", padding: 0, fontSize: 11, opacity: 0.6,
            }}>✕</button>
          </span>
        ))}
        {value.length === 0 && <span style={{ fontSize: 11, color: theme.muted }}>레어도가 없습니다</span>}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="예: N, R, SR, UR, SE 등"
          style={makeINP(theme)}
          onFocus={e => e.target.style.borderColor = theme.accent}
          onBlur={e => e.target.style.borderColor = theme.border}
        />
        <BtnGhost label="추가" size="sm" onClick={add}/>
      </div>
      {suggestions.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
          {suggestions.filter(s => !value.includes(s)).slice(0, 6).map(s => (
            <button key={s} onClick={() => onChange([...value, s])} style={{
              padding: "3px 8px", borderRadius: 5,
              background: "transparent",
              border: `1px dashed ${theme.border}`,
              color: theme.sub, fontSize: 10, fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}>+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ IP 추가/수정 모달 ============
const IpModal = ({ ip, onSave, onClose, onDelete }) => {
  const [name, setName] = _useStateM(ip?.name || "");
  const [color, setColor] = _useStateM(ip?.color || IP_COLORS[0]);
  // 초기 진입 시 모든 레어도에 _uid 부여 — 이름이 바뀌어도 동일 항목으로 추적
  const initialRarities = _useMemoM(() => (ip?.rarities || []).map(r => (
    typeof r === "string"
      ? { _uid: genRarityUid(), name: r, color: null, icon: null, weight: 1, frame: "none", effect: "none" }
      : { color: null, icon: null, weight: 1, frame: "none", effect: "none", ...r, _uid: r._uid || genRarityUid() }
  )), [ip]);
  const originalRef = _useRefM(initialRarities);
  const [rarities, setRarities] = _useStateM(initialRarities);
  const [memo, setMemo] = _useStateM(ip?.memo || "");
  const [thumbnail, setThumbnail] = _useStateM(ip?.thumbnail || null);
  const [banner, setBanner] = _useStateM(ip?.banner || null);
  const [bannerPosition, setBannerPosition] = _useStateM(ip?.bannerPosition || "center");

  const save = () => {
    if (!name.trim()) return;
    // _uid 기준으로 이름 변경(rename)과 삭제(delete) 진단
    const renames = {}; // oldName -> newName
    const deletes = [];
    const orig = originalRef.current || [];
    orig.forEach(o => {
      const match = rarities.find(n => n._uid === o._uid);
      if (!match) {
        if (o.name) deletes.push(o.name);
      } else if (match.name !== o.name) {
        renames[o.name] = match.name;
      }
    });
    onSave(
      { ...ip, name: name.trim(), color, rarities, memo, thumbnail, banner, bannerPosition },
      { renames, deletes }
    );
  };

  return (
    <Overlay onClose={onClose}>
      <MH
        title={ip ? "IP 수정" : "새 IP 추가"}
        subtitle={ip ? null : "수집할 작품/IP를 정의합니다"}
        accent={color}
        onClose={onClose}
      />
      <MB>
        <Fld label="썸네일" hint="IP 카드 상단 커버 이미지">
          <ImageInput value={thumbnail} onChange={setThumbnail} accent={color} height={140}/>
          <ImgSizeGuide size="600 × 200 px" ratio="3:1 가로형" maxKB={100}/>
        </Fld>
        <Fld label="배너 이미지" hint="IP 상세 헤더 배경 · 하단이 자연스럽게 페이드됨">
          <ImageInput value={banner} onChange={setBanner} accent={color} height={120}/>
          <ImgSizeGuide size="1200 × 400 px" ratio="3:1 가로형" maxKB={200} note="핵심 피사체는 상단에"/>
        </Fld>
        {banner && (
          <Fld label="배너 위치">
            <BannerPositionPicker value={bannerPosition} onChange={setBannerPosition}/>
          </Fld>
        )}
        <Fld label="IP / 작품명" required>
          <Input value={name} onChange={setName} placeholder="예: 유희왕, aespa, 원피스"/>
        </Fld>
        <Fld label="테마 색상" hint="목록에서 시각적 구분에 사용">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {IP_COLORS.map(c => (
              <ColorDot key={c} color={c} selected={color === c} onClick={() => setColor(c)}/>
            ))}
          </div>
        </Fld>
        <Fld label="레어도 풀" hint="이 IP에서 등장하는 모든 레어도 · 드래그로 순서 변경, 펼쳐서 색·아이콘·가중치·효과 설정">
          <RarityEditor value={rarities} onChange={setRarities} ipColor={color}/>
        </Fld>
        <Fld label="메모">
          <Textarea value={memo} onChange={setMemo} placeholder="이 IP에 대한 메모"/>
        </Fld>
      </MB>
      <MF>
        {ip && onDelete && <BtnGhost label="삭제" danger size="md" onClick={onDelete}/>}
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label="저장" onClick={save} color={color}/>
      </MF>
    </Overlay>
  );
};

// ============ 시리즈 추가/수정 모달 ============
// onSave 시그니처: (seriesPayload, ipPatch?) — ipPatch가 있으면 IP의 rarities를 업데이트
const SeriesModal = ({ series, ip, onSave, onClose, onDelete }) => {
  const theme = window.__theme || T;
  const [name, setName] = _useStateM(series?.name || "");
  const [date, setDate] = _useStateM(series?.releaseDate || "");
  const [thumbnail, setThumbnail] = _useStateM(series?.thumbnail || null);
  const [banner, setBanner] = _useStateM(series?.banner || null);
  const [bannerPosition, setBannerPosition] = _useStateM(series?.bannerPosition || "center");
  const [pat, setPat] = _useStateM(series?.numberPattern || { prefix: "", digits: 3, suffix: "" });
  // 새 시리즈 → IP 풀 전체 체크된 상태로 시작 (마찰 최소화)
  const [selected, setSelected] = _useStateM(
    series?.rarities ? [...series.rarities] : [...getRarityNames(ip)]
  );
  const [pendingNew, setPendingNew] = _useStateM([]);

  const toggleRarity = (r) => {
    setSelected(s => s.includes(r) ? s.filter(x => x !== r) : [...s, r]);
  };
  const addNewRarity = (r) => {
    setPendingNew(p => [...p, r]);
    setSelected(s => [...s, r]);
  };

  const sample = genNum(pat, 1);

  const save = () => {
    if (!name.trim()) return;
    const seriesPayload = {
      ...series, name: name.trim(),
      releaseDate: date,
      thumbnail,
      banner,
      bannerPosition,
      numberPattern: pat,
      rarities: selected,
    };
    // pendingNew 명칭들을 IP 풀에 객체 형태로 추가
    const ipPatch = pendingNew.length > 0
      ? {
          ...ip,
          rarities: [
            ...(ip.rarities || []),
            ...pendingNew.map(n => ({
              _uid: genRarityUid(),
              name: n, color: null, icon: null,
              weight: 1, frame: "none", effect: "none",
            })),
          ],
        }
      : null;
    onSave(seriesPayload, ipPatch);
  };

  return (
    <Overlay onClose={onClose}>
      <MH
        title={series ? "시리즈 수정" : "새 시리즈 추가"}
        subtitle={ip?.name}
        accent={ip?.color}
        onClose={onClose}
      />
      <MB>
        <Fld label="썸네일" hint="목록 행 왼쪽 · 상세 헤더 좌측 72×72 박스">
          <ImageInput value={thumbnail} onChange={setThumbnail} accent={ip?.color} height={160}/>
          <ImgSizeGuide size="300 × 300 px" ratio="1:1 정방형" maxKB={100}/>
        </Fld>
        <Fld label="배너 이미지" hint="시리즈 상세 헤더 배경 · 하단이 자연스럽게 페이드됨">
          <ImageInput value={banner} onChange={setBanner} accent={ip?.color} height={120}/>
          <ImgSizeGuide size="1200 × 400 px" ratio="3:1 가로형" maxKB={200} note="핵심 피사체는 상단에"/>
        </Fld>
        {banner && (
          <Fld label="배너 위치">
            <BannerPositionPicker value={bannerPosition} onChange={setBannerPosition}/>
          </Fld>
        )}
        <Fld label="시리즈명" required>
          <Input value={name} onChange={setName} placeholder="예: 레전더리 듀얼리스트"/>
        </Fld>
        <Fld label="발매일">
          <Input value={date} onChange={setDate} placeholder="YYYY-MM-DD" type="date"/>
        </Fld>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: theme.sub, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 8 }}>
            번호 패턴
          </div>
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 80px 1fr",
            gap: 8,
          }}>
            <div>
              <div style={{ fontSize: 10, color: theme.muted, marginBottom: 4 }}>접두사</div>
              <Input value={pat.prefix} onChange={v => setPat({...pat, prefix: v})} placeholder="LEDE-JP"/>
            </div>
            <div>
              <div style={{ fontSize: 10, color: theme.muted, marginBottom: 4 }}>자릿수</div>
              <Input value={pat.digits} onChange={v => setPat({...pat, digits: parseInt(v) || 0})} type="number"/>
            </div>
            <div>
              <div style={{ fontSize: 10, color: theme.muted, marginBottom: 4 }}>접미사</div>
              <Input value={pat.suffix} onChange={v => setPat({...pat, suffix: v})} placeholder="(없음)"/>
            </div>
          </div>
          <div style={{
            marginTop: 8, padding: "8px 12px",
            background: theme.sur2, borderRadius: 6,
            fontSize: 11, color: theme.sub,
            fontFamily: "ui-monospace, monospace",
          }}>
            미리보기 → <span style={{ color: ip?.color || theme.accent, fontWeight: 700 }}>{sample || "(번호 없음)"}</span>
          </div>
        </div>
        <Fld
          label="이 시리즈의 레어도"
          hint="IP 풀에서 사용할 것만 체크"
        >
          <RarityChipPicker
            ip={ip}
            poolRarities={getRarityNames(ip)}
            pendingNew={pendingNew}
            selected={selected}
            onToggle={toggleRarity}
            onAddNew={addNewRarity}
            helpText={pendingNew.length > 0
              ? `저장 시 새 레어도 ${pendingNew.length}개가 「${ip?.name}」 IP 풀에도 추가돼요`
              : null}
          />
        </Fld>
      </MB>
      <MF>
        {series && onDelete && <BtnGhost label="삭제" danger onClick={onDelete}/>}
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label="저장" onClick={save} color={ip?.color}/>
      </MF>
    </Overlay>
  );
};

// ============ 이미지 크롭 모달 ============
const CropModal = ({ src, onConfirm, onClose, initialRect = null }) => {
  const theme = window.__theme || T;
  const containerRef = _useRefM(null);
  const imgRef = _useRefM(null);
  const dragRef = _useRefM(null); // stale-closure 방지용 ref

  const [nat, setNat] = _useStateM({ w: 0, h: 0 });
  const [disp, setDisp] = _useStateM({ w: 0, h: 0 });
  const [box, setBox] = _useStateM(null);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const onImgLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const nw = img.naturalWidth, nh = img.naturalHeight;
    setNat({ w: nw, h: nh });
    const c = containerRef.current;
    if (!c) return;
    const maxW = Math.max(c.clientWidth, 200);
    const maxH = Math.min(Math.round(window.innerHeight * 0.48), 440);
    const ratio = Math.min(maxW / nw, maxH / nh, 1);
    const dw = Math.round(nw * ratio);
    const dh = Math.round(nh * ratio);
    setDisp({ w: dw, h: dh });
    // 저장된 크롭 사각형(자연좌표)이 있으면 표시좌표로 복원, 없으면 중앙 80%
    if (initialRect && initialRect.w > 0 && initialRect.h > 0) {
      const bx = clamp(Math.round(initialRect.x * ratio), 0, dw);
      const by = clamp(Math.round(initialRect.y * ratio), 0, dh);
      const bw = clamp(Math.round(initialRect.w * ratio), 30, dw - bx);
      const bh = clamp(Math.round(initialRect.h * ratio), 30, dh - by);
      setBox({ x: bx, y: by, w: bw, h: bh });
    } else {
      const bw = Math.round(dw * 0.8);
      const bh = Math.round(dh * 0.8);
      setBox({ x: Math.round((dw - bw) / 2), y: Math.round((dh - bh) / 2), w: bw, h: bh });
    }
  };

  // 마우스 이동/업 리스너 — 마운트 시 한 번만 등록, dragRef로 상태 공유
  _useEffM(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startMx;
      const dy = e.clientY - d.startMy;
      setBox(prev => {
        if (!prev) return prev;
        const sb = d.startBox;
        if (d.type === "move") {
          return { x: clamp(sb.x + dx, 0, d.dw - sb.w), y: clamp(sb.y + dy, 0, d.dh - sb.h), w: sb.w, h: sb.h };
        }
        const [hx, hy] = d.handle;
        let { x, y, w, h } = sb;
        const MIN = 30;
        if (hx === -1) { const nx = clamp(sb.x + dx, 0, sb.x + sb.w - MIN); x = nx; w = sb.x + sb.w - nx; }
        else if (hx === 1) { w = clamp(sb.w + dx, MIN, d.dw - sb.x); }
        if (hy === -1) { const ny = clamp(sb.y + dy, 0, sb.y + sb.h - MIN); y = ny; h = sb.y + sb.h - ny; }
        else if (hy === 1) { h = clamp(sb.h + dy, MIN, d.dh - sb.y); }
        return { x, y, w, h };
      });
    };
    const onUp = () => { dragRef.current = null; };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => { document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
  }, []);

  const startDrag = (e, type, handle = null) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { type, handle, startBox: { ...box }, startMx: e.clientX, startMy: e.clientY, dw: disp.w, dh: disp.h };
  };

  const confirm = () => {
    if (!box || !imgRef.current || !nat.w || !disp.w) return;
    const sx = nat.w / disp.w, sy = nat.h / disp.h;
    const rx = Math.round(box.x * sx), ry = Math.round(box.y * sy);
    const cw = Math.round(box.w * sx), ch = Math.round(box.h * sy);
    const canvas = document.createElement("canvas");
    canvas.width = cw; canvas.height = ch;
    canvas.getContext("2d").drawImage(imgRef.current, rx, ry, cw, ch, 0, 0, cw, ch);
    // 크롭본 + 크롭 사각형(자연좌표) 함께 반환 — 원본 재크롭 시 박스 복원용
    onConfirm(canvas.toDataURL("image/webp", 0.88), { x: rx, y: ry, w: cw, h: ch });
    onClose();
  };

  const HANDLES = [
    [-1,-1,"nw-resize"],[0,-1,"n-resize"],[1,-1,"ne-resize"],
    [-1, 0,"w-resize"],                   [1, 0,"e-resize"],
    [-1, 1,"sw-resize"],[0, 1,"s-resize"],[1, 1,"se-resize"],
  ];

  const hStyle = (hx, hy, cursor) => {
    const HS = 10, half = HS / 2;
    const s = { position:"absolute", width:HS, height:HS, background:"white", border:"1.5px solid rgba(0,0,0,.55)", borderRadius:2, cursor, boxSizing:"border-box", zIndex:2 };
    if (hx === -1) s.left = -half; else if (hx === 0) { s.left = "50%"; s.marginLeft = -half; } else s.right = -half;
    if (hy === -1) s.top  = -half; else if (hy === 0) { s.top  = "50%"; s.marginTop  = -half; } else s.bottom = -half;
    return s;
  };

  return (
    <Overlay onClose={onClose}>
      <MH title="이미지 크롭" subtitle="드래그로 영역 이동 · 모서리·변 핸들로 크기 조정" onClose={onClose}/>
      <MB>
        <div
          ref={containerRef}
          style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            background: "#000", borderRadius: 10, overflow: "hidden", userSelect: "none", minHeight: 160,
          }}
        >
          <div style={{ position: "relative", lineHeight: 0, flexShrink: 0 }}>
            <img
              ref={imgRef}
              src={src}
              onLoad={onImgLoad}
              draggable={false}
              alt=""
              style={{ display: "block", width: disp.w || "auto", height: disp.h || "auto", maxWidth: "100%" }}
            />
            {box && disp.w > 0 && (
              <>
                {/* 크롭 외부 어둡게 — 4분할 */}
                {[
                  { left:0,           top:0,            width:"100%",              height:box.y                   },
                  { left:0,           top:box.y+box.h,  width:"100%",              height:disp.h-box.y-box.h      },
                  { left:0,           top:box.y,        width:box.x,               height:box.h                   },
                  { left:box.x+box.w, top:box.y,        width:disp.w-box.x-box.w,  height:box.h                   },
                ].map((s, i) => (
                  <div key={i} style={{ position:"absolute", background:"rgba(0,0,0,.58)", pointerEvents:"none", ...s }}/>
                ))}
                {/* 크롭 박스 */}
                <div
                  style={{
                    position:"absolute", left:box.x, top:box.y, width:box.w, height:box.h,
                    border:"2px solid rgba(255,255,255,.9)", boxSizing:"border-box", cursor:"move",
                  }}
                  onMouseDown={(e) => startDrag(e, "move")}
                >
                  {/* 3분할 가이드 */}
                  <div style={{
                    position:"absolute", inset:0, pointerEvents:"none",
                    backgroundImage:"linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px)",
                    backgroundSize:"33.33% 33.33%",
                  }}/>
                  {HANDLES.map(([hx, hy, cursor]) => (
                    <div key={`${hx}${hy}`} style={hStyle(hx, hy, cursor)} onMouseDown={(e) => startDrag(e, "handle", [hx, hy])}/>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        {box && nat.w > 0 && disp.w > 0 && (
          <div style={{ textAlign:"center", fontSize:11, color:theme.muted }}>
            크롭 결과&nbsp;
            <span style={{ color:theme.sub, fontWeight:700, fontFamily:"ui-monospace,monospace" }}>
              {Math.round(box.w * nat.w / disp.w)} × {Math.round(box.h * nat.h / disp.h)} px
            </span>
          </div>
        )}
      </MB>
      <MF>
        <BtnGhost label="취소" onClick={onClose}/>
        <div style={{ flex:1 }}/>
        <BtnGhost label="원본 그대로" size="sm" onClick={() => { onConfirm(src, null); onClose(); }}/>
        <BtnPrimary label="크롭 적용" onClick={confirm}/>
      </MF>
    </Overlay>
  );
};

// ============ 이미지 라이트박스 ============
const LightboxModal = ({ item, ip, onClose }) => {
  const ref = _useRefM(null);
  const imgRef = _useRefM(null);
  _useEffM(() => { ref.current?.focus(); }, []);

  const meta = getRarityMeta(ip, item.rarity);
  const rc = meta?.color || rarityColor(item.rarity);
  const effects = item.owned ? getRarityEffects(meta) : [];
  const frameStyle = item.owned ? getFrameStyle(rc, meta?.frame) : null;
  const floating = effects.includes("float");
  const _EFX = window.EffectOverlays;

  // 카드·상세와 동일하게 customCSS 적용(리치=스코프 클래스, 플랫=오버레이) — 보유 아이템만.
  const customCSS = item.owned ? meta?.customCSS : null;
  const rich = !!customCSS && typeof window.isRichCSS === "function" && window.isRichCSS(customCSS);
  const richClass = rich && typeof window.rarityCSSClass === "function" ? window.rarityCSSClass(customCSS, rc) : null;
  _useEffM(() => {
    if (rich && typeof window.ensureRarityCSS === "function") window.ensureRarityCSS(customCSS, rc);
  }, [rich, customCSS, rc]);

  // 확대된 이미지 높이를 측정해 효과 px를 비례 스케일(작은 카드 기준 150px=1배).
  const [fxScale, setFxScale] = _useStateM(1);
  _useEffM(() => {
    const im = imgRef.current;
    if (!im) return;
    const measure = () => setFxScale(Math.max(1, (im.clientHeight || 150) / 150));
    if (im.complete) measure();
    im.addEventListener("load", measure);
    window.addEventListener("resize", measure);
    return () => { im.removeEventListener("load", measure); window.removeEventListener("resize", measure); };
  }, [item.image]);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
      style={{
        position:"fixed", inset:0,
        background:"rgba(0,0,0,.93)",
        zIndex:200,
        display:"flex", alignItems:"center", justifyContent:"center",
        padding:20,
        animation:"fadeIn .15s ease-out",
        outline:"none",
      }}
    >
      {/* 이미지 + 레어도 효과 컨테이너 — 클릭하면 닫힘 */}
      <div
        onClick={onClose}
        className={richClass || undefined}
        style={{
          position:"relative",
          maxWidth:"min(90vw, 640px)",
          maxHeight:"calc(100vh - 100px)",
          lineHeight:0,
          borderRadius:R.md,
          overflow:"hidden",
          boxShadow:SHADOW.pop,
          animation: floating ? "dogam-float 3.2s ease-in-out infinite" : "none",
          flexShrink:0,
          cursor:"pointer",
        }}
      >
        <img
          ref={imgRef}
          src={item.image} alt={item.name || ""}
          style={{
            display:"block",
            maxWidth:"min(90vw, 640px)",
            maxHeight:"calc(100vh - 100px)",
            objectFit:"contain",
          }}
        />
        {/* 레어도 시각 효과 (customCSS 포함, 효과 px는 확대 비율로 스케일) */}
        {_EFX && (effects.length > 0 || (!!customCSS && !rich)) && React.createElement(_EFX, { effects, color: rc, customCSS: rich ? null : customCSS, scale: fxScale })}
        {/* 레어도 프레임 */}
        {frameStyle && (
          <div style={{ position:"absolute", inset:0, pointerEvents:"none", ...frameStyle, borderRadius:0 }}/>
        )}
      </div>

      <button
        onClick={onClose}
        style={{
          position:"absolute", top:16, right:16,
          width:38, height:38, borderRadius:"50%",
          background:"rgba(255,255,255,.1)", border:"1px solid rgba(255,255,255,.18)",
          color:"rgba(255,255,255,.8)", fontSize:18, cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          transition:"background .15s",
        }}
        onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,.22)"}
        onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,.1)"}
      >✕</button>
      <div style={{
        position:"absolute", bottom:16,
        fontSize:11, color:"rgba(255,255,255,.3)",
        fontWeight:600, letterSpacing:0.5, pointerEvents:"none",
      }}>바깥 클릭 또는 ESC로 닫기</div>
    </div>
  );
};

// ============ 아이템 상세 모달 ============
const ItemDetailModal = ({ item, ip, series, onClose, onEdit, onToggleOwned, onDelete, onAddToAlbum }) => {
  const theme = window.__theme || T;
  const [showLightbox, setShowLightbox] = _useStateM(false);
  if (!item) return null;
  const num = series ? genNum(series.numberPattern, item.sequence) : (item.sequence || "");

  return (
    <Overlay onClose={onClose}>
      <MH title={item.name || num || "–"} subtitle={[ip?.name, series?.name].filter(Boolean).join(" · ")} accent={ip?.color} onClose={onClose}/>
      <MB noPad>
        {/* 큰 이미지 영역 */}
        <div
          onClick={() => { if (item.image) setShowLightbox(true); }}
          style={{
            width: "100%", height: 280,
            background: theme.sur2,
            position: "relative",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: item.image ? "pointer" : "default",
          }}
        >
          <ItemPlaceholder item={item} ip={ip} owned={item.owned} h={280} fit="contain"/>
          {!item.owned && (
            <div style={{
              position: "absolute", inset: 0,
              background: "rgba(0,0,0,.55)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexDirection: "column", gap: 6,
            }}>
              <div style={{
                padding: "6px 14px",
                border: `1px dashed ${theme.sub}`, borderRadius: 999,
                fontSize: 11, color: theme.sub, fontWeight: 700, letterSpacing: 1,
              }}>UNCOLLECTED</div>
            </div>
          )}
          <div style={{
            position: "absolute", top: 12, left: 12,
            display: "flex", gap: 6,
          }}>
            {item.rarity && <RarityBadge ip={ip} name={item.rarity} solid/>}
          </div>
          <div style={{
            position: "absolute", bottom: 12, left: 16, right: 16,
            display: "flex", justifyContent: "space-between", alignItems: "flex-end",
          }}>
            {num && <div style={{
              fontFamily: "ui-monospace, monospace",
              fontSize: 11, color: ip?.color || theme.accent,
              background: "rgba(0,0,0,.55)",
              padding: "3px 8px", borderRadius: 5,
              fontWeight: 700,
            }}>{num}</div>}
            {(item.tags || []).length > 0 && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {(item.tags || []).map(t => (
                  <div key={t} style={{
                    fontSize: 11, color: theme.sub,
                    background: "rgba(0,0,0,.55)",
                    padding: "3px 8px", borderRadius: 5,
                  }}>{t}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* 보유 토글 */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "12px 14px",
            background: item.owned ? `${ip?.color || theme.accent}11` : theme.sur2,
            border: `1px solid ${item.owned ? (ip?.color || theme.accent) + "55" : theme.border}`,
            borderRadius: 10,
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>
                {item.owned ? "보유 중" : "미보유"}
              </div>
              <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>
                {item.owned ? `수량 ${item.quantity} · ${item.condition}` : "체크하면 도감에 추가됩니다"}
              </div>
            </div>
            <Toggle value={item.owned} onChange={() => onToggleOwned?.(item)} color={ip?.color}/>
          </div>

          {/* 디테일 그리드 */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr",
            gap: 10, fontSize: 12,
          }}>
            {item.type && <Detail label="종류" value={`${CI[item.type] || ""} ${item.type}`}/>}
            {!!item.price && <Detail label="가격" value={
              (window.__currency === "원")
                ? `${item.price}원`
                : `${window.__currency ?? "원"}${item.price}`
            }/>}
            {item.manufacturer && <Detail label="제조사" value={item.manufacturer}/>}
            {item.goodsType && <Detail label="굿즈 종류" value={item.goodsType}/>}
            {item.owned && item.acquiredDate && <Detail label="획득일" value={item.acquiredDate}/>}
            {item.owned && item.condition && <Detail label="상태" value={item.condition}/>}
            {item.source && <Detail label="출처" value={item.source}/>}
          </div>

          {item.memo && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: theme.sub, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>메모</div>
              <div style={{ fontSize: 13, color: theme.text, lineHeight: 1.6 }}>{item.memo}</div>
            </div>
          )}
        </div>
      </MB>
      <MF>
        {onDelete && <BtnGhost label="삭제" danger onClick={onDelete}/>}
        {onAddToAlbum && <BtnGhost label="앨범에 담기" icon="📚" onClick={onAddToAlbum}/>}
        <div style={{ flex: 1 }}/>
        <BtnGhost label="닫기" onClick={onClose}/>
        {onEdit && <BtnPrimary label="수정" onClick={onEdit} color={ip?.color}/>}
      </MF>
      {showLightbox && item.image && (
        <LightboxModal item={item} ip={ip} onClose={() => setShowLightbox(false)}/>
      )}
    </Overlay>
  );
};

const TagInput = ({ value = [], onChange, suggestions = [], placeholder = "태그 추가…" }) => {
  const theme = window.__theme || T;
  const [input, setInput] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const inputRef = React.useRef(null);

  const addTag = (raw) => {
    const t = raw.trim();
    if (!t || value.includes(t)) { setInput(""); return; }
    onChange([...value, t]);
    setInput("");
  };

  const removeTag = (t) => onChange(value.filter(x => x !== t));

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && !input && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  const sugg = suggestions.filter(s => !value.includes(s) &&
    (!input || s.toLowerCase().includes(input.toLowerCase())));

  return (
    <div>
      <div
        onClick={() => inputRef.current?.focus()}
        style={{
          display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5,
          minHeight: 36, padding: "5px 8px",
          border: `.5px solid ${focused ? theme.borderHi : theme.border}`,
          borderRadius: 8, background: theme.sur2, cursor: "text",
          transition: "border-color .15s",
        }}
      >
        {value.map(t => (
          <span key={t} style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            padding: "2px 8px", borderRadius: 999,
            background: theme.sur3, border: `1px solid ${theme.borderHi}`,
            fontSize: 11, fontWeight: 600, color: theme.text,
          }}>
            {t}
            <button
              onMouseDown={(e) => { e.preventDefault(); removeTag(t); }}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: theme.muted, fontSize: 13, padding: 0, lineHeight: 1,
                display: "flex", alignItems: "center",
              }}
            >×</button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); if (input.trim()) addTag(input); }}
          placeholder={value.length === 0 ? placeholder : ""}
          style={{
            flex: 1, minWidth: 80, border: "none", background: "transparent",
            outline: "none", fontFamily: "inherit", fontSize: 12, color: theme.text,
          }}
        />
      </div>
      {focused && sugg.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
          {sugg.slice(0, 10).map(s => (
            <button
              key={s}
              onMouseDown={(e) => { e.preventDefault(); addTag(s); }}
              style={{
                padding: "2px 9px", borderRadius: 999,
                background: "transparent", border: `1px solid ${theme.border}`,
                fontSize: 11, color: theme.sub, cursor: "pointer", fontFamily: "inherit",
              }}
            >{s}</button>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ 이미지 사이즈 가이드 칩 ============
const ImgSizeGuide = ({ size, ratio, maxKB, note }) => {
  const theme = window.__theme || T;
  const chip = (text, mono) => (
    <span style={{
      padding: "2px 8px", borderRadius: 5,
      background: theme.sur3, border: `1px solid ${theme.border}`,
      fontSize: 10, fontWeight: mono ? 700 : 600,
      color: theme.sub,
      fontFamily: mono ? "ui-monospace, SFMono-Regular, monospace" : "inherit",
      whiteSpace: "nowrap",
    }}>{text}</span>
  );
  return (
    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
      <span style={{ fontSize: 9, color: theme.muted, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", marginRight: 2 }}>권장</span>
      {chip(size, true)}
      {chip(ratio)}
      {chip(`${maxKB}KB 이하`)}
      {note && chip(note)}
    </div>
  );
};

const BannerPositionPicker = ({ value, onChange }) => {
  const theme = window.__theme || T;
  const opts = [["left","◁ 왼쪽"],["center","◈ 중앙"],["right","▷ 오른쪽"]];
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {opts.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} style={{
          flex: 1, padding: "6px 8px", borderRadius: 7,
          background: value === v ? `${theme.accent}22` : theme.sur2,
          border: `1px solid ${value === v ? theme.accent : theme.border}`,
          color: value === v ? theme.accent : theme.sub,
          fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
          transition: "all .15s",
        }}>{label}</button>
      ))}
    </div>
  );
};

const Detail = ({ label, value }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      background: theme.sur2,
      padding: "8px 12px",
      borderRadius: 8,
    }}>
      <div style={{ fontSize: 10, color: theme.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: theme.text }}>{value}</div>
    </div>
  );
};

// ============ 아이템 추가/수정 모달 ============
const ItemEditModal = ({ item, ip, series, allItems, sets, onSave, onClose, onDelete }) => {
  const theme = window.__theme || T;
  const [form, setForm] = _useStateM(() => item || {
    ipId: ip?.id, seriesId: series?.id || null,
    type: "카드", name: "", tags: [], rarity: ip?.defaultRarities?.[0] || "",
    sequence: "", price: "", manufacturer: "", goodsType: "",
    owned: false, quantity: 1, acquiredDate: "", condition: "미개봉",
    source: "", memo: "", image: null,
  });

  const allRar = useMemo(() => {
    // 1순위: 시리즈가 선택한 레어도 (없으면 IP 풀 사용)
    const base = series?.rarities || ip?.rarities || [];
    // 현재 값이 풀 밖이면 (예: 시리즈에서 제외된 레어도) 데이터 손실 방지 위해 옵션에 포함
    const current = form.rarity;
    if (current && !base.includes(current)) return [...base, current];
    return base;
  }, [ip, series, form.rarity]);

  // 자동완성용 풀 (같은 IP)
  const pool = (allItems || []).filter(i => i.ipId === ip?.id);
  const tagSugg = useMemo(() => [...new Set(pool.flatMap(i => i.tags || []).filter(Boolean))], [pool]);
  const sourceSugg = useMemo(() => [...new Set(pool.map(i => i.source).filter(Boolean))], [pool]);
  const goodsSugg = ["아크릴 스탠드", "키링", "마그넷", "스티커", "배지", "엽서", "포카"];
  const manufSugg = useMemo(() => [...new Set([...(pool.map(i => i.manufacturer)), "반다이", "후류", "굿스마일", "메가하우스"])].filter(Boolean), [pool]);

  // 세트 엔트리 자동완성 (이름 입력 → 사양 자동 채움)
  const setSugg = useMemo(
    () => (typeof window.setEntryIndex === "function" ? window.setEntryIndex(sets, ip?.name) : []),
    [sets, ip]
  );

  const [imgUploading, setImgUploading] = _useStateM(false);
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));
  // 이름 입력: 정확히 일치하는 세트 엔트리가 있으면 레어도·종류·번호 채움 + 캐릭터·코드(빈 칸만)
  const onNameInput = (v) => setForm(f => {
    const hit = setSugg.find(e => e.name === v);
    if (!hit) return { ...f, name: v };
    return {
      ...f, name: v,
      rarity: hit.rarity || f.rarity,
      type: hit.type || f.type,
      sequence: (hit.sequence != null && hit.sequence !== "") ? String(hit.sequence) : f.sequence,
      character: f.character || hit.character || "",
      source: f.source || hit.code || "",
    };
  });

  const previewNum = series ? genNum(series.numberPattern, form.sequence || "?") : (form.sequence || "");

  const save = () => {
    onSave({ ...form, name: form.name.trim() });
  };

  return (
    <Overlay onClose={onClose} wide>
      <MH
        title={item ? "아이템 수정" : "새 아이템 추가"}
        subtitle={[ip?.name, series?.name].filter(Boolean).join(" · ")}
        accent={ip?.color}
        onClose={onClose}
      />
      <MB>
        {/* 이미지 */}
        <Fld label="이미지" hint="없으면 캐릭터·레어도 기반 카드로 표시돼요">
          <ImageInput
            value={form.image}
            onChange={v => upd("image", v)}
            meta={{ imageOriginal: form.imageOriginal, cropRect: form.cropRect }}
            onMeta={m => setForm(f => ({ ...f, imageOriginal: m.imageOriginal, cropRect: m.cropRect }))}
            onUploadingChange={setImgUploading}
            accent={ip?.color}
            height={200}
          />
        </Fld>

        {/* 종류 선택 */}
        <Fld label="종류" required>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {Object.keys(CI).map(t => (
              <button key={t} onClick={() => upd("type", t)} style={{
                padding: "8px 12px", borderRadius: 8,
                background: form.type === t ? `${CC[t]}22` : theme.sur2,
                border: `1px solid ${form.type === t ? CC[t] : theme.border}`,
                color: form.type === t ? CC[t] : theme.sub,
                fontSize: 12, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit",
                display: "inline-flex", alignItems: "center", gap: 4,
              }}>
                <span>{CI[t]}</span>{t}
              </button>
            ))}
          </div>
        </Fld>

        <Fld label="이름" hint={setSugg.length ? "세트에서 자동완성" : undefined}>
          <Input value={form.name} onChange={onNameInput} placeholder="예: 다크 매지션" list="set-names-item"/>
          {setSugg.length > 0 && (
            <datalist id="set-names-item">
              {setSugg.map(e => <option key={e.name} value={e.name}/>)}
            </datalist>
          )}
        </Fld>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Fld label="레어도">
            <select value={form.rarity} onChange={e => upd("rarity", e.target.value)} style={makeINP(theme)}>
              <option value="">선택</option>
              {allRar.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </Fld>
          <Fld label="가격">
            <Input value={form.price} onChange={v => upd("price", v)} placeholder="예: 3,000원"/>
          </Fld>
        </div>

        <Fld label="태그" hint="Enter 또는 쉼표로 구분, IP 내 공통 태그 자동완성">
          <TagInput value={form.tags || []} onChange={v => upd("tags", v)} suggestions={tagSugg} placeholder="캐릭터, 한정, 콜라보 등…"/>
        </Fld>

        {series && (
          <Fld label="순번" hint={previewNum ? `→ ${previewNum}` : null}>
            <Input value={form.sequence} onChange={v => upd("sequence", v)} placeholder="1" type="number"/>
          </Fld>
        )}

        {/* 피규어 */}
        {form.type === "피규어" && (
          <Fld label="제조사">
            <AutoInput value={form.manufacturer} onChange={v => upd("manufacturer", v)} suggestions={manufSugg} placeholder="반다이, 후류 등"/>
          </Fld>
        )}
        {/* 굿즈 */}
        {form.type === "굿즈" && (
          <Fld label="굿즈 종류">
            <AutoInput value={form.goodsType} onChange={v => upd("goodsType", v)} suggestions={goodsSugg} placeholder="아크릴 스탠드, 키링 등"/>
          </Fld>
        )}
        {!series && (
          <Fld label="출처">
            <AutoInput value={form.source} onChange={v => upd("source", v)} suggestions={sourceSugg} placeholder="행사장, 온라인 등"/>
          </Fld>
        )}

        {/* 보유 현황 섹션 */}
        <div style={{
          padding: 14,
          background: theme.sur2,
          borderRadius: 10,
          display: "flex", flexDirection: "column", gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>보유 여부</div>
              <div style={{ fontSize: 11, color: theme.sub, marginTop: 2 }}>현재 내 컬렉션에 있나요?</div>
            </div>
            <Toggle value={form.owned} onChange={v => upd("owned", v)} color={ip?.color}/>
          </div>
          {form.owned && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <Fld label="수량">
                <Input value={form.quantity} onChange={v => upd("quantity", parseInt(v) || 1)} type="number"/>
              </Fld>
              <Fld label="획득일">
                <Input value={form.acquiredDate} onChange={v => upd("acquiredDate", v)} type="date"/>
              </Fld>
              <Fld label="상태">
                <select value={form.condition} onChange={e => upd("condition", e.target.value)} style={makeINP(theme)}>
                  <option>미개봉</option>
                  <option>개봉</option>
                  <option>손상</option>
                </select>
              </Fld>
            </div>
          )}
        </div>

        <Fld label="메모">
          <Textarea value={form.memo} onChange={v => upd("memo", v)} placeholder="자유 메모"/>
        </Fld>
      </MB>
      <MF>
        {item && onDelete && <BtnGhost label="삭제" danger onClick={onDelete}/>}
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary disabled={imgUploading} label={imgUploading ? "업로드 중…" : (item ? "저장" : "추가")} onClick={save} color={ip?.color}/>
      </MF>
    </Overlay>
  );
};

// ============ 앨범 모달 (생성/수정) ============
const AlbumModal = ({ album, onSave, onClose, onDelete }) => {
  const [name, setName] = _useStateM(album?.name || "");
  const [desc, setDesc] = _useStateM(album?.description || "");
  const [thumbnail, setThumbnail] = _useStateM(album?.thumbnail || null);
  const [banner, setBanner] = _useStateM(album?.banner || null);
  const [bannerPosition, setBannerPosition] = _useStateM(album?.bannerPosition || "center");
  const save = () => {
    if (!name.trim()) return;
    onSave({ ...album, name: name.trim(), description: desc, thumbnail, banner, bannerPosition });
  };
  return (
    <Overlay onClose={onClose}>
      <MH title={album ? "앨범 수정" : "새 앨범 만들기"} onClose={onClose}/>
      <MB>
        <Fld label="썸네일" hint="앨범 카드 커버 이미지 · 없으면 아이템 4개 미리보기">
          <ImageInput value={thumbnail} onChange={setThumbnail} height={140}/>
          <ImgSizeGuide size="800 × 300 px" ratio="8:3 가로형" maxKB={100}/>
        </Fld>
        <Fld label="배너 이미지" hint="앨범 상세 헤더 배경 · 하단이 자연스럽게 페이드됨">
          <ImageInput value={banner} onChange={setBanner} height={120}/>
          <ImgSizeGuide size="1200 × 400 px" ratio="3:1 가로형" maxKB={200} note="핵심 피사체는 상단에"/>
        </Fld>
        {banner && (
          <Fld label="배너 위치">
            <BannerPositionPicker value={bannerPosition} onChange={setBannerPosition}/>
          </Fld>
        )}
        <Fld label="앨범명" required>
          <Input value={name} onChange={setName} placeholder="예: 최애 BEST, 생일선물"/>
        </Fld>
        <Fld label="설명">
          <Textarea value={desc} onChange={setDesc} placeholder="이 앨범의 기준"/>
        </Fld>
      </MB>
      <MF>
        {album && onDelete && <BtnGhost label="삭제" danger onClick={onDelete}/>}
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label="저장" onClick={save}/>
      </MF>
    </Overlay>
  );
};

// ============ 앨범 피커 — 아이템 담기 ============
const AlbumPickerModal = ({ db, album, onAdd, onClose }) => {
  const theme = window.__theme || T;
  const [selectedIp, setSelectedIp] = _useStateM(null);
  const [selectedSeries, setSelectedSeries] = _useStateM(null);
  const [picks, setPicks] = _useStateM(new Set());

  const existing = useMemo(() => new Set(db.albumRefs.filter(r => r.albumId === album.id).map(r => r.itemId)), [db, album]);

  const togglePick = (id) => {
    if (existing.has(id)) return;
    setPicks(p => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const items = useMemo(() => {
    if (!selectedIp) return [];
    return db.items.filter(i => i.ipId === selectedIp && (selectedSeries ? i.seriesId === selectedSeries : true));
  }, [db, selectedIp, selectedSeries]);

  const seriesList = useMemo(() => db.series.filter(s => s.ipId === selectedIp), [db, selectedIp]);

  const confirm = () => {
    onAdd([...picks]);
    onClose();
  };

  return (
    <Overlay onClose={onClose} wide>
      <MH
        title="아이템 담기"
        subtitle={`「${album.name}」`}
        onClose={onClose}
        onBack={selectedIp ? () => { selectedSeries ? setSelectedSeries(null) : setSelectedIp(null); } : null}
        right={picks.size > 0 && (
          <span style={{
            fontSize: 11, fontWeight: 700,
            padding: "4px 10px",
            background: theme.accent, color: "#0a0a14",
            borderRadius: 999,
          }}>{picks.size}개 선택</span>
        )}
      />
      <MB>
        {!selectedIp ? (
          <div>
            <div style={{ fontSize: 12, color: theme.sub, marginBottom: 12 }}>IP를 먼저 선택하세요</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
              {db.ips.map(ip => {
                const cnt = db.items.filter(i => i.ipId === ip.id).length;
                return (
                  <button key={ip.id} onClick={() => setSelectedIp(ip.id)} style={{
                    padding: 14, borderRadius: 10,
                    background: `${ip.color}11`,
                    border: `1px solid ${ip.color}44`,
                    textAlign: "left", cursor: "pointer", fontFamily: "inherit",
                    display: "flex", flexDirection: "column", gap: 4,
                  }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: ip.color }}/>
                    <div style={{ fontSize: 14, fontWeight: 800, color: theme.text }}>{ip.name}</div>
                    <div style={{ fontSize: 11, color: theme.sub }}>{cnt}종</div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : !selectedSeries && seriesList.length > 0 ? (
          <div>
            <div style={{ fontSize: 12, color: theme.sub, marginBottom: 12 }}>시리즈 선택 (또는 전체)</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <button onClick={() => setSelectedSeries("__all__")} style={{
                padding: "12px 14px", borderRadius: 8,
                background: theme.sur2, border: `1px solid ${theme.border}`,
                color: theme.text, fontSize: 13, fontWeight: 600,
                cursor: "pointer", textAlign: "left", fontFamily: "inherit",
              }}>전체 보기</button>
              {seriesList.map(s => (
                <button key={s.id} onClick={() => setSelectedSeries(s.id)} style={{
                  padding: "12px 14px", borderRadius: 8,
                  background: theme.sur2, border: `1px solid ${theme.border}`,
                  color: theme.text, fontSize: 13, fontWeight: 600,
                  cursor: "pointer", textAlign: "left", fontFamily: "inherit",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                }}>
                  <span>{s.name}</span>
                  <span style={{ fontSize: 11, color: theme.sub }}>{db.items.filter(i => i.seriesId === s.id).length}종</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 12, color: theme.sub, marginBottom: 12 }}>
              체크해서 추가 (이미 담긴 아이템은 비활성)
            </div>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
              gap: 10,
            }}>
              {items.length === 0 && <div style={{ fontSize: 12, color: theme.muted, gridColumn: "1/-1" }}>아이템 없음</div>}
              {items.map(i => {
                const isPicked = picks.has(i.id);
                const isExisting = existing.has(i.id);
                const ip = db.ips.find(x => x.id === i.ipId);
                return (
                  <div key={i.id} onClick={() => togglePick(i.id)} style={{
                    border: `2px solid ${isPicked ? theme.accent : isExisting ? theme.border : "transparent"}`,
                    borderRadius: 10, overflow: "hidden",
                    background: theme.sur2,
                    cursor: isExisting ? "default" : "pointer",
                    opacity: isExisting ? 0.4 : 1,
                    position: "relative",
                  }}>
                    <ItemPlaceholder item={i} ip={ip} owned={i.owned} h={80}/>
                    <div style={{ padding: "6px 8px" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: theme.text, lineHeight: 1.2 }}>{i.name}</div>
                    </div>
                    {(isPicked || isExisting) && (
                      <div style={{
                        position: "absolute", top: 4, right: 4,
                        width: 22, height: 22, borderRadius: "50%",
                        background: isPicked ? theme.accent : theme.sur,
                        color: isPicked ? "#0a0a14" : theme.sub,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 12, fontWeight: 900,
                      }}>✓</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </MB>
      <MF>
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label={`${picks.size}개 담기`} disabled={picks.size === 0} onClick={confirm}/>
      </MF>
    </Overlay>
  );
};

// ============ 확인 모달 ============
const ConfirmModal = ({ title, message, confirmLabel = "확인", danger, onConfirm, onClose }) => {
  return (
    <Overlay onClose={onClose}>
      <MH title={title} onClose={onClose}/>
      <MB>
        <div style={{ fontSize: 13, color: (window.__theme || T).text, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{message}</div>
      </MB>
      <MF>
        <div style={{ flex: 1 }}/>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label={confirmLabel} color={danger ? "#ef4444" : null} onClick={() => { onConfirm(); onClose(); }}/>
      </MF>
    </Overlay>
  );
};

// ============ 일괄 편집 모달 (다중 선택 → 공통 필드 일괄 변경) ============
const BulkEditModal = ({ items = [], ip, onApply, onClose }) => {
  const theme = window.__theme || T;
  const accent = ip?.color || theme.accent;
  const [selected, setSelected] = _useStateM(() => new Set());
  const [rarity, setRarity]   = _useStateM("");
  const [type, setType]       = _useStateM("");
  const [ownedSet, setOwnedSet] = _useStateM(""); // "" | "own" | "unown"
  const [addTags, setAddTags] = _useStateM([]);

  const rarityNames = (ip?.rarities || []).map(r => (typeof r === "string" ? r : r?.name)).filter(Boolean);
  const ITEM_TYPES = ["카드", "피규어", "굿즈", "사진", "기타"];

  const ids = items.map(i => i.id);
  const allSel = items.length > 0 && selected.size === items.length;
  const toggle = (id) => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSelected(allSel ? new Set() : new Set(ids));

  const hasChange = !!(rarity || type || ownedSet || addTags.length);
  const apply = () => {
    if (selected.size === 0 || !hasChange) return;
    const patch = {};
    if (rarity) patch.rarity = rarity;
    if (type) patch.type = type;
    if (ownedSet === "own") patch.owned = true;
    if (ownedSet === "unown") patch.owned = false;
    onApply([...selected], patch, addTags);
  };

  const seg = (on) => ({
    padding: "7px 12px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    fontSize: 12, fontWeight: 700, border: `1px solid ${on ? accent : theme.border}`,
    background: on ? `${accent}1e` : "transparent", color: on ? accent : theme.sub,
  });

  return (
    <Overlay onClose={onClose} wide>
      <MH title="일괄 편집" subtitle="선택한 아이템의 공통 값을 한 번에 변경" accent={accent} onClose={onClose}/>
      <MB>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Fld label="레어도">
            <select value={rarity} onChange={e => setRarity(e.target.value)} style={makeINP(theme)}>
              <option value="">— 변경 안 함 —</option>
              {rarityNames.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </Fld>
          <Fld label="종류">
            <select value={type} onChange={e => setType(e.target.value)} style={makeINP(theme)}>
              <option value="">— 변경 안 함 —</option>
              {ITEM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Fld>
        </div>
        <div style={{ marginTop: 10 }}>
          <Fld label="보유 상태">
            <div style={{ display: "flex", gap: 6 }}>
              {[["", "변경 안 함"], ["own", "보유로"], ["unown", "미보유로"]].map(([v, l]) => (
                <button key={v || "none"} type="button" onClick={() => setOwnedSet(v)} style={seg(ownedSet === v)}>{l}</button>
              ))}
            </div>
          </Fld>
        </div>
        <div style={{ marginTop: 10 }}>
          <Fld label="태그 추가" hint="기존 태그에 병합">
            <TagInput value={addTags} onChange={setAddTags}/>
          </Fld>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 6px" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: theme.sub }}>대상 ({selected.size}/{items.length})</span>
          <BtnGhost label={allSel ? "전체 해제" : "전체 선택"} size="sm" onClick={toggleAll}/>
        </div>
        <div style={{ maxHeight: 240, overflowY: "auto", border: `1px solid ${theme.border}`, borderRadius: 10 }}>
          {items.map(it => (
            <label key={it.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderBottom: `1px solid ${theme.border}`, cursor: "pointer", fontSize: 13, color: theme.text }}>
              <input type="checkbox" checked={selected.has(it.id)} onChange={() => toggle(it.id)}/>
              <RarityBadge ip={ip} name={it.rarity} size="sm"/>
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name || <span style={{ color: theme.muted }}>(이름 없음)</span>}</span>
              {(it.sequence != null && it.sequence !== "") && <span style={{ color: theme.muted, fontSize: 11 }}>#{it.sequence}</span>}
              {it.owned && <span style={{ color: accent, fontSize: 11, fontWeight: 700 }}>보유</span>}
            </label>
          ))}
          {items.length === 0 && <div style={{ padding: 12, color: theme.muted, fontSize: 12 }}>아이템이 없습니다.</div>}
        </div>
      </MB>
      <MF>
        <div style={{ flex: 1, fontSize: 12, color: theme.sub }}>
          {selected.size}개 선택{selected.size > 0 && !hasChange ? " · 변경할 값을 고르세요" : ""}
        </div>
        <BtnGhost label="취소" onClick={onClose}/>
        <BtnPrimary label={`${selected.size}개에 적용`} color={accent} disabled={selected.size === 0 || !hasChange} onClick={apply}/>
      </MF>
    </Overlay>
  );
};

Object.assign(window, {
  Overlay, MH, MB, MF, Fld, ColorDot, RarityInput,
  TagInput, BannerPositionPicker, ImgSizeGuide,
  CropModal, LightboxModal,
  IpModal, SeriesModal, ItemDetailModal, ItemEditModal,
  AlbumModal, AlbumPickerModal, ConfirmModal, BulkEditModal,
});
