// 레어도 시스템 — Editor / Tab / 미리보기
// IP.rarities = [{name, color, icon, weight, frame, effect}]

const { useState: _useSR, useEffect: _useER, useMemo: _useMR, useRef: _useRR } = React;

// 안정적 ID — 레어도 이름이 바뀌어도 동일성 추적용
let __ruid = 0;
const genRarityUid = () => `r-${Date.now().toString(36)}-${(++__ruid).toString(36)}`;

// ============ 효과 오버레이 (다중 선택 지원) ============
// effects: string[], 추가로 customCSS도 인라인 적용
const EffectOverlays = ({ effects = [], color, customCSS, idPrefix = "fx", scale = 1 }) => {
  const c = color || "#888";
  const S = (px) => Math.round(px * scale * 100) / 100;   // 컨테이너 크기에 비례한 px (확대 시 효과 유지)
  const nodes = [];

  effects.forEach((eff, i) => {
    if (eff === "holo") {
      nodes.push(
        <div key={`holo-${i}`} className="dogam-holo" style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `linear-gradient(115deg, transparent 30%, ${c}66 45%, #fff9 50%, ${c}66 55%, transparent 70%)`,
          backgroundSize: "300% 100%",
          mixBlendMode: "overlay",
          animation: "dogam-holo-shift 3.5s linear infinite",
        }}/>
      );
    } else if (eff === "sparkle") {
      nodes.push(
        <div key={`spk-${i}`} className="dogam-sparkle" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {[0, 1, 2, 3].map(j => (
            <span key={j} style={{
              position: "absolute",
              left: `${[20, 70, 45, 85][j]}%`,
              top: `${[25, 30, 70, 60][j]}%`,
              width: S(4), height: S(4), borderRadius: "50%",
              background: c,
              boxShadow: `0 0 ${S(8)}px ${c}, 0 0 ${S(4)}px #fff`,
              opacity: 0,
              animation: `dogam-sparkle-twinkle 2.4s ease-in-out ${j * 0.5}s infinite`,
            }}/>
          ))}
        </div>
      );
    } else if (eff === "glow") {
      nodes.push(
        <div key={`gl-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          boxShadow: `inset 0 0 ${S(30)}px ${c}66, 0 0 ${S(18)}px ${c}88`,
          mixBlendMode: "screen",
        }}/>
      );
    } else if (eff === "pulse") {
      nodes.push(
        <div key={`pl-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          color: c,
          boxShadow: `0 0 0 0 ${c}aa`,
          "--dogam-pulse-r": `${S(14)}px`,
          animation: "dogam-pulse-ring 1.8s ease-out infinite",
        }}/>
      );
    } else if (eff === "shimmer") {
      nodes.push(
        <div key={`sh-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `linear-gradient(90deg, transparent 0%, #ffffff44 50%, transparent 100%)`,
          backgroundSize: "200% 100%",
          animation: "dogam-shimmer-sweep 2.4s linear infinite",
          mixBlendMode: "overlay",
        }}/>
      );
    } else if (eff === "rainbow") {
      nodes.push(
        <div key={`rb-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: "linear-gradient(115deg, #ff006633, #ff9d0033, #ffee0033, #00d4ff33, #c084fc33, #ff006633)",
          backgroundSize: "300% 100%",
          animation: "dogam-holo-shift 4.5s linear infinite",
          mixBlendMode: "color",
        }}/>
      );
    } else if (eff === "cosmos") {
      // 우주 별빛 패턴 — Pokemon Cards CSS "cosmos" 차용
      nodes.push(
        <div key={`cm-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `
            radial-gradient(${S(1)}px ${S(1)}px at 12% 18%, #fff 50%, transparent 100%),
            radial-gradient(${S(1)}px ${S(1)}px at 78% 32%, #fff 50%, transparent 100%),
            radial-gradient(${S(1)}px ${S(1)}px at 24% 76%, #fff 50%, transparent 100%),
            radial-gradient(${S(1.5)}px ${S(1.5)}px at 62% 64%, #fff 50%, transparent 100%),
            radial-gradient(${S(1)}px ${S(1)}px at 88% 84%, #fff 50%, transparent 100%),
            radial-gradient(${S(1)}px ${S(1)}px at 44% 12%, ${c} 50%, transparent 100%),
            radial-gradient(${S(1.5)}px ${S(1.5)}px at 8% 52%, ${c} 50%, transparent 100%),
            radial-gradient(ellipse at 30% 70%, ${c}55, transparent 60%),
            radial-gradient(ellipse at 70% 20%, #4a9eff44, transparent 60%),
            linear-gradient(135deg, #0a0a2a, #1a0030, #0a1a2a)`,
          backgroundSize: "100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 200% 200%, 200% 200%, 100% 100%",
          animation: "dogam-cosmos-drift 8s ease-in-out infinite alternate",
          mixBlendMode: "screen",
          opacity: 0.85,
        }}/>
      );
    } else if (eff === "foil") {
      // 메탈릭 포일 — conic-gradient + 회전
      nodes.push(
        <div key={`fo-${i}`} style={{
          position: "absolute", inset: "-30%", pointerEvents: "none",
          background: `conic-gradient(from 0deg, ${c}aa, #ffffff, #c0c0c0, ${c}, #ffffff, ${c}aa, #888, ${c}aa)`,
          mixBlendMode: "overlay",
          filter: `blur(${S(6)}px) contrast(1.2) saturate(1.4)`,
          animation: "dogam-prism-rotate 6s linear infinite",
          opacity: 0.7,
        }}/>
      );
    } else if (eff === "prism") {
      // 프리즘 — 무지개 conic + 블러
      nodes.push(
        <div key={`pr-${i}`} style={{
          position: "absolute", inset: "-20%", pointerEvents: "none",
          background: "conic-gradient(from 90deg, #ff0066, #ff9d00, #ffee00, #00d4ff, #c084fc, #ff0066)",
          mixBlendMode: "color-dodge",
          filter: `blur(${S(14)}px) saturate(1.4)`,
          animation: "dogam-prism-rotate 9s linear infinite reverse",
          opacity: 0.55,
        }}/>
      );
    } else if (eff === "scanlines") {
      // 스캔라인 — 레트로 CRT
      nodes.push(
        <div key={`sl-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `repeating-linear-gradient(0deg, transparent 0 ${S(2)}px, rgba(255,255,255,.08) ${S(2)}px ${S(3)}px, transparent ${S(3)}px ${S(5)}px)`,
          mixBlendMode: "overlay",
          opacity: 0.6,
        }}/>
      );
    } else if (eff === "gold") {
      // 골드 메탈릭 — 따뜻한 톤 메탈
      nodes.push(
        <div key={`gd-${i}`} style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: "linear-gradient(135deg, #b8860b 0%, #ffd700 22%, #fff8dc 48%, #ffd700 72%, #b8860b 100%)",
          backgroundSize: "300% 100%",
          mixBlendMode: "overlay",
          animation: "dogam-holo-shift 5.5s linear infinite",
          opacity: 0.85,
        }}/>
      );
    } else if (eff === "glitch") {
      // 글리치 — 색상 분열 + 가로 슬라이스 이동
      nodes.push(
        <React.Fragment key={`gl-${i}`}>
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            background: "linear-gradient(180deg, transparent 0%, transparent 28%, #ff006688 28%, #ff006688 29%, transparent 29%, transparent 55%, #00d4ff88 55%, #00d4ff88 56%, transparent 56%)",
            backgroundSize: "100% 200%",
            mixBlendMode: "screen",
            animation: "dogam-glitch-slide 1.6s steps(8) infinite",
          }}/>
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            boxShadow: `inset ${S(2)}px 0 0 #ff0066aa, inset -${S(2)}px 0 0 #00d4ffaa`,
            mixBlendMode: "screen",
            animation: "dogam-glitch-jitter 2.4s steps(4) infinite",
          }}/>
        </React.Fragment>
      );
    }
  });

  // 커스텀 CSS 오버레이 (플랫 선언 전용 — 리치 CSS는 컨테이너 스코프 클래스가 처리하므로 제외)
  const _rich = typeof window.isRichCSS === "function" && window.isRichCSS(customCSS);
  const customStyle = _rich ? null : parseCSSDecl(customCSS, { color: c });
  if (customStyle) {
    nodes.push(
      <div key="custom" style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        ...customStyle,
      }}/>
    );
  }

  return nodes.length ? <>{nodes}</> : null;
};

// ============ 레어도 미리보기 카드 ============
// 프레임 + 효과를 작은 카드로 보여줌
const RarityPreview = ({ rarity, label, size = 72, demo = true }) => {
  const theme = window.__theme || T;
  const c = rarity.color || rarityColor(rarity.name);
  const frameStyle = getFrameStyle(c, rarity.frame);
  const effects = getRarityEffects(rarity);
  const floating = effects.includes("float");

  // 리치 customCSS → 스코프 클래스로 미리보기에도 라이브 반영
  const rich = !!rarity.customCSS && typeof window.isRichCSS === "function" && window.isRichCSS(rarity.customCSS);
  const richClass = rich && typeof window.rarityCSSClass === "function" ? window.rarityCSSClass(rarity.customCSS, c) : null;
  React.useEffect(() => {
    if (rich && typeof window.ensureRarityCSS === "function") window.ensureRarityCSS(rarity.customCSS, c);
  }, [rich, rarity.customCSS, c]);

  return (
    <div className={richClass || undefined} style={{
      width: size, height: size,
      background: `linear-gradient(135deg, ${c}55 0%, ${c}22 100%)`,
      position: "relative",
      overflow: "hidden",
      borderRadius: 8,
      flexShrink: 0,
      animation: floating ? "dogam-float 3.2s ease-in-out infinite" : "none",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        fontSize: size * 0.45,
        color: c,
        fontWeight: 900,
        fontFamily: "'Noto Serif KR', serif",
        textShadow: `0 0 12px ${c}88`,
        position: "relative",
      }}>{rarity.icon || (label || rarity.name)?.[0] || "?"}</div>
      <EffectOverlays effects={effects} color={c} customCSS={rich ? null : rarity.customCSS} scale={Math.max(1, size / 150)}/>
      {frameStyle && (
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", ...frameStyle, borderRadius: 0 }}/>
      )}
    </div>
  );
};

// ============ 색상 입력 (스와치 + 컬러 피커 + hex) ============
const ColorSwatchInput = ({ value, onChange, autoColor }) => {
  const theme = window.__theme || T;
  const display = value || autoColor || "#888";
  const isAuto = !value;
  const [hex, setHex] = _useSR(value || "");
  _useER(() => { setHex(value || ""); }, [value]);

  const palette = [
    "#94a3b8", "#60a5fa", "#4ade80", "#facc15", "#fb923c",
    "#f472b6", "#c084fc", "#e879f9", "#fde047", "#34d399",
    "#ef4444", "#22d3ee", "#a78bfa", "#fbbf24", "#10b981",
  ];

  const commitHex = (v) => {
    const t = v.trim();
    if (!t) { onChange(null); return; }
    // #RGB / #RGBA / #RRGGBB / #RRGGBBAA 허용
    const m = /^#?([0-9a-fA-F]{3,8})$/.exec(t);
    if (!m) return; // 무시
    const hexVal = "#" + m[1];
    if ([4, 5, 7, 9].includes(hexVal.length)) {
      onChange(hexVal.toLowerCase());
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {/* 1행: 큰 미리보기 + 컬러 피커 + hex 입력 */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label style={{
          position: "relative",
          width: 36, height: 30, borderRadius: 7,
          background: display,
          border: `1px solid ${theme.borderHi}`,
          cursor: "pointer", flexShrink: 0,
          overflow: "hidden",
          display: "inline-flex", alignItems: "center", justifyContent: "center",
        }} title="컬러 피커 열기">
          <input type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(display) ? display : "#888888"}
            onChange={e => onChange(e.target.value)}
            style={{
              position: "absolute", inset: -4,
              width: "calc(100% + 8px)", height: "calc(100% + 8px)",
              opacity: 0, cursor: "pointer", border: "none", padding: 0,
            }}
          />
          {isAuto && (
            <span style={{
              fontSize: 8, fontWeight: 800, letterSpacing: 0.3,
              color: "#fff", textShadow: "0 1px 2px rgba(0,0,0,.5)",
              pointerEvents: "none",
            }}>AUTO</span>
          )}
        </label>
        <input
          value={hex}
          onChange={e => setHex(e.target.value)}
          onBlur={() => commitHex(hex)}
          onKeyDown={e => { if (e.key === "Enter") { commitHex(hex); e.target.blur(); } }}
          placeholder={autoColor || "#aabbcc"}
          spellCheck={false}
          style={{
            ...makeINP(theme),
            padding: "6px 10px", fontSize: 12,
            fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
            width: 110, flex: "0 0 110px",
            textTransform: "lowercase",
          }}
        />
        {!isAuto && (
          <button type="button" onClick={() => onChange(null)} style={{
            background: "transparent", border: `1px solid ${theme.border}`,
            color: theme.sub, fontSize: 10, fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit",
            padding: "5px 10px", borderRadius: 6,
          }}>자동</button>
        )}
      </div>

      {/* 2행: 빠른 스와치 팔레트 */}
      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
        {palette.map(c => (
          <button key={c} type="button" onClick={() => onChange(c)} style={{
            width: 20, height: 20, borderRadius: 5,
            background: c,
            border: value?.toLowerCase() === c ? `2px solid ${theme.text}` : `1px solid ${theme.border}`,
            cursor: "pointer", padding: 0,
          }} title={c}/>
        ))}
      </div>
    </div>
  );
};

// ============ 아이콘 선택 ============
const ICONS = ["·", "·", "◇", "◆", "★", "☆", "✦", "✧", "◈", "◉", "♦", "❖", "✯", "✪"];
const IconPicker = ({ value, onChange }) => {
  const theme = window.__theme || T;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      <button type="button" onClick={() => onChange(null)} style={{
        width: 28, height: 28, borderRadius: 6,
        background: !value ? theme.sur : theme.sur2,
        border: `1px solid ${!value ? theme.borderHi : theme.border}`,
        color: theme.muted, fontSize: 10, fontWeight: 700,
        cursor: "pointer", fontFamily: "inherit",
      }}>없음</button>
      {[...new Set(ICONS)].map(ic => (
        <button key={ic} type="button" onClick={() => onChange(ic)} style={{
          width: 28, height: 28, borderRadius: 6,
          background: value === ic ? theme.accent : theme.sur2,
          border: `1px solid ${value === ic ? theme.accent : theme.border}`,
          color: value === ic ? "#0a0a14" : theme.text,
          fontSize: 14, cursor: "pointer", fontFamily: "inherit",
          fontWeight: 700,
          display: "inline-flex", alignItems: "center", justifyContent: "center",
        }}>{ic}</button>
      ))}
    </div>
  );
};

// ============ 세그먼트 라디오 (frame용) ============
const SegOptions = ({ value, onChange, options }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "inline-flex", padding: 3, borderRadius: 8,
      background: theme.sur2, border: `1px solid ${theme.border}`,
      gap: 2, flexWrap: "wrap",
    }}>
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} style={{
          padding: "5px 10px", borderRadius: 6,
          background: value === k ? theme.sur : "transparent",
          border: "none",
          color: value === k ? theme.text : theme.sub,
          fontSize: 11, fontWeight: 700, cursor: "pointer",
          fontFamily: "inherit", letterSpacing: 0.2,
          transition: "background .12s",
        }}>{l}</button>
      ))}
    </div>
  );
};

// ============ 다중 선택 효과 토글 (카테고리 그룹) ============
const EffectMultiPicker = ({ value = [], onChange, groups, color }) => {
  const theme = window.__theme || T;
  const set = new Set(value);
  const toggle = (k) => {
    const next = new Set(set);
    next.has(k) ? next.delete(k) : next.add(k);
    onChange([...next]);
  };
  // 그룹 prop이 없으면 기본 EFFECT_GROUPS 사용
  const gs = groups || EFFECT_GROUPS;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {gs.map(g => (
        <div key={g.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{
            fontSize: 9, color: theme.muted, fontWeight: 700,
            letterSpacing: 0.6, textTransform: "uppercase",
          }}>{g.label}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {g.items.map(([k, l, ic]) => {
              const on = set.has(k);
              return (
                <button key={k} type="button" onClick={() => toggle(k)} style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  padding: "6px 10px", borderRadius: 7,
                  background: on ? `${color || theme.accent}22` : theme.sur2,
                  border: `1px solid ${on ? (color || theme.accent) : theme.border}`,
                  color: on ? (color || theme.accent) : theme.sub,
                  fontSize: 11, fontWeight: 700, cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "background .12s, color .12s, border-color .12s",
                }}>
                  {ic && <span style={{ fontSize: 12 }}>{ic}</span>}
                  <span>{l}</span>
                  {on && <span style={{ fontSize: 9, opacity: 0.7 }}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

// 카테고리별 효과 그룹 — UI에서 섹션 분리
const EFFECT_GROUPS = [
  {
    label: "기본",
    items: [
      ["sparkle", "반짝",   "✨"],
      ["glow",    "발광",   "☀"],
      ["pulse",   "박동",   "💓"],
      ["float",   "부양",   "↕"],
    ],
  },
  {
    label: "포일 / 광택",
    items: [
      ["holo",    "홀로",     "🌈"],
      ["shimmer", "쉬머",     "💫"],
      ["foil",    "포일",     "🪙"],
      ["gold",    "골드",     "🏆"],
    ],
  },
  {
    label: "코스믹 / 프리즘",
    items: [
      ["cosmos",  "코스모스", "🌌"],
      ["prism",   "프리즘",   "🔮"],
      ["rainbow", "무지개",   "🎨"],
    ],
  },
  {
    label: "텍스처",
    items: [
      ["scanlines", "스캔라인", "📺"],
      ["glitch",    "글리치",   "⚡"],
    ],
  },
];

// 평탄화 — 호환용 (기존 EFFECT_OPTIONS 참조처)
const EFFECT_OPTIONS = EFFECT_GROUPS.flatMap(g => g.items);

// ============ 단일 레어도 행 (확장형) ============
// 드래그 핸들 + 미리보기 + 이름 + 펼침 (색/아이콘/가중치/프레임/효과/커스텀CSS)
const RarityRow = ({
  rarity, onChange, onDelete,
  dragHandleProps, isDragging,
  defaultOpen = false,
}) => {
  const theme = window.__theme || T;
  const [open, setOpen] = _useSR(defaultOpen);
  const [showAdvanced, setShowAdvanced] = _useSR(false);
  const upd = (k, v) => onChange({ ...rarity, [k]: v });
  const autoC = rarityColor(rarity.name);
  const c = rarity.color || autoC;
  const effects = getRarityEffects(rarity);

  // 다중 효과로 마이그레이션 — effect 단일 → effects 배열로 통일해서 저장
  const setEffects = (next) => {
    const cleaned = { ...rarity, effects: next };
    // 레거시 단일 필드 정리: effects가 1개면 effect도 동기화, 0개면 'none'
    cleaned.effect = next.length === 0 ? "none" : next[0];
    onChange(cleaned);
  };

  return (
    <div style={{
      background: theme.sur,
      border: `1px solid ${isDragging ? theme.accent : theme.border}`,
      borderRadius: 10,
      overflow: "hidden",
      transition: "border-color .12s",
      opacity: isDragging ? 0.7 : 1,
    }}>
      {/* 헤더 행 */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "8px 8px 8px 4px",
      }}>
        <span {...dragHandleProps} style={{
          width: 22, height: 32,
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          color: theme.muted, fontSize: 14, cursor: "grab",
          userSelect: "none", touchAction: "none",
          lineHeight: 1,
        }}>⋮⋮</span>
        <RarityPreview rarity={rarity} size={36}/>
        <input
          value={rarity.name}
          onChange={e => upd("name", e.target.value)}
          placeholder="이름"
          style={{
            ...makeINP(theme), padding: "7px 10px", fontSize: 13, fontWeight: 700,
            flex: 1, minWidth: 0,
          }}
        />
        <span style={{
          padding: "3px 7px", borderRadius: 5,
          background: theme.sur2,
          fontSize: 10, fontWeight: 700,
          color: theme.sub, fontVariantNumeric: "tabular-nums",
        }} title="가중치">×{rarity.weight}</span>
        <button type="button" onClick={() => setOpen(o => !o)} style={{
          width: 28, height: 28, borderRadius: 6,
          background: "transparent", border: `1px solid ${theme.border}`,
          color: theme.sub, cursor: "pointer", fontFamily: "inherit",
          fontSize: 11,
        }}>{open ? "▴" : "▾"}</button>
        <button type="button" onClick={onDelete} style={{
          width: 28, height: 28, borderRadius: 6,
          background: "transparent", border: `1px solid ${theme.border}`,
          color: "#ef4444", cursor: "pointer", fontFamily: "inherit",
          fontSize: 13,
        }} title="삭제">✕</button>
      </div>

      {/* 펼침 영역 */}
      {open && (
        <div style={{
          padding: "10px 12px 14px",
          borderTop: `1px solid ${theme.border}`,
          background: theme.sur2,
          display: "flex", flexDirection: "column", gap: 12,
        }}>
          <Row label="색상">
            <ColorSwatchInput value={rarity.color} onChange={v => upd("color", v)} autoColor={autoC}/>
          </Row>
          <Row label="아이콘">
            <IconPicker value={rarity.icon} onChange={v => upd("icon", v)}/>
          </Row>
          <Row label="가중치" hint="수집률 가산점 (1 = 보통, 30 = 매우 희귀)">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="range" min={1} max={50} step={1}
                value={rarity.weight}
                onChange={e => upd("weight", parseInt(e.target.value) || 1)}
                style={{ flex: 1, accentColor: rarity.color || autoC }}
              />
              <input type="number" min={1} max={999} value={rarity.weight}
                onChange={e => upd("weight", parseInt(e.target.value) || 1)}
                style={{ ...makeINP(theme), width: 60, padding: "6px 8px", textAlign: "center", fontWeight: 700 }}
              />
            </div>
          </Row>
          <Row label="프레임 장식">
            <SegOptions value={rarity.frame || "none"} onChange={v => upd("frame", v)}
              options={[["none","없음"], ["simple","심플"], ["ornate","화려"], ["legendary","레전더리"]]}/>
          </Row>
          <Row label="시각 효과" hint="여러 개 동시 적용 · 카테고리별로 묶음">
            <EffectMultiPicker
              value={effects}
              onChange={setEffects}
              groups={EFFECT_GROUPS}
              color={c}
            />
          </Row>

          {/* 고급: 커스텀 CSS */}
          <div style={{
            display: "flex", flexDirection: "column", gap: 6,
            paddingTop: 8,
            borderTop: `1px dashed ${theme.border}`,
          }}>
            <button type="button" onClick={() => setShowAdvanced(s => !s)} style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "transparent", border: "none",
              padding: 0, cursor: "pointer", fontFamily: "inherit",
              color: theme.sub, fontSize: 10, fontWeight: 700,
              letterSpacing: 0.5, textTransform: "uppercase",
              textAlign: "left",
            }}>
              <span>{showAdvanced ? "▴" : "▾"}</span>
              <span>고급 · 커스텀 CSS</span>
              {rarity.customCSS && !showAdvanced && (
                <span style={{
                  padding: "1px 6px", borderRadius: 999,
                  background: c, color: "#0a0a14",
                  fontSize: 9, fontWeight: 800, letterSpacing: 0.3,
                }}>적용 중</span>
              )}
            </button>

            {showAdvanced && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 10, color: theme.muted, lineHeight: 1.5 }}>
                  CSS 선언을 직접 적어 효과를 덮어쓸 수 있어요.{" "}
                  <code style={{
                    background: theme.sur, padding: "1px 4px", borderRadius: 3,
                    fontFamily: "ui-monospace, monospace", color: c,
                  }}>$color</code>
                  로 현재 색상을,{" "}
                  <code style={{
                    background: theme.sur, padding: "1px 4px", borderRadius: 3,
                    fontFamily: "ui-monospace, monospace", color: c,
                  }}>{"${color}55"}</code>
                  처럼 알파를 붙일 땐 중괄호로 묶으세요.
                  <br/>
                  <b style={{ color: theme.sub }}>고급(실제 CSS)</b>: 중괄호 블록을 쓰면 실제 CSS로 인식돼요.{" "}
                  <code style={{ background: theme.sur, padding: "1px 4px", borderRadius: 3, fontFamily: "ui-monospace, monospace", color: c }}>&</code>=이 카드,{" "}
                  <code style={{ background: theme.sur, padding: "1px 4px", borderRadius: 3, fontFamily: "ui-monospace, monospace", color: c }}>{"&::before / &::after"}</code>,{" "}
                  <code style={{ background: theme.sur, padding: "1px 4px", borderRadius: 3, fontFamily: "ui-monospace, monospace", color: c }}>@keyframes</code>
                  {" "}사용 가능(레어도별로 자동 스코프). 자세히는 위키 → 고급 커스텀 CSS.
                </div>
                <textarea
                  value={rarity.customCSS || ""}
                  onChange={e => upd("customCSS", e.target.value)}
                  placeholder={`예) 플랫:\nbackground: linear-gradient(45deg, $color, #fff);\nopacity: 0.5;\n\n예) 고급(실제 CSS):\n&::before { content:""; position:absolute; inset:0; ... }`}
                  rows={4}
                  spellCheck={false}
                  style={{
                    ...makeINP(theme),
                    fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
                    fontSize: 11, lineHeight: 1.5,
                    padding: 10, resize: "vertical",
                    minHeight: 72,
                  }}
                />
                {/* 빠른 스니펫 — pokemon-cards-css 영감 */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[
                    {
                      label: "기본",
                      snippets: [
                        ["네온 보더", `border: 2px solid $color;\nbox-shadow: 0 0 12px $color, inset 0 0 12px $color;`],
                        ["그라디언트", `background: linear-gradient(135deg, $color 0%, transparent 60%);\nmix-blend-mode: overlay;`],
                        ["비네팅", `box-shadow: inset 0 0 40px rgba(0,0,0,.6);`],
                      ],
                    },
                    {
                      label: "포일 / 광택",
                      snippets: [
                        ["메탈릭 줄무늬", `background: repeating-linear-gradient(135deg, $color 0 2px, #fff 2px 3px, $color 3px 5px);\nmix-blend-mode: overlay;\nopacity: 0.55;`],
                        ["오일슬릭", `background: conic-gradient(from 180deg at 50% 50%, #ff006688, #ff9d0088, #ffee0088, #00d4ff88, #c084fc88, #ff006688);\nmix-blend-mode: color-dodge;\nfilter: blur(20px) saturate(1.5);\nopacity: 0.55;`],
                        ["다이아 포일", `background: repeating-conic-gradient(from 45deg at 50% 50%, $color 0 10deg, #fff 10deg 20deg);\nmix-blend-mode: overlay;\nopacity: 0.35;`],
                      ],
                    },
                    {
                      label: "코스믹",
                      snippets: [
                        ["은하 코어", `background: radial-gradient(ellipse 80% 50% at 50% 50%, $color, transparent 60%), radial-gradient(circle at 30% 70%, #fff8 1px, transparent 2px) 0 0 / 18px 18px;\nmix-blend-mode: screen;`],
                        ["오로라", `background: linear-gradient(135deg, #00ff8855 0%, #00d4ff55 25%, \${color}55 50%, #c084fc55 75%, #00ff8855 100%);\nbackground-size: 300% 100%;\nanimation: dogam-holo-shift 6s linear infinite;\nmix-blend-mode: screen;\nfilter: blur(6px);`],
                      ],
                    },
                    {
                      label: "텍스처",
                      snippets: [
                        ["노이즈", `background-image: radial-gradient(rgba(255,255,255,.15) 1px, transparent 1px);\nbackground-size: 3px 3px;\nmix-blend-mode: overlay;\nopacity: 0.6;`],
                        ["격자 그리드", `background: repeating-linear-gradient(0deg, transparent 0 6px, \${color}22 6px 7px), repeating-linear-gradient(90deg, transparent 0 6px, \${color}22 6px 7px);\nopacity: 0.5;`],
                        ["크로스해치", `background: repeating-linear-gradient(45deg, \${color}33 0 1px, transparent 1px 4px), repeating-linear-gradient(-45deg, \${color}33 0 1px, transparent 1px 4px);\nopacity: 0.7;`],
                      ],
                    },
                    {
                      label: "고급 (실제 CSS · &/::before/@keyframes)",
                      snippets: [
                        ["로열(royal)", `& { filter: contrast(1.2) saturate(1.3); }\n&::before {\n  content:""; position:absolute; inset:0; pointer-events:none;\n  background: linear-gradient(115deg, transparent 20%, #ff008088 25%, #ffd70088 40%, #00ffff88 60%, #ff008088 75%, transparent 80%);\n  background-size: 300% 300%; mix-blend-mode: color-dodge;\n  animation: holo-shift 4s ease-in-out infinite alternate;\n}\n&::after {\n  content:""; position:absolute; inset:0; pointer-events:none;\n  background: linear-gradient(105deg, transparent 20%, rgba(255,255,255,.4) 22%, rgba(255,255,255,.8) 25%, transparent 28%, rgba(255,255,255,.5) 32%, transparent 35%);\n  background-size: 200% 200%; mix-blend-mode: overlay;\n  animation: light-sweep 3s linear infinite;\n}\n@keyframes holo-shift { 0% { background-position: 0% 50%; } 100% { background-position: 100% 50%; } }\n@keyframes light-sweep { 0% { background-position: 150% 150%; } 100% { background-position: -50% -50%; } }`],
                      ],
                    },
                  ].map(group => (
                    <div key={group.label}>
                      <div style={{
                        fontSize: 9, color: theme.muted, fontWeight: 700,
                        letterSpacing: 0.6, textTransform: "uppercase",
                        marginBottom: 4,
                      }}>{group.label}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {group.snippets.map(([label, css]) => (
                          <button key={label} type="button" onClick={() => upd("customCSS", css)} style={{
                            padding: "4px 10px", borderRadius: 999,
                            background: theme.sur, border: `1px dashed ${theme.border}`,
                            color: theme.sub, fontSize: 10, fontWeight: 700,
                            cursor: "pointer", fontFamily: "inherit",
                          }} title={css.length > 80 ? css.slice(0, 80) + "…" : css}>+ {label}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {rarity.customCSS && (
                    <button type="button" onClick={() => upd("customCSS", "")} style={{
                      alignSelf: "flex-start",
                      padding: "4px 10px", borderRadius: 999,
                      background: "transparent", border: `1px solid ${theme.border}`,
                      color: "#ef4444", fontSize: 10, fontWeight: 700,
                      cursor: "pointer", fontFamily: "inherit",
                      marginTop: 2,
                    }}>지우기</button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Row = ({ label, hint, children }) => {
  const theme = window.__theme || T;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <div style={{
          fontSize: 10, color: theme.sub, fontWeight: 700,
          letterSpacing: 0.5, textTransform: "uppercase",
        }}>{label}</div>
        {hint && <div style={{ fontSize: 10, color: theme.muted }}>{hint}</div>}
      </div>
      {children}
    </div>
  );
};

// ============ 풀 에디터 — 드래그 재정렬 + 추가/삭제 + 프리셋 ============
const RarityEditor = ({ value = [], onChange, ipColor }) => {
  const theme = window.__theme || T;
  const [dragIdx, setDragIdx] = _useSR(null);
  const [overIdx, setOverIdx] = _useSR(null);
  const [showPresets, setShowPresets] = _useSR(false);

  // value 정규화 — 문자열 배열인 경우 객체로 승격, _uid 보장
  const normalized = _useMR(() => value.map(r =>
    typeof r === "string"
      ? { _uid: genRarityUid(), name: r, color: null, icon: null, weight: 1, frame: "none", effect: "none" }
      : { color: null, icon: null, weight: 1, frame: "none", effect: "none", ...r, _uid: r._uid || genRarityUid() }
  ), [value]);

  const replace = (idx, next) => {
    const arr = [...normalized];
    arr[idx] = next;
    onChange(arr);
  };
  const remove = (idx) => onChange(normalized.filter((_, i) => i !== idx));
  const append = () => {
    const used = new Set(normalized.map(r => r.name));
    let nm = "새 레어도";
    let i = 1;
    while (used.has(nm)) { nm = `새 레어도 ${++i}`; }
    onChange([...normalized, { _uid: genRarityUid(), name: nm, color: null, icon: null, weight: 1, frame: "none", effect: "none" }]);
  };

  const onDragStart = (e, idx) => {
    setDragIdx(idx);
    e.dataTransfer.effectAllowed = "move";
    // 텍스트 핸들이 없으면 일부 브라우저가 드래그 시작 안 함
    try { e.dataTransfer.setData("text/plain", String(idx)); } catch {}
  };
  const onDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setOverIdx(idx);
  };
  const onDrop = (e, idx) => {
    e.preventDefault();
    const from = dragIdx;
    setDragIdx(null);
    setOverIdx(null);
    if (from == null || from === idx) return;
    const arr = [...normalized];
    const [moved] = arr.splice(from, 1);
    arr.splice(idx, 0, moved);
    onChange(arr);
  };
  const onDragEnd = () => { setDragIdx(null); setOverIdx(null); };

  const applyPreset = (presetName) => {
    const preset = RARITY_PRESETS[presetName];
    if (!preset) return;
    // 기존과 합치기 — 이름이 같으면 유지, 아니면 추가
    const byName = new Map(normalized.map(r => [r.name, r]));
    preset.forEach(p => {
      if (!byName.has(p.name)) byName.set(p.name, { ...p, _uid: genRarityUid() });
    });
    onChange([...byName.values()]);
    setShowPresets(false);
  };

  return (
    <div>
      {/* 액션 바 */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        marginBottom: 10, flexWrap: "wrap",
      }}>
        <button type="button" onClick={append} style={{
          padding: "6px 12px", borderRadius: 7,
          background: ipColor || theme.accent,
          border: "none", color: "#0a0a14",
          fontSize: 11, fontWeight: 800,
          cursor: "pointer", fontFamily: "inherit",
        }}>＋ 레어도 추가</button>
        <button type="button" onClick={() => setShowPresets(s => !s)} style={{
          padding: "6px 12px", borderRadius: 7,
          background: "transparent",
          border: `1px solid ${theme.border}`,
          color: theme.text,
          fontSize: 11, fontWeight: 700,
          cursor: "pointer", fontFamily: "inherit",
        }}>📋 프리셋 {showPresets ? "▴" : "▾"}</button>
        <div style={{ marginLeft: "auto", fontSize: 10, color: theme.muted }}>
          {normalized.length}개 · 드래그로 순서 변경
        </div>
      </div>

      {/* 프리셋 패널 */}
      {showPresets && (
        <div style={{
          padding: 10,
          background: theme.sur2,
          border: `1px solid ${theme.border}`,
          borderRadius: 10,
          marginBottom: 10,
          display: "flex", flexDirection: "column", gap: 6,
        }}>
          <div style={{ fontSize: 10, color: theme.muted, marginBottom: 4 }}>
            프리셋을 추가하면 기존 항목은 유지하고 새 항목만 더해져요
          </div>
          {Object.entries(RARITY_PRESETS).map(([name, preset]) => (
            <button key={name} type="button" onClick={() => applyPreset(name)} style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 10px", borderRadius: 7,
              background: theme.sur, border: `1px solid ${theme.border}`,
              cursor: "pointer", fontFamily: "inherit", textAlign: "left",
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: theme.text }}>{name}</div>
                <div style={{ fontSize: 10, color: theme.muted, marginTop: 2 }}>
                  {preset.map(p => p.name).join(" · ")}
                </div>
              </div>
              <div style={{ display: "flex", gap: 2 }}>
                {preset.slice(0, 5).map(p => (
                  <span key={p.name} style={{
                    width: 12, height: 12, borderRadius: 3,
                    background: p.color,
                  }}/>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 리스트 */}
      {normalized.length === 0 ? (
        <div style={{
          padding: "20px 14px",
          border: `1px dashed ${theme.border}`,
          borderRadius: 10,
          textAlign: "center",
          fontSize: 12, color: theme.muted,
        }}>레어도가 없어요. 직접 추가하거나 프리셋을 불러와 보세요.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {normalized.map((r, idx) => (
            <div key={idx}
              draggable={false}
              onDragOver={(e) => onDragOver(e, idx)}
              onDrop={(e) => onDrop(e, idx)}
              onDragEnd={onDragEnd}
              style={{
                borderRadius: 10,
                boxShadow: overIdx === idx && dragIdx !== idx
                  ? `0 0 0 2px ${theme.accent}`
                  : "none",
                transition: "box-shadow .12s",
              }}
            >
              <RarityRow
                rarity={r}
                onChange={(next) => replace(idx, next)}
                onDelete={() => remove(idx)}
                isDragging={dragIdx === idx}
                dragHandleProps={{
                  draggable: true,
                  onDragStart: (e) => onDragStart(e, idx),
                  onDragEnd,
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ 레어도 탭 (전역 대시보드) ============
// 모든 IP의 레어도를 한눈에 보여주고 IP 모달로 진입
const RarityTab = ({ db, setModal, compact }) => {
  const theme = window.__theme || T;

  // 전역 통계
  const total = db.items.length;
  const owned = db.items.filter(i => i.owned).length;

  return (
    <div>
      {/* 헤더 — 컴팩트 모드(설정 패널)에서는 생략 */}
      {!compact && (
      <div style={{
        background: `linear-gradient(135deg, ${theme.accent}11 0%, ${theme.sur} 70%)`,
        border: `1px solid ${theme.accent}33`,
        borderRadius: 16, padding: 18,
        marginBottom: 18,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 18 }}>✨</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: theme.accent, letterSpacing: 0.5, textTransform: "uppercase" }}>RARITY DASHBOARD</span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: theme.text, letterSpacing: -0.5, margin: "0 0 10px" }}>레어도</h1>
        <div style={{ fontSize: 12, color: theme.sub, lineHeight: 1.5 }}>
          IP별 레어도 풀과 효과를 한눈에 확인하고 관리합니다.
          이름·색상·아이콘·가중치·프레임·시각효과를 각 IP 안에서 자유롭게 정의하세요.
        </div>
      </div>
      )}

      {/* IP별 카드 */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {db.ips.length === 0 && (
          <Empty icon="📚" title="IP가 없어요" sub="먼저 마스터 탭에서 IP를 추가하세요"/>
        )}
        {db.ips.map(ip => {
          const ipItems = db.items.filter(i => i.ipId === ip.id);
          const rs = ip.rarities || [];
          if (typeof rs[0] === "string") {
            // 마이그레이션 안된 데이터 — 그래도 보여줌
            return null;
          }
          return (
            <div key={ip.id} style={{
              background: `linear-gradient(135deg, ${ip.color}0c 0%, ${theme.sur} 70%)`,
              border: `1px solid ${ip.color}44`,
              borderRadius: 14, padding: 16,
            }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                marginBottom: 14, paddingBottom: 12,
                borderBottom: `1px solid ${theme.border}`,
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: ip.color }}/>
                <span style={{ fontSize: 16, fontWeight: 800, color: theme.text }}>{ip.name}</span>
                <span style={{
                  fontSize: 10, color: theme.muted, fontWeight: 600,
                  padding: "2px 7px", borderRadius: 4,
                  background: theme.sur2,
                }}>{rs.length}종</span>
                <div style={{ flex: 1 }}/>
                <button type="button" onClick={() => setModal({ type: "ip-edit", item: ip })} style={{
                  padding: "5px 11px", borderRadius: 7,
                  background: "transparent", border: `1px solid ${theme.border}`,
                  color: theme.text, fontSize: 11, fontWeight: 700,
                  cursor: "pointer", fontFamily: "inherit",
                }}>편집</button>
              </div>

              {rs.length === 0 ? (
                <div style={{ fontSize: 12, color: theme.muted, padding: "16px 0", textAlign: "center" }}>
                  등록된 레어도가 없어요.
                </div>
              ) : (
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
                  gap: 8,
                }}>
                  {rs.map((r, i) => {
                    const cnt = ipItems.filter(it => it.rarity === r.name).length;
                    const ownedCnt = ipItems.filter(it => it.rarity === r.name && it.owned).length;
                    const c = r.color || rarityColor(r.name);
                    return (
                      <div key={r.name + i} style={{
                        background: theme.sur2,
                        border: `1px solid ${c}33`,
                        borderRadius: 10,
                        padding: 10,
                        display: "flex", alignItems: "center", gap: 10,
                      }}>
                        <RarityPreview rarity={r} size={42}/>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 12, fontWeight: 800,
                            color: c, letterSpacing: 0.2,
                            display: "flex", alignItems: "center", gap: 4,
                          }}>
                            {r.icon && <span>{r.icon}</span>}
                            <span style={{
                              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                            }}>{r.name}</span>
                          </div>
                          <div style={{ display: "flex", gap: 6, marginTop: 3, fontSize: 9, color: theme.muted, fontWeight: 600, flexWrap: "wrap" }}>
                            <span title="가중치">×{r.weight}</span>
                            {r.frame && r.frame !== "none" && <span style={{ color: c, opacity: 0.7 }}>{r.frame}</span>}
                            {getRarityEffects(r).map(e => (
                              <span key={e} style={{ color: c, opacity: 0.7 }}>{e}</span>
                            ))}
                            {r.customCSS && <span style={{ color: c, opacity: 0.9, fontWeight: 800 }}>CSS</span>}
                          </div>
                          {ipItems.length > 0 && (
                            <div style={{
                              fontSize: 9, color: theme.sub,
                              marginTop: 2, fontVariantNumeric: "tabular-nums",
                            }}>
                              {ownedCnt}/{cnt}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 전역 통계 푸터 */}
      <div style={{
        marginTop: 18, padding: 14,
        background: theme.sur, border: `1px solid ${theme.border}`,
        borderRadius: 12,
        display: "flex", justifyContent: "space-around", textAlign: "center",
        fontSize: 11, color: theme.sub,
      }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>{db.ips.length}</div>
          <div>IP</div>
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: theme.text }}>
            {db.ips.reduce((acc, ip) => acc + (ip.rarities || []).length, 0)}
          </div>
          <div>총 레어도</div>
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: theme.accent }}>{owned}<span style={{ fontSize: 12, color: theme.muted }}>/{total}</span></div>
          <div>전체 수집</div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  RarityPreview, ColorSwatchInput, IconPicker, SegOptions,
  RarityRow, RarityEditor, RarityTab, genRarityUid,
  EffectOverlays, EffectMultiPicker, EFFECT_OPTIONS, EFFECT_GROUPS,
});
