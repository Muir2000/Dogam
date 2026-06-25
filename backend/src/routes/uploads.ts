import { Hono } from "hono";
import db from "../db/connection.js";
import { saveImage, deleteImage, isValidImageType } from "../lib/image.js";
import { requireAuth } from "../middleware/auth.js";

type Env = { Variables: { userId: number } };
const uploads = new Hono<Env>();
uploads.use("*", requireAuth);

uploads.post("/", async (c) => {
  const formData = await c.req.formData();
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return c.json({ error: "file 필드가 필요합니다" }, 400);
  }

  const mimeType = file.type || "image/webp";
  if (!isValidImageType(mimeType)) {
    return c.json({ error: "지원하지 않는 이미지 형식입니다" }, 400);
  }

  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const arrayBuffer = await file.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_SIZE) {
    return c.json({ error: "파일 크기가 10MB를 초과합니다" }, 400);
  }

  const buffer = Buffer.from(arrayBuffer);
  const url    = await saveImage(buffer, mimeType);
  // 소유권 기록 — 삭제 시 인가에 사용
  db.prepare("INSERT OR IGNORE INTO uploads (user_id, url) VALUES (?, ?)").run(c.get("userId"), url);
  return c.json({ url }, 201);
});

uploads.delete("/", async (c) => {
  const userId = c.get("userId");
  const { url } = await c.req.json<{ url: string }>();
  if (!url) return c.json({ error: "url 필요" }, 400);
  // 다른 사용자가 소유(기록)한 업로드는 삭제 거부(IDOR 방어). 기록 없는 레거시 파일은 허용.
  const owner = db.prepare("SELECT user_id FROM uploads WHERE url=?").get(url) as { user_id: number } | undefined;
  if (owner && owner.user_id !== userId) return c.json({ error: "권한이 없습니다" }, 403);
  deleteImage(url);
  db.prepare("DELETE FROM uploads WHERE url=?").run(url);
  return c.json({ ok: true });
});

export default uploads;
