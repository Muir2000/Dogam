import { Hono } from "hono";
import path from "path";
import fs from "fs";
import db from "../db/connection.js";
import { requireAuth, requireMaster } from "../middleware/auth.js";
import { logAudit, clientIp } from "../lib/audit.js";
import { deleteImage } from "../lib/image.js";
import { hashPassword } from "./auth.js";

type Env = { Variables: { userId: number; role: string } };
const admin = new Hono<Env>();

// 전 라우트 마스터 전용
admin.use("*", requireAuth, requireMaster);

const UPLOADS_DIR = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "data", "uploads");

/* ════════════════════════════════════════════════════════════
   대시보드 통계
════════════════════════════════════════════════════════════ */
admin.get("/stats", (c) => {
  const one = (sql: string, ...args: unknown[]) =>
    (db.prepare(sql).get(...args) as { n: number }).n;

  const totalUsers     = one("SELECT COUNT(*) n FROM users");
  const masters        = one("SELECT COUNT(*) n FROM users WHERE role='master'");
  const suspended      = one("SELECT COUNT(*) n FROM users WHERE status='suspended'");
  const localUsers     = one("SELECT COUNT(*) n FROM users WHERE provider='local'");
  const oauthUsers     = totalUsers - localUsers;
  const signups7d      = one("SELECT COUNT(*) n FROM users WHERE created_at >= ?", isoDaysAgo(7));
  const signups30d     = one("SELECT COUNT(*) n FROM users WHERE created_at >= ?", isoDaysAgo(30));
  const activeSessions = one("SELECT COUNT(*) n FROM refresh_tokens WHERE expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')");

  const content = {
    ips:        one("SELECT COUNT(*) n FROM ips"),
    series:     one("SELECT COUNT(*) n FROM series"),
    items:      one("SELECT COUNT(*) n FROM items"),
    albums:     one("SELECT COUNT(*) n FROM albums"),
    sleeves:    one("SELECT COUNT(*) n FROM sleeves"),
    sleeveKits: one("SELECT COUNT(*) n FROM sleeve_kits"),
  };

  return c.json({
    users: { total: totalUsers, masters, suspended, local: localUsers, oauth: oauthUsers },
    signups: { last7d: signups7d, last30d: signups30d },
    activeSessions,
    content,
    uploads: { bytes: dirSizeBytes(UPLOADS_DIR) },
  });
});

/* ════════════════════════════════════════════════════════════
   회원 목록 / 상세
════════════════════════════════════════════════════════════ */
const SORT_COLUMNS: Record<string, string> = {
  created_at: "u.created_at",
  nickname:   "u.nickname",
  role:       "u.role",
  status:     "u.status",
  items:      "item_count",
};

admin.get("/members", (c) => {
  const q     = (c.req.query("q") ?? "").trim();
  const sort  = SORT_COLUMNS[c.req.query("sort") ?? "created_at"] ?? "u.created_at";
  const order = (c.req.query("order") ?? "desc").toLowerCase() === "asc" ? "ASC" : "DESC";
  const limit = clampInt(c.req.query("limit"), 50, 1, 200);
  const page  = clampInt(c.req.query("page"), 1, 1, 1e9);
  const offset = (page - 1) * limit;

  const where = q
    ? "WHERE u.nickname LIKE @like OR u.provider_id LIKE @like OR u.email LIKE @like"
    : "";
  const params: Record<string, unknown> = q ? { like: `%${q}%`, limit, offset } : { limit, offset };

  const total = (db.prepare(`SELECT COUNT(*) n FROM users u ${where}`).get(params) as { n: number }).n;

  const rows = db.prepare(`
    SELECT
      u.id, u.provider, u.provider_id, u.email, u.nickname, u.avatar_url,
      u.role, u.status, u.created_at,
      (SELECT COUNT(*) FROM items WHERE items.user_id = u.id) AS item_count,
      (SELECT COUNT(*) FROM ips   WHERE ips.user_id   = u.id) AS ip_count
    FROM users u
    ${where}
    ORDER BY ${sort} ${order}
    LIMIT @limit OFFSET @offset
  `).all(params) as Array<Record<string, unknown>>;

  return c.json({
    total, page, limit,
    members: rows.map(mapMember),
  });
});

admin.get("/members/:id", (c) => {
  const id = Number(c.req.param("id"));
  const u = db.prepare(`
    SELECT u.id, u.provider, u.provider_id, u.email, u.nickname, u.avatar_url,
           u.role, u.status, u.created_at,
           (SELECT COUNT(*) FROM items WHERE items.user_id = u.id) AS item_count,
           (SELECT COUNT(*) FROM ips   WHERE ips.user_id   = u.id) AS ip_count
    FROM users u WHERE u.id=?
  `).get(id) as Record<string, unknown> | undefined;
  if (!u) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);

  const counts = {
    ips:        countFor("ips", id),
    series:     countFor("series", id),
    items:      countFor("items", id),
    albums:     countFor("albums", id),
    sleeves:    countFor("sleeves", id),
    sleeveKits: countFor("sleeve_kits", id),
    sessions:   (db.prepare("SELECT COUNT(*) n FROM refresh_tokens WHERE user_id=?").get(id) as { n: number }).n,
  };
  return c.json({ ...mapMember(u), counts });
});

/* ════════════════════════════════════════════════════════════
   역할 변경 (2단계: 마스터 이양)
════════════════════════════════════════════════════════════ */
admin.patch("/members/:id/role", async (c) => {
  const actorId = c.get("userId");
  const id = Number(c.req.param("id"));
  const { role } = await c.req.json<{ role?: string }>().catch(() => ({} as { role?: string }));
  if (role !== "master" && role !== "user")
    return c.json({ error: "role 은 'master' 또는 'user' 여야 합니다" }, 400);

  const target = db.prepare("SELECT id, role FROM users WHERE id=?").get(id) as { id: number; role: string } | undefined;
  if (!target) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);
  if (target.role === role) return c.json({ ok: true, role }); // no-op

  if (role === "master") {
    // 이양: 기존 master 전부 'user' 로, 대상은 'master' 로 (단일 master 불변식)
    const transfer = db.transaction((targetId: number) => {
      db.prepare("UPDATE users SET role='user',   updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE role='master'").run();
      db.prepare("UPDATE users SET role='master', updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(targetId);
    });
    transfer(id);
    logAudit(actorId, "user.transfer_master", id, { from: actorId, to: id }, clientIp(c));
    return c.json({ ok: true, role: "master" });
  }

  // role === 'user' : 마스터를 강등하려는 경우 — 유일 마스터는 강등 불가(이양 사용)
  return c.json({ error: "마스터는 직접 강등할 수 없습니다. 다른 사용자에게 마스터를 이양하세요." }, 400);
});

/* ════════════════════════════════════════════════════════════
   계정 정지 / 해제
════════════════════════════════════════════════════════════ */
admin.patch("/members/:id/status", async (c) => {
  const actorId = c.get("userId");
  const id = Number(c.req.param("id"));
  const { status } = await c.req.json<{ status?: string }>().catch(() => ({} as { status?: string }));
  if (status !== "active" && status !== "suspended")
    return c.json({ error: "status 는 'active' 또는 'suspended' 여야 합니다" }, 400);

  if (id === actorId) return c.json({ error: "자기 자신은 정지할 수 없습니다" }, 400);
  const target = db.prepare("SELECT id, role FROM users WHERE id=?").get(id) as { id: number; role: string } | undefined;
  if (!target) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);
  if (target.role === "master") return c.json({ error: "마스터는 정지할 수 없습니다" }, 400);

  db.prepare("UPDATE users SET status=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(status, id);
  if (status === "suspended") {
    // 강제 로그아웃 — refresh 토큰 폐기 (access 토큰은 requireAuth 에서 차단됨)
    db.prepare("DELETE FROM refresh_tokens WHERE user_id=?").run(id);
  }
  logAudit(actorId, status === "suspended" ? "user.suspend" : "user.unsuspend", id, null, clientIp(c));
  return c.json({ ok: true, status });
});

/* ════════════════════════════════════════════════════════════
   비밀번호 초기화 (로컬 계정)
════════════════════════════════════════════════════════════ */
admin.post("/members/:id/reset-password", async (c) => {
  const actorId = c.get("userId");
  const id = Number(c.req.param("id"));
  const { newPassword = "" } = await c.req.json<{ newPassword?: string }>().catch(() => ({} as { newPassword?: string }));
  if (newPassword.length < 8) return c.json({ error: "비밀번호는 8자 이상이어야 합니다" }, 400);

  const target = db.prepare("SELECT id, provider FROM users WHERE id=?").get(id) as { id: number; provider: string } | undefined;
  if (!target) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);
  if (target.provider !== "local") return c.json({ error: "로컬 계정만 비밀번호를 초기화할 수 있습니다" }, 400);

  const hash = await hashPassword(newPassword);
  db.prepare("UPDATE users SET password_hash=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(hash, id);
  db.prepare("DELETE FROM refresh_tokens WHERE user_id=?").run(id); // 기존 세션 무효화
  logAudit(actorId, "user.reset_password", id, null, clientIp(c)); // 비밀번호 값은 기록하지 않음
  return c.json({ ok: true });
});

/* ════════════════════════════════════════════════════════════
   회원 삭제 (데이터 cascade + 업로드 파일 정리)
════════════════════════════════════════════════════════════ */
admin.delete("/members/:id", (c) => {
  const actorId = c.get("userId");
  const id = Number(c.req.param("id"));
  if (id === actorId) return c.json({ error: "자기 자신은 삭제할 수 없습니다" }, 400);

  const target = db.prepare("SELECT id, role, nickname, provider, provider_id FROM users WHERE id=?")
    .get(id) as { id: number; role: string; nickname: string; provider: string; provider_id: string } | undefined;
  if (!target) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);
  if (target.role === "master") return c.json({ error: "마스터는 삭제할 수 없습니다" }, 400);

  // 1) 업로드 파일 수집 (DB 삭제 전)
  const urls: string[] = [];
  for (const r of db.prepare("SELECT image_url FROM items WHERE user_id=? AND image_url != ''").all(id) as { image_url: string }[])
    urls.push(r.image_url);
  for (const tbl of ["sleeves", "sleeve_kits"]) {
    for (const r of db.prepare(`SELECT image_urls FROM ${tbl} WHERE user_id=?`).all(id) as { image_urls: string }[]) {
      try { (JSON.parse(r.image_urls || "[]") as string[]).forEach((u) => u && urls.push(u)); } catch { /* skip */ }
    }
  }

  // 2) 사용자 삭제 — FK ON DELETE CASCADE 로 모든 user-scoped 행 제거
  db.prepare("DELETE FROM users WHERE id=?").run(id);

  // 3) 파일 정리 (DB 트랜잭션 외부 — 실패해도 계정 삭제는 유지)
  for (const u of urls) { try { deleteImage(u); } catch { /* ignore */ } }

  logAudit(actorId, "user.delete", id, { nickname: target.nickname, provider: target.provider, files: urls.length }, clientIp(c));
  return c.json({ ok: true, deletedFiles: urls.length });
});

/* ════════════════════════════════════════════════════════════
   가입 정책
════════════════════════════════════════════════════════════ */
admin.get("/settings", (c) => {
  const row = db.prepare("SELECT value FROM app_settings WHERE key='registration_mode'").get() as { value: string } | undefined;
  return c.json({ registration_mode: row?.value === "closed" ? "closed" : "open" });
});

admin.patch("/settings", async (c) => {
  const actorId = c.get("userId");
  const { registration_mode } = await c.req.json<{ registration_mode?: string }>().catch(() => ({} as { registration_mode?: string }));
  if (registration_mode !== "open" && registration_mode !== "closed")
    return c.json({ error: "registration_mode 는 'open' 또는 'closed' 여야 합니다" }, 400);

  db.prepare(`
    INSERT INTO app_settings (key, value) VALUES ('registration_mode', ?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `).run(registration_mode);
  logAudit(actorId, "settings.update", null, { registration_mode }, clientIp(c));
  return c.json({ ok: true, registration_mode });
});

/* ════════════════════════════════════════════════════════════
   감사 로그
════════════════════════════════════════════════════════════ */
admin.get("/audit", (c) => {
  const limit = clampInt(c.req.query("limit"), 50, 1, 200);
  const page  = clampInt(c.req.query("page"), 1, 1, 1e9);
  const offset = (page - 1) * limit;
  const action = (c.req.query("action") ?? "").trim();

  const where = action ? "WHERE a.action = @action" : "";
  const params: Record<string, unknown> = action ? { action, limit, offset } : { limit, offset };

  const total = (db.prepare(`SELECT COUNT(*) n FROM audit_log a ${where}`).get(params) as { n: number }).n;
  const rows = db.prepare(`
    SELECT a.id, a.action, a.actor_id, a.target_user_id, a.detail, a.ip, a.created_at,
           act.nickname AS actor_nickname,
           tgt.nickname AS target_nickname
    FROM audit_log a
    LEFT JOIN users act ON act.id = a.actor_id
    LEFT JOIN users tgt ON tgt.id = a.target_user_id
    ${where}
    ORDER BY a.id DESC
    LIMIT @limit OFFSET @offset
  `).all(params) as Array<Record<string, unknown>>;

  return c.json({
    total, page, limit,
    entries: rows.map((r) => ({
      id: r.id,
      action: r.action,
      actorId: r.actor_id,
      actorNickname: r.actor_nickname ?? null,
      targetUserId: r.target_user_id,
      targetNickname: r.target_nickname ?? null,
      detail: r.detail,
      ip: r.ip,
      createdAt: r.created_at,
    })),
  });
});

/* ── 헬퍼 ───────────────────────────────────────────────── */
function mapMember(u: Record<string, unknown>) {
  return {
    id: u.id,
    provider: u.provider,
    username: u.provider === "local" ? u.provider_id : null,
    email: u.email,
    nickname: u.nickname,
    avatarUrl: u.avatar_url,
    role: u.role,
    status: u.status,
    createdAt: u.created_at,
    itemCount: u.item_count ?? 0,
    ipCount: u.ip_count ?? 0,
  };
}

function countFor(table: string, userId: number): number {
  return (db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE user_id=?`).get(userId) as { n: number }).n;
}

function clampInt(v: string | undefined, def: number, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function dirSizeBytes(dir: string): number {
  let total = 0;
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) total += dirSizeBytes(full);
      else { try { total += fs.statSync(full).size; } catch { /* skip */ } }
    }
  } catch { /* dir missing */ }
  return total;
}

export default admin;
