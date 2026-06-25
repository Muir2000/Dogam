import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { buildExtra, parseExtra } from "../lib/extra.js";

type Env = { Variables: { userId: number } };
const sets = new Hono<Env>();
sets.use("*", requireAuth);

// "set-12" → 12
function dbId(prefixedId: string): number {
  return Number(String(prefixedId).replace(/^[a-z]+-/, ""));
}

// 타입 컬럼에 저장되는 키 (나머지는 buildExtra 가 extra 로) — numberPattern/banner/bannerPosition/tags 는 extra 행
const SET_KNOWN = [
  "setKey", "ipName", "name", "code", "description", "category", "cover",
  "rarities", "author", "sourceUrl", "version", "isBuiltin", "sortOrder",
  "entries", "entryCount",
];
const ENTRY_KNOWN = [
  "name", "character", "rarity", "type", "code", "sequence",
  "image", "price", "notes", "sortOrder",
];

function toInt(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

function toEntry(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    ...parseExtra(r),
    id:        `se-${r.id}`,
    _dbId:     r.id,
    name:      r.name ?? "",
    character: r.character ?? "",
    rarity:    r.rarity ?? "",
    type:      r.type ?? "카드",
    code:      r.code ?? "",
    sequence:  r.sequence ?? null,
    image:     r.image ?? "",
    price:     r.price ?? "",
    notes:     r.notes ?? "",
    sortOrder: r.sort_order ?? 0,
  };
}

function toSet(row: unknown, entries: unknown[]) {
  const r = row as Record<string, unknown>;
  return {
    ...parseExtra(r),                         // numberPattern/banner/bannerPosition/tags 등 복원
    id:          `set-${r.id}`,
    _dbId:       r.id,
    setKey:      r.set_key,
    ipName:      r.ip_name ?? "",
    name:        r.name ?? "",
    code:        r.code ?? "",
    description: r.description ?? "",
    category:    r.category ?? "카드",
    cover:       r.cover ?? "",
    rarities:    JSON.parse((r.rarities as string) ?? "[]"),
    isBuiltin:   Boolean(r.is_builtin),
    version:     r.version ?? 1,
    author:      r.author ?? "",
    sourceUrl:   r.source_url ?? "",
    sortOrder:   r.sort_order ?? 999,
    entries:     entries.map(toEntry),
    entryCount:  entries.length,
    createdAt:   r.created_at,
    updatedAt:   r.updated_at,
  };
}

/** 주어진 세트 id 들의 엔트리를 한 번에 조회해 set_id 별로 묶는다. */
function entriesBySet(setIds: number[]): Map<number, unknown[]> {
  const map = new Map<number, unknown[]>();
  if (setIds.length === 0) return map;
  const ph = setIds.map(() => "?").join(",");
  const rows = db.prepare(
    `SELECT * FROM set_entries WHERE set_id IN (${ph}) ORDER BY sort_order, id`
  ).all(...setIds) as Record<string, unknown>[];
  for (const e of rows) {
    const sid = Number(e.set_id);
    if (!map.has(sid)) map.set(sid, []);
    map.get(sid)!.push(e);
  }
  return map;
}

// GET / — 내장(공유) + 개인 세트 목록 (각 세트에 entries 중첩)
sets.get("/", (c) => {
  const userId = c.get("userId");
  const rows = db.prepare(
    "SELECT * FROM sets WHERE user_id IS NULL OR user_id=? ORDER BY sort_order, id"
  ).all(userId) as Record<string, unknown>[];
  const bySet = entriesBySet(rows.map((r) => Number(r.id)));
  return c.json(rows.map((r) => toSet(r, bySet.get(Number(r.id)) ?? [])));
});

// GET /:id — 세트 1건 + entries
sets.get("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const row = db.prepare(
    "SELECT * FROM sets WHERE id=? AND (user_id IS NULL OR user_id=?)"
  ).get(id, userId) as Record<string, unknown> | undefined;
  if (!row) return c.json({ error: "Not found" }, 404);
  const entries = db.prepare(
    "SELECT * FROM set_entries WHERE set_id=? ORDER BY sort_order, id"
  ).all(id);
  return c.json(toSet(row, entries));
});

/** 세트의 엔트리를 전부 교체(delete-all + re-insert). 트랜잭션 내에서 호출. */
function replaceEntries(setId: number | bigint, entries: Record<string, unknown>[]): void {
  db.prepare("DELETE FROM set_entries WHERE set_id=?").run(setId);
  const ins = db.prepare(`
    INSERT INTO set_entries (set_id, name, character, rarity, type, code, sequence, image, price, notes, sort_order, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  entries.forEach((e, i) => {
    ins.run(
      setId, e.name ?? "", e.character ?? "", e.rarity ?? "", e.type ?? "카드",
      e.code ?? "", toInt(e.sequence), e.image ?? "", e.price ?? "", e.notes ?? "",
      toInt(e.sortOrder) ?? i, buildExtra(e, ENTRY_KNOWN)
    );
  });
}

// POST / — 개인 세트 생성 (+ entries) [트랜잭션]
sets.post("/", async (c) => {
  const userId = c.get("userId");
  const b = await c.req.json<Record<string, unknown>>();
  const entries = Array.isArray(b.entries) ? (b.entries as Record<string, unknown>[]) : [];
  const setKey = String(b.setKey ?? `set-${Date.now()}`);

  const create = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO sets (user_id, set_key, ip_name, name, code, description, category, cover, rarities, is_builtin, version, author, source_url, sort_order, extra)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
    `).run(
      userId, setKey, b.ipName ?? "", b.name ?? "", b.code ?? "", b.description ?? "",
      b.category ?? "카드", b.cover ?? "", JSON.stringify(b.rarities ?? []),
      Number(b.version) || 1, b.author ?? "", b.sourceUrl ?? "", Number(b.sortOrder) || 999,
      buildExtra(b, SET_KNOWN)
    );
    replaceEntries(info.lastInsertRowid, entries);
    return info.lastInsertRowid;
  });

  const newId = create();
  const row = db.prepare("SELECT * FROM sets WHERE id=?").get(newId);
  const ent = db.prepare("SELECT * FROM set_entries WHERE set_id=? ORDER BY sort_order, id").all(newId);
  return c.json(toSet(row, ent), 201);
});

// PUT /:id — 개인 세트 수정 (내장 403). 메타 UPDATE + entries 전체 교체 [트랜잭션]
sets.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const existing = db.prepare("SELECT is_builtin, user_id FROM sets WHERE id=?").get(id) as Record<string, unknown> | undefined;
  if (!existing) return c.json({ error: "Not found" }, 404);
  if (existing.is_builtin) return c.json({ error: "내장 세트는 수정할 수 없습니다" }, 403);
  if (existing.user_id !== userId) return c.json({ error: "권한 없음" }, 403);

  const b = await c.req.json<Record<string, unknown>>();
  const entries = Array.isArray(b.entries) ? (b.entries as Record<string, unknown>[]) : [];

  const update = db.transaction(() => {
    db.prepare(`
      UPDATE sets SET set_key=?, ip_name=?, name=?, code=?, description=?, category=?, cover=?, rarities=?, version=?, author=?, source_url=?, sort_order=?, extra=?,
        updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE id=? AND user_id=?
    `).run(
      b.setKey ?? `set-${id}`, b.ipName ?? "", b.name ?? "", b.code ?? "", b.description ?? "",
      b.category ?? "카드", b.cover ?? "", JSON.stringify(b.rarities ?? []),
      Number(b.version) || 1, b.author ?? "", b.sourceUrl ?? "", Number(b.sortOrder) || 999,
      buildExtra(b, SET_KNOWN), id, userId
    );
    replaceEntries(id, entries);
  });
  update();

  const row = db.prepare("SELECT * FROM sets WHERE id=?").get(id);
  const ent = db.prepare("SELECT * FROM set_entries WHERE set_id=? ORDER BY sort_order, id").all(id);
  return c.json(toSet(row, ent));
});

// DELETE /:id — 개인 세트 삭제 (내장 403, 엔트리 FK cascade)
sets.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const existing = db.prepare("SELECT is_builtin, user_id FROM sets WHERE id=?").get(id) as Record<string, unknown> | undefined;
  if (!existing) return c.json({ error: "Not found" }, 404);
  if (existing.is_builtin) return c.json({ error: "내장 세트는 삭제할 수 없습니다" }, 403);
  if (existing.user_id !== userId) return c.json({ error: "권한 없음" }, 403);
  db.prepare("DELETE FROM sets WHERE id=? AND user_id=?").run(id, userId);
  return c.json({ ok: true });
});

export default sets;
