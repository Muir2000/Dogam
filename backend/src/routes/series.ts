import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { buildExtra, parseExtra } from "../lib/extra.js";

type Env = { Variables: { userId: number } };
const series = new Hono<Env>();
series.use("*", requireAuth);

// 타입 컬럼 매핑 키 (thumbnail/banner/bannerPosition/numberPattern 등은 extra 로 보존)
const SERIES_KNOWN = ["ipId", "name", "cover", "rarities", "totalCount", "price", "releaseDate", "memo"];

function dbId(prefixedId: string): number {
  return Number(String(prefixedId).replace(/^[a-z]+-/, ""));
}

series.get("/", (c) => {
  const userId = c.get("userId");
  const ipId   = c.req.query("ipId");
  let rows;
  if (ipId) {
    const raw = dbId(ipId);
    rows = db.prepare("SELECT * FROM series WHERE user_id=? AND ip_id=? ORDER BY sort_order, id").all(userId, raw);
  } else {
    rows = db.prepare("SELECT * FROM series WHERE user_id=? ORDER BY sort_order, id").all(userId);
  }
  return c.json(rows.map(toSeries));
});

series.post("/", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<Record<string, unknown>>();
  const ipDbId = dbId(String(body.ipId));
  // 부모 IP가 호출자 소유인지 검증
  if (!db.prepare("SELECT id FROM ips WHERE id=? AND user_id=?").get(ipDbId, userId))
    return c.json({ error: "유효하지 않은 IP입니다" }, 400);
  const info = db.prepare(`
    INSERT INTO series (user_id, ip_id, name, cover, rarities, total_count, price, release_date, memo, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userId, ipDbId, body.name, body.cover ?? "", JSON.stringify(body.rarities ?? []),
        body.totalCount ?? 0, body.price ?? 0, body.releaseDate ?? "", body.memo ?? "", buildExtra(body, SERIES_KNOWN));
  const row = db.prepare("SELECT * FROM series WHERE id=?").get(info.lastInsertRowid);
  return c.json(toSeries(row), 201);
});

series.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const body = await c.req.json<Record<string, unknown>>();
  const existing = db.prepare("SELECT id FROM series WHERE id=? AND user_id=?").get(id, userId);
  if (!existing) return c.json({ error: "Not found" }, 404);

  db.prepare(`
    UPDATE series SET name=?, cover=?, rarities=?, total_count=?, price=?, release_date=?, memo=?, extra=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(body.name ?? "", body.cover ?? "", JSON.stringify(body.rarities ?? []),
        body.totalCount ?? 0, body.price ?? 0, body.releaseDate ?? "", body.memo ?? "", buildExtra(body, SERIES_KNOWN), id, userId);

  const row = db.prepare("SELECT * FROM series WHERE id=?").get(id);
  return c.json(toSeries(row));
});

series.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const info = db.prepare("DELETE FROM series WHERE id=? AND user_id=?").run(id, userId);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  return c.json({ ok: true });
});

function toSeries(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    ...parseExtra(r), // thumbnail/banner/bannerPosition/numberPattern 등 복원
    id:          `sr-${r.id}`,
    _dbId:       r.id,
    ipId:        `ip-${r.ip_id}`,
    name:        r.name,
    cover:       r.cover ?? "",
    rarities:    JSON.parse(r.rarities as string ?? "[]"),
    totalCount:  r.total_count ?? 0,
    price:       r.price ?? 0,
    releaseDate: r.release_date ?? "",
    memo:        r.memo ?? "",
    createdAt:   r.created_at,
    updatedAt:   r.updated_at,
  };
}

export default series;
