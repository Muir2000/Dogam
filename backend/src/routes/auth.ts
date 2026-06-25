import { Hono } from "hono";
import { v4 as uuidv4 } from "uuid";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import db from "../db/connection.js";
import {
  signAccessToken, generateRefreshToken, hashToken, refreshExpiresAt, verifyAccessToken,
} from "../lib/jwt.js";
import {
  kakaoAuthUrl, kakaoExchangeCode, kakaoGetUser,
  googleAuthUrl, googleExchangeCode, googleGetUser,
} from "../lib/oauth.js";
import { genPublicId } from "../lib/publicId.js";
import { requireAuth } from "../middleware/auth.js";
import { logAudit } from "../lib/audit.js";

const scryptAsync = promisify(scrypt);

/** 가입 정책 조회 — 'open' | 'closed' (기본 'open') */
function getRegistrationMode(): string {
  const row = db.prepare("SELECT value FROM app_settings WHERE key='registration_mode'")
    .get() as { value: string } | undefined;
  return row?.value === "closed" ? "closed" : "open";
}

/** 전체 사용자 수 (첫 가입자=마스터 판별용) */
function userCount(): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function verifyPassword(stored: string, supplied: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  if (!hashed || !salt) return false;
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = await scryptAsync(supplied, salt, 64) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

const auth = new Hono();
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:3000";

/* ── OAuth state 관리 (DB 테이블, TTL 5분) ─────────────────
   인메모리 대신 oauth_states 테이블 사용 — 재시작/다중 인스턴스 대응 */
function createState(provider: string): string {
  const state = uuidv4();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO oauth_states (state, provider, expires_at) VALUES (?, ?, ?)")
    .run(state, provider, expiresAt);
  return state;
}
function validateState(state: string, provider: string): boolean {
  const row = db.prepare("SELECT provider, expires_at FROM oauth_states WHERE state=?")
    .get(state) as { provider: string; expires_at: string } | undefined;
  if (row) db.prepare("DELETE FROM oauth_states WHERE state=?").run(state); // 1회용
  if (!row) return false;
  return row.provider === provider && row.expires_at > new Date().toISOString();
}
// 만료된 state 주기적 정리
setInterval(() => {
  db.prepare("DELETE FROM oauth_states WHERE expires_at <= ?").run(new Date().toISOString());
}, 10 * 60 * 1000).unref?.();

/** OAuth 클라이언트 키가 실제로 설정됐는지 (placeholder 아닌지) */
function isConfigured(name: string): boolean {
  const v = process.env[name] ?? "";
  return v.length > 0 && !v.startsWith("your-");
}

/* ── 간이 rate limiter (IP+키 단위, 인메모리 슬라이딩 윈도우) ── */
const rlMap = new Map<string, number[]>();
function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rlMap.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  rlMap.set(key, hits);
  return hits.length <= limit;
}
function clientIp(c: { req: { header: (n: string) => string | undefined } }): string {
  const xff = c.req.header("x-forwarded-for");
  return (xff ? xff.split(",")[0] : "").trim() || c.req.header("x-real-ip") || "unknown";
}
// 만료 윈도우 정리
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rlMap) {
    const kept = v.filter((t) => now - t < 15 * 60 * 1000);
    if (kept.length) rlMap.set(k, kept); else rlMap.delete(k);
  }
}, 10 * 60 * 1000).unref?.();

/* ── 공통: upsert user + 토큰 발급 ─────────────────────── */
async function loginOrRegister(
  provider: string,
  profileId: string,
  info: { email?: string; nickname: string; avatarUrl: string }
): Promise<{ accessToken: string; refreshToken: string }> {
  const existing = db.prepare("SELECT id FROM users WHERE provider=? AND provider_id=?")
    .get(provider, profileId) as { id: number } | undefined;

  // 신규 OAuth 사용자: 첫 가입자=master, 가입 정책 'closed' 면 생성 거부(부트스트랩 제외)
  const isFirst = userCount() === 0;
  if (!existing && !isFirst && getRegistrationMode() === "closed") {
    throw new Error("registration_closed");
  }
  const role = isFirst ? "master" : "user";

  // upsert — role 은 INSERT 시에만 설정하고 기존 사용자에는 손대지 않는다.
  // public_id 는 INSERT 시에만 부여(DO UPDATE 에 없음) → 기존 사용자 코드는 변하지 않음
  db.prepare(`
    INSERT INTO users (provider, provider_id, email, nickname, avatar_url, role, public_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(provider, provider_id) DO UPDATE SET
      email      = excluded.email,
      nickname   = excluded.nickname,
      avatar_url = excluded.avatar_url,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `).run(provider, profileId, info.email ?? "", info.nickname, info.avatarUrl, role, genPublicId());

  const user = db.prepare("SELECT id FROM users WHERE provider=? AND provider_id=?")
    .get(provider, profileId) as { id: number };

  if (!existing && isFirst) logAudit(user.id, "user.bootstrap_master", user.id, { provider });

  const accessToken  = await signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  const tokenHash    = hashToken(refreshToken);
  const expiresAt    = refreshExpiresAt();

  db.prepare("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .run(user.id, tokenHash, expiresAt);

  return { accessToken, refreshToken };
}

/* ── Kakao ──────────────────────────────────────────────── */
auth.get("/kakao", (c) => {
  if (!isConfigured("KAKAO_CLIENT_ID"))
    return c.redirect(`${FRONTEND_URL}/?auth_error=kakao_not_configured`);
  const state = createState("kakao");
  return c.redirect(kakaoAuthUrl(state));
});

auth.get("/kakao/callback", async (c) => {
  const { code, state, error } = c.req.query();
  if (error || !code || !validateState(state, "kakao")) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=kakao`);
  }
  try {
    const oauthToken = await kakaoExchangeCode(code);
    const profile    = await kakaoGetUser(oauthToken);
    const { accessToken, refreshToken } = await loginOrRegister("kakao", profile.id, profile);
    // 토큰은 fragment(#)로 전달 — 서버 로그/Referer로 유출되지 않음
    return c.redirect(`${FRONTEND_URL}/#access_token=${accessToken}&refresh_token=${refreshToken}`);
  } catch (e) {
    if (e instanceof Error && e.message === "registration_closed")
      return c.redirect(`${FRONTEND_URL}/?auth_error=registration_closed`);
    console.error("[Auth] Kakao error:", e);
    return c.redirect(`${FRONTEND_URL}/?auth_error=kakao`);
  }
});

/* ── Google ─────────────────────────────────────────────── */
auth.get("/google", (c) => {
  if (!isConfigured("GOOGLE_CLIENT_ID"))
    return c.redirect(`${FRONTEND_URL}/?auth_error=google_not_configured`);
  const state = createState("google");
  return c.redirect(googleAuthUrl(state));
});

auth.get("/google/callback", async (c) => {
  const { code, state, error } = c.req.query();
  if (error || !code || !validateState(state, "google")) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=google`);
  }
  try {
    const oauthToken = await googleExchangeCode(code);
    const profile    = await googleGetUser(oauthToken);
    const { accessToken, refreshToken } = await loginOrRegister("google", profile.id, profile);
    // 토큰은 fragment(#)로 전달 — 서버 로그/Referer로 유출되지 않음
    return c.redirect(`${FRONTEND_URL}/#access_token=${accessToken}&refresh_token=${refreshToken}`);
  } catch (e) {
    if (e instanceof Error && e.message === "registration_closed")
      return c.redirect(`${FRONTEND_URL}/?auth_error=registration_closed`);
    console.error("[Auth] Google error:", e);
    return c.redirect(`${FRONTEND_URL}/?auth_error=google`);
  }
});

/* ── 내 정보 ─────────────────────────────────────────────── */
auth.get("/me", requireAuth, (c) => {
  const userId = c.get("userId");
  const user = db.prepare("SELECT id, provider, provider_id, email, nickname, avatar_url, created_at, role, status, public_id FROM users WHERE id=?")
    .get(userId) as { id: number; provider: string; provider_id: string; email: string; nickname: string; avatar_url: string; created_at: string; role: string; status: string; public_id: string | null } | undefined;
  if (!user) return c.json({ error: "사용자를 찾을 수 없습니다" }, 404);
  return c.json({
    id: user.id,
    publicId: user.public_id,   // 공유·권한 기반 — URL 사용자 식별자(비추측 공개 코드)
    provider: user.provider,
    email: user.email,
    nickname: user.nickname,
    avatarUrl: user.avatar_url,
    createdAt: user.created_at,
    username: user.provider === "local" ? user.provider_id : null,
    role: user.role,
    status: user.status,
  });
});

/* ── 가입 정책 공개 조회 (로그인 화면 UX용) ──────────────── */
auth.get("/registration-status", (c) => {
  return c.json({ mode: getRegistrationMode() });
});

/* ── 로컬 회원가입 ──────────────────────────────────────── */
auth.post("/register", async (c) => {
  // IP당 1시간 10회 제한
  if (!rateLimit(`reg:${clientIp(c)}`, 10, 60 * 60 * 1000))
    return c.json({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." }, 429);
  type RegBody = { username?: string; nickname?: string; password?: string };
  const body: RegBody = await c.req.json<RegBody>().catch(() => ({} as RegBody));
  const { username = "", nickname = "", password = "" } = body;

  if (!username.trim() || !nickname.trim() || !password)
    return c.json({ error: "아이디, 닉네임, 비밀번호는 필수입니다" }, 400);
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim()))
    return c.json({ error: "아이디는 영문·숫자·밑줄(_) 3~20자여야 합니다" }, 400);
  if (nickname.trim().length < 1 || nickname.trim().length > 20)
    return c.json({ error: "닉네임은 1~20자여야 합니다" }, 400);
  if (password.length < 8)
    return c.json({ error: "비밀번호는 8자 이상이어야 합니다" }, 400);

  const userId = username.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE provider='local' AND provider_id=?").get(userId);
  if (existing) return c.json({ error: "이미 사용 중인 아이디입니다" }, 409);

  // 첫 가입자=master, 가입 정책 'closed' 면 신규 가입 거부(부트스트랩 제외)
  const isFirst = userCount() === 0;
  if (!isFirst && getRegistrationMode() === "closed")
    return c.json({ error: "현재 신규 가입이 비활성화되어 있습니다" }, 403);
  const role = isFirst ? "master" : "user";

  const passwordHash = await hashPassword(password);
  db.prepare(`
    INSERT INTO users (provider, provider_id, email, nickname, avatar_url, password_hash, role, public_id)
    VALUES ('local', ?, '', ?, '', ?, ?, ?)
  `).run(userId, nickname.trim(), passwordHash, role, genPublicId());

  const user = db.prepare("SELECT id FROM users WHERE provider='local' AND provider_id=?").get(userId) as { id: number };
  if (isFirst) logAudit(user.id, "user.bootstrap_master", user.id, { provider: "local" });
  const accessToken  = await signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  db.prepare("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .run(user.id, hashToken(refreshToken), refreshExpiresAt());

  return c.json({ access_token: accessToken, refresh_token: refreshToken });
});

/* ── 로컬 로그인 ────────────────────────────────────────── */
auth.post("/login", async (c) => {
  type LoginBody = { username?: string; password?: string };
  const body: LoginBody = await c.req.json<LoginBody>().catch(() => ({} as LoginBody));
  const { username = "", password = "" } = body;

  if (!username.trim() || !password)
    return c.json({ error: "아이디와 비밀번호를 입력해주세요" }, 400);

  const userId = username.trim().toLowerCase();

  // brute-force 방어: IP 단위 + 계정 단위 (15분 윈도우)
  if (!rateLimit(`login-ip:${clientIp(c)}`, 30, 15 * 60 * 1000) ||
      !rateLimit(`login-user:${userId}`, 10, 15 * 60 * 1000))
    return c.json({ error: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요." }, 429);

  const user = db.prepare("SELECT id, password_hash FROM users WHERE provider='local' AND provider_id=?")
    .get(userId) as { id: number; password_hash: string | null } | undefined;

  if (!user || !user.password_hash)
    return c.json({ error: "아이디 또는 비밀번호가 올바르지 않습니다" }, 401);

  const valid = await verifyPassword(user.password_hash, password);
  if (!valid) return c.json({ error: "아이디 또는 비밀번호가 올바르지 않습니다" }, 401);

  const accessToken  = await signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  db.prepare("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .run(user.id, hashToken(refreshToken), refreshExpiresAt());

  return c.json({ access_token: accessToken, refresh_token: refreshToken });
});

/* ── 토큰 갱신 ──────────────────────────────────────────── */
auth.post("/refresh", async (c) => {
  const { refresh_token } = await c.req.json<{ refresh_token: string }>();
  if (!refresh_token) return c.json({ error: "refresh_token 필요" }, 400);

  const hash = hashToken(refresh_token);
  const row = db.prepare(`
    SELECT rt.id, rt.user_id FROM refresh_tokens rt
    WHERE rt.token_hash=? AND rt.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `).get(hash) as { id: number; user_id: number } | undefined;

  if (!row) return c.json({ error: "유효하지 않은 refresh_token" }, 401);

  // rotation: 기존 토큰 삭제 후 신규 발급
  db.prepare("DELETE FROM refresh_tokens WHERE id=?").run(row.id);
  const newRefresh   = generateRefreshToken();
  const newHash      = hashToken(newRefresh);
  const expiresAt    = refreshExpiresAt();
  db.prepare("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .run(row.user_id, newHash, expiresAt);

  const accessToken = await signAccessToken(row.user_id);
  return c.json({ access_token: accessToken, refresh_token: newRefresh });
});

/* ── 로그아웃 ───────────────────────────────────────────── */
auth.delete("/logout", async (c) => {
  const { refresh_token } = await c.req.json<{ refresh_token?: string }>().catch(() => ({ refresh_token: undefined }));
  if (refresh_token) {
    db.prepare("DELETE FROM refresh_tokens WHERE token_hash=?").run(hashToken(refresh_token));
  }
  return c.json({ ok: true });
});

export default auth;
