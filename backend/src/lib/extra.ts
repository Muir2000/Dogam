/**
 * 클라이언트 전용 필드 보존용 헬퍼.
 *
 * 프런트엔드 객체에는 백엔드 타입 컬럼에 없는 필드(thumbnail, banner, bannerPosition,
 * numberPattern, sequence, description 등)가 있다. 이를 손실 없이 저장/복원하기 위해
 * 각 엔티티 테이블의 `extra` JSON 컬럼에 "알려진 키를 제외한 나머지"를 통째로 담는다.
 */

// 어떤 엔티티에도 공통으로 extra 에서 빼야 하는 키 (서버가 별도 관리)
const ALWAYS_OMIT = new Set([
  "id", "_dbId", "ipId", "seriesId", "albumId", "itemId",
  "userId", "user_id", "createdAt", "updatedAt", "created_at", "updated_at", "extra",
]);

/** body 에서 knownKeys + 공통 제외 키를 뺀 나머지를 JSON 문자열로 직렬화한다. */
export function buildExtra(body: Record<string, unknown>, knownKeys: string[]): string {
  const known = new Set(knownKeys);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (known.has(k) || ALWAYS_OMIT.has(k)) continue;
    if (v === undefined) continue;
    out[k] = v;
  }
  return JSON.stringify(out);
}

/** DB row 의 extra(JSON) 를 객체로 파싱한다. 실패 시 빈 객체. */
export function parseExtra(row: unknown): Record<string, unknown> {
  const raw = (row as Record<string, unknown>)?.extra;
  if (typeof raw !== "string" || raw.length === 0) return {};
  try { return JSON.parse(raw) as Record<string, unknown>; }
  catch { return {}; }
}
