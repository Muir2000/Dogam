import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.js";
import { crawl } from "../lib/crawl/index.js";

type Env = { Variables: { userId: number } };
const importRouter = new Hono<Env>();
importRouter.use("*", requireAuth);

const ERR_MSG: Record<string, string> = {
  invalid_url:          "올바른 URL이 아닙니다",
  unsupported_protocol: "http/https 주소만 지원합니다",
  blocked_host:         "허용되지 않는 주소입니다",
  dns_error:            "주소를 확인할 수 없습니다",
  too_large:            "페이지가 너무 큽니다",
  fetch_failed:         "페이지를 불러오지 못했습니다",
};

/** POST /api/import/preview — URL 크롤링 결과(카드 후보 목록) 반환. 저장하지 않음. */
importRouter.post("/preview", async (c) => {
  const { url } = await c.req.json<{ url?: string }>().catch(() => ({ url: undefined }));
  if (!url || typeof url !== "string") return c.json({ error: "url 이 필요합니다" }, 400);

  try {
    const result = await crawl(url);
    return c.json(result);
  } catch (e) {
    const code = e instanceof Error ? e.message : "fetch_failed";
    const msg = ERR_MSG[code] ?? (code.startsWith("fetch_failed") ? ERR_MSG.fetch_failed : "가져오기에 실패했습니다");
    const status = code === "fetch_failed" || code.startsWith("fetch_failed") || code === "too_large" ? 502 : 400;
    return c.json({ error: msg }, status);
  }
});

export default importRouter;
