import db from "../db/connection.js";

/**
 * 관리자 행위를 audit_log 에 기록한다.
 * @param actorId       행위 주체(관리자) user id
 * @param action        행위 식별자 (예: 'user.suspend', 'settings.update')
 * @param targetUserId  대상 user id (없으면 null)
 * @param detail        부가 정보 (객체면 JSON 문자열로 저장)
 * @param ip            요청 IP
 */
export function logAudit(
  actorId: number | null,
  action: string,
  targetUserId: number | null = null,
  detail: unknown = "",
  ip = ""
): void {
  const detailStr = typeof detail === "string" ? detail : JSON.stringify(detail ?? "");
  db.prepare(
    "INSERT INTO audit_log (actor_id, action, target_user_id, detail, ip) VALUES (?, ?, ?, ?, ?)"
  ).run(actorId, action, targetUserId, detailStr, ip);
}

/** 요청에서 클라이언트 IP 추출 (nginx X-Forwarded-For 우선) */
export function clientIp(c: { req: { header: (n: string) => string | undefined } }): string {
  const xff = c.req.header("x-forwarded-for");
  return (xff ? xff.split(",")[0] : "").trim() || c.req.header("x-real-ip") || "unknown";
}
