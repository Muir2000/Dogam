// 화면 컴포넌트 — IP 목록, IP 상세, 시리즈 상세, 앨범 목록, 앨범 상세

const { useState: _useS, useMemo: _useM, useEffect: _useE, useRef: _useR } = React;

// 배너 배경 — 이미지 + 하단 페이드 오버레이
const BannerBg = ({ src, position = "center", bgColor }) => {
  if (!src) return null;
  const objPos = { left: "left top", center: "center top", right: "right top" }[position] ?? "center top";
  return (
    <>
      <img src={src} alt="" style={{
        position: "absolute", inset: 0, width: "100%", height: "100%",
        objectFit: "cover", objectPosition: objPos,
        pointerEvents: "none", userSelect: "none",
      }}/>
      <div style={{
        position: "absolute", inset: 0,
        background: `linear-gradient(to bottom, transparent 20%, ${bgColor || "rgba(0,0,0,.85)"} 85%)`,
        pointerEvents: "none",
      }}/>
    </>
  );
};

// 가격 포맷: "원"은 뒤에 붙이고, 나머지 기호($·₩·¥)는 앞에 붙임
const formatPrice = (price, currency = "원") => {
  if (!price) return "";
  return currency === "원" ? `${price}원` : `${currency}${price}`;
};

// 아이템 정렬 — 시리즈·앨범 공용(마스터 시리즈와 동일 기준).
// ipOf(item): 레어도(가중치) 정렬용 IP 조회. 앨범처럼 IP가 섞여도 항목별로 해결.
// numOf(item): 번호순 정렬에 쓸 "전체 번호 문자열"(접두사+자릿수패딩+접미사, genNum 결과).
//   미제공 시 숫자 sequence 로 폴백. 번호 비교는 자연 정렬(numeric)로 접미사·자릿수까지 반영.
function sortItemsByKey(list, sortKey, sortDir, ipOf, numOf) {
  const dir = sortDir === "asc" ? 1 : -1;
  const getIp = ipOf || (() => null);
  const numStr = numOf || ((it) => (it.sequence != null ? String(it.sequence) : ""));
  const seqCmp = (a, b) => numStr(a).localeCompare(numStr(b), undefined, { numeric: true, sensitivity: "base" });
  return [...list].sort((a, b) => {
    if (sortKey === "name") {
      return dir * (a.name || "").localeCompare(b.name || "", "ko");
    }
    if (sortKey === "rarity") {
      const wa = getRarityWeight(getIp(a), a.rarity) ?? 0;
      const wb = getRarityWeight(getIp(b), b.rarity) ?? 0;
      return dir * (wa - wb) || seqCmp(a, b);
    }
    if (sortKey === "owned") {
      const oa = a.owned ? 1 : 0, ob = b.owned ? 1 : 0;
      return dir * (oa - ob) || seqCmp(a, b);
    }
    if (sortKey === "price") {
      const pa = parseFloat(String(a.price || "").replace(/[^0-9.]/g, "")) || 0;
      const pb = parseFloat(String(b.price || "").replace(/[^0-9.]/g, "")) || 0;
      return dir * (pa - pb) || seqCmp(a, b);
    }
    // 번호순 — 접미사 포함 전체 번호 문자열을 자연 정렬
    return dir * seqCmp(a, b);
  });
}

// ============ 공통 컨트롤 (여러 화면 공유 — 중복 제거) ============
// 뷰 전환 토글 ⊞ 그리드 / ☰ 리스트 / 🗃 카드
const ViewToggle = ({ value, onChange, color, w = 30, h = 28, modes }) => {
  const theme = window.__theme || T;
  const accent = color || theme.accent;
  const list = modes || [["grid", "⊞", "그리드"], ["list", "☰", "리스트"], ["card", "🗃", "카드"]];
  return (
    <div style={{ display: "flex", border: `1px solid ${theme.border}`, borderRadius: 7, overflow: "hidden" }}>
      {list.map(([v, ic, label]) => (
        <button key={v} type="button" title={label} onClick={() => onChange?.(v)} style={{
          width: w, height: h, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: h >= 32 ? 14 : 13,
          background: value === v ? accent : theme.sur2,
          color: value === v ? "#0a0a14" : theme.sub, fontWeight: 700,
        }}>{ic}</button>
      ))}
    </div>
  );
};

// 정렬 컨트롤 (드롭다운 + ↑↓ 방향)
const SORT_OPTIONS = [["sequence", "번호순"], ["name", "이름순"], ["rarity", "레어도순"], ["owned", "보유순"], ["price", "가격순"]];
const SortControl = ({ sortKey, sortDir, onKeyChange, onToggleDir, options, h = 28 }) => {
  const theme = window.__theme || T;
  const opts = options || SORT_OPTIONS;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
      <select value={sortKey} onChange={e => onKeyChange?.(e.target.value)} style={{
        height: h, padding: "0 6px", border: `1px solid ${theme.border}`, borderRadius: 7,
        background: theme.sur2, color: theme.sub, fontSize: 11, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", outline: "none",
      }}>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <button type="button" onClick={() => onToggleDir?.()} title={sortDir === "asc" ? "오름차순" : "내림차순"} style={{
        width: h, height: h, borderRadius: 7, border: `1px solid ${theme.border}`,
        background: theme.sur2, color: theme.sub, fontSize: 13, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>{sortDir === "asc" ? "↑" : "↓"}</button>
    </div>
  );
};

// 보유 거르기 (전체 / ✓ 보유 / 미보유)
const OwnedFilter = ({ value, onChange, stat, color }) => (
  <>
    <FilterBtn label="전체" active={value === "all"} onClick={() => onChange("all")} count={stat.total} color={color}/>
    <FilterBtn label="✓ 보유" active={value === "owned"} onClick={() => onChange("owned")} count={stat.owned} color={color}/>
    <FilterBtn label="미보유" active={value === "missing"} onClick={() => onChange("missing")} count={stat.total - stat.owned} color={color}/>
  </>
);

// density → 그리드 컬럼(시리즈·그룹팝업 공통)
const gridColsFor = (density) => density === "compact" ? "repeat(auto-fill, minmax(100px, 1fr))"
  : density === "spacious" ? "repeat(auto-fill, minmax(160px, 1fr))" : "repeat(auto-fill, minmax(130px, 1fr))";

// ============ 아이템 카드 (그리드 셀) ============
const ItemCard = ({ item, ip, series, onClick, onToggleOwned, density = "normal", showNumbers = true, showTags = true, showPrice = true, currency }) => {
  const theme = window.__theme || T;
  const num = series ? genNum(series.numberPattern, item.sequence) : (item.sequence || "");
  const h = density === "compact" ? 78 : density === "spacious" ? 138 : 108;
  const ipColor = ip?.color || theme.accent;

  return (
    <div
      onClick={() => onClick?.(item)}
      className="dogam-card"
      style={{
        background: theme.sur,
        border: `1px solid ${item.owned ? ipColor + "33" : theme.border}`,
        borderRadius: R.md,
        overflow: "hidden",
        cursor: "pointer",
        position: "relative",
        boxShadow: SHADOW.sm,
        transition: `transform .15s ${MOTION.ease}, border-color .15s, box-shadow .2s`,
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = SHADOW.md; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = SHADOW.sm; }}
    >
      <div style={{ position: "relative" }}>
        <ItemPlaceholder item={item} ip={ip} owned={item.owned} h={h}/>
        {!item.owned && (
          <div style={{
            position: "absolute", inset: 0,
            background: "rgba(0,0,0,.55)",
          }}/>
        )}
        {/* 레어도 뱃지 */}
        {item.rarity && (
          <div style={{ position: "absolute", top: 6, left: 6 }}>
            <RarityBadge ip={ip} name={item.rarity} solid size="sm"/>
          </div>
        )}
        {/* 보유 토글 */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleOwned?.(item); }}
          style={{
            position: "absolute", top: 6, right: 6,
            width: 24, height: 24, borderRadius: "50%",
            background: item.owned ? ipColor : "rgba(0,0,0,.55)",
            border: `1px solid ${item.owned ? ipColor : "rgba(255,255,255,.25)"}`,
            color: item.owned ? "#0a0a14" : "rgba(255,255,255,.7)",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", padding: 0,
            fontSize: 12, fontWeight: 900,
            transition: "transform .15s, background .15s",
          }}
          onMouseDown={e => e.currentTarget.style.transform = "scale(.85)"}
          onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
          onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
        >✓</button>
        {/* 수량 인디케이터 */}
        {item.owned && item.quantity > 1 && (
          <div style={{
            position: "absolute", bottom: 6, right: 6,
            padding: "1px 6px", borderRadius: 4,
            background: "rgba(0,0,0,.7)", color: theme.text,
            fontSize: 10, fontWeight: 700,
          }}>×{item.quantity}</div>
        )}
      </div>
      <div style={{ padding: "8px 10px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
        {showNumbers && num && (
          <div style={{
            fontFamily: "ui-monospace, SFMono-Regular, monospace",
            fontSize: 9, color: ipColor, opacity: 0.85,
            fontWeight: 700, letterSpacing: 0.3,
          }}>{num}</div>
        )}
        <div style={{
          fontSize: 12, fontWeight: 700,
          color: item.owned ? theme.text : theme.sub,
          lineHeight: 1.3,
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
          overflow: "hidden", textOverflow: "ellipsis",
          wordBreak: "keep-all", overflowWrap: "anywhere",
        }}>{item.name || (showNumbers && num) || "–"}</div>
        {showTags && (item.tags || []).length > 0 && density !== "compact" && (
          <div style={{
            fontSize: 10, color: theme.muted, marginTop: 2,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>{(item.tags || []).slice(0, 2).join(", ")}{(item.tags || []).length > 2 ? ` ＋${(item.tags || []).length - 2}` : ""}</div>
        )}
        {showPrice && !!item.price && density !== "compact" && (
          <div style={{
            fontSize: 10, color: ipColor, fontWeight: 700, marginTop: 2,
            opacity: 0.85,
          }}>{formatPrice(item.price, currency ?? window.__currency)}</div>
        )}
      </div>
    </div>
  );
};

// ============ 리스트 행 (리스트 뷰용) ============
const ItemRow = ({ item, ip, series, onClick, onToggleOwned, showNumbers = true, showTags = true, showPrice = true, currency }) => {
  const theme = window.__theme || T;
  const num = series ? genNum(series.numberPattern, item.sequence) : (item.sequence || "");
  return (
    <div onClick={() => onClick?.(item)} style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: 8,
      background: theme.sur,
      border: `1px solid ${item.owned ? (ip?.color || theme.accent) + "33" : theme.border}`,
      borderRadius: 10,
      cursor: "pointer",
      transition: "background .15s",
    }}>
      <div style={{ width: 52, height: 52, borderRadius: 8, overflow: "hidden", flexShrink: 0 }}>
        <ItemPlaceholder item={item} ip={ip} owned={item.owned} h={52}/>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
          {showNumbers && num && <span style={{
            fontFamily: "ui-monospace, monospace",
            fontSize: 9, color: ip?.color, fontWeight: 700,
          }}>{num}</span>}
          {item.rarity && <RarityBadge ip={ip} name={item.rarity} size="sm"/>}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.text, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {item.name || (showNumbers && num) || "–"}
        </div>
        {showTags && (item.tags || []).length > 0 && (
          <div style={{ fontSize: 10, color: theme.muted, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(item.tags || []).slice(0, 2).join(", ")}{(item.tags || []).length > 2 ? ` ＋${(item.tags || []).length - 2}` : ""}</div>
        )}
      </div>
      {showPrice && !!item.price && (
        <div style={{
          fontSize: 11, fontWeight: 700, color: ip?.color || theme.accent,
          flexShrink: 0, opacity: 0.85,
        }}>{formatPrice(item.price, currency ?? window.__currency)}</div>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleOwned?.(item); }}
        style={{
          width: 28, height: 28, borderRadius: "50%",
          background: item.owned ? (ip?.color || theme.accent) : "transparent",
          border: `1px solid ${item.owned ? (ip?.color || theme.accent) : theme.border}`,
          color: item.owned ? "#0a0a14" : theme.muted,
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", padding: 0,
          fontSize: 13, fontWeight: 900, flexShrink: 0,
        }}
      >✓</button>
    </div>
  );
};

// ============ IP 카드 (홈 그리드용) ============
const IpCard = ({ ip, db, onClick, onEdit }) => {
  const theme = window.__theme || T;
  const items = db.items.filter(i => i.ipId === ip.id);
  const series = db.series.filter(s => s.ipId === ip.id);
  const st = getStat(items);

  return (
    <div onClick={() => onClick?.(ip)} className="dogam-ip-card" style={{
      background: `linear-gradient(135deg, ${ip.color}11 0%, ${theme.sur} 60%)`,
      border: `1px solid ${ip.color}44`,
      borderRadius: 16,
      padding: 16,
      cursor: "pointer",
      position: "relative",
      overflow: "hidden",
      display: "flex", flexDirection: "column", gap: 12,
      transition: "transform .15s, border-color .15s, box-shadow .2s",
      minHeight: 150,
      paddingTop: ip.thumbnail ? 80 : 16,
    }}>
      {ip.thumbnail ? (
        <>
          <img src={ip.thumbnail} alt="" style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 100,
            width: "100%", objectFit: "cover",
            pointerEvents: "none", userSelect: "none",
          }}/>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 100,
            background: `linear-gradient(to bottom, transparent 30%, ${theme.sur} 95%)`,
            pointerEvents: "none",
          }}/>
        </>
      ) : (
        <div style={{
          position: "absolute", top: -30, right: -30,
          width: 120, height: 120, borderRadius: "50%",
          background: `radial-gradient(circle, ${ip.color}33 0%, transparent 70%)`,
          pointerEvents: "none",
        }}/>
      )}

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, position: "relative" }}>
        <div>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            marginBottom: 6,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: ip.color }}/>
            <span style={{ fontSize: 10, fontWeight: 700, color: ip.color, letterSpacing: 0.5, textTransform: "uppercase" }}>IP</span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: theme.text, letterSpacing: -0.4 }}>{ip.name}</div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onEdit?.(ip); }} style={{
          width: 28, height: 28, borderRadius: 8,
          background: "transparent", border: "none",
          color: theme.muted, cursor: "pointer",
          fontSize: 14, padding: 0,
        }}>⋯</button>
      </div>

      <div style={{ display: "flex", gap: 18, fontSize: 11, color: theme.sub, position: "relative" }}>
        <span><b style={{ color: theme.text, fontWeight: 700 }}>{series.length}</b> 시리즈</span>
        <span><b style={{ color: theme.text, fontWeight: 700 }}>{st.total}</b> 아이템</span>
      </div>

      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontSize: 10, color: theme.sub, fontWeight: 600, letterSpacing: 0.3 }}>수집률</span>
          <span style={{ fontSize: 13, color: ip.color, fontWeight: 800 }}>
            {st.owned}<span style={{ color: theme.muted, fontWeight: 600 }}>/{st.total}</span>
            <span style={{ marginLeft: 6, fontSize: 11 }}>· {st.pct}%</span>
          </span>
        </div>
        <PBar pct={st.pct} color={ip.color} h={4}/>
      </div>
    </div>
  );
};

// ============ 시리즈 행 (IP 상세용) ============
const SeriesRow = ({ series, items, ipColor, onClick, onEdit }) => {
  const theme = window.__theme || T;
  const st = getStat(items);

  return (
    <div onClick={() => onClick?.(series)} style={{
      background: theme.sur,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      cursor: "pointer",
      display: "flex",
      overflow: "hidden",
      transition: "border-color .15s, background .15s",
    }}
    onMouseEnter={e => e.currentTarget.style.borderColor = ipColor + "55"}
    onMouseLeave={e => e.currentTarget.style.borderColor = theme.border}
    >
      {series.thumbnail && (
        <div style={{
          width: 80, flexShrink: 0,
          background: theme.sur2,
          overflow: "hidden",
        }}>
          <img src={series.thumbnail} alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: theme.text, marginBottom: 4 }}>{series.name}</div>
            <div style={{ display: "flex", gap: 8, fontSize: 11, color: theme.sub }}>
              {series.releaseDate && <span>{series.releaseDate}</span>}
              {series.numberPattern?.prefix && (
                <span style={{ fontFamily: "ui-monospace, monospace", color: ipColor }}>
                  {series.numberPattern.prefix}…
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: ipColor, letterSpacing: -0.5 }}>{st.pct}%</div>
            <div style={{ fontSize: 10, color: theme.muted }}>{st.owned}/{st.total}</div>
          </div>
        </div>
        <PBar pct={st.pct} color={ipColor} h={3}/>
      </div>
    </div>
  );
};

// ============ MasterTab (홈) ============
const MasterTab = ({ db, dispatch, onOpenIp, onOpenSeries, setModal, allItemsView, setAllItemsView }) => {
  const theme = window.__theme || T;
  const st = useMemo(() => getStat(db.items), [db.items]);

  return (
    <div>
      {/* 전체 수집률 헤더 */}
      <div style={{
        background: theme.sur,
        border: `1px solid ${theme.border}`,
        borderRadius: R.lg,
        padding: 18,
        marginBottom: 20,
        display: "flex", alignItems: "center", gap: 16,
      }}>
        <PRing pct={st.pct} size={84} stroke={6} color={theme.accent}
          sub="수집률"
        />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: theme.sub, marginBottom: 4, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>전체 도감</div>
          {/* 숫자:단위 2:1 위계 (StyleSeed) — 보유 수가 주인공, /전체·% 는 종속 */}
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginBottom: 8 }}>
            <span style={{ fontSize: 30, fontWeight: 800, color: theme.text, letterSpacing: -1, lineHeight: 1 }}>{st.owned}</span>
            <span style={{ fontSize: 15, fontWeight: 500, color: theme.muted }}>/ {st.total}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: theme.accent, marginLeft: 6 }}>{st.pct}%</span>
          </div>
          <PBar pct={st.pct} gradient={PROGRESS_GRAD} h={4}/>
          <div style={{ display: "flex", gap: 12, marginTop: 8, fontSize: 10, color: theme.sub }}>
            <span><b style={{ color: theme.text }}>{db.ips.length}</b> IP</span>
            <span><b style={{ color: theme.text }}>{db.series.length}</b> 시리즈</span>
            <span><b style={{ color: theme.text }}>{db.albums.length}</b> 앨범</span>
          </div>
        </div>
      </div>

      {/* IP 그리드 */}
      <SectionHeader title="내 IP" subtitle={`${db.ips.length}개`} cta={
        <BtnGhost label="+ IP 추가" size="sm" onClick={() => setModal({ type: "ip-add" })}/>
      }/>

      {db.ips.length === 0 ? (
        <Empty icon="◈" title="아직 IP가 없어요" sub="수집할 작품/IP부터 추가해보세요"
          cta={<BtnPrimary label="첫 IP 추가" onClick={() => setModal({ type: "ip-add" })}/>}
        />
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: 12,
        }}>
          {db.ips.map(ip => (
            <IpCard key={ip.id} ip={ip} db={db}
              onClick={() => onOpenIp(ip.id)}
              onEdit={() => setModal({ type: "ip-edit", item: ip })}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============ 섹션 헤더 ============
const SectionHeader = ({ title, subtitle, cta }) => {
  const theme = window.__theme || T;
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      gap: 12, marginBottom: 12, flexWrap: "wrap",
    }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, minWidth: 0, whiteSpace: "nowrap" }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: theme.text, letterSpacing: -0.3, margin: 0, whiteSpace: "nowrap" }}>{title}</h2>
        {subtitle && <span style={{ fontSize: 11, color: theme.muted, fontWeight: 600, whiteSpace: "nowrap" }}>{subtitle}</span>}
      </div>
      <div style={{ flexShrink: 0 }}>{cta}</div>
    </div>
  );
};

// ============ IP 상세 ============
const IpDetailView = ({ ip, db, onBack, onOpenSeries, setModal, density, showNumbers = true, showTags = true, showPrice = true, currency }) => {
  const theme = window.__theme || T;
  const items = db.items.filter(i => i.ipId === ip.id);
  const seriesList = db.series.filter(s => s.ipId === ip.id);
  const looseItems = items.filter(i => !i.seriesId);
  const st = getStat(items);
  // 시리즈 목록 정렬 (추가순/이름/수집률/아이템수 + 방향)
  const [serSortKey, setSerSortKey] = _useS("original");
  const [serSortDir, setSerSortDir] = _useS("asc");
  const sortedSeries = useMemo(() => {
    const arr = seriesList.map(s => ({ s, items: items.filter(i => i.seriesId === s.id) }));
    arr.forEach(o => { o.pct = getStat(o.items).pct; });
    const dir = serSortDir === "asc" ? 1 : -1;
    if (serSortKey === "name") arr.sort((a, b) => dir * (a.s.name || "").localeCompare(b.s.name || "", "ko"));
    else if (serSortKey === "owned") arr.sort((a, b) => dir * ((a.pct || 0) - (b.pct || 0)));
    else if (serSortKey === "count") arr.sort((a, b) => dir * (a.items.length - b.items.length));
    else if (serSortDir === "desc") arr.reverse();
    return arr;
  }, [seriesList, items, serSortKey, serSortDir]);

  return (
    <div>
      {/* IP 헤더 */}
      <div style={{
        background: `linear-gradient(135deg, ${ip.color}22 0%, ${theme.sur} 70%)`,
        border: `1px solid ${ip.color}44`,
        borderRadius: 16, padding: 18,
        marginBottom: 20, position: "relative", overflow: "hidden",
      }}>
        <BannerBg src={ip.banner} position={ip.bannerPosition} bgColor={theme.sur}/>
        {!ip.banner && (
          <div style={{
            position: "absolute", right: -40, top: -40,
            width: 160, height: 160, borderRadius: "50%",
            background: `radial-gradient(circle, ${ip.color}33 0%, transparent 70%)`,
          }}/>
        )}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, position: "relative" }}>
          <div style={{ flex: 1 }}>
            <button onClick={onBack} style={{
              background: "transparent", border: "none", color: theme.sub,
              cursor: "pointer", fontSize: 12, padding: 0, marginBottom: 8,
              display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "inherit",
            }}>‹ 전체 IP</button>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: ip.color }}/>
              <span style={{ fontSize: 10, fontWeight: 700, color: ip.color, letterSpacing: 0.5, textTransform: "uppercase" }}>IP</span>
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: theme.text, letterSpacing: -0.6, margin: "0 0 10px" }}>{ip.name}</h1>
            <div style={{ display: "flex", gap: 16, fontSize: 12, color: theme.sub, marginBottom: 10 }}>
              <span><b style={{ color: theme.text }}>{seriesList.length}</b> 시리즈</span>
              <span><b style={{ color: theme.text }}>{st.total}</b> 아이템</span>
              <span><b style={{ color: ip.color }}>{st.pct}%</b> 수집</span>
            </div>
            <PBar pct={st.pct} color={ip.color} h={4}/>
            {/* 레어도 풀 — 이 IP에서 등장하는 모든 레어도 */}
            {ip.rarities && getRarityNames(ip).length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{
                  fontSize: 10, color: theme.muted,
                  fontWeight: 700, letterSpacing: 0.5,
                  textTransform: "uppercase", marginBottom: 6,
                }}>레어도 풀 · {getRarityNames(ip).length}</div>
                <RarityPalette ip={ip} rarities={getRarityNames(ip)} items={items} accent={ip.color}/>
              </div>
            )}
          </div>
          <IconBtn icon="✎" label="수정" onClick={() => setModal({ type: "ip-edit", item: ip })}/>
        </div>
      </div>

      {/* 시리즈 목록 */}
      <SectionHeader title="시리즈" subtitle={`${seriesList.length}개`} cta={
        <div style={{ display: "flex", gap: 6 }}>
          <BtnGhost label="📚 세트" size="sm" onClick={() => setModal({ type: "set-lib" })}/>
          <BtnGhost label="+ 시리즈" size="sm" onClick={() => setModal({ type: "series-add", parentIp: ip })}/>
        </div>
      }/>
      {seriesList.length > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: 3, marginBottom: 10 }}>
          <span style={{ fontSize: 10, color: theme.muted, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", marginRight: 4 }}>정렬</span>
          <select value={serSortKey} onChange={e => setSerSortKey(e.target.value)} style={{
            height: 28, padding: "0 6px", border: `1px solid ${theme.border}`, borderRadius: 7,
            background: theme.sur2, color: theme.sub, fontSize: 11, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", outline: "none",
          }}>
            <option value="original">추가순</option>
            <option value="name">이름순</option>
            <option value="owned">수집률순</option>
            <option value="count">아이템수순</option>
          </select>
          <button onClick={() => setSerSortDir(d => d === "asc" ? "desc" : "asc")} title={serSortDir === "asc" ? "오름차순" : "내림차순"} style={{
            width: 28, height: 28, borderRadius: 7, border: `1px solid ${theme.border}`,
            background: theme.sur2, color: theme.sub, fontSize: 13, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>{serSortDir === "asc" ? "↑" : "↓"}</button>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
        {seriesList.length === 0 && (
          <Empty icon="📦" title="시리즈가 없습니다" sub="첫 시리즈를 추가하면 번호 패턴과 레어도를 정의할 수 있어요"/>
        )}
        {sortedSeries.map(o => (
          <SeriesRow key={o.s.id} series={o.s}
            items={o.items}
            ipColor={ip.color}
            onClick={() => onOpenSeries(o.s.id)}
          />
        ))}
      </div>

      {/* 시리즈 없는 아이템 */}
      {looseItems.length > 0 && (
        <>
          <SectionHeader title="시리즈 없는 아이템" subtitle={`${looseItems.length}개`}/>
          <div className="dogam-grid" style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
            gap: 10,
          }}>
            {looseItems.map(i => (
              <ItemCard key={i.id} item={i} ip={ip}
                density={density} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
                onClick={(it) => setModal({ type: "item-detail", item: it })}
                onToggleOwned={(it) => setModal({ type: "toggle-owned", item: it })}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ============ 카드 보기 ============
// 작은 이름:값 한 줄
const Field = ({ label, value, accent }) => {
  const theme = window.__theme || T;
  if (value == null || value === "") return null;
  return (
    <div style={{ display: "flex", gap: 6, fontSize: 11, lineHeight: 1.45 }}>
      <span style={{ color: theme.muted, flexShrink: 0, minWidth: 40 }}>{label}</span>
      <span style={{ color: accent || theme.text, fontWeight: 600, wordBreak: "break-all" }}>{value}</span>
    </div>
  );
};

// 카드 보기 셀 — 이미지(전부 보임, 축소) + 각 속성 이름:값 종합 표시
const ItemDataCard = ({ item, ip, series, onClick, onToggleOwned, currency }) => {
  const theme = window.__theme || T;
  const ipColor = ip?.color || theme.accent;
  const num = series ? genNum(series.numberPattern, item.sequence) : (item.sequence || "");
  const cur = currency ?? window.__currency ?? "원";
  const rc = (typeof getRarityMeta === "function" && getRarityMeta(ip, item.rarity)?.color)
    || (typeof rarityColor === "function" && rarityColor(item.rarity)) || theme.sub;
  return (
    <div onClick={() => onClick?.(item)} className="dogam-card" style={{
      background: theme.sur, border: `1px solid ${item.owned ? ipColor + "33" : theme.border}`,
      borderRadius: R.md, overflow: "hidden", cursor: "pointer", position: "relative",
      display: "flex", flexDirection: "column",
      boxShadow: SHADOW.sm,
      transition: `transform .15s ${MOTION.ease}, border-color .15s, box-shadow .2s`,
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = SHADOW.md; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = SHADOW.sm; }}>

      <div style={{ position: "relative", background: theme.sur3, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <ItemPlaceholder item={item} ip={ip} owned={item.owned} h={132} fit="contain"/>
        {item.rarity && <div style={{ position: "absolute", top: 6, left: 6 }}><RarityBadge ip={ip} name={item.rarity} solid size="sm"/></div>}
        <button onClick={(e) => { e.stopPropagation(); onToggleOwned?.(item); }} style={{
          position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: "50%",
          background: item.owned ? ipColor : "rgba(0,0,0,.55)",
          border: `1px solid ${item.owned ? ipColor : "rgba(255,255,255,.25)"}`,
          color: item.owned ? "#0a0a14" : "rgba(255,255,255,.7)",
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0,
          fontSize: 12, fontWeight: 900,
        }}>✓</button>
        {!item.owned && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.45)", pointerEvents: "none" }}/>}
      </div>
      <div style={{ padding: "9px 11px 11px", display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: item.owned ? theme.text : theme.sub, lineHeight: 1.3, wordBreak: "keep-all", overflowWrap: "anywhere" }}>
          {item.name || (num ? String(num) : "–")}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 2 }}>
          <Field label="번호" value={num ? String(num) : null}/>
          <Field label="캐릭터" value={item.character || null}/>
          <Field label="레어도" value={item.rarity || null} accent={rc}/>
          <Field label="종류" value={item.type ? `${CI[item.type] || ""} ${item.type}`.trim() : null}/>
          <Field label="가격" value={item.price ? formatPrice(item.price, cur) : null} accent={ipColor}/>
          <Field label="보유" value={item.owned ? `보유${item.quantity > 1 ? ` ×${item.quantity}` : ""}` : "미보유"} accent={item.owned ? ipColor : theme.muted}/>
          <Field label="상태" value={item.owned ? (item.condition || null) : null}/>
          <Field label="획득" value={item.owned ? (item.acquiredDate || null) : null}/>
          <Field label="출처" value={item.source || null}/>
          <Field label="태그" value={(item.tags || []).length ? (item.tags || []).join(", ") : null}/>
        </div>
      </div>
    </div>
  );
};

// ============ 시리즈 상세 (핵심 화면) ============
// ── 변형 그룹 렌더 ──
//  · 리스트: 인라인 아코디언(자연스러운 펼침, reflow 문제 없음)
//  · 그리드: 접힌 셀만 배치 + 클릭 시 변형 팝업 모달(그리드 reflow 0 → 클릭 위치 안 밀림)
const GroupedItems = ({ groups, viewMode, gridCols, ip, series, density, showNumbers, showTags, showPrice, currency, expanded, toggleGroup, onDetail, onToggleOwned, onOpenGroup }) => {
  const theme = window.__theme || T;
  const accent = ip?.color || theme.accent;
  const RBadge = (m, i) => {
    const c = (typeof getRarityMeta === "function" && getRarityMeta(ip, m.rarity)?.color)
      || (typeof rarityColor === "function" && rarityColor(m.rarity)) || theme.sub;
    return (
      <span key={m.id || i} title={m.rarity}
        style={{ fontSize: 10, fontWeight: 800, color: c, padding: "1px 5px", borderRadius: 5,
          background: `${c}22`, border: `1px solid ${c}66`, whiteSpace: "nowrap" }}>{m.rarity || "?"}</span>
    );
  };

  const body = viewMode === "list" ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {groups.map(g => {
        if (g.members.length <= 1)
          return <ItemRow key={g.key} item={g.rep} ip={ip} series={series} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency} onClick={onDetail} onToggleOwned={onToggleOwned}/>;
        const isOpen = expanded.has(g.key);
        return (
          <div key={g.key} style={{ border: `1px solid ${accent}55`, borderRadius: 10, overflow: "hidden", background: `${accent}0c` }}>
            <div onClick={() => toggleGroup(g.key)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", cursor: "pointer" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: accent, whiteSpace: "nowrap" }}>▦ {g.members.length}종</span>
              <span style={{ fontWeight: 700, color: theme.text, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>{g.rep.name || "(이름 없음)"}</span>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", flex: 1 }}>{g.members.slice(0, 3).map(RBadge)}{g.members.length > 3 && <span style={{ fontSize: 10, fontWeight: 800, color: theme.sub, padding: "1px 5px", borderRadius: 5, background: `${theme.sub}22`, border: `1px solid ${theme.sub}44`, whiteSpace: "nowrap" }}>＋{g.members.length - 3}</span>}</div>
              <span style={{ color: theme.sub }}>{isOpen ? "▴" : "▾"}</span>
            </div>
            {isOpen && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "0 10px 10px 13px", borderLeft: `3px solid ${accent}` }}>
                {g.members.map(m => <ItemRow key={m.id} item={m} ip={ip} series={series} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency} onClick={onDetail} onToggleOwned={onToggleOwned}/>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  ) : (
    <div className={"dogam-grid" + (density === "compact" ? " dogam-grid-compact" : "")} style={{ display: "grid", gridTemplateColumns: gridCols, gap: 10 }}>
      {groups.map(g => {
        if (g.members.length <= 1)
          return <ItemCard key={g.key} item={g.rep} ip={ip} series={series} density={density} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency} onClick={onDetail} onToggleOwned={onToggleOwned}/>;
        // 접힌 그룹 셀 — 클릭 시 변형 팝업(그리드 위치 고정). 배지+레어도칩으로 그룹임을 한눈에.
        return (
          <div key={g.key} onClick={() => onOpenGroup?.(g)}
            style={{ position: "relative", cursor: "pointer", borderRadius: 14, padding: 3, background: `${accent}14`, border: `1px solid ${accent}55` }}>
            {/* 래퍼가 팝업을 염 — ItemCard onClick 생략(보유 버튼은 stopPropagation). */}
            <ItemCard item={g.rep} ip={ip} series={series} density={density} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
              onToggleOwned={onToggleOwned}/>
            <div style={{ position: "absolute", top: 8, left: 8, padding: "2px 7px", borderRadius: 6, background: accent, color: "#0a0a14", fontSize: 10, fontWeight: 800, pointerEvents: "none" }}>▦ {g.members.length}종</div>
            <div style={{ display: "flex", gap: 3, flexWrap: "wrap", justifyContent: "center", padding: "5px 4px 2px" }}>{g.members.slice(0, 3).map(RBadge)}{g.members.length > 3 && <span style={{ fontSize: 10, fontWeight: 800, color: theme.sub, padding: "1px 5px", borderRadius: 5, background: `${theme.sub}22`, border: `1px solid ${theme.sub}44`, whiteSpace: "nowrap" }}>＋{g.members.length - 3}</span>}</div>
          </div>
        );
      })}
    </div>
  );

  return body;
};

// 변형 그룹 팝업 — 앱 모달 시스템(setModal)으로 렌더(전역 Esc 가드와 충돌 없음).
// db.items 에서 itemIds 로 최신 상태를 재조회 → 보유 토글이 실시간 반영.
const GroupVariantsModal = ({ db, itemIds, ip, series, density, showNumbers, showTags, showPrice, currency, onDetail, onToggleOwned, onClose }) => {
  const theme = window.__theme || T;
  const accent = ip?.color || theme.accent;
  const idSet = new Set(itemIds || []);
  const members = (db.items || []).filter(i => idSet.has(i.id));
  const gridCols = gridColsFor(density);
  const Overlay = window.Overlay, MH = window.MH, MB = window.MB;
  if (!Overlay) return null;
  const title = (members[0] && members[0].name) || "변형 그룹";
  return (
    <Overlay onClose={onClose} wide>
      <MH title={title} subtitle={`${members.length}종 · 같은 번호 변형`} accent={accent} onClose={onClose}/>
      <MB>
        <div className={"dogam-grid" + (density === "compact" ? " dogam-grid-compact" : "")} style={{ display: "grid", gridTemplateColumns: gridCols, gap: 10 }}>
          {members.map(m => (
            <ItemCard key={m.id} item={m} ip={ip} series={series} density={density}
              showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
              onClick={(it) => onDetail?.(it)}
              onToggleOwned={onToggleOwned}/>
          ))}
        </div>
      </MB>
    </Overlay>
  );
};

const SeriesDetailView = ({ series, ip, db, dispatch, onBack, setModal, density, viewMode, onSetViewMode, groupVariants = false, onSetGroupVariants, showNumbers = true, showTags = true, showPrice = true, currency }) => {
  const theme = window.__theme || T;
  // id 기준 dedup — 혹시 중복 id 항목이 쌓여도 그룹 배지 수와 실제 카드 수가 어긋나지 않게
  const allItems = (() => {
    const seen = new Set();
    return db.items.filter(i => {
      if (i.seriesId !== series.id) return false;
      if (i.id != null) { if (seen.has(i.id)) return false; seen.add(i.id); }
      return true;
    });
  })();
  const st = getStat(allItems);
  const wst = getWeightedStat(allItems, ip);

  const allRar = useMemo(() => series.rarities || getRarityNames(ip), [ip, series]);

  // P6: 이 시리즈의 원본 세트에 새 버전이 있으면 업데이트 제안
  const setUpdate = useMemo(() => {
    const a = series.appliedSet;
    if (!a || !a.setKey) return null;
    const src = (db.sets || []).find(s => s.setKey === a.setKey);
    return src && (src.version || 1) > (a.version || 1) ? src : null;
  }, [series, db.sets]);

  // 필터
  const [ownedFilter, setOwnedFilter] = _useS("all"); // all / owned / missing
  const [rarityFilter, setRarityFilter] = _useS(null);
  const [sortKey, setSortKey] = _useS("sequence"); // sequence / name / rarity / owned
  const [sortDir, setSortDir] = _useS("asc");
  const [search, setSearch] = _useS(""); // 이 시리즈에서 아이템 검색(이름·캐릭터·번호)

  // 모바일(≤520px): 필터/정렬은 바텀시트, 2차 액션은 ⋯ 메뉴로 점진 공개(정보 과밀 완화)
  const [isMobile, setIsMobile] = _useS(() => typeof window !== "undefined" && window.innerWidth <= 520);
  _useE(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 520);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const [filterSheet, setFilterSheet] = _useS(false);
  const [moreMenu, setMoreMenu] = _useS(false);
  const [rarityMenu, setRarityMenu] = _useS(false); // 데스크톱 레어도 드롭다운(접기)
  const activeFilterCount = (ownedFilter !== "all" ? 1 : 0) + (rarityFilter ? 1 : 0);
  const menuItemStyle = {
    display: "block", width: "100%", textAlign: "left", padding: "9px 12px",
    borderRadius: 7, border: "none", background: "transparent", color: theme.text,
    fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
  };
  // 아이템 추가 분할 버튼: ＋(바로 추가) + 붙은 ▾ 드롭다운(대량 추가·일괄 편집·세트 업데이트)
  const renderItemActions = (h) => (
    <div style={{ display: "flex", position: "relative" }}>
      <button type="button" title="아이템 추가" onClick={() => setModal({ type: "item-add", parentSeries: series, parentIp: ip })} style={{
        height: h, padding: "0 10px", borderRadius: "7px 0 0 7px",
        border: `1px solid ${theme.border}`, borderRight: "none",
        background: theme.sur2, color: theme.text, fontSize: 15, fontWeight: 800,
        cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "center",
      }}>＋</button>
      <button type="button" title="대량 추가 · 일괄 편집" onClick={() => setMoreMenu(v => !v)} style={{
        width: 22, height: h, borderRadius: "0 7px 7px 0", border: `1px solid ${theme.border}`,
        background: moreMenu ? (ip?.color || theme.accent) : theme.sur2,
        color: moreMenu ? "#0a0a14" : theme.sub, fontSize: 10,
        cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "center",
      }}>▾</button>
      {moreMenu && (
        <>
          <div onClick={() => setMoreMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }}/>
          <div style={{
            position: "absolute", right: 0, top: h + 4, zIndex: 41, minWidth: 160,
            background: theme.sur, border: `1px solid ${theme.border}`, borderRadius: 10,
            boxShadow: "0 12px 30px rgba(0,0,0,.5)", overflow: "hidden", padding: 4,
          }}>
            <button type="button" onClick={() => { setMoreMenu(false); setModal({ type: "item-bulk", parentSeries: series, parentIp: ip }); }} style={menuItemStyle}>⊞ 대량 추가</button>
            <button type="button" onClick={() => { setMoreMenu(false); setModal({ type: "item-bulk-edit", parentSeries: series, parentIp: ip }); }} style={menuItemStyle}>✎ 일괄 편집</button>
            {setUpdate && <button type="button" onClick={() => { setMoreMenu(false); setModal({ type: "set-apply", item: setUpdate, parentSeries: series }); }} style={menuItemStyle}>⬆ 세트 업데이트 v{setUpdate.version}</button>}
          </div>
        </>
      )}
    </div>
  );

  const activeLanguage = window.DogamI18n?.getLanguage?.() || "ko";
  const filtered = useMemo(() => {
    const q = search.trim();
    const matchesSearch = window.DogamI18n?.matchesSearch || ((values, query) => {
      const needle = String(query || "").toLowerCase();
      return values.some(v => String(v ?? "").toLowerCase().includes(needle));
    });
    const list = allItems.filter(i => {
      if (ownedFilter === "owned" && !i.owned) return false;
      if (ownedFilter === "missing" && i.owned) return false;
      if (rarityFilter && i.rarity !== rarityFilter) return false;
      if (q) {
        const num = genNum(series.numberPattern, i.sequence);
        if (!matchesSearch([i.name, i.character, num, i.rarity, i.type, ...(i.tags || [])], q, activeLanguage)) return false;
      }
      return true;
    });
    return sortItemsByKey(list, sortKey, sortDir, () => ip, (it) => genNum(series.numberPattern, it.sequence));
  }, [allItems, ownedFilter, rarityFilter, sortKey, sortDir, ip, series, search, activeLanguage]);

  // ── 그룹 보기 (동일 번호/이름·다른 레어도 묶기) ──────────
  const [expanded, setExpanded] = _useS(() => new Set());
  const toggleGroup = (k) => setExpanded(prev => {
    const n = new Set(prev);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });
  // 그룹 키: 순번이 있으면 순번, 없으면 이름, 둘 다 없으면 단독(id)
  const groupKey = (it) => {
    const seq = it.sequence;
    if (seq !== "" && seq != null && !Number.isNaN(Number(seq)) && Number(seq) !== 0) return `seq:${Number(seq)}`;
    const nm = (it.name || "").trim();
    return nm ? `name:${nm.toLowerCase()}` : `id:${it.id}`;
  };
  const groups = useMemo(() => {
    if (!groupVariants) return [];
    const map = new Map();
    for (const it of filtered) {
      const k = groupKey(it);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(it);
    }
    const arr = [];
    for (const [key, members] of map) {
      // 대표 = 보유한 것 중 최상위 레어도. (보유 우선 → 그 안에서 가중치 최대)
      //  보유한 게 하나도 없으면 전체 최상위 레어도로 폴백(대표가 비지 않도록).
      const rep = members.slice().sort((a, b) => {
        const o = (b.owned ? 1 : 0) - (a.owned ? 1 : 0);
        if (o) return o;
        return (getRarityWeight(ip, b.rarity) || 0) - (getRarityWeight(ip, a.rarity) || 0);
      })[0];
      arr.push({ key, rep, members });
    }
    // 그룹 정렬: 대표 아이템을 현재 정렬(filtered) 순서대로
    const order = new Map(filtered.map((it, i) => [it.id, i]));
    arr.sort((a, b) => (order.get(a.rep.id) ?? 0) - (order.get(b.rep.id) ?? 0));
    return arr;
  }, [filtered, groupVariants, ip]);

  const gridCols = gridColsFor(density);

  return (
    <div>
      {/* 시리즈 헤더 */}
      <div style={{
        background: theme.sur,
        border: `1px solid ${theme.border}`,
        borderRadius: 16, padding: 18,
        marginBottom: 16, position: "relative", overflow: "hidden",
      }}>
        <BannerBg src={series.banner} position={series.bannerPosition} bgColor={theme.sur}/>
        <div style={{
          position: "absolute", left: 0, top: 0, bottom: 0,
          width: 3, background: ip?.color,
        }}/>
        {/* position: relative로 BannerBg(absolute) 위에 콘텐츠 적층 */}
        <div style={{ position: "relative" }}>
          <button onClick={onBack} style={{
            background: "transparent", border: "none", color: theme.sub,
            cursor: "pointer", fontSize: 12, padding: 0, marginBottom: 8,
            display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "inherit",
          }}>‹ {ip?.name}</button>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            {series.thumbnail && (
              <div style={{
                width: 72, height: 72, borderRadius: 10,
                overflow: "hidden", flexShrink: 0,
                border: `1px solid ${theme.border}`,
              }}>
                <img src={series.thumbnail} alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </div>
            )}
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: theme.text, letterSpacing: -0.5, margin: "0 0 6px" }}>{series.name}</h1>
              <div style={{ display: "flex", gap: 12, fontSize: 12, color: theme.sub, marginBottom: 10 }}>
                {series.releaseDate && <span>📅 {series.releaseDate}</span>}
                {series.numberPattern?.prefix && (
                  <span style={{ fontFamily: "ui-monospace, monospace", color: ip?.color }}>
                    {series.numberPattern.prefix}{series.numberPattern.digits ? "0".repeat(series.numberPattern.digits) : ""}
                  </span>
                )}
              </div>
            </div>
            <IconBtn icon="✎" label="시리즈 수정" onClick={() => setModal({ type: "series-edit", item: series, parentIp: ip })}/>
          </div>

          {/* 진행 */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: theme.sub, fontWeight: 600, letterSpacing: 0.3 }}>수집률</span>
                <span style={{ fontSize: 13, color: ip?.color, fontWeight: 800 }}>
                  {st.owned}<span style={{ color: theme.muted, fontWeight: 500 }}>/{st.total}</span>
                  <span style={{ marginLeft: 6, fontSize: 11 }}>· {st.pct}%</span>
                  {wst.weightedPct !== st.pct && (
                    <span style={{
                      marginLeft: 8, fontSize: 10,
                      color: theme.sub, fontWeight: 600,
                      padding: "1px 6px",
                      background: theme.sur2, borderRadius: 4,
                    }} title="레어도 가중치 적용">가중 {wst.weightedPct}%</span>
                  )}
                </span>
              </div>
              <PBar pct={st.pct} color={ip?.color} h={5}/>
            </div>
          </div>

          {/* 레어도 분포 (시각화) */}
          {allRar.length > 0 && (
            <RarityBreakdown ip={ip} items={allItems} rarities={allRar} accent={ip?.color}/>
          )}
        </div>
      </div>

      {/* 이 시리즈에서 아이템 검색 (이름·캐릭터·번호) */}
      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="🔍 이 시리즈에서 아이템 검색 (이름·캐릭터·번호)"
        style={{
          width: "100%", height: 36, padding: "0 12px", boxSizing: "border-box",
          borderRadius: 8, border: `1px solid ${theme.border}`, background: theme.sur2,
          color: theme.text, fontSize: 13, fontFamily: "inherit", outline: "none", marginBottom: 10,
        }}
        onFocus={e => e.target.style.borderColor = ip?.color || theme.accent}
        onBlur={e => e.target.style.borderColor = theme.border}
      />
      {/* 필터 바 (데스크톱) */}
      {!isMobile && (
      <div style={{
        display: "flex", gap: 6, flexWrap: "wrap",
        marginBottom: 12, alignItems: "center",
      }}>
        <OwnedFilter value={ownedFilter} onChange={setOwnedFilter} stat={st} color={ip?.color}/>
        {allRar.length > 0 && (
          <>
            <div style={{ width: 1, height: 18, background: theme.border, margin: "0 4px" }}/>
            {/* 레어도 — 접어서 드롭다운으로(개수 많아도 한 줄 유지) */}
            <div style={{ position: "relative" }}>
              <button type="button" onClick={() => setRarityMenu(v => !v)} style={{
                display: "inline-flex", alignItems: "center", gap: 5, height: 28, padding: "0 10px",
                borderRadius: 7, border: `1px solid ${rarityFilter ? getRarityColor(ip, rarityFilter) : theme.border}`,
                background: theme.sur2, color: rarityFilter ? getRarityColor(ip, rarityFilter) : theme.sub,
                fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit",
              }}>
                레어도{rarityFilter ? `: ${rarityFilter}` : ""}
                <span style={{ fontSize: 10 }}>▾</span>
              </button>
              {rarityMenu && (
                <>
                  <div onClick={() => setRarityMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }}/>
                  <div style={{
                    position: "absolute", left: 0, top: 34, zIndex: 41,
                    background: theme.sur, border: `1px solid ${theme.border}`, borderRadius: 10,
                    boxShadow: "0 12px 30px rgba(0,0,0,.5)", padding: 8, width: 320, maxWidth: "80vw", maxHeight: 280, overflowY: "auto",
                    display: "flex", flexWrap: "wrap", gap: 6,
                  }}>
                    <FilterBtn label="전체" active={!rarityFilter} color={ip?.color} onClick={() => { setRarityFilter(null); setRarityMenu(false); }}/>
                    {allRar.map(r => (
                      <FilterBtn key={r} label={r} active={rarityFilter === r} color={getRarityColor(ip, r)}
                        onClick={() => { setRarityFilter(rarityFilter === r ? null : r); setRarityMenu(false); }}
                        count={allItems.filter(i => i.rarity === r).length}/>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <div style={{ flex: 1 }}/>
        {/* 변형 그룹 묶기 토글 (그리드·리스트와 독립) */}
        <button type="button" title="같은 번호의 레어도 변형을 그룹으로 묶기"
          onClick={() => onSetGroupVariants?.(!groupVariants)}
          style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            height: 28, padding: "0 9px", marginRight: 2, borderRadius: 7,
            border: `1px solid ${groupVariants ? (ip?.color || theme.accent) : theme.border}`,
            background: groupVariants ? (ip?.color || theme.accent) : theme.sur2,
            color: groupVariants ? "#0a0a14" : theme.sub, fontWeight: 700,
            fontSize: 12, cursor: "pointer", fontFamily: "inherit",
          }}>▦ 그룹</button>
        {/* 뷰 전환 */}
        <ViewToggle value={viewMode} onChange={onSetViewMode} color={ip?.color}/>
        {/* 정렬 */}
        <SortControl sortKey={sortKey} sortDir={sortDir} onKeyChange={setSortKey} onToggleDir={() => setSortDir(d => d === "asc" ? "desc" : "asc")}/>
        {/* 아이템 추가(＋) + 붙은 드롭다운(▾): 대량 추가·일괄 편집·세트 업데이트 */}
        {renderItemActions(28)}
      </div>
      )}

      {/* 필터 바 (모바일 컴팩트) — 필터 시트 + 뷰토글 + ⋯ 메뉴 */}
      {isMobile && (
        <div style={{ display: "flex", gap: 6, marginBottom: 12, alignItems: "center" }}>
          <button type="button" onClick={() => setFilterSheet(true)} style={{
            display: "inline-flex", alignItems: "center", gap: 6, height: 32, padding: "0 12px",
            borderRadius: 8, border: `1px solid ${activeFilterCount ? (ip?.color || theme.accent) : theme.border}`,
            background: theme.sur2, color: activeFilterCount ? (ip?.color || theme.accent) : theme.sub,
            fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit",
          }}>
            ⌗ 필터
            {activeFilterCount > 0 && <span style={{ background: ip?.color || theme.accent, color: "#0a0a14", borderRadius: 999, padding: "0 6px", fontSize: 11, fontWeight: 800 }}>{activeFilterCount}</span>}
            <span style={{ fontSize: 10 }}>▾</span>
          </button>
          <div style={{ flex: 1 }}/>
          <ViewToggle value={viewMode} onChange={onSetViewMode} color={ip?.color} w={32} h={32}/>
          {renderItemActions(32)}
        </div>
      )}

      {/* 모바일 필터·정렬 바텀시트 (Overlay sheet 재사용) */}
      {isMobile && filterSheet && window.Overlay && (
        <window.Overlay sheet onClose={() => setFilterSheet(false)}>
          <window.MH title="필터 · 정렬" accent={ip?.color} onClose={() => setFilterSheet(false)}/>
          <window.MB>
            <div style={{ fontSize: 11, fontWeight: 700, color: theme.sub, margin: "2px 0 8px" }}>보유</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
              <OwnedFilter value={ownedFilter} onChange={setOwnedFilter} stat={st} color={ip?.color}/>
            </div>
            {allRar.length > 0 && (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: theme.sub, margin: "2px 0 8px" }}>레어도</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                  {allRar.map(r => (
                    <FilterBtn key={r} label={r} active={rarityFilter === r} color={getRarityColor(ip, r)}
                      onClick={() => setRarityFilter(rarityFilter === r ? null : r)}
                      count={allItems.filter(i => i.rarity === r).length}/>
                  ))}
                </div>
              </>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
              <span style={{ fontSize: 13, color: theme.text, fontWeight: 600 }}>변형 그룹 묶기</span>
              <button type="button" onClick={() => onSetGroupVariants?.(!groupVariants)} style={{
                height: 30, padding: "0 12px", borderRadius: 7,
                border: `1px solid ${groupVariants ? (ip?.color || theme.accent) : theme.border}`,
                background: groupVariants ? (ip?.color || theme.accent) : theme.sur2,
                color: groupVariants ? "#0a0a14" : theme.sub, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit",
              }}>▦ {groupVariants ? "켜짐" : "꺼짐"}</button>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontSize: 13, color: theme.text, fontWeight: 600 }}>정렬</span>
              <SortControl sortKey={sortKey} sortDir={sortDir} onKeyChange={setSortKey} onToggleDir={() => setSortDir(d => d === "asc" ? "desc" : "asc")} h={32}/>
            </div>
          </window.MB>
        </window.Overlay>
      )}

      {/* 아이템 그리드 */}
      {filtered.length === 0 ? (
        <Empty icon="🔍" title="조건에 맞는 아이템이 없어요" sub="필터를 조정해보세요"/>
      ) : viewMode === "card" ? (
        <div className="dogam-grid dogam-grid-card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10 }}>
          {/* 카드 뷰도 변형 그룹 존중 — 단일은 그냥 카드, 다중은 ▦ 그룹 카드(클릭 시 변형 팝업) */}
          {(groupVariants ? groups : filtered.map(i => ({ key: i.id, rep: i, members: [i] }))).map(g => {
            const onToggleOwned = (it) => dispatch({ type: "TOGGLE_OWNED", payload: it });
            if (g.members.length <= 1) {
              return <ItemDataCard key={g.key} item={g.rep} ip={ip} series={series} currency={currency}
                onClick={(it) => setModal({ type: "item-detail", item: it })} onToggleOwned={onToggleOwned}/>;
            }
            const gc = ip?.color || theme.accent;
            return (
              <div key={g.key}
                onClick={() => setModal({ type: "group-variants", itemIds: g.members.map(m => m.id), parentIp: ip, parentSeries: series, density, showNumbers, showTags, showPrice, currency })}
                style={{ position: "relative", cursor: "pointer", borderRadius: R.md, padding: 3, background: `${gc}14`, border: `1px solid ${gc}55` }}>
                {/* onClick 미전달 → 카드 클릭이 래퍼로 버블 → 변형 팝업 */}
                <ItemDataCard item={g.rep} ip={ip} series={series} currency={currency} onToggleOwned={onToggleOwned}/>
                <div style={{ position: "absolute", top: 8, left: 8, padding: "2px 8px", borderRadius: 6, background: gc, color: "#0a0a14", fontSize: 11, fontWeight: 800, pointerEvents: "none", zIndex: 1 }}>▦ {g.members.length}종</div>
              </div>
            );
          })}
        </div>
      ) : groupVariants ? (
        <GroupedItems
          groups={groups} viewMode={viewMode} gridCols={gridCols}
          ip={ip} series={series} density={density}
          showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
          expanded={expanded} toggleGroup={toggleGroup}
          onDetail={(it) => setModal({ type: "item-detail", item: it })}
          onToggleOwned={(it) => dispatch({ type: "TOGGLE_OWNED", payload: it })}
          onOpenGroup={(g) => setModal({ type: "group-variants", itemIds: g.members.map(m => m.id), parentIp: ip, parentSeries: series, density, showNumbers, showTags, showPrice, currency })}
        />
      ) : viewMode === "list" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {filtered.map(i => (
            <ItemRow key={i.id} item={i} ip={ip} series={series}
              showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
              onClick={(it) => setModal({ type: "item-detail", item: it })}
              onToggleOwned={(it) => dispatch({ type: "TOGGLE_OWNED", payload: it })}
            />
          ))}
        </div>
      ) : (
        <div className={"dogam-grid" + (density === "compact" ? " dogam-grid-compact" : "")} style={{ display: "grid", gridTemplateColumns: gridCols, gap: 10 }}>
          {filtered.map(i => (
            <ItemCard key={i.id} item={i} ip={ip} series={series}
              density={density} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency}
              onClick={(it) => setModal({ type: "item-detail", item: it })}
              onToggleOwned={(it) => dispatch({ type: "TOGGLE_OWNED", payload: it })}
            />
          ))}
        </div>
      )}

    </div>
  );
};

// ============ 레어도 분포 시각화 ============
const RarityBreakdown = ({ ip, items, rarities, accent }) => {
  const theme = window.__theme || T;
  // 접힘 상태를 저장(전역 선호) — 한 번 접으면 다음에도 접힌 채 유지
  const RB_LS = "dogam_rarbreak_open";
  const [open, setOpen] = React.useState(() => { try { return localStorage.getItem(RB_LS) !== "0"; } catch (e) { return true; } });
  if (items.length === 0) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <button
        onClick={() => setOpen(v => { const nv = !v; try { localStorage.setItem(RB_LS, nv ? "1" : "0"); } catch (e) {} return nv; })}
        style={{
          display: "flex", alignItems: "center", gap: 6, width: "100%",
          background: "none", border: "none", padding: "0 0 6px", cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        <span style={{ fontSize: 10, color: theme.sub, fontWeight: 600, letterSpacing: 0.3, textTransform: "uppercase" }}>레어도 수집 현황</span>
        <span style={{ fontSize: 10, color: theme.muted, marginLeft: "auto" }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {rarities.map(r => {
            const inRar = items.filter(i => i.rarity === r);
            if (inRar.length === 0) return null;
            const owned = inRar.filter(i => i.owned).length;
            const pct = inRar.length ? (owned / inRar.length) * 100 : 0;
            const meta = getRarityMeta(ip, r);
            const c = meta?.color || rarityColor(r);
            return (
              <div key={r} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 64, display: "flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: c, textTransform: "uppercase", letterSpacing: 0.3 }}>
                  {meta?.icon && <span style={{ fontSize: 11 }}>{meta.icon}</span>}
                  <span>{r}</span>
                </div>
                <div style={{ flex: 1 }}>
                  <PBar pct={pct} color={c} h={6} bg={theme.sur2}/>
                </div>
                <div style={{ width: 44, textAlign: "right", fontSize: 10, color: theme.sub, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                  {owned}/{inRar.length}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============ 앨범 탭 ============
const AlbumTab = ({ db, onOpenAlbum, setModal }) => {
  const theme = window.__theme || T;

  return (
    <div>
      <SectionHeader title="📚 내 앨범" subtitle={`${db.albums.length}개`} cta={
        <BtnGhost label="+ 새 앨범" size="sm" onClick={() => setModal({ type: "album-add" })}/>
      }/>

      {db.albums.length === 0 ? (
        <Empty icon="📚" title="앨범이 없어요" sub="아이템을 내 맥락으로 자유롭게 묶어보세요"
          cta={<BtnPrimary label="첫 앨범 만들기" onClick={() => setModal({ type: "album-add" })}/>}
        />
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 12,
        }}>
          {db.albums.map(a => (
            <AlbumCard key={a.id} album={a} db={db} onClick={() => onOpenAlbum(a.id)} setModal={setModal}/>
          ))}
        </div>
      )}
    </div>
  );
};

const AlbumCard = ({ album, db, onClick, setModal }) => {
  const theme = window.__theme || T;
  const refs = db.albumRefs.filter(r => r.albumId === album.id);
  const items = refs.map(r => db.items.find(i => i.id === r.itemId)).filter(Boolean);
  const st = getStat(items);

  // 커버 — 4장 미리보기
  const previewItems = items.slice(0, 4);

  return (
    <div onClick={onClick} className="dogam-album-card" style={{
      background: theme.sur,
      border: `1px solid ${theme.border}`,
      borderRadius: 14,
      overflow: "hidden",
      cursor: "pointer",
      transition: "transform .15s, border-color .15s, box-shadow .2s",
      display: "flex", flexDirection: "column",
    }}>
      {/* 커버 — 썸네일 or 미니 그리드 */}
      {album.thumbnail ? (
        <div style={{ height: 130, overflow: "hidden" }}>
          <img src={album.thumbnail} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}/>
        </div>
      ) : (
        <div style={{
          background: theme.sur2,
          height: 130,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 2,
          padding: 2,
        }}>
          {previewItems.length === 0 && (
            <div style={{
              gridColumn: "1/-1", gridRow: "1/-1",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: theme.muted, fontSize: 11,
            }}>📚 비어있음</div>
          )}
          {previewItems.map(i => {
            const ip = db.ips.find(x => x.id === i.ipId);
            return (
              <div key={i.id} style={{ overflow: "hidden", borderRadius: 4 }}>
                <ItemPlaceholder item={i} ip={ip} owned={i.owned} h={62}/>
              </div>
            );
          })}
          {previewItems.length === 1 && Array.from({length: 3}).map((_, idx) => (
            <div key={idx} style={{ background: theme.sur3, borderRadius: 4 }}/>
          ))}
          {previewItems.length === 2 && Array.from({length: 2}).map((_, idx) => (
            <div key={idx} style={{ background: theme.sur3, borderRadius: 4 }}/>
          ))}
          {previewItems.length === 3 && Array.from({length: 1}).map((_, idx) => (
            <div key={idx} style={{ background: theme.sur3, borderRadius: 4 }}/>
          ))}
        </div>
      )}

      <div style={{ padding: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: theme.text, marginBottom: 4 }}>{album.name}</div>
        {album.description && (
          <div style={{ fontSize: 11, color: theme.sub, marginBottom: 10, lineHeight: 1.4 }}>{album.description}</div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 10, color: theme.sub, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.3 }}>수집률</span>
          <span style={{ fontSize: 11, color: theme.accent, fontWeight: 700 }}>
            {st.owned}<span style={{ color: theme.muted, fontWeight: 500 }}>/{st.total}</span> · {st.pct}%
          </span>
        </div>
        <PBar pct={st.pct} color={theme.accent} h={3}/>
      </div>
    </div>
  );
};

// ============ 앨범 상세 ============
const AlbumDetailView = ({ album, db, dispatch, onBack, setModal, density, showNumbers = true, showTags = true, showPrice = true, currency, showToast }) => {
  const theme = window.__theme || T;
  const refs = db.albumRefs.filter(r => r.albumId === album.id);
  const allItems = refs.map(r => db.items.find(i => i.id === r.itemId)).filter(Boolean);
  const st = getStat(allItems);

  const [groupBy, setGroupBy] = _useS("none"); // none / ip / series / type
  const [ownedFilter, setOwnedFilter] = _useS("all"); // all / owned / missing
  const [albumView, setAlbumView] = _useS("grid"); // grid / list / card (앨범 자체 보기 — 시리즈와 독립)
  // 정렬: 마스터 시리즈와 동일 기준(번호/이름/레어도/보유/가격 + 방향) 재사용
  const [sortKey, setSortKey] = _useS("sequence");
  const [sortDir, setSortDir] = _useS("asc");
  const items = useMemo(() => allItems.filter(i => {
    if (ownedFilter === "owned" && !i.owned) return false;
    if (ownedFilter === "missing" && i.owned) return false;
    return true;
  }), [allItems, ownedFilter]);
  const sortedItems = useMemo(
    () => sortItemsByKey(
      items, sortKey, sortDir,
      (it) => db.ips.find(x => x.id === it.ipId),
      (it) => genNum((db.series.find(x => x.id === it.seriesId) || {}).numberPattern, it.sequence)
    ),
    [items, sortKey, sortDir, db.ips, db.series]
  );

  const grouped = useMemo(() => {
    if (groupBy === "none") return [["", sortedItems]];
    if (groupBy === "ip") {
      const map = {};
      sortedItems.forEach(i => {
        const ip = db.ips.find(x => x.id === i.ipId);
        const k = ip?.name || "기타";
        (map[k] = map[k] || []).push(i);
      });
      return Object.entries(map);
    }
    if (groupBy === "series") {
      const map = {};
      sortedItems.forEach(i => {
        const s = db.series.find(x => x.id === i.seriesId);
        const k = s?.name || "시리즈 없음";
        (map[k] = map[k] || []).push(i);
      });
      return Object.entries(map);
    }
    if (groupBy === "type") {
      const map = {};
      sortedItems.forEach(i => {
        (map[i.type] = map[i.type] || []).push(i);
      });
      return Object.entries(map);
    }
    return [["", sortedItems]];
  }, [sortedItems, groupBy, db]);

  return (
    <div>
      <div style={{
        background: theme.sur,
        border: `1px solid ${theme.border}`,
        borderRadius: 16, padding: 18,
        marginBottom: 16, position: "relative", overflow: "hidden",
      }}>
        <BannerBg src={album.banner} position={album.bannerPosition} bgColor={theme.sur}/>
        <div style={{
          position: "absolute", left: 0, top: 0, bottom: 0,
          width: 3, background: theme.accent,
        }}/>
        <button onClick={onBack} style={{
          background: "transparent", border: "none", color: theme.sub,
          cursor: "pointer", fontSize: 12, padding: 0, marginBottom: 8,
          display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "inherit",
          position: "relative",
        }}>‹ 앨범 목록</button>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, position: "relative" }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: theme.text, letterSpacing: -0.5, margin: "0 0 4px" }}>{album.name}</h1>
            {album.description && <div style={{ fontSize: 12, color: theme.sub, marginBottom: 10 }}>{album.description}</div>}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <IconBtn icon="🔗" label="앨범 공유" onClick={() => setModal({ type: "album-share", item: album })}/>
            <IconBtn icon="✎" label="앨범 수정" onClick={() => setModal({ type: "album-edit", item: album })}/>
          </div>
        </div>
        <div style={{ marginTop: 4, position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: theme.sub, fontWeight: 600 }}>이 앨범 수집률</span>
            <span style={{ fontSize: 13, color: theme.accent, fontWeight: 800 }}>
              {st.owned}<span style={{ color: theme.muted, fontWeight: 500 }}>/{st.total}</span>
              <span style={{ marginLeft: 6, fontSize: 11 }}>· {st.pct}%</span>
            </span>
          </div>
          <PBar pct={st.pct} color={theme.accent} h={5}/>
        </div>
      </div>

      {/* 컨트롤 바 */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
        <span style={{ fontSize: 10, color: theme.muted, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", marginRight: 4 }}>묶어보기</span>
        <FilterBtn label="없음" active={groupBy === "none"} onClick={() => setGroupBy("none")}/>
        <FilterBtn label="IP별" active={groupBy === "ip"} onClick={() => setGroupBy("ip")}/>
        <FilterBtn label="시리즈별" active={groupBy === "series"} onClick={() => setGroupBy("series")}/>
        <FilterBtn label="종류별" active={groupBy === "type"} onClick={() => setGroupBy("type")}/>
        <div style={{ width: 1, height: 18, background: theme.border, margin: "0 4px" }}/>
        <OwnedFilter value={ownedFilter} onChange={setOwnedFilter} stat={st} color={theme.accent}/>
        <div style={{ flex: 1 }}/>
        {/* 정렬 — 마스터 시리즈와 동일 기준 */}
        <SortControl sortKey={sortKey} sortDir={sortDir} onKeyChange={setSortKey} onToggleDir={() => setSortDir(d => d === "asc" ? "desc" : "asc")}/>
        {/* 보기 전환 — 그리드/리스트/카드 (앨범 자체, 시리즈와 독립) */}
        <ViewToggle value={albumView} onChange={setAlbumView}/>
        <BtnGhost label="+ 담기" size="sm" onClick={() => setModal({ type: "album-pick", item: album })}/>
      </div>

      {allItems.length === 0 ? (
        <Empty icon="📚" title="이 앨범은 비어있어요" sub="마스터에서 아이템을 골라 담아보세요"
          cta={<BtnPrimary label="아이템 담기" onClick={() => setModal({ type: "album-pick", item: album })}/>}
        />
      ) : (
        grouped.map(([gname, gitems]) => {
          const renderItem = (i) => {
            const ip = db.ips.find(x => x.id === i.ipId);
            const s = db.series.find(x => x.id === i.seriesId);
            const onClick = (it) => setModal({ type: "item-detail", item: it, fromAlbum: album });
            const onToggleOwned = (it) => dispatch({ type: "TOGGLE_OWNED", payload: it });
            if (albumView === "list") return <ItemRow key={i.id} item={i} ip={ip} series={s} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency} onClick={onClick} onToggleOwned={onToggleOwned}/>;
            if (albumView === "card") return <ItemDataCard key={i.id} item={i} ip={ip} series={s} currency={currency} onClick={onClick} onToggleOwned={onToggleOwned}/>;
            return <ItemCard key={i.id} item={i} ip={ip} series={s} density={density} showNumbers={showNumbers} showTags={showTags} showPrice={showPrice} currency={currency} onClick={onClick} onToggleOwned={onToggleOwned}/>;
          };
          return (
            <div key={gname || "__"} style={{ marginBottom: 20 }}>
              {gname && (
                <div style={{ fontSize: 12, fontWeight: 700, color: theme.sub, marginBottom: 8, letterSpacing: 0.3, textTransform: "uppercase" }}>
                  {gname} <span style={{ color: theme.muted, fontWeight: 600 }}>· {gitems.length}</span>
                </div>
              )}
              {albumView === "list" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{gitems.map(renderItem)}</div>
              ) : (
                <div className={albumView === "card" ? "dogam-grid dogam-grid-card" : "dogam-grid" + (density === "compact" ? " dogam-grid-compact" : "")} style={{
                  display: "grid",
                  gridTemplateColumns: albumView === "card" ? "repeat(auto-fill, minmax(230px, 1fr))" : "repeat(auto-fill, minmax(130px, 1fr))",
                  gap: 10,
                }}>
                  {gitems.map(renderItem)}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* 소유자: 공유 앨범에 달린 댓글 — 링크 없이 여기서 열람·답글·삭제 */}
      {window.AlbumOwnerComments && <window.AlbumOwnerComments album={album} showToast={showToast}/>}
    </div>
  );
};

Object.assign(window, {
  ItemCard, ItemRow, IpCard, SeriesRow, SectionHeader,
  MasterTab, IpDetailView, SeriesDetailView, RarityBreakdown,
  AlbumTab, AlbumCard, AlbumDetailView,
  GroupVariantsModal,
  ViewToggle, SortControl, OwnedFilter, sortItemsByKey, gridColsFor,
});
