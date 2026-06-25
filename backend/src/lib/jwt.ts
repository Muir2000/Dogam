import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import crypto from "crypto";

const IS_PROD = process.env.NODE_ENV === "production";

// 약한 기본 시크릿 폴백 금지 — 프로덕션에서 미설정 시 부팅 실패
function requireSecret(name: "JWT_SECRET" | "JWT_REFRESH_SECRET", devFallback: string): string {
  const value = process.env[name];
  if (!value || value.length < 16) {
    if (IS_PROD) {
      throw new Error(`[FATAL] ${name} 환경변수가 설정되지 않았거나 너무 짧습니다 (16자 이상 필요)`);
    }
    console.warn(`[WARN] ${name} 미설정 — 개발용 임시 시크릿 사용 중. 프로덕션에서는 반드시 설정하세요.`);
    return devFallback;
  }
  return value;
}

const ACCESS_SECRET  = new TextEncoder().encode(requireSecret("JWT_SECRET",         "dev-only-access-secret-do-not-use-in-prod"));
const REFRESH_SECRET = new TextEncoder().encode(requireSecret("JWT_REFRESH_SECRET", "dev-only-refresh-secret-do-not-use-in-prod"));

const ACCESS_TTL  = "15m";
const REFRESH_TTL = 30 * 24 * 60 * 60; // 30일 (초)

export interface TokenPayload extends JWTPayload {
  sub: string; // userId (string 형태)
}

export async function signAccessToken(userId: number): Promise<string> {
  return new SignJWT({ sub: String(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(ACCESS_SECRET);
}

export async function verifyAccessToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, ACCESS_SECRET);
    return payload as TokenPayload;
  } catch {
    return null;
  }
}

/** 32바이트 랜덤 hex 토큰 생성 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** SHA-256 해시 (DB 저장용) */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshExpiresAt(): string {
  return new Date(Date.now() + REFRESH_TTL * 1000).toISOString();
}
