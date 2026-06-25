import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { migrate } from "./db/migrate.js";
import { seed } from "./db/seed.js";
import auth from "./routes/auth.js";
import snapshot from "./routes/db-snapshot.js";
import ips from "./routes/ips.js";
import series from "./routes/series.js";
import items from "./routes/items.js";
import albums from "./routes/albums.js";
import sleeves from "./routes/sleeves.js";
import kits from "./routes/sleeve-kits.js";
import standards from "./routes/card-standards.js";
import uploads from "./routes/uploads.js";
import admin from "./routes/admin.js";
import importRouter from "./routes/import.js";
import sets from "./routes/sets.js";
import share from "./routes/share.js";
import notifications from "./routes/notifications.js";

// DB 초기화
migrate();
seed();

const app = new Hono();
const PORT = Number(process.env.PORT ?? 3001);
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:3000";

// 미들웨어
app.use("*", cors({
  origin: [FRONTEND_URL],
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));
app.use("*", logger());

// 라우트
app.route("/api/auth",           auth);
app.route("/api/db",             snapshot);
app.route("/api/ips",            ips);
app.route("/api/series",         series);
app.route("/api/items",          items);
app.route("/api/albums",         albums);
app.route("/api/album-refs",     albums);   // albums 라우터 내 /refs 처리
app.route("/api/sleeves",        sleeves);
app.route("/api/sleeve-kits",    kits);
app.route("/api/card-standards", standards);
app.route("/api/sets",           sets);
app.route("/api/uploads",        uploads);
app.route("/api/admin",          admin);
app.route("/api/import",         importRouter);
app.route("/api/share",          share);   // 앨범 공유(토큰) — 보기는 비로그인 허용
app.route("/api/notifications",  notifications);

app.get("/api/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

// 404
app.notFound((c) => c.json({ error: "Not found" }, 404));

// 에러 핸들러 — 내부 에러 상세는 로그에만, 클라이언트에는 일반 메시지
app.onError((err, c) => {
  console.error("[Error]", err);
  const isProd = process.env.NODE_ENV === "production";
  return c.json(
    { error: isProd ? "Internal Server Error" : (err.message ?? "Internal Server Error") },
    500
  );
});

serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`[Dogam API] running on port ${PORT}`);
});

export default app;
