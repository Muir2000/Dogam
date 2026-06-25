import * as cheerio from "cheerio";

export interface NormalizedCard {
  name: string;
  code?: string;
  rarityRaw?: string;
  number?: number;
  type: string;
  image?: string;
}

function toAbs(src: string, base: string): string {
  try { return new URL(src, base).href; } catch { return src; }
}

// 카드 코드: 세트접두사(영문/숫자 2~8) - 지역(영문 2~3) + 일련번호 (예: 26PP-KR001, ROCH-KR001, LEDE-JP001)
// 세트 접두사가 숫자로 시작할 수 있으므로 [0-9A-Z] 허용.
const CODE_RE = /([0-9A-Z]{2,8}-[A-Z]{2,3}\d{2,4})/i;
// 막대 구분자: ASCII | , 전각 ｜ , 박스 ┃ │
const BAR_RE = /\s*[|｜┃│]\s*/;

// 한글 레어도(구분자 없는 표/문장 폴백용). 긴 명칭 우선.
const KR_RARITIES = [
  "쿼터센추리시크릿레어", "프리즈마틱시크릿레어", "홀로그래픽패러렐레어", "엑스트라시크릿레어",
  "컬렉터즈레어", "얼티미트레어", "홀로그래픽레어", "프리즈마틱레어", "골드시크릿레어",
  "시크릿레어", "패러렐레어", "슈퍼레어", "울트라레어", "노멀레어", "골드레어", "밀레니엄레어",
  "노멀파랭이", "노멀", "레어",
];

function lastDigits(code: string): number | undefined {
  const m = code.match(/(\d{2,4})$/);
  return m ? parseInt(m[1], 10) : undefined;
}
function cleanName(s: string): string {
  return (s || "")
    .replace(/\([^)]*\)/g, " ")        // 괄호(코드 등) 제거
    .replace(/[|｜┃│]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-·:]+|[\s\-·:]+$/g, "")
    .trim();
}

/**
 * 한 줄/한 셀 텍스트에서 카드 1장을 추출한다.
 * 우선순위: 구분자(┃|) 기반 `이름 ┃ (코드) ┃ 레어도` → 코드+한글레어도 휴리스틱.
 * 코드도 레어도도 없으면 null.
 */
export function parseCardLine(text: string): NormalizedCard | null {
  const t = (text || "").replace(/\s+/g, " ").trim();
  if (!t || t.length > 300) return null;

  const codeMatch = t.match(CODE_RE);

  // 구분자가 있으면 위치 기반으로 이름/레어도 분리
  if (BAR_RE.test(t)) {
    const parts = t.split(BAR_RE).map(s => s.trim()).filter(Boolean);
    const ci = parts.findIndex(p => CODE_RE.test(p));
    const cm = ci >= 0 ? parts[ci].match(CODE_RE) : null;
    if (ci >= 0 && cm) {
      const code = cm[1].toUpperCase();
      const name = cleanName(parts.slice(0, ci).join(" ")) || cleanName(parts[ci].replace(CODE_RE, ""));
      const rarity = parts[ci + 1] ? parts[ci + 1].trim() : undefined;
      return { name, code, rarityRaw: rarity, number: lastDigits(code), type: "카드" };
    }
  }

  // 구분자 없음: 코드/한글 레어도 휴리스틱
  const kr = KR_RARITIES.find(r => t.includes(r));
  if (!codeMatch && !kr) return null;
  const code = codeMatch ? codeMatch[1].toUpperCase() : undefined;
  let name = t;
  if (codeMatch) name = name.replace(codeMatch[0], " ");
  if (kr) name = name.replace(kr, " ");
  return { name: cleanName(name), code, rarityRaw: kr, number: code ? lastDigits(code) : undefined, type: "카드" };
}

/** 페이지 전체에서 카드 목록 추출. 표 + 단문 요소 + 본문 줄을 모두 훑고 코드 기준 중복 제거.
 *  (한 카드만 별도 박스로 빠지고 나머지는 <br> 블록에 몰려 있어도 전부 잡도록 모든 전략을 항상 수행) */
export function extractCards($: cheerio.CheerioAPI): NormalizedCard[] {
  const items: NormalizedCard[] = [];
  const seen = new Set<string>();
  const push = (c: NormalizedCard | null) => {
    if (!c) return;
    const base = c.code || c.name;
    if (!base) return;
    // 같은 코드(번호)라도 레어도가 다르면 별개 변형으로 보존한다.
    // (여러 추출 전략이 동일한 코드+레어도를 중복 포착하는 경우만 제거)
    const key = base + "|" + (c.rarityRaw || "");
    if (seen.has(key)) return;
    seen.add(key);
    items.push(c);
  };
  const pushLine = (line: string) => {
    const t = line.trim();
    if (!t) return;
    // 한 줄에 카드코드가 여러 개면(구분 없이 뭉친 블록) 코드 경계로 쪼개 각각 파싱
    const codes = t.match(new RegExp(CODE_RE.source, "gi"));
    if (codes && codes.length > 1) {
      let rest = t;
      for (let i = 0; i < codes.length; i++) {
        const cur = codes[i];
        const nxt = codes[i + 1];
        const start = rest.indexOf(cur);
        const end = nxt ? rest.indexOf(nxt) : rest.length;
        push(parseCardLine(rest.slice(Math.max(0, start - 60), end)));
        rest = rest.slice(end);
      }
      return;
    }
    push(parseCardLine(t));
  };

  // 1) 표: 셀을 막대로 이어 붙여 위치 분리 로직 재사용
  $("table tr").each((_, tr) => {
    const cells = $(tr).find("td,th").map((__, td) => $(td).text().trim()).get().filter(Boolean);
    if (cells.length) push(parseCardLine(cells.join(" | ")));
  });

  // 2) 단문 요소(부모가 먼저 순회되어 전체 줄이 우선 채택됨) — 빨간 박스 헤더, <li>/<div> 카드 등
  $("td,li,p,div,span,b,strong,font,h1,h2,h3,h4,dt,dd").each((_, el) => {
    const txt = $(el).text().replace(/\s+/g, " ").trim();
    if (txt && txt.length <= 200 && CODE_RE.test(txt)) push(parseCardLine(txt));
  });

  // 3) 항상 본문 줄 단위로도 훑는다(<br> 로 구분된 큰 설명 블록 안의 카드들 포착)
  $("br").replaceWith("\n");
  for (const line of $("body").text().split("\n")) pushLine(line);

  return items;
}

/**
 * tcgshop 전용 추출 — 각 카드는 별도 <table> 이며, 헤더 <td> 텍스트가
 * `이름 | (코드) | 레어도` 형태(구분자 ' | ', 레어도 영문)이고 같은 행에 카드 이미지가 있다.
 * 헤더 td(코드 + 막대 포함)만 정확히 골라 파싱하고, 같은 행/표의 이미지를 첨부한다.
 * (스탯 줄 `싱크로몬스터 | 빛 | LV 9 | ... | ATK ... | DEF ...` 는 코드가 없어 자동 제외)
 */
export function extractTcgshop($: cheerio.CheerioAPI, baseUrl: string): NormalizedCard[] {
  const items: NormalizedCard[] = [];
  const seen = new Set<string>();

  $("td").each((_, td) => {
    const $td = $(td);
    const txt = $td.text().replace(/\s+/g, " ").trim();
    if (txt.length > 200) return;
    if (!CODE_RE.test(txt) || !/[|｜┃│]/.test(txt)) return; // 코드 + 막대 둘 다 있어야 카드 헤더
    const card = parseCardLine(txt);
    if (!card || !card.code) return;
    // 같은 코드라도 레어도가 다르면 별개 변형으로 보존 (코드+레어도로 중복 판정)
    const key = card.code + "|" + (card.rarityRaw || "");
    if (seen.has(key)) return;

    const img = $td.closest("tr").find("img").attr("src") || $td.closest("table").find("img").attr("src");
    if (img && /\.(jpe?g|png|webp|gif)(\?|$)/i.test(img)) card.image = toAbs(img, baseUrl);

    seen.add(key);
    items.push(card);
  });

  // td 기반으로 못 찾으면 범용 추출로 폴백
  return items.length > 0 ? items : extractCards($);
}
