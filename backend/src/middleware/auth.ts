import { createMiddleware } from "hono/factory";
import { verifyAccessToken } from "../lib/jwt.js";
import db from "../db/connection.js";

type Variables = { userId: number; role: string };

export const requireAuth = createMiddleware<{ Variables: Variables }>(async (c, next) => {
  const header = c.req.header("Authorization") ?? "";
  const token  = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return c.json({ error: "인증이 필요합니다" }, 401);

  const payload = await verifyAccessToken(token);
  if (!payload?.sub) return c.json({ error: "유효하지 않은 토큰입니다" }, 401);

  // role/status 는 DB에서 매 요청 조회 — 정지/강등이 즉시 반영되도록(JWT에 넣지 않음).
  // better-sqlite3 동기 인메모리 조회라 비용이 사실상 무시할 수준이다.
  const user = db.prepare("SELECT id, role, status FROM users WHERE id=?")
    .get(Number(payload.sub)) as { id: number; role: string; status: string } | undefined;
  if (!user) return c.json({ error: "유효하지 않은 토큰입니다" }, 401);
  if (user.status === "suspended") return c.json({ error: "정지된 계정입니다" }, 403);

  c.set("userId", user.id);
  c.set("role", user.role);
  await next();
});

/** 마스터 전용 — requireAuth 이후에 사용한다. */
export const requireMaster = createMiddleware<{ Variables: Variables }>(async (c, next) => {
  if (c.get("role") !== "master") return c.json({ error: "권한이 없습니다" }, 403);
  await next();
});
