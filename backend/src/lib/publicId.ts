import { randomBytes } from "node:crypto";

/**
 * 비추측(non-guessable) 공개 식별자.
 * 공유·권한 기반에서 URL에 노출되는 사용자 식별자로 사용한다. 순차 users.id 를 노출하지 않아
 * 열거(enumeration)·사용자 수 추정을 차단한다.
 *
 * 핵심 원칙: 이 값은 "비밀"이 아니라 "식별자"다. 코드를 안다고 접근이 허용되어선 안 되며,
 * 접근은 항상 명시적 권한(현재는 본인만, 향후 공유 부여 레코드)으로 판정한다.
 *
 * 혼동 문자(0/O/1/I/l) 제외 base56, 기본 12자 ≈ 약 70bit.
 */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

export function genPublicId(len = 12): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}
