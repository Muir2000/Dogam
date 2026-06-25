import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { toItem } from "./items.js";
import { clientIp } from "../lib/audit.js";

/**
 * 앨범 공유 — 링크(토큰) 기반 능력 부여.
 *  · 보기  : 비로그인 허용(링크만 있으면)         GET  /album/:token
 *  · 댓글  : 로그인 + 링크 단계 ≥ commenter        POST/DELETE .../comments
 *  · 편집  : 로그인 + 링크 단계 = editor (범위 한정) PUT /album/:token, DELETE .../refs/:rid
 * 실효 권한 = min(링크 단계, 로그인 상태). 토큰은 "비밀", public_id 와 별개.
 * (링크 생성/해제/단계변경은 소유자 전용 — albums 라우터의 /:id/share)
 */
type Env = { Variables: { userId: number; role: string } };
const share = new Hono<Env>();

const LEVEL: Record<string, number> = { viewer: 0, commenter: 1, editor: 2 };
// 권한값이 비정상이어도 절대 fail-open 되지 않도록 클램프(-1)
const levelOf = (p: string) => LEVEL[p] ?? -1;

// 공개 라우트 brute-force 완화 (토큰은 고엔트로피라 사실상 불가하나 기본 위생)
const rlMap = new Map<string, number[]>();
function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (rlMap.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) { rlMap.set(key, arr); return false; }
  arr.push(now); rlMap.set(key, arr);
  return true;
}

type ShareRow = { id: number; album_id: number; owner_user_id: number; token: string; permission: string; expires_at: string | null; view_count: number };
const findShare = (token: string): ShareRow | undefined =>
  db.prepare("SELECT id, album_id, owner_user_id, token, permission, expires_at, view_count FROM album_shares WHERE token=?").get(token) as ShareRow | undefined;

const dbCid = (prefixedId: string) => Number(String(prefixedId).replace(/^[a-z]+-/, ""));

function albumPayload(s: ShareRow) {
  const album = db.prepare("SELECT id, name, cover, note, color FROM albums WHERE id=?").get(s.album_id) as Record<string, unknown> | undefined;
  if (!album) return null;
  const refs = db.prepare("SELECT id, item_id FROM album_refs WHERE album_id=?").all(s.album_id) as { id: number; item_id: number }[];
  const items = refs.map((r) => {
    const row = db.prepare("SELECT * FROM items WHERE id=?").get(r.item_id);
    if (!row) return null;
    const { memo, ...rest } = toItem(row) as Record<string, unknown>; // memo(개인 메모)는 공유에서 제외
    return { ...rest, _refId: `ar-${r.id}` };
  }).filter(Boolean);
  const owner = db.prepare("SELECT nickname FROM users WHERE id=?").get(s.owner_user_id) as { nickname: string } | undefined;
  return {
    album: { id: `al-${album.id}`, name: album.name ?? "", cover: album.cover ?? "", note: album.note ?? "", color: album.color ?? "#facc15" },
    items,
    owner: { nickname: owner?.nickname ?? "" },
    permission: s.permission,
  };
}

function listComments(albumId: number, itemId: number | null) {
  const cond = itemId == null ? "c.item_id IS NULL" : "c.item_id=?";
  const params = itemId == null ? [albumId] : [albumId, itemId];
  return (db.prepare(`
    SELECT c.id, c.body, c.created_at, c.user_id, u.nickname
    FROM album_comments c JOIN users u ON u.id = c.user_id
    WHERE c.album_id=? AND ${cond} ORDER BY c.id
  `).all(...params) as { id: number; body: string; created_at: string; user_id: number; nickname: string }[])
    .map((r) => ({ id: `cm-${r.id}`, body: r.body, createdAt: r.created_at, author: r.nickname, authorId: r.user_id }));
}
// 아이템별 댓글 수 {`it-{id}`: n} — 카드 배지용
function commentCounts(albumId: number): Record<string, number> {
  const rows = db.prepare("SELECT item_id, COUNT(*) AS n FROM album_comments WHERE album_id=? AND item_id IS NOT NULL GROUP BY item_id").all(albumId) as { item_id: number; n: number }[];
  const out: Record<string, number> = {};
  for (const r of rows) out[`it-${r.item_id}`] = r.n;
  return out;
}

/* ── 공개: 공유 앨범 조회 (비로그인 허용) ── */
share.get("/album/:token", (c) => {
  if (!rateLimit(`share:${clientIp(c)}`, 120, 60 * 1000)) return c.json({ error: "요청이 너무 많습니다" }, 429);
  const s = findShare(c.req.param("token"));
  if (!s) return c.json({ error: "유효하지 않거나 해제된 링크입니다" }, 404);
  if (s.expires_at && Date.parse(s.expires_at) < Date.now()) return c.json({ error: "만료된 링크입니다" }, 410);
  const payload = albumPayload(s);
  if (!payload) return c.json({ error: "앨범을 찾을 수 없습니다" }, 404);
  db.prepare("UPDATE album_shares SET view_count = view_count + 1 WHERE id=?").run(s.id); // 조회수
  const canComment = levelOf(s.permission) >= LEVEL.commenter; // 뷰어 링크엔 댓글 스레드 비노출
  return c.json({ ...payload, comments: canComment ? listComments(s.album_id, null) : [], commentCounts: canComment ? commentCounts(s.album_id) : {} });
});

/* ── 공개: 댓글 목록 (itemId 쿼리 있으면 해당 아이템, 없으면 앨범 단위) ── */
share.get("/album/:token/comments", (c) => {
  const s = findShare(c.req.param("token"));
  if (!s) return c.json({ error: "유효하지 않은 링크입니다" }, 404);
  if (levelOf(s.permission) < LEVEL.commenter) return c.json([]); // 뷰어 링크: 댓글 비노출
  const itemQ = c.req.query("itemId");
  return c.json(listComments(s.album_id, itemQ ? dbCid(itemQ) : null));
});

/* ── 로그인: 댓글 작성 (링크 단계 ≥ commenter) ── */
share.post("/album/:token/comments", requireAuth, async (c) => {
  const s = findShare(c.req.param("token"));
  if (!s) return c.json({ error: "유효하지 않은 링크입니다" }, 404);
  if (levelOf(s.permission) < LEVEL.commenter) return c.json({ error: "이 링크는 댓글 권한이 없습니다" }, 403);
  if (!rateLimit(`cmt:${c.get("userId")}`, 20, 60 * 1000)) return c.json({ error: "댓글이 너무 잦습니다. 잠시 후 다시 시도해주세요" }, 429);
  const body = await c.req.json<{ body?: string; itemId?: string }>().catch(() => ({} as { body?: string; itemId?: string }));
  const text = (body.body ?? "").trim();
  if (!text) return c.json({ error: "내용을 입력하세요" }, 400);
  if (text.length > 2000) return c.json({ error: "댓글이 너무 깁니다 (최대 2000자)" }, 400);
  // 아이템 댓글이면 해당 아이템이 이 앨범에 담겨 있는지 검증
  let itemId: number | null = null;
  if (body.itemId) {
    itemId = dbCid(body.itemId);
    if (!db.prepare("SELECT 1 FROM album_refs WHERE album_id=? AND item_id=?").get(s.album_id, itemId))
      return c.json({ error: "이 앨범의 아이템이 아닙니다" }, 400);
  }
  const info = db.prepare("INSERT INTO album_comments (album_id, user_id, body, item_id) VALUES (?, ?, ?, ?)").run(s.album_id, c.get("userId"), text, itemId);
  // 소유자에게 알림 (본인 댓글 제외)
  if (c.get("userId") !== s.owner_user_id) {
    db.prepare("INSERT INTO notifications (user_id, type, album_id, item_id, actor_user_id, excerpt) VALUES (?, 'comment', ?, ?, ?, ?)")
      .run(s.owner_user_id, s.album_id, itemId, c.get("userId"), text.slice(0, 120));
  }
  const r = db.prepare(`SELECT c.id, c.body, c.created_at, c.user_id, u.nickname FROM album_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?`)
    .get(info.lastInsertRowid) as { id: number; body: string; created_at: string; user_id: number; nickname: string };
  return c.json({ id: `cm-${r.id}`, body: r.body, createdAt: r.created_at, author: r.nickname, authorId: r.user_id }, 201);
});

/* ── 로그인: 댓글 삭제 (작성자 또는 앨범 소유자) ── */
share.delete("/album/:token/comments/:cid", requireAuth, (c) => {
  const s = findShare(c.req.param("token"));
  if (!s) return c.json({ error: "유효하지 않은 링크입니다" }, 404);
  const cid = dbCid(c.req.param("cid"));
  const row = db.prepare("SELECT user_id FROM album_comments WHERE id=? AND album_id=?").get(cid, s.album_id) as { user_id: number } | undefined;
  if (!row) return c.json({ error: "댓글을 찾을 수 없습니다" }, 404);
  const me = c.get("userId");
  if (row.user_id !== me && s.owner_user_id !== me) return c.json({ error: "권한이 없습니다" }, 403);
  db.prepare("DELETE FROM album_comments WHERE id=?").run(cid);
  return c.json({ ok: true });
});

/* (편집자 단계 제거 — 1.13.2. 아이템 추가/수정·제거는 소유자가 마스터에서 직접 관리. 공유 링크는 뷰어·댓글만.) */

/* ── 로그인: 내가 공유한 앨범 일람(관리용) ── */
share.get("/mine", requireAuth, (c) => {
  const userId = c.get("userId");
  const rows = db.prepare(`
    SELECT s.token, s.permission, s.expires_at, s.view_count, s.album_id, a.name AS album_name,
      (SELECT COUNT(*) FROM album_comments WHERE album_id = s.album_id) AS comment_count
    FROM album_shares s JOIN albums a ON a.id = s.album_id
    WHERE s.owner_user_id=? ORDER BY s.updated_at DESC
  `).all(userId) as { token: string; permission: string; expires_at: string | null; view_count: number; album_id: number; album_name: string; comment_count: number }[];
  return c.json(rows.map((r) => ({
    albumId: `al-${r.album_id}`, albumName: r.album_name, token: r.token, permission: r.permission,
    expiresAt: r.expires_at, viewCount: r.view_count, commentCount: r.comment_count,
    expired: !!(r.expires_at && Date.parse(r.expires_at) < Date.now()),
  })));
});

export default share;
