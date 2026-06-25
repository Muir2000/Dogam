import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { deleteImage } from "../lib/image.js";
import { buildExtra, parseExtra } from "../lib/extra.js";

type Env = { Variables: { userId: number } };
const items = new Hono<Env>();
items.use("*", requireAuth);

function dbId(prefixedId: string): number {
  return Number(String(prefixedId).replace(/^[a-z]+-/, ""));
}

// 타입 컬럼에 매핑되는 클라이언트 키 (나머지는 extra 로 보존 — 예: sequence)
const ITEM_KNOWN = [
  "name", "rarity", "number", "type", "character", "version", "manufacturer",
  "goodsType", "source", "memo", "owned", "quantity", "acquiredDate", "condition",
  "price", "image", "imageUrl", "tags",
];

/** 단건/벌크 공용 — items 행 1개 INSERT 후 새 row id 반환. */
function createItemRow(userId: number, ipDbId: number, seriesDbId: number | null, body: Record<string, unknown>): number | bigint {
  const info = db.prepare(`
    INSERT INTO items (user_id, ip_id, series_id, name, rarity, number, type, character, version,
      manufacturer, goods_type, source, memo, owned, quantity, acquired_date, condition, price, image_url, tags, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId, ipDbId, seriesDbId,
    body.name ?? "", body.rarity ?? "", Number(body.number ?? body.sequence) || 0,
    body.type ?? "카드", body.character ?? "", body.version ?? "",
    body.manufacturer ?? "", body.goodsType ?? "", body.source ?? "", body.memo ?? "",
    body.owned ? 1 : 0, Number(body.quantity) || 0,
    body.acquiredDate ?? "", body.condition ?? "",
    Number(body.price) || 0, body.image ?? body.imageUrl ?? "",
    JSON.stringify(body.tags ?? []),
    buildExtra(body, ITEM_KNOWN)
  );
  return info.lastInsertRowid;
}

items.get("/", (c) => {
  const userId   = c.get("userId");
  const ipId     = c.req.query("ipId");
  const seriesId = c.req.query("seriesId");
  let rows;
  if (seriesId) {
    rows = db.prepare("SELECT * FROM items WHERE user_id=? AND series_id=? ORDER BY sort_order, number, id").all(userId, dbId(seriesId));
  } else if (ipId) {
    rows = db.prepare("SELECT * FROM items WHERE user_id=? AND ip_id=? ORDER BY sort_order, number, id").all(userId, dbId(ipId));
  } else {
    rows = db.prepare("SELECT * FROM items WHERE user_id=? ORDER BY sort_order, number, id").all(userId);
  }
  return c.json(rows.map(toItem));
});

items.post("/", async (c) => {
  const userId = c.get("userId");
  const body   = await c.req.json<Record<string, unknown>>();
  const ipDbId = dbId(String(body.ipId ?? ""));
  if (!db.prepare("SELECT id FROM ips WHERE id=? AND user_id=?").get(ipDbId, userId))
    return c.json({ error: "유효하지 않은 IP입니다" }, 400);
  const seriesDbId = body.seriesId ? dbId(String(body.seriesId)) : null;
  if (seriesDbId != null && !db.prepare("SELECT id FROM series WHERE id=? AND user_id=?").get(seriesDbId, userId))
    return c.json({ error: "유효하지 않은 시리즈입니다" }, 400);

  const newId = createItemRow(userId, ipDbId, seriesDbId, body);
  const row = db.prepare("SELECT * FROM items WHERE id=?").get(newId);
  return c.json(toItem(row), 201);
});

/** 대량 추가 — { ipId, seriesId?, items: [...] } 를 트랜잭션으로 일괄 INSERT */
items.post("/bulk", async (c) => {
  const userId = c.get("userId");
  const body   = await c.req.json<{ ipId?: string; seriesId?: string; items?: Record<string, unknown>[] }>();

  const ipDbId = dbId(String(body.ipId ?? ""));
  if (!db.prepare("SELECT id FROM ips WHERE id=? AND user_id=?").get(ipDbId, userId))
    return c.json({ error: "유효하지 않은 IP입니다" }, 400);
  const seriesDbId = body.seriesId ? dbId(String(body.seriesId)) : null;
  if (seriesDbId != null && !db.prepare("SELECT id FROM series WHERE id=? AND user_id=?").get(seriesDbId, userId))
    return c.json({ error: "유효하지 않은 시리즈입니다" }, 400);

  const list = Array.isArray(body.items) ? body.items : [];
  if (list.length === 0) return c.json({ error: "추가할 아이템이 없습니다" }, 400);
  if (list.length > 500) return c.json({ error: "한 번에 최대 500개까지 추가할 수 있습니다" }, 400);

  const tx = db.transaction((rows: Record<string, unknown>[]) => {
    const ids: (number | bigint)[] = [];
    for (const it of rows) ids.push(createItemRow(userId, ipDbId, seriesDbId, it));
    return ids;
  });
  const ids = tx(list);
  const created = ids.map((id) => toItem(db.prepare("SELECT * FROM items WHERE id=?").get(id)));
  return c.json({ items: created }, 201);
});

items.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const body   = await c.req.json<Record<string, unknown>>();
  const existing = db.prepare("SELECT id FROM items WHERE id=? AND user_id=?").get(id, userId);
  if (!existing) return c.json({ error: "Not found" }, 404);

  db.prepare(`
    UPDATE items SET name=?, rarity=?, number=?, type=?, character=?, version=?,
      manufacturer=?, goods_type=?, source=?, memo=?, owned=?, quantity=?,
      acquired_date=?, condition=?, price=?, image_url=?, tags=?, extra=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(
    body.name ?? "", body.rarity ?? "", Number(body.number ?? body.sequence) || 0,
    body.type ?? "카드", body.character ?? "", body.version ?? "",
    body.manufacturer ?? "", body.goodsType ?? "", body.source ?? "", body.memo ?? "",
    body.owned ? 1 : 0, Number(body.quantity) || 0,
    body.acquiredDate ?? "", body.condition ?? "",
    Number(body.price) || 0, body.image ?? body.imageUrl ?? "",
    JSON.stringify(body.tags ?? []), buildExtra(body, ITEM_KNOWN), id, userId
  );
  const row = db.prepare("SELECT * FROM items WHERE id=?").get(id);
  return c.json(toItem(row));
});

items.patch("/:id/toggle-owned", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const row = db.prepare("SELECT * FROM items WHERE id=? AND user_id=?").get(id, userId) as Record<string, unknown> | undefined;
  if (!row) return c.json({ error: "Not found" }, 404);

  const willOwn    = !row.owned;
  const quantity   = willOwn ? Math.max(Number(row.quantity) || 1, 1) : 0;
  const acquiredDate = willOwn ? (row.acquired_date || new Date().toISOString().slice(0, 10)) : "";
  const condition  = willOwn ? (row.condition || "미개봉") : "";

  db.prepare(`
    UPDATE items SET owned=?, quantity=?, acquired_date=?, condition=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(willOwn ? 1 : 0, quantity, acquiredDate, condition, id, userId);

  const updated = db.prepare("SELECT * FROM items WHERE id=?").get(id);
  return c.json(toItem(updated));
});

items.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const row    = db.prepare("SELECT image_url FROM items WHERE id=? AND user_id=?").get(id, userId) as { image_url?: string } | undefined;
  const info   = db.prepare("DELETE FROM items WHERE id=? AND user_id=?").run(id, userId);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  if (row?.image_url) deleteImage(row.image_url); // 고아 파일 정리 (/uploads/ 만 삭제)
  return c.json({ ok: true });
});

export function toItem(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    ...parseExtra(r), // 클라이언트 전용 필드(sequence 등) 복원 — 타입 필드가 아래에서 우선
    id:           `it-${r.id}`,
    _dbId:        r.id,
    ipId:         `ip-${r.ip_id}`,
    seriesId:     r.series_id ? `sr-${r.series_id}` : null,
    name:         r.name ?? "",
    rarity:       r.rarity ?? "",
    number:       r.number ?? 0,
    type:         r.type ?? "카드",
    character:    r.character ?? "",
    version:      r.version ?? "",
    manufacturer: r.manufacturer ?? "",
    goodsType:    r.goods_type ?? "",
    source:       r.source ?? "",
    memo:         r.memo ?? "",
    owned:        Boolean(r.owned),
    quantity:     r.quantity ?? 0,
    acquiredDate: r.acquired_date ?? "",
    condition:    r.condition ?? "",
    price:        r.price ?? 0,
    image:        r.image_url ?? "",
    tags:         JSON.parse(r.tags as string ?? "[]"),
    createdAt:    r.created_at,
    updatedAt:    r.updated_at,
  };
}

export default items;
