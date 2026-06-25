import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

/** 알림 / 활동 로그 — 공유 앨범 댓글 등 (받는 사람 = 소유자). 전부 로그인 필요. */
type Env = { Variables: { userId: number } };
const notifications = new Hono<Env>();
notifications.use("*", requireAuth);

notifications.get("/", (c) => {
  const userId = c.get("userId");
  const rows = db.prepare(`
    SELECT n.id, n.type, n.album_id, n.item_id, n.excerpt, n.is_read, n.created_at,
      u.nickname AS actor, a.name AS album_name
    FROM notifications n
    LEFT JOIN users  u ON u.id = n.actor_user_id
    LEFT JOIN albums a ON a.id = n.album_id
    WHERE n.user_id=? ORDER BY n.id DESC LIMIT 50
  `).all(userId) as { id: number; type: string; album_id: number | null; item_id: number | null; excerpt: string; is_read: number; created_at: string; actor: string | null; album_name: string | null }[];
  return c.json(rows.map((r) => ({
    id: `nt-${r.id}`, type: r.type,
    albumId: r.album_id ? `al-${r.album_id}` : null,
    itemId: r.item_id ? `it-${r.item_id}` : null,
    excerpt: r.excerpt, actor: r.actor || "", albumName: r.album_name || "",
    read: !!r.is_read, createdAt: r.created_at,
  })));
});

notifications.get("/unread-count", (c) => {
  const userId = c.get("userId");
  const row = db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND is_read=0").get(userId) as { n: number };
  return c.json({ count: row.n });
});

notifications.patch("/read", (c) => {
  const userId = c.get("userId");
  db.prepare("UPDATE notifications SET is_read=1 WHERE user_id=? AND is_read=0").run(userId);
  return c.json({ ok: true });
});

notifications.delete("/", (c) => {
  const userId = c.get("userId");
  db.prepare("DELETE FROM notifications WHERE user_id=?").run(userId);
  return c.json({ ok: true });
});

export default notifications;
