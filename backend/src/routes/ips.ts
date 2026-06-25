import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { buildExtra, parseExtra } from "../lib/extra.js";

type Env = { Variables: { userId: number } };
const ips = new Hono<Env>();
ips.use("*", requireAuth);

const IP_KNOWN = ["name", "color", "rarities", "memo"];

ips.get("/", (c) => {
  const userId = c.get("userId");
  const rows = db.prepare("SELECT * FROM ips WHERE user_id=? ORDER BY sort_order, id").all(userId);
  return c.json(rows.map(toIp));
});

ips.post("/", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<Record<string, unknown>>();
  const info = db.prepare(`
    INSERT INTO ips (user_id, name, color, rarities, memo, extra) VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, body.name, body.color ?? "#4a9eff", JSON.stringify(body.rarities ?? []), body.memo ?? "", buildExtra(body, IP_KNOWN));
  const row = db.prepare("SELECT * FROM ips WHERE id=?").get(info.lastInsertRowid);
  return c.json(toIp(row), 201);
});

ips.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const body = await c.req.json<Record<string, unknown>>();
  const existing = db.prepare("SELECT id FROM ips WHERE id=? AND user_id=?").get(id, userId);
  if (!existing) return c.json({ error: "Not found" }, 404);

  db.prepare(`
    UPDATE ips SET name=?, color=?, rarities=?, memo=?, extra=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(body.name ?? "", body.color ?? "#4a9eff", JSON.stringify(body.rarities ?? []), body.memo ?? "", buildExtra(body, IP_KNOWN), id, userId);

  const row = db.prepare("SELECT * FROM ips WHERE id=?").get(id);
  return c.json(toIp(row));
});

ips.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const info = db.prepare("DELETE FROM ips WHERE id=? AND user_id=?").run(id, userId);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  return c.json({ ok: true });
});

function toIp(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    ...parseExtra(r), // thumbnail/banner/bannerPosition 등 복원
    id:        `ip-${r.id}`,
    _dbId:     r.id,
    name:      r.name,
    color:     r.color,
    rarities:  JSON.parse(r.rarities as string ?? "[]"),
    memo:      r.memo ?? "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export default ips;
