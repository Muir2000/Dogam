/** Kakao / Google OAuth 헬퍼 */

/* ── Kakao ──────────────────────────────────────────────── */
const KAKAO_AUTH_URL  = "https://kauth.kakao.com/oauth/authorize";
const KAKAO_TOKEN_URL = "https://kauth.kakao.com/oauth/token";
const KAKAO_ME_URL    = "https://kapi.kakao.com/v2/user/me";

export function kakaoAuthUrl(state: string): string {
  const p = new URLSearchParams({
    client_id:     process.env.KAKAO_CLIENT_ID ?? "",
    redirect_uri:  process.env.KAKAO_REDIRECT_URI ?? "",
    response_type: "code",
    state,
  });
  return `${KAKAO_AUTH_URL}?${p}`;
}

export async function kakaoExchangeCode(code: string): Promise<string> {
  const res = await fetch(KAKAO_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type:    "authorization_code",
      client_id:     process.env.KAKAO_CLIENT_ID ?? "",
      client_secret: process.env.KAKAO_CLIENT_SECRET ?? "",
      redirect_uri:  process.env.KAKAO_REDIRECT_URI ?? "",
      code,
    }),
  });
  if (!res.ok) throw new Error("Kakao token exchange failed");
  const data = await res.json() as { access_token: string };
  return data.access_token;
}

export async function kakaoGetUser(accessToken: string): Promise<{ id: string; email?: string; nickname: string; avatarUrl: string }> {
  const res = await fetch(KAKAO_ME_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Kakao userinfo failed");
  const data = await res.json() as {
    id: number;
    kakao_account?: { email?: string; profile?: { nickname?: string; profile_image_url?: string } };
  };
  return {
    id:        String(data.id),
    email:     data.kakao_account?.email,
    nickname:  data.kakao_account?.profile?.nickname ?? "카카오 사용자",
    avatarUrl: data.kakao_account?.profile?.profile_image_url ?? "",
  };
}

/* ── Google ─────────────────────────────────────────────── */
const GOOGLE_AUTH_URL  = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ME_URL    = "https://www.googleapis.com/oauth2/v3/userinfo";

export function googleAuthUrl(state: string): string {
  const p = new URLSearchParams({
    client_id:     process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri:  process.env.GOOGLE_REDIRECT_URI ?? "",
    response_type: "code",
    scope:         "openid email profile",
    state,
    access_type:   "online",
  });
  return `${GOOGLE_AUTH_URL}?${p}`;
}

export async function googleExchangeCode(code: string): Promise<string> {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type:    "authorization_code",
      client_id:     process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri:  process.env.GOOGLE_REDIRECT_URI ?? "",
      code,
    }),
  });
  if (!res.ok) throw new Error("Google token exchange failed");
  const data = await res.json() as { access_token: string };
  return data.access_token;
}

export async function googleGetUser(accessToken: string): Promise<{ id: string; email?: string; nickname: string; avatarUrl: string }> {
  const res = await fetch(GOOGLE_ME_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Google userinfo failed");
  const data = await res.json() as { sub: string; email?: string; name?: string; picture?: string };
  return {
    id:        data.sub,
    email:     data.email,
    nickname:  data.name ?? "구글 사용자",
    avatarUrl: data.picture ?? "",
  };
}
