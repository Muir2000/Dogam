import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { buildExtra, parseExtra } from "../lib/extra.js";
import { genPublicId } from "../lib/publicId.js";

type Env = { Variables: { userId: number } };
const albums = new Hono<Env>();
albums.use("*", requireAuth);

const ALBUM_KNOWN = ["name", "cover", "note", "color"];

function dbId(prefixedId: string): number {
  return Number(String(prefixedId).replace(/^[a-z]+-/, ""));
}

/* ── 앨범 CRUD ─────────────────────────────────────────── */
albums.get("/", (c) => {
  const userId = c.get("userId");
  return c.json(
    db.prepare("SELECT * FROM albums WHERE user_id=? ORDER BY id").all(userId).map(toAlbum)
  );
});

albums.post("/", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<Record<string, unknown>>();
  const info = db.prepare("INSERT INTO albums (user_id, name, cover, note, color, extra) VALUES (?, ?, ?, ?, ?, ?)")
    .run(userId, body.name, body.cover ?? "", body.note ?? "", body.color ?? "#facc15", buildExtra(body, ALBUM_KNOWN));
  return c.json(toAlbum(db.prepare("SELECT * FROM albums WHERE id=?").get(info.lastInsertRowid)), 201);
});

albums.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const body   = await c.req.json<Record<string, unknown>>();
  const ex     = db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId);
  if (!ex) return c.json({ error: "Not found" }, 404);
  db.prepare(`UPDATE albums SET name=?, cover=?, note=?, color=?, extra=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND user_id=?`)
    .run(body.name ?? "", body.cover ?? "", body.note ?? "", body.color ?? "#facc15", buildExtra(body, ALBUM_KNOWN), id, userId);
  return c.json(toAlbum(db.prepare("SELECT * FROM albums WHERE id=?").get(id)));
});

albums.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const info   = db.prepare("DELETE FROM albums WHERE id=? AND user_id=?").run(id, userId);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  db.prepare("DELETE FROM notifications WHERE album_id=?").run(id); // 잔존 알림 정리(FK 없음)
  return c.json({ ok: true });
});

/* ── 앨범 참조 CRUD ─────────────────────────────────────── */
albums.get("/refs", (c) => {
  const userId  = c.get("userId");
  const albumId = c.req.query("albumId");
  let rows;
  if (albumId) {
    rows = db.prepare("SELECT * FROM album_refs WHERE user_id=? AND album_id=?").all(userId, dbId(albumId));
  } else {
    rows = db.prepare("SELECT * FROM album_refs WHERE user_id=?").all(userId);
  }
  return c.json(rows.map(toRef));
});

albums.post("/refs", async (c) => {
  const userId = c.get("userId");
  const body   = await c.req.json<{ albumId: string; itemIds: string[] }>();
  const albumDbId = dbId(body.albumId);
  // 앨범이 호출자 소유인지 검증
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(albumDbId, userId))
    return c.json({ error: "유효하지 않은 앨범입니다" }, 400);
  const ownsItem  = db.prepare("SELECT id FROM items WHERE id=? AND user_id=?");
  const insert    = db.prepare("INSERT OR IGNORE INTO album_refs (user_id, album_id, item_id) VALUES (?, ?, ?)");
  const created: unknown[] = [];
  for (const itemId of body.itemIds) {
    const itemDbId = dbId(itemId);
    if (!ownsItem.get(itemDbId, userId)) continue; // 타인 아이템은 무시
    const info = insert.run(userId, albumDbId, itemDbId);
    if (info.lastInsertRowid) {
      created.push(toRef(db.prepare("SELECT * FROM album_refs WHERE id=?").get(info.lastInsertRowid)));
    }
  }
  return c.json(created, 201);
});

albums.delete("/refs/:id", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  const info   = db.prepare("DELETE FROM album_refs WHERE id=? AND user_id=?").run(id, userId);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  return c.json({ ok: true });
});

/* ── 공유 링크 관리 (소유자 전용) ───────────────────────── */
const SHARE_LEVELS = ["viewer", "commenter"]; // editor 제거(1.13.2) — 아이템 추가/수정은 마스터에서

albums.get("/:id/share", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  const s = db.prepare("SELECT token, permission, expires_at, view_count FROM album_shares WHERE album_id=?").get(id) as { token: string; permission: string; expires_at: string | null; view_count: number } | undefined;
  return c.json(s ? { token: s.token, permission: s.permission, expiresAt: s.expires_at, viewCount: s.view_count } : null);
});

albums.post("/:id/share", async (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  const body = await c.req.json<{ permission?: string; expiresAt?: string | null }>().catch(() => ({} as { permission?: string; expiresAt?: string | null }));
  const permission = SHARE_LEVELS.includes(String(body.permission)) ? String(body.permission) : "viewer";
  const expiresAt = (typeof body.expiresAt === "string" && body.expiresAt.trim()) ? body.expiresAt.trim() : null;
  const existing = db.prepare("SELECT token FROM album_shares WHERE album_id=?").get(id) as { token: string } | undefined;
  let token: string;
  if (existing) {
    token = existing.token; // 기존 링크 유지, 단계·만료만 변경
    db.prepare("UPDATE album_shares SET permission=?, expires_at=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE album_id=?").run(permission, expiresAt, id);
  } else {
    token = genPublicId(24); // 고엔트로피 토큰(비밀)
    db.prepare("INSERT INTO album_shares (album_id, owner_user_id, token, permission, expires_at) VALUES (?, ?, ?, ?, ?)").run(id, userId, token, permission, expiresAt);
  }
  // 최신 상태(조회수 포함)를 다시 읽어 반환 — 단계/만료 변경 시 조회수 유지
  const row = db.prepare("SELECT token, permission, expires_at, view_count FROM album_shares WHERE album_id=?").get(id) as { token: string; permission: string; expires_at: string | null; view_count: number };
  return c.json({ token: row.token, permission: row.permission, expiresAt: row.expires_at, viewCount: row.view_count });
});

albums.delete("/:id/share", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  db.prepare("DELETE FROM album_shares WHERE album_id=?").run(id);
  return c.json({ ok: true });
});

/* ── 공유 앨범 댓글 (소유자 — 공유 링크 없이 자기 앱에서 열람·답글·삭제) ── */
albums.get("/:id/comments", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  const rows = db.prepare(`
    SELECT c.id, c.body, c.created_at, c.user_id, c.item_id, u.nickname, i.name AS item_name
    FROM album_comments c
    JOIN users  u ON u.id = c.user_id
    LEFT JOIN items i ON i.id = c.item_id
    WHERE c.album_id=? ORDER BY c.id DESC
  `).all(id) as { id: number; body: string; created_at: string; user_id: number; item_id: number | null; nickname: string; item_name: string | null }[];
  return c.json(rows.map((r) => ({
    id: `cm-${r.id}`, body: r.body, createdAt: r.created_at, author: r.nickname, authorId: r.user_id,
    itemId: r.item_id ? `it-${r.item_id}` : null, itemName: r.item_name || null,
  })));
});

albums.post("/:id/comments", async (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  const body = await c.req.json<{ body?: string; itemId?: string }>().catch(() => ({} as { body?: string; itemId?: string }));
  const text = (body.body ?? "").trim();
  if (!text) return c.json({ error: "내용을 입력하세요" }, 400);
  if (text.length > 2000) return c.json({ error: "댓글이 너무 깁니다 (최대 2000자)" }, 400);
  let itemId: number | null = null;
  if (body.itemId) {
    itemId = dbId(body.itemId);
    if (!db.prepare("SELECT 1 FROM album_refs WHERE album_id=? AND item_id=?").get(id, itemId)) return c.json({ error: "이 앨범의 아이템이 아닙니다" }, 400);
  }
  const info = db.prepare("INSERT INTO album_comments (album_id, user_id, body, item_id) VALUES (?, ?, ?, ?)").run(id, userId, text, itemId);
  const r = db.prepare("SELECT c.id, c.body, c.created_at, c.user_id, u.nickname FROM album_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?")
    .get(info.lastInsertRowid) as { id: number; body: string; created_at: string; user_id: number; nickname: string };
  return c.json({ id: `cm-${r.id}`, body: r.body, createdAt: r.created_at, author: r.nickname, authorId: r.user_id, itemId: itemId ? `it-${itemId}` : null, itemName: null }, 201);
});

albums.delete("/:id/comments/:cid", (c) => {
  const userId = c.get("userId");
  const id     = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM albums WHERE id=? AND user_id=?").get(id, userId)) return c.json({ error: "Not found" }, 404);
  const cid  = dbId(c.req.param("cid"));
  const info = db.prepare("DELETE FROM album_comments WHERE id=? AND album_id=?").run(cid, id);
  if (info.changes === 0) return c.json({ error: "Not found" }, 404);
  return c.json({ ok: true });
});

function toAlbum(row: unknown) {
  const r = row as Record<string, unknown>;
  return { ...parseExtra(r), id: `al-${r.id}`, _dbId: r.id, name: r.name, cover: r.cover ?? "", note: r.note ?? "", color: r.color ?? "#facc15" };
}

function toRef(row: unknown) {
  const r = row as Record<string, unknown>;
  return { id: `ar-${r.id}`, albumId: `al-${r.album_id}`, itemId: `it-${r.item_id}` };
}

export default albums;
