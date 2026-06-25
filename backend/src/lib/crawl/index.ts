import * as cheerio from "cheerio";
import iconv from "iconv-lite";
import { assertSafeUrl } from "./ssrf.js";
import { extractCards, extractTcgshop, type NormalizedCard } from "./extract.js";

export interface CrawlResult {
  title: string;
  source: string;
  supported: boolean; // 전용 어댑터가 있는 사이트인지 (현재 tcgshop)
  items: NormalizedCard[];
}

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const TIMEOUT_MS = 10_000;

/** URL 을 가져와 수록 카드 목록을 추출한다(DB 저장 X — 미리보기용). */
export async function crawl(rawUrl: string): Promise<CrawlResult> {
  const url = await assertSafeUrl(rawUrl);
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const supported = host.includes("tcgshop.co.kr");
  const title = ($("title").first().text() || "").replace(/\s+/g, " ").trim();
  const items = supported ? extractTcgshop($, url.href) : extractCards($);

  return { title, source: url.href, supported, items };
}

async function fetchHtml(url: URL): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; DogamBot/1.0)",
        "Accept": "text/html,application/xhtml+xml",
      },
    });
  } catch {
    throw new Error("fetch_failed");
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error(`fetch_failed_${res.status}`);

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength > MAX_BYTES) throw new Error("too_large");

  // 인코딩 판별: Content-Type → <meta charset> → utf-8. (tcgshop 은 EUC-KR/CP949)
  const ct = res.headers.get("content-type") ?? "";
  let charset = ct.match(/charset=([\w-]+)/i)?.[1]?.toLowerCase() ?? "";
  if (!charset) {
    // meta 태그 탐지 — 한글 페이지가 많아 넉넉히 4KB 까지 확인
    const head = buf.subarray(0, 4096).toString("latin1");
    charset = head.match(/charset=["']?([\w-]+)/i)?.[1]?.toLowerCase() ?? "utf-8";
  }
  // 한국어 인코딩 별칭 통일 (cp949 가 euc-kr 상위호환 — iconv-lite 가 둘 다 처리)
  if (["ks_c_5601-1987", "ksc5601", "ksc_5601", "euc-kr", "euckr"].includes(charset)) charset = "cp949";

  // iconv-lite 사용 — Node(alpine) ICU 가 euc-kr 을 지원하지 않아 TextDecoder 가
  // 실패/오작동하는 문제를 피한다(한글 깨짐 방지).
  const enc = iconv.encodingExists(charset) ? charset : "utf-8";
  return iconv.decode(buf, enc);
}
