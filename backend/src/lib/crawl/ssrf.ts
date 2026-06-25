import dns from "dns/promises";
import net from "net";

/**
 * SSRF 방지: 외부에서 받은 URL 이 안전한지 검증한다.
 * - http/https 만 허용
 * - 호스트가 localhost·사설/루프백/링크로컬 IP 로 해석되면 거부
 * 검증을 통과하면 파싱된 URL 을 반환한다(throw 시 message 가 에러 코드).
 */
export async function assertSafeUrl(raw: string): Promise<URL> {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("invalid_url"); }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("unsupported_protocol");

  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal"))
    throw new Error("blocked_host");

  // 호스트가 IP 리터럴이면 바로 검사, 아니면 DNS 해석 후 모든 주소 검사
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("blocked_host");
    return u;
  }
  let addrs: { address: string }[];
  try { addrs = await dns.lookup(host, { all: true }); }
  catch { throw new Error("dns_error"); }
  if (addrs.length === 0) throw new Error("dns_error");
  for (const a of addrs) if (isPrivateIp(a.address)) throw new Error("blocked_host");
  return u;
}

function isPrivateIp(ip: string): boolean {
  // IPv4-mapped IPv6 (::ffff:1.2.3.4)
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return isPrivateIp(mapped[1]);

  if (net.isIPv4(ip)) {
    const p = ip.split(".").map(Number);
    if (p.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true; // 비정상 → 차단
    const [a, b] = p;
    if (a === 10) return true;                       // 10.0.0.0/8
    if (a === 127) return true;                      // 127.0.0.0/8 loopback
    if (a === 0) return true;                        // 0.0.0.0/8
    if (a === 169 && b === 254) return true;         // 169.254.0.0/16 link-local
    if (a === 172 && b >= 16 && b <= 31) return true;// 172.16.0.0/12
    if (a === 192 && b === 168) return true;         // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true;// 100.64.0.0/10 CGNAT
    return false;
  }
  // IPv6
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::") return true;         // loopback / unspecified
  if (lower.startsWith("fe80")) return true;                  // link-local
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique local fc00::/7
  return false;
}
