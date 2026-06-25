// 원자 컴포넌트 — 진행바, 칩, 토글, 버튼, 인풋, 플레이스홀더 이미지

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ============ 진행 바 ============
const PBar = ({ pct, color, h = 3, gradient, bg, animate = true }) => {
  const theme = window.__theme || T;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <div style={{
      width: "100%", height: h,
      background: bg || theme.sur2,
      borderRadius: h,
      overflow: "hidden",
    }}>
      <div style={{
        width: `${v}%`, height: "100%",
        background: gradient || color || theme.accent,
        borderRadius: h,
        transition: animate ? "width .6s cubic-bezier(.22,.61,.36,1)" : "none",
      }} />
    </div>
  );
};

// ============ 링 (원형 진행) ============
const PRing = ({ pct, size = 64, stroke = 5, color, label, sub }) => {
  const theme = window.__theme || T;
  const v = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (v / 100) * c;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={theme.sur2} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color || theme.accent}
          strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={off}
          style={{ transition: "stroke-dashoffset .9s cubic-bezier(.22,.61,.36,1)" }}/>
      </svg>
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        textAlign: "center",
      }}>
        <div style={{ fontSize: size > 80 ? 18 : 13, fontWeight: 800, color: theme.text, letterSpacing: -0.5 }}>{label ?? `${v}%`}</div>
        {sub && <div style={{ fontSize: 9, color: theme.sub, marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
};

// ============ 칩 (레어도/태그) ============
const Chip = ({ label, color, solid, size = "md", icon }) => {
  const theme = window.__theme || T;
  const c = color || rarityColor(label);
  const padding = size === "sm" ? "2px 6px" : "3px 8px";
  const fs = size === "sm" ? 9 : 10;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3,
      padding, borderRadius: R.chip,
      fontSize: fs, fontWeight: 700, letterSpacing: 0.3,
      color: solid ? "#0a0a14" : c,
      background: solid ? c : `${c}22`,
      border: solid ? "none" : `1px solid ${c}44`,
      lineHeight: 1.2,
      textTransform: "uppercase",
      whiteSpace: "nowrap",
    }}>
      {icon && <span style={{ fontSize: fs + 1, lineHeight: 1, marginRight: 1 }}>{icon}</span>}
      <span>{label}</span>
    </span>
  );
};

// IP 메타를 활용한 레어도 칩 — 색/아이콘 자동
const RarityBadge = ({ ip, name, solid, size = "md" }) => {
  if (!name) return null;
  const meta = getRarityMeta(ip, name);
  return <Chip label={name} color={meta?.color || rarityColor(name)} icon={meta?.icon} solid={solid} size={size}/>;
};

// ============ 토글 스위치 ============
const Toggle = ({ value, onChange, color }) => {
  const theme = window.__theme || T;
  const c = color || theme.accent;
  return (
    <button onClick={() => onChange(!value)} style={{
      width: 36, height: 20,
      background: value ? c : theme.sur2,
      border: `1px solid ${value ? c : theme.border}`,
      borderRadius: 999,
      position: "relative", cursor: "pointer",
      padding: 0, transition: "background .2s, border-color .2s",
    }}>
      <div style={{
        position: "absolute", top: 1, left: value ? 16 : 1,
        width: 16, height: 16, borderRadius: "50%",
        background: value ? "#0a0a14" : theme.sub,
        transition: "left .22s cubic-bezier(.22,.61,.36,1), background .2s",
      }}/>
    </button>
  );
};

// ============ 필터 버튼 ============
const FilterBtn = ({ label, active, onClick, color, count }) => {
  const theme = window.__theme || T;
  const c = color || theme.accent;
  return (
    <button onClick={onClick} style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "6px 12px", borderRadius: 999,
      background: active ? `${c}22` : "transparent",
      border: `1px solid ${active ? c : theme.border}`,
      color: active ? c : theme.sub,
      fontSize: 12, fontWeight: 600,
      cursor: "pointer",
      transition: "all .15s",
      whiteSpace: "nowrap",
      fontFamily: "inherit",
    }}>
      {label}
      {count != null && <span style={{
        fontSize: 10, fontWeight: 700, opacity: .7,
      }}>{count}</span>}
    </button>
  );
};

// ============ 버튼들 ============
const BtnPrimary = ({ label, onClick, color, fullWidth, disabled, icon }) => {
  const theme = window.__theme || T;
  const c = color || theme.accent;
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
      padding: "12px 18px", borderRadius: 10,
      background: c, color: "#0a0a14",
      border: "none", cursor: disabled ? "not-allowed" : "pointer",
      fontSize: 13, fontWeight: 700,
      width: fullWidth ? "100%" : "auto",
      opacity: disabled ? 0.4 : 1,
      transition: "transform .1s, filter .15s",
      fontFamily: "inherit",
      letterSpacing: -0.2,
      whiteSpace: "nowrap",
    }}
    onMouseDown={e => e.currentTarget.style.transform = "scale(.97)"}
    onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
    onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  );
};

const BtnGhost = ({ label, onClick, danger, fullWidth, icon, size = "md" }) => {
  const theme = window.__theme || T;
  const c = danger ? "#ef4444" : theme.text;
  const padding = size === "sm" ? "6px 10px" : "10px 16px";
  const fs = size === "sm" ? 12 : 13;
  return (
    <button onClick={onClick} style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
      padding, borderRadius: 8,
      background: "transparent",
      color: c,
      border: `1px solid ${danger ? "#ef444466" : theme.border}`,
      cursor: "pointer",
      fontSize: fs, fontWeight: 600,
      width: fullWidth ? "100%" : "auto",
      transition: "background .15s, border-color .15s",
      fontFamily: "inherit",
      whiteSpace: "nowrap",
    }}
    onMouseEnter={e => {
      e.currentTarget.style.background = danger ? "#ef444411" : theme.sur2;
      e.currentTarget.style.borderColor = danger ? "#ef4444aa" : theme.borderHi;
    }}
    onMouseLeave={e => {
      e.currentTarget.style.background = "transparent";
      e.currentTarget.style.borderColor = danger ? "#ef444466" : theme.border;
    }}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  );
};

const IconBtn = ({ icon, onClick, label, color, size = 36 }) => {
  const theme = window.__theme || T;
  return (
    <button onClick={onClick} title={label} aria-label={label} style={{
      width: size, height: size,
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: theme.sur2,
      border: `1px solid ${theme.border}`,
      borderRadius: 8,
      color: color || theme.sub,
      cursor: "pointer",
      fontSize: 16,
      transition: "background .15s, color .15s, border-color .15s",
      fontFamily: "inherit",
    }}
    onMouseEnter={e => {
      e.currentTarget.style.background = theme.sur3;
      e.currentTarget.style.borderColor = theme.borderHi;
    }}
    onMouseLeave={e => {
      e.currentTarget.style.background = theme.sur2;
      e.currentTarget.style.borderColor = theme.border;
    }}
    >{icon}</button>
  );
};

// ============ 인풋 ============
const Input = ({ value, onChange, placeholder, type = "text", ...rest }) => {
  const theme = window.__theme || T;
  return (
    <input
      type={type}
      value={value ?? ""}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      style={makeINP(theme)}
      onFocus={e => e.target.style.borderColor = theme.accent}
      onBlur={e => e.target.style.borderColor = theme.border}
      {...rest}
    />
  );
};

const Textarea = ({ value, onChange, placeholder, rows = 3 }) => {
  const theme = window.__theme || T;
  return (
    <textarea
      value={value ?? ""}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      style={{ ...makeINP(theme), resize: "vertical", lineHeight: 1.5 }}
      onFocus={e => e.target.style.borderColor = theme.accent}
      onBlur={e => e.target.style.borderColor = theme.border}
    />
  );
};

// 폼 필드 래퍼
const Fld = ({ label, hint, children, required }) => {
  const theme = window.__theme || T;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{
        display: "flex", alignItems: "baseline", justifyContent: "space-between",
        gap: 8,
      }}>
        <label style={{ fontSize: 11, fontWeight: 700, color: theme.sub, letterSpacing: 0.5, textTransform: "uppercase" }}>
          {label}{required && <span style={{ color: theme.accent, marginLeft: 4 }}>*</span>}
        </label>
        {hint && <span style={{ fontSize: 10, color: theme.muted }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
};

// ============ 플레이스홀더 이미지 ============
// 실제 사진 없을 때 — 캐릭터+레어도 기반 시각적 표현
// 보유 + 레어도 메타 (frame/effect) 기반 비주얼 레이어 적용
const ItemPlaceholder = ({ item, ip, owned = true, h = 100, type = "card", fit = "cover" }) => {
  const theme = window.__theme || T;
  const ipColor = ip?.color || "#4a9eff";
  const meta = getRarityMeta(ip, item.rarity);
  const rc = meta?.color || rarityColor(item.rarity);

  // 효과는 보유한 아이템에만 적용 (미보유는 차분하게)
  const frame = owned ? meta?.frame : "none";
  const effects = owned ? getRarityEffects(meta) : [];
  const customCSS = owned ? meta?.customCSS : null;
  const frameStyle = getFrameStyle(rc, frame);

  // 리치 customCSS(실제 CSS) → 레어도별 스코프 클래스 주입(컨테이너에 적용). 플랫은 기존 오버레이 유지.
  const rich = !!customCSS && typeof window.isRichCSS === "function" && window.isRichCSS(customCSS);
  const richClass = rich && typeof window.rarityCSSClass === "function" ? window.rarityCSSClass(customCSS, rc) : null;
  React.useEffect(() => {
    if (rich && typeof window.ensureRarityCSS === "function") window.ensureRarityCSS(customCSS, rc);
  }, [rich, customCSS, rc]);

  // 안쪽 시각: 사진 / 피규어 굿즈 / 카드
  // contain(상세) + 이미지가 있으면 "이미지 박스에 맞춰" 효과/프레임을 감싸는 hug 모드(높이 기준).
  const hug = fit === "contain" && !!item.image;
  let inner;
  if (item.image) {
    inner = (
      <img
        src={item.image}
        alt={item.name || ""}
        style={hug ? {
          display: "block",
          maxWidth: "100%", maxHeight: h,
          width: "auto", height: "auto",
          objectFit: "contain",
          filter: owned ? "none" : "grayscale(.6) brightness(.7)",
          transition: "filter .2s",
        } : {
          width: "100%", height: "100%",
          objectFit: fit,
          display: "block",
          filter: owned ? "none" : "grayscale(.6) brightness(.7)",
          transition: "filter .2s",
        }}
      />
    );
  } else if (item.type === "피규어" || item.type === "굿즈") {
    inner = (
      <div style={{
        width: "100%", height: "100%",
        background: `radial-gradient(circle at 30% 30%, ${ipColor}33, ${theme.sur3} 70%)`,
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative",
      }}>
        <div style={{
          fontSize: h * 0.45,
          opacity: owned ? 0.9 : 0.18,
          filter: owned ? "none" : "grayscale(1)",
        }}>{CI[item.type] || "📦"}</div>
        <div style={{
          position: "absolute", bottom: 6, left: 6,
          fontSize: 8, fontWeight: 700,
          color: ipColor, opacity: 0.7,
          letterSpacing: 0.5,
          textTransform: "uppercase",
        }}>{item.type}</div>
      </div>
    );
  } else {
    const seed = item.character || item.name || "?";
    const initial = seed.trim()[0] || "?";
    inner = (
      <div style={{
        width: "100%", height: "100%",
        background: `linear-gradient(135deg, ${rc}44 0%, ${ipColor}33 100%)`,
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative",
      }}>
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `repeating-linear-gradient(45deg, transparent 0 6px, ${rc}11 6px 7px)`,
          opacity: owned ? 1 : 0.3,
        }}/>
        <div style={{
          fontSize: h * 0.55,
          fontWeight: 900,
          color: owned ? rc : theme.muted,
          opacity: owned ? 0.9 : 0.25,
          letterSpacing: -2,
          fontFamily: "'Noto Serif KR', serif",
          position: "relative",
        }}>{initial}</div>
      </div>
    );
  }

  // 효과 오버레이 (다중 + 플랫 커스텀 CSS) — 리치 customCSS는 컨테이너 클래스로 처리하므로 제외
  // 효과 px를 컨테이너 높이에 비례시켜 확대(상세·라이트박스)에서도 효과가 유지되게 한다.
  const fxScale = Math.max(1, h / 150);
  const effectOverlay = (window.EffectOverlays)
    ? React.createElement(window.EffectOverlays, { effects, color: rc, customCSS: rich ? null : customCSS, scale: fxScale })
    : null;

  const floating = effects.includes("float");

  const frameLayer = frameStyle && (
    <div style={{
      position: "absolute", inset: 0,
      pointerEvents: "none",
      ...frameStyle,
      borderRadius: 0,
    }}/>
  );

  // hug 모드: 바깥은 이미지를 가운데 정렬만 하고, 효과/프레임/리치 CSS는 이미지 박스에 딱 맞는
  // 내부 래퍼에 적용 → 효과가 레터박스(빈 여백)로 새지 않음(라이트박스와 동일한 정렬).
  if (hug) {
    return (
      <div style={{
        width: "100%", height: h,
        position: "relative",
        overflow: "hidden",
        background: theme.sur3,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div className={richClass || undefined} style={{
          position: "relative",
          flexShrink: 0,
          lineHeight: 0,
          maxWidth: "100%", maxHeight: "100%",
          animation: floating ? "dogam-float 3.2s ease-in-out infinite" : "none",
        }}>
          {inner}
          {effectOverlay}
          {frameLayer}
        </div>
      </div>
    );
  }

  return (
    <div className={richClass || undefined} style={{
      width: "100%", height: h,
      position: "relative",
      overflow: "hidden",
      background: theme.sur3,
      animation: floating ? "dogam-float 3.2s ease-in-out infinite" : "none",
    }}>
      {inner}
      {effectOverlay}
      {frameLayer}
    </div>
  );
};

// 글로벌 키프레임 — 한 번만 주입
if (typeof document !== "undefined" && !document.getElementById("dogam-rarity-keyframes")) {
  const sty = document.createElement("style");
  sty.id = "dogam-rarity-keyframes";
  sty.textContent = `
    @keyframes dogam-holo-shift {
      0%   { background-position: 0% 50%; }
      100% { background-position: 300% 50%; }
    }
    @keyframes dogam-sparkle-twinkle {
      0%, 100% { opacity: 0; transform: scale(.6); }
      50%      { opacity: 1; transform: scale(1.4); }
    }
    @keyframes dogam-float {
      0%, 100% { transform: translateY(0); }
      50%      { transform: translateY(-3px); }
    }
    @keyframes dogam-spin {
      to { transform: rotate(360deg); }
    }
    @keyframes dogam-pulse-ring {
      0%   { box-shadow: 0 0 0 0 currentColor; opacity: .8; }
      80%  { box-shadow: 0 0 0 var(--dogam-pulse-r, 14px) transparent; opacity: 0; }
      100% { box-shadow: 0 0 0 0 transparent; opacity: 0; }
    }
    @keyframes dogam-shimmer-sweep {
      0%   { background-position: -150% 0; }
      100% { background-position: 250% 0; }
    }
    @keyframes dogam-cosmos-drift {
      0%   { background-position: 0% 0%, 0% 0%, 0% 0%, 0% 0%, 0% 0%, 0% 0%, 0% 0%, 0% 0%, 100% 100%, 0% 0%; }
      100% { background-position: -20% 8%, 14% -10%, -8% 16%, 12% -6%, -16% 4%, 8% -14%, -10% 12%, 100% 100%, 0% 0%, 0% 0%; }
    }
    @keyframes dogam-prism-rotate {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    @keyframes dogam-glitch-slide {
      0%, 100% { background-position: 0 0; opacity: 0.4; }
      50%      { background-position: 0 100%; opacity: 0.8; }
    }
    @keyframes dogam-glitch-jitter {
      0%, 100% { transform: translate(0, 0); }
      25%      { transform: translate(-1px, 0); }
      50%      { transform: translate(1px, 1px); }
      75%      { transform: translate(0, -1px); }
    }
  `;
  document.head.appendChild(sty);
}

// ============ 이미지 입력 ============
// 파일 업로드(클릭/드래그앤드롭/붙여넣기) + URL 링크 입력 지원
// 파일 업로드 시 Canvas로 max 1200px + WebP 0.82 자동 압축 적용
// onMeta(있으면): 원본(imageOriginal) + 크롭좌표(cropRect)를 별도 보존 → 비파괴 재크롭 지원.
// onUploadingChange(있으면): 업로드 진행 중 부모가 저장 버튼을 잠그도록 알림.
const ImageInput = ({ value, onChange, accent, height = 220, onMeta, meta, onUploadingChange }) => {
  const theme = window.__theme || T;
  const ipColor = accent || theme.accent;
  const inputRef = useRef(null);
  const dropRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [focused, setFocused] = useState(false); // 선택(포커스)된 입력만 붙여넣기 수신
  // pendingCrop: { src, initialRect, keepOriginalUrl } | null
  const [pendingCrop, setPendingCrop] = useState(null);
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [urlDraft, setUrlDraft] = useState("");
  const [urlError, setUrlError] = useState(false);
  const [uploading, _setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState(false);
  const setUploading = (v) => { _setUploading(v); if (onUploadingChange) onUploadingChange(v); };

  // 파일 → data URL
  const fileToDataURL = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = (e) => res(e.target.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });

  // src(data URL/URL) → max 1200px 캔버스
  const toScaledCanvas = (src) => new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const MAX = 1200;
      let w = img.naturalWidth, h = img.naturalHeight;
      if (w > MAX || h > MAX) {
        if (w >= h) { h = Math.round(h * MAX / w); w = MAX; }
        else        { w = Math.round(w * MAX / h); h = MAX; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error("이미지 로드 실패"));
    img.src = src;
  });

  // 캔버스 → WebP → 서버 업로드(/uploads). 실패 시 base64 폴백. URL 문자열 또는 null.
  const uploadCanvas = (canvas) => new Promise((resolve) => {
    const token = typeof localStorage !== "undefined" && localStorage.getItem("dogam_access_token");
    if (token && typeof window.apiFetch === "function") {
      canvas.toBlob(async (blob) => {
        if (!blob) { resolve(null); return; }
        try {
          const fd = new FormData();
          fd.append("file", blob, "image.webp");
          // apiFetch — 401 시 토큰 자동 갱신 후 재시도
          const out = await window.apiFetch("/uploads", { method: "POST", body: fd });
          resolve(out && out.url ? out.url : null);
        } catch { resolve(null); }
      }, "image/webp", 0.82);
    } else {
      resolve(canvas.toDataURL("image/webp", 0.82)); // 비로그인/오프라인 폴백
    }
  });

  // 파일 선택 → (원본 보존 모드면 ≤1200 스케일) → 크롭 모달 오픈
  const readFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUploadErr(false);
    try {
      const raw = await fileToDataURL(file);
      if (onMeta) {
        // 크롭 기준 = 스케일 원본. 이후 imageOriginal 도 동일 프레임으로 업로드 → cropRect 일관성 유지.
        const canvas = await toScaledCanvas(raw);
        setPendingCrop({ src: canvas.toDataURL("image/webp", 0.92), initialRect: null, keepOriginalUrl: null });
      } else {
        setPendingCrop({ src: raw, initialRect: null, keepOriginalUrl: null });
      }
    } catch { setUploadErr(true); }
  };

  // 저장된 원본 + 크롭 좌표로 재크롭 (원본은 재업로드하지 않음 → 비파괴)
  const startRecrop = () => {
    const orig = meta?.imageOriginal || value;
    if (!orig) return;
    setUploadErr(false);
    setPendingCrop({ src: orig, initialRect: meta?.cropRect || null, keepOriginalUrl: meta?.imageOriginal || null });
  };

  // 크롭 확정 → 크롭본 업로드(+필요 시 원본 업로드) → onChange/onMeta
  const onCropConfirm = async (croppedDataUrl, rect) => {
    const pc = pendingCrop;
    setPendingCrop(null);
    setUploading(true);
    setUploadErr(false);
    try {
      const cropCanvas = await toScaledCanvas(croppedDataUrl);
      const cropUrl = await uploadCanvas(cropCanvas);
      if (!cropUrl) { setUploadErr(true); return; }
      onChange(cropUrl);
      if (onMeta) {
        let origUrl = pc?.keepOriginalUrl || null; // 재크롭이면 기존 원본 유지
        if (!origUrl) {
          const origCanvas = await toScaledCanvas(pc?.src || croppedDataUrl);
          origUrl = await uploadCanvas(origCanvas);
        }
        onMeta({ imageOriginal: origUrl || cropUrl, cropRect: rect || null });
      }
    } catch { setUploadErr(true); }
    finally { setUploading(false); }
  };

  // 업로드 진행 오버레이 / 에러 안내 (프리뷰·드롭존 공용)
  const uploadingOverlay = uploading ? (
    <div style={{
      position: "absolute", inset: 0, zIndex: 5,
      background: "rgba(0,0,0,.55)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8,
    }}>
      <div style={{
        width: 26, height: 26, borderRadius: "50%",
        border: `3px solid ${ipColor}55`, borderTopColor: ipColor,
        animation: "dogam-spin .8s linear infinite",
      }}/>
      <div style={{ fontSize: 11, color: "#fff", fontWeight: 700 }}>업로드 중…</div>
    </div>
  ) : null;
  const errNote = uploadErr ? (
    <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 600, marginTop: 6 }}>
      업로드 실패 — 다시 시도해 주세요
    </div>
  ) : null;

  const applyUrl = () => {
    const url = urlDraft.trim();
    if (!url) return;
    try {
      const parsed = new URL(url);
      // http(s)만 허용 — javascript:, data:, file: 등 위험 스킴 차단
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setUrlError(true);
        return;
      }
      onChange(url);
      if (onMeta) onMeta({ imageOriginal: null, cropRect: null });
      setUrlError(false);
    } catch { setUrlError(true); }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    readFile(e.dataTransfer.files?.[0]);
  };

  // 붙여넣기: 전역(document)이 아니라 이 입력이 "선택(포커스)"되었을 때만 처리.
  // → 같은 모달의 썸네일·배너가 한 번의 Ctrl+V에 동시 입력되던 문제 방지.
  const onPaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const it of items) {
      if (it.type?.startsWith("image/")) {
        const f = it.getAsFile();
        if (f) {
          readFile(f);
          e.preventDefault();
          break;
        }
      }
    }
  };

  const triggerPick = () => inputRef.current?.click();

  // 입력 모드 탭 (이미지 없을 때만 표시)
  const ModeTabs = () => (
    <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
      {[["file", "📁 파일 업로드"], ["url", "🔗 URL 링크"]].map(([k, label]) => (
        <button key={k} type="button" onClick={() => { setMode(k); setUrlError(false); }} style={{
          padding: "5px 12px", borderRadius: 6,
          background: mode === k ? `${ipColor}22` : "transparent",
          border: `1px solid ${mode === k ? ipColor + "88" : theme.border}`,
          color: mode === k ? ipColor : theme.sub,
          fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
          transition: "background .15s, border-color .15s",
        }}>{label}</button>
      ))}
    </div>
  );

  const _CropModal = window.CropModal;

  if (value) {
    const isUrl = !value.startsWith("data:");
    return (
      <>
        {pendingCrop && _CropModal && (
          <_CropModal src={pendingCrop.src} initialRect={pendingCrop.initialRect}
            onConfirm={onCropConfirm} onClose={() => setPendingCrop(null)}/>
        )}
        <div style={{
          position: "relative", width: "100%", height,
          borderRadius: 12, overflow: "hidden",
          background: "#000", border: `1px solid ${theme.border}`,
        }}>
          {uploadingOverlay}
          <img src={value} alt="" style={{
            width: "100%", height: "100%",
            objectFit: "contain", display: "block",
            background: `repeating-conic-gradient(${theme.sur2} 0% 25%, ${theme.sur3} 0% 50%) 50% / 16px 16px`,
          }} onError={e => { e.target.style.opacity = "0.3"; }}/>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 60,
            background: "linear-gradient(180deg, rgba(0,0,0,.55), transparent)",
            pointerEvents: "none",
          }}/>
          <div style={{ position: "absolute", top: 10, right: 10, display: "flex", gap: 6 }}>
            {onMeta && meta?.imageOriginal && (
              <button type="button" onClick={startRecrop} style={imgChipBtn(theme)}>
                <span style={{ fontSize: 12 }}>✂</span> 재크롭
              </button>
            )}
            <button type="button" onClick={triggerPick} style={imgChipBtn(theme)}>
              <span style={{ fontSize: 12 }}>↻</span> 교체
            </button>
            <button type="button" onClick={() => { onChange(null); if (onMeta) onMeta({ imageOriginal: null, cropRect: null }); }} style={imgChipBtn(theme, true)}>
              <span style={{ fontSize: 12 }}>✕</span> 제거
            </button>
          </div>
          {isUrl && (
            <div style={{
              position: "absolute", bottom: 8, left: 10,
              padding: "2px 7px", borderRadius: 5,
              background: "rgba(0,0,0,.65)", color: theme.muted,
              fontSize: 9, fontWeight: 700, letterSpacing: 0.5,
            }}>🔗 URL</div>
          )}
          <input ref={inputRef} type="file" accept="image/*" style={{ display: "none" }}
            onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }}/>
        </div>
        {errNote}
      </>
    );
  }

  return (
    <>
      {pendingCrop && _CropModal && (
        <_CropModal src={pendingCrop.src} initialRect={pendingCrop.initialRect}
          onConfirm={onCropConfirm} onClose={() => setPendingCrop(null)}/>
      )}
      <div>
      <ModeTabs/>
      {mode === "url" ? (
        <div style={{
          width: "100%", minHeight: height,
          borderRadius: 12,
          border: `1.5px dashed ${urlError ? "#ef4444" : theme.border}`,
          background: theme.sur2,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          gap: 12, padding: 20,
        }}>
          <div style={{ fontSize: 28 }}>🔗</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: theme.text }}>이미지 URL 입력</div>
          <div style={{ width: "100%", display: "flex", gap: 6 }}>
            <input
              value={urlDraft}
              onChange={e => { setUrlDraft(e.target.value); setUrlError(false); }}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); applyUrl(); } }}
              placeholder="https://example.com/image.jpg"
              style={{
                ...makeINP(theme),
                borderColor: urlError ? "#ef4444" : theme.border,
                flex: 1,
              }}
              onFocus={e => e.target.style.borderColor = urlError ? "#ef4444" : ipColor}
              onBlur={e => e.target.style.borderColor = urlError ? "#ef4444" : theme.border}
            />
            <BtnGhost label="적용" size="sm" onClick={applyUrl}/>
          </div>
          {urlError && (
            <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 600, alignSelf: "flex-start" }}>
              올바른 URL 형식이 아닙니다
            </div>
          )}
          <div style={{ fontSize: 10, color: theme.muted, textAlign: "center", lineHeight: 1.6 }}>
            이미지가 공개 호스팅된 URL을 입력하세요.<br/>
            파일은 로컬에 저장되지 않고 URL 참조만 저장됩니다.
          </div>
        </div>
      ) : (
        <div
          ref={dropRef}
          tabIndex={0}
          onClick={triggerPick}
          onPaste={onPaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onDragEnter={(e) => { e.preventDefault(); setDrag(true); }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget)) return;
            setDrag(false);
          }}
          onDrop={onDrop}
          style={{
            width: "100%", height,
            borderRadius: 12,
            border: `1.5px dashed ${(drag || focused) ? ipColor : theme.border}`,
            background: (drag || focused) ? `${ipColor}14` : theme.sur2,
            boxShadow: focused ? `0 0 0 2px ${ipColor}55` : "none",
            outline: "none",
            cursor: "pointer",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            gap: 10, padding: 16, textAlign: "center",
            transition: "background .15s, border-color .15s, box-shadow .15s",
            position: "relative", overflow: "hidden",
          }}
        >
          {uploadingOverlay}
          <div style={{
            position: "absolute", inset: 0,
            backgroundImage: `repeating-linear-gradient(45deg, transparent 0 10px, ${theme.border}33 10px 11px)`,
            opacity: drag ? 0.6 : 0.35,
            pointerEvents: "none",
          }}/>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: `${ipColor}22`,
            border: `1px solid ${ipColor}55`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 20, color: ipColor, position: "relative",
          }}>＋</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: theme.text, position: "relative" }}>
            {drag ? "여기에 놓아 주세요" : focused ? "여기에 ⌘V/Ctrl+V 로 붙여넣기" : "이미지 추가"}
          </div>
          <div style={{
            fontSize: 11, color: theme.muted, lineHeight: 1.5,
            display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center",
            position: "relative",
          }}>
            <span style={kbdStyle(theme)}>클릭</span>
            <span>·</span>
            <span style={kbdStyle(theme)}>드래그&드롭</span>
            <span>·</span>
            <span style={kbdStyle(theme)}>선택 후 ⌘V</span>
          </div>
          <div style={{ fontSize: 10, color: theme.muted, position: "relative" }}>
            자동으로 최적 크기(max 1200px)로 압축 저장됩니다
          </div>
          <input ref={inputRef} type="file" accept="image/*" style={{ display: "none" }}
            onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }}/>
        </div>
      )}
      {errNote}
      </div>
    </>
  );
};

const imgChipBtn = (theme, danger) => ({
  display: "inline-flex", alignItems: "center", gap: 4,
  padding: "5px 10px", borderRadius: 7,
  background: "rgba(20,20,28,.85)",
  border: `1px solid ${danger ? "#ef444466" : theme.border}`,
  color: danger ? "#fca5a5" : theme.text,
  fontSize: 11, fontWeight: 700,
  cursor: "pointer", fontFamily: "inherit",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
});

const kbdStyle = (theme) => ({
  padding: "1px 6px", borderRadius: 4,
  background: theme.sur3 || theme.sur,
  border: `1px solid ${theme.border}`,
  fontSize: 10, fontFamily: "ui-monospace, monospace",
  color: theme.sub,
});

// ============ 자동완성 인풋 ============
const AutoInput = ({ value, onChange, placeholder, suggestions = [] }) => {
  const theme = window.__theme || T;
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const filtered = useMemo(() => {
    if (!value) return suggestions.slice(0, 5);
    const v = value.toLowerCase();
    return suggestions.filter(s => s && s.toLowerCase().includes(v) && s !== value).slice(0, 5);
  }, [value, suggestions]);
  return (
    <div style={{ position: "relative" }}>
      <Input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        onFocus={() => { setOpen(true); setFocused(true); }}
        onBlur={() => { setTimeout(() => setOpen(false), 120); setFocused(false); }}
      />
      {open && filtered.length > 0 && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
          background: theme.sur, border: `1px solid ${theme.borderHi}`,
          borderRadius: R.sm, padding: 4,
          zIndex: 10,
          boxShadow: SHADOW.lg,
          maxHeight: 160, overflow: "auto",
        }}>
          {filtered.map(s => (
            <div key={s}
              onMouseDown={(e) => { e.preventDefault(); onChange(s); setOpen(false); }}
              style={{
                padding: "8px 10px", borderRadius: 6,
                fontSize: 12, color: theme.text,
                cursor: "pointer",
              }}
              onMouseEnter={e => e.currentTarget.style.background = theme.sur2}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >{s}</div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ 빈 상태 ============
const Empty = ({ icon, title, sub, cta }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 12, padding: "48px 20px",
      textAlign: "center",
    }}>
      <div style={{ fontSize: 40, opacity: 0.4 }}>{icon}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: theme.text }}>{title}</div>
      {sub && <div style={{ fontSize: 12, color: theme.sub, maxWidth: 280, lineHeight: 1.5 }}>{sub}</div>}
      {cta}
    </div>
  );
};

// ============ 레어도 칩 (단일 표시용) ============
// IP 상세 같은 곳에서 레어도 팔레트를 한눈에 보여줄 때 사용
const RarityPalette = ({ ip, rarities = [], items = [], accent, compact, onClickRarity }) => {
  const theme = window.__theme || T;
  if (!rarities.length) {
    return (
      <div style={{
        padding: "8px 12px",
        border: `1px dashed ${theme.border}`,
        borderRadius: 8,
        fontSize: 11, color: theme.muted,
        textAlign: "center",
      }}>등록된 레어도 없음</div>
    );
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {rarities.map(r => {
        const meta = ip ? getRarityMeta(ip, r) : null;
        const c = meta?.color || rarityColor(r);
        const cnt = items.filter(i => i.rarity === r).length;
        const ownedCnt = items.filter(i => i.rarity === r && i.owned).length;
        const showCnt = items.length > 0;
        return (
          <button
            key={r}
            type="button"
            onClick={onClickRarity ? () => onClickRarity(r) : undefined}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: compact ? "3px 8px" : "5px 10px",
              borderRadius: 7,
              background: `${c}14`,
              border: `1px solid ${c}55`,
              color: c,
              fontSize: compact ? 10 : 11, fontWeight: 800,
              fontFamily: "inherit",
              cursor: onClickRarity ? "pointer" : "default",
              letterSpacing: 0.2,
            }}>
            {meta?.icon && (
              <span style={{ fontSize: compact ? 10 : 12, lineHeight: 1 }}>{meta.icon}</span>
            )}
            <span>{r}</span>
            {showCnt && (
              <span style={{
                fontSize: compact ? 9 : 10,
                color: theme.sub,
                fontWeight: 600,
                opacity: .8,
              }}>{ownedCnt}/{cnt}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// ============ 레어도 다중선택 (체크박스 그리드) ============
// SeriesModal — IP 풀에서 사용할 레어도를 취사선택 + 인라인 새 항목 추가
const RarityChipPicker = ({
  ip,                       // IP (메타 룩업용, 옵션)
  poolRarities = [],       // IP에 등록된 풀 (이름 배열)
  pendingNew = [],          // 이번 세션에서 새로 추가된 항목 (저장 시 IP 풀에 승격)
  selected = [],            // 현재 체크된 항목
  onToggle,                 // (rarity) => void
  onAddNew,                 // (rarity) => void  — 새 레어도 추가
  helpText,
}) => {
  const theme = window.__theme || T;
  const [draft, setDraft] = useState("");
  const all = [...poolRarities, ...pendingNew];
  const sels = new Set(selected);

  const add = () => {
    const t = draft.trim();
    if (!t || all.includes(t)) { setDraft(""); return; }
    onAddNew?.(t);
    setDraft("");
  };

  const toggleAll = () => {
    if (sels.size === all.length) {
      // 전부 해제
      all.forEach(r => sels.has(r) && onToggle?.(r));
    } else {
      // 전부 체크
      all.forEach(r => !sels.has(r) && onToggle?.(r));
    }
  };

  return (
    <div>
      {all.length > 0 && (
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginBottom: 8,
        }}>
          <span style={{ fontSize: 10, color: theme.muted }}>
            {sels.size}/{all.length} 선택됨
          </span>
          <button type="button" onClick={toggleAll} style={{
            background: "transparent", border: "none",
            color: theme.sub, fontSize: 10, fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: 2,
          }}>
            {sels.size === all.length ? "전부 해제" : "전부 선택"}
          </button>
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        {all.length === 0 && (
          <div style={{
            flex: 1, padding: "10px 12px",
            border: `1px dashed ${theme.border}`,
            borderRadius: 8,
            fontSize: 11, color: theme.muted,
            textAlign: "center",
          }}>IP에 등록된 레어도가 없어요. 아래에서 추가해보세요.</div>
        )}
        {all.map(r => {
          const sel = sels.has(r);
          const isPending = pendingNew.includes(r);
          const meta = ip ? getRarityMeta(ip, r) : null;
          const c = meta?.color || rarityColor(r);
          return (
            <button
              key={r}
              type="button"
              onClick={() => onToggle?.(r)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "5px 9px 5px 7px", borderRadius: 7,
                background: sel ? `${c}1f` : theme.sur2,
                border: `1px solid ${sel ? c + "88" : theme.border}`,
                color: sel ? c : theme.sub,
                fontSize: 11, fontWeight: 700,
                cursor: "pointer", fontFamily: "inherit",
                transition: "background .12s, border-color .12s",
              }}
            >
              <span style={{
                width: 13, height: 13, borderRadius: 3,
                border: `1.5px solid ${sel ? c : theme.borderHi}`,
                background: sel ? c : "transparent",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 9, color: "#0a0a14", fontWeight: 900,
                lineHeight: 1,
              }}>{sel ? "✓" : ""}</span>
              {meta?.icon && <span style={{ fontSize: 11, lineHeight: 1 }}>{meta.icon}</span>}
              <span>{r}</span>
              {isPending && (
                <span style={{
                  fontSize: 9, padding: "1px 4px",
                  background: `${c}33`,
                  borderRadius: 3,
                  color: c, fontWeight: 800,
                  letterSpacing: 0.3,
                }}>NEW</span>
              )}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="새 레어도 (IP 풀에 자동 등록)"
          style={makeINP(theme)}
          onFocus={e => e.target.style.borderColor = theme.accent}
          onBlur={e => e.target.style.borderColor = theme.border}
        />
        <BtnGhost label="추가" size="sm" onClick={add}/>
      </div>
      {helpText && (
        <div style={{ fontSize: 10, color: theme.muted, marginTop: 6, lineHeight: 1.5 }}>
          {helpText}
        </div>
      )}
    </div>
  );
};

Object.assign(window, {
  PBar, PRing, Chip, RarityBadge, Toggle, FilterBtn,
  BtnPrimary, BtnGhost, IconBtn,
  Input, Textarea, Fld, AutoInput, Empty,
  ItemPlaceholder, ImageInput,
  RarityPalette, RarityChipPicker,
});
