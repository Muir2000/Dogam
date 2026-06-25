import db from "./connection.js";

const BUILTIN_STANDARDS = [
  {
    std_key: "ygo", label: "유희왕", emoji: "⚔️", w: 59, h: 86,
    color: "#c9a84c", desc: "유희왕 오피셜 카드 (59×86mm)", sort_order: 1,
    layers: JSON.stringify([
      { id: "ly-ygo-0", label: "이너 (0중)", color: "#4ecb71", wMin: 60, wMax: 62, hMin: 87, hMax: 89, range: "W 60–62 / H 87–89mm", desc: "카드에 밀착 — 이너 슬리브용", sort_order: 0 },
      { id: "ly-ygo-1", label: "1중 직접",  color: "#c9a84c", wMin: 62, wMax: 67, hMin: 88, hMax: 93, range: "W 62–67 / H 88–93mm", desc: "카드에 단독 장착",              sort_order: 1 },
      { id: "ly-ygo-2", label: "2중 outer", color: "#4a9eff", wMin: 64, wMax: 71, hMin: 90, hMax: 97, range: "W 64–71 / H 90–97mm", desc: "이너(~62×88) 위에 장착",       sort_order: 2 },
    ]),
  },
  {
    std_key: "std", label: "매직 / 포켓몬 (표준)", emoji: "🔮", w: 63, h: 88,
    color: "#4a9eff", desc: "Magic: The Gathering / 포켓몬 TCG 표준 (63×88mm)", sort_order: 2,
    layers: JSON.stringify([
      { id: "ly-std-0", label: "이너 (0중)", color: "#4ecb71", wMin: 64, wMax: 66, hMin: 89, hMax: 91,  range: "W 64–66 / H 89–91mm",  desc: "카드에 밀착 — 이너용", sort_order: 0 },
      { id: "ly-std-1", label: "1중 직접",  color: "#c9a84c", wMin: 66, wMax: 70, hMin: 91, hMax: 95,  range: "W 66–70 / H 91–95mm",  desc: "카드에 단독 장착",     sort_order: 1 },
      { id: "ly-std-2", label: "2중 outer", color: "#4a9eff", wMin: 68, wMax: 74, hMin: 93, hMax: 100, range: "W 68–74 / H 93–100mm", desc: "이너 위에 장착",        sort_order: 2 },
    ]),
  },
  {
    std_key: "mini", label: "미니 유럽 (스몰)", emoji: "🃏", w: 44, h: 68,
    color: "#4ecb71", desc: "미니 카드 유럽 사이즈 (44×68mm)", sort_order: 3,
    layers: JSON.stringify([
      { id: "ly-mini-0", label: "이너 (0중)", color: "#4ecb71", wMin: 45, wMax: 46, hMin: 69, hMax: 70, range: "W 45–46 / H 69–70mm", desc: "카드에 밀착", sort_order: 0 },
      { id: "ly-mini-1", label: "1중 직접",  color: "#c9a84c", wMin: 46, wMax: 50, hMin: 70, hMax: 74, range: "W 46–50 / H 70–74mm", desc: "단독 장착",   sort_order: 1 },
      { id: "ly-mini-2", label: "2중 outer", color: "#4a9eff", wMin: 48, wMax: 54, hMin: 72, hMax: 78, range: "W 48–54 / H 72–78mm", desc: "이너 위에",   sort_order: 2 },
    ]),
  },
  {
    std_key: "tarot", label: "타로 카드", emoji: "🌙", w: 70, h: 121,
    color: "#a78bfa", desc: "표준 타로 카드 (70×121mm)", sort_order: 4,
    layers: JSON.stringify([
      { id: "ly-tarot-0", label: "이너 (0중)", color: "#4ecb71", wMin: 71, wMax: 73, hMin: 122, hMax: 124, range: "W 71–73 / H 122–124mm", desc: "카드에 밀착", sort_order: 0 },
      { id: "ly-tarot-1", label: "1중 직접",  color: "#c9a84c", wMin: 73, wMax: 78, hMin: 123, hMax: 129, range: "W 73–78 / H 123–129mm", desc: "단독 장착",   sort_order: 1 },
      { id: "ly-tarot-2", label: "2중 outer", color: "#4a9eff", wMin: 75, wMax: 82, hMin: 125, hMax: 133, range: "W 75–82 / H 125–133mm", desc: "이너 위에",   sort_order: 2 },
    ]),
  },
];

// ── 내장(공유) 세트 — 시리즈 템플릿 샘플 ───────────────────
// 유희왕 레어도 풀(data.jsx 와 동일)을 재사용. entries 는 한 팩 구성 카드 표준 사양.
const YGO_RARITIES = [
  { name: "N",  color: "#94a3b8", icon: "·", weight: 1,  frame: "none",      effect: "none" },
  { name: "R",  color: "#60a5fa", icon: "◆", weight: 2,  frame: "simple",    effect: "none" },
  { name: "SR", color: "#c084fc", icon: "★", weight: 5,  frame: "ornate",    effect: "sparkle" },
  { name: "UR", color: "#facc15", icon: "✦", weight: 12, frame: "ornate",    effect: "holo" },
  { name: "SE", color: "#f472b6", icon: "◈", weight: 30, frame: "legendary", effect: "holo" },
];

const BUILTIN_SETS = [
  {
    set_key: "ygo-quantum-cube",
    ip_name: "유희왕",
    name: "퀀텀 큐브",
    code: "QCCU",
    category: "카드",
    rarities: JSON.stringify(YGO_RARITIES),
    extra: JSON.stringify({
      numberPattern: { prefix: "QCCU-KR", suffix: "", digits: 3 },
      tags: ["유희왕", "부스터팩"],
    }),
    entries: [
      { name: "퀀텀 드래곤",        character: "",       rarity: "UR", type: "카드", code: "QCCU-KR001", sequence: 1, sort_order: 0 },
      { name: "큐브 가디언",        character: "",       rarity: "SR", type: "카드", code: "QCCU-KR002", sequence: 2, sort_order: 1 },
      { name: "차원의 마법사",      character: "",       rarity: "SR", type: "카드", code: "QCCU-KR003", sequence: 3, sort_order: 2 },
      { name: "퀀텀 나이트",        character: "",       rarity: "R",  type: "카드", code: "QCCU-KR004", sequence: 4, sort_order: 3 },
      { name: "에너지 코어",        character: "",       rarity: "N",  type: "카드", code: "QCCU-KR005", sequence: 5, sort_order: 4 },
      { name: "프리즘 엠퍼러",      character: "",       rarity: "SE", type: "카드", code: "QCCU-KR006", sequence: 6, sort_order: 5 },
    ],
  },
];

export function seed() {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO card_standards (user_id, std_key, label, emoji, w, h, color, desc, is_builtin, sort_order, layers)
    VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  for (const s of BUILTIN_STANDARDS) {
    stmt.run(s.std_key, s.label, s.emoji, s.w, s.h, s.color, s.desc, s.sort_order, s.layers);
  }

  // 내장 세트 시드 — 전역 UNIQUE 인덱스가 없으므로 INSERT OR IGNORE 가 멱등하지 않다.
  // user_id IS NULL AND set_key 존재 검사로 멱등성을 보장한다(없을 때만 INSERT + entries).
  const insSet = db.prepare(`
    INSERT INTO sets (user_id, set_key, ip_name, name, code, category, rarities, is_builtin, version, extra)
    SELECT NULL, ?, ?, ?, ?, ?, ?, 1, 1, ?
    WHERE NOT EXISTS (SELECT 1 FROM sets WHERE user_id IS NULL AND set_key = ?)
  `);
  const insEntry = db.prepare(`
    INSERT INTO set_entries (set_id, name, character, rarity, type, code, sequence, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedSet = db.transaction((s: typeof BUILTIN_SETS[number]) => {
    const info = insSet.run(s.set_key, s.ip_name, s.name, s.code, s.category, s.rarities, s.extra, s.set_key);
    if (info.changes === 1) {
      const setId = info.lastInsertRowid;
      for (const e of s.entries)
        insEntry.run(setId, e.name, e.character, e.rarity, e.type, e.code, e.sequence, e.sort_order);
    }
  });
  for (const s of BUILTIN_SETS) seedSet(s);

  console.log("[DB] Seed complete");
}
