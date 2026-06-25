import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { deleteImage } from "../lib/image.js";

type Env = { Variables: { userId: number } };
const kits = new Hono<Env>();
kits.use("*", requireAuth);

kits.get("/", (c) => {
  const userId = c.get("userId");
  return c.json(db.prepare("SELECT * FROM sleeve_kits WHERE user_id=? ORDER BY sort_order, id").all(userId).map(toKit));
});

kits.post("/", async (c) => {
  const userId = c.get("userId");
  const b = await c.req.json<Record<string, unknown>>();
  const info = db.prepare(`
    INSERT INTO sleeve_kits (user_id, name, card_std_key, lines, image_urls, thumbnail_index, note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userId, b.name??'', b.cardStdKey??'', JSON.stringify(b.lines??[]),
        JSON.stringify(b.imageUrls??[]), Number(b.thumbnailIndex)||0, b.note??'');
  return c.json(toKit(db.prepare("SELECT * FROM sleeve_kits WHERE id=?").get(info.lastInsertRowid)), 201);
});

kits.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM sleeve_kits WHERE id=? AND user_id=?").get(id, userId))
    return c.json({ error: "Not found" }, 404);
  const b = await c.req.json<Record<string, unknown>>();
  db.prepare(`
    UPDATE sleeve_kits SET name=?,card_std_key=?,lines=?,image_urls=?,thumbnail_index=?,note=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(b.name??'', b.cardStdKey??'', JSON.stringify(b.lines??[]),
        JSON.stringify(b.imageUrls??[]), Number(b.thumbnailIndex)||0, b.note??'', id, userId);
  return c.json(toKit(db.prepare("SELECT * FROM sleeve_kits WHERE id=?").get(id)));
});

kits.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const row = db.prepare("SELECT image_urls FROM sleeve_kits WHERE id=? AND user_id=?").get(id, userId) as { image_urls?: string } | undefined;
  if (db.prepare("DELETE FROM sleeve_kits WHERE id=? AND user_id=?").run(id, userId).changes === 0)
    return c.json({ error: "Not found" }, 404);
  for (const url of JSON.parse(row?.image_urls ?? "[]") as string[]) deleteImage(url); // 고아 파일 정리
  return c.json({ ok: true });
});

function toKit(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id: `kit-${r.id}`, _dbId: r.id,
    name: r.name??'', cardStdKey: r.card_std_key??'',
    lines: JSON.parse(r.lines as string ?? '[]'),
    imageUrls: JSON.parse(r.image_urls as string ?? '[]'),
    thumbnailIndex: r.thumbnail_index??0,
    note: r.note??'',
  };
}

export default kits;
