import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

type Env = { Variables: { userId: number } };
const standards = new Hono<Env>();
standards.use("*", requireAuth);

standards.get("/", (c) => {
  const userId = c.get("userId");
  const rows = db.prepare(`
    SELECT * FROM card_standards
    WHERE user_id IS NULL OR user_id=?
    ORDER BY sort_order, id
  `).all(userId);
  return c.json(rows.map(toStd));
});

standards.post("/", async (c) => {
  const userId = c.get("userId");
  const b = await c.req.json<Record<string, unknown>>();
  const key = String(b.key ?? `cs-${Date.now()}`);
  const info = db.prepare(`
    INSERT INTO card_standards (user_id, std_key, label, emoji, w, h, color, desc, is_builtin, sort_order, layers)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(userId, key, b.label??'', b.emoji??'🃏', Number(b.w)||0, Number(b.h)||0,
        b.color??'#c9a84c', b.desc??'', Number(b.sort_order)||999, JSON.stringify(b.layers??[]));
  return c.json(toStd(db.prepare("SELECT * FROM card_standards WHERE id=?").get(info.lastInsertRowid)), 201);
});

standards.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const existing = db.prepare("SELECT is_builtin, user_id FROM card_standards WHERE id=?").get(id) as Record<string, unknown> | undefined;
  if (!existing) return c.json({ error: "Not found" }, 404);
  // 내장(공유) 규격은 수정 불가 — 전역 변조 방지 (DELETE 정책과 동일)
  if (existing.is_builtin) return c.json({ error: "내장 규격은 수정할 수 없습니다" }, 403);
  if (existing.user_id !== userId) return c.json({ error: "권한 없음" }, 403);
  const b = await c.req.json<Record<string, unknown>>();
  db.prepare(`
    UPDATE card_standards SET label=?, emoji=?, w=?, h=?, color=?, desc=?, sort_order=?, layers=?
    WHERE id=? AND user_id=?
  `).run(b.label??'', b.emoji??'🃏', Number(b.w)||0, Number(b.h)||0,
        b.color??'#c9a84c', b.desc??'', Number(b.sort_order)||999,
        JSON.stringify(b.layers??[]), id, userId);
  return c.json(toStd(db.prepare("SELECT * FROM card_standards WHERE id=?").get(id)));
});

standards.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const existing = db.prepare("SELECT is_builtin, user_id FROM card_standards WHERE id=?").get(id) as Record<string, unknown> | undefined;
  if (!existing) return c.json({ error: "Not found" }, 404);
  if (existing.is_builtin) return c.json({ error: "내장 규격은 삭제할 수 없습니다" }, 403);
  if (existing.user_id !== userId) return c.json({ error: "권한 없음" }, 403);
  db.prepare("DELETE FROM card_standards WHERE id=?").run(id);
  return c.json({ ok: true });
});

function toStd(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id:        `cs-${r.id}`,
    _dbId:     r.id,
    key:       r.std_key,
    label:     r.label,
    emoji:     r.emoji??'🃏',
    w:         r.w,
    h:         r.h,
    color:     r.color??'#c9a84c',
    desc:      r.desc??'',
    isBuiltin: Boolean(r.is_builtin),
    sort_order: r.sort_order??999,
    layers:    JSON.parse(r.layers as string ?? '[]'),
  };
}

export default standards;
