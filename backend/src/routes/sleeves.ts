import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { deleteImage } from "../lib/image.js";

type Env = { Variables: { userId: number } };
const sleeves = new Hono<Env>();
sleeves.use("*", requireAuth);

sleeves.get("/", (c) => {
  const userId = c.get("userId");
  return c.json(db.prepare("SELECT * FROM sleeves WHERE user_id=? ORDER BY sort_order, id").all(userId).map(toSleeve));
});

sleeves.post("/", async (c) => {
  const userId = c.get("userId");
  const b = await c.req.json<Record<string, unknown>>();
  const info = db.prepare(`
    INSERT INTO sleeves (user_id, name, brand, width, height, outer_width, outer_height,
      material, item_type, thickness_pt, thickness_mm, uv_protection, pocket_count,
      pocket_layout, loading_style, binder_style, sheet_sidedness, page_backing,
      page_count, pockets_per_page, ring_count, ring_layout_note, transparency,
      inner_color_hex, inner_color_label, outer_color_hex, outer_color_label,
      back_design_type, matte_finish, image_urls, thumbnail_index, purchase_sources, note)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    userId, b.name??'', b.brand??'',
    Number(b.width)||0, Number(b.height)||0,
    b.outerWidth ?? null, b.outerHeight ?? null,
    b.material??'', b.itemType??'sleeve',
    b.thicknessPt??null, b.thicknessMm??null,
    b.uvProtection != null ? (b.uvProtection ? 1 : 0) : null,
    b.pocketCount??null, b.pocketLayout??'', b.loadingStyle??'',
    b.binderStyle??'', b.sheetSidedness??'', b.pageBacking??'',
    b.pageCount??null, b.pocketsPerPage??null,
    b.ringCount??null, b.ringLayoutNote??'',
    b.transparency??'', b.innerColorHex??'', b.innerColorLabel??'',
    b.outerColorHex??'', b.outerColorLabel??'',
    b.backDesignType??'', b.matteFinish??'',
    JSON.stringify(b.imageUrls??[]), Number(b.thumbnailIndex)||0,
    JSON.stringify(b.purchaseSources??[]), b.note??''
  );
  return c.json(toSleeve(db.prepare("SELECT * FROM sleeves WHERE id=?").get(info.lastInsertRowid)), 201);
});

sleeves.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  if (!db.prepare("SELECT id FROM sleeves WHERE id=? AND user_id=?").get(id, userId))
    return c.json({ error: "Not found" }, 404);
  const b = await c.req.json<Record<string, unknown>>();
  db.prepare(`
    UPDATE sleeves SET name=?,brand=?,width=?,height=?,outer_width=?,outer_height=?,
      material=?,item_type=?,thickness_pt=?,thickness_mm=?,uv_protection=?,pocket_count=?,
      pocket_layout=?,loading_style=?,binder_style=?,sheet_sidedness=?,page_backing=?,
      page_count=?,pockets_per_page=?,ring_count=?,ring_layout_note=?,transparency=?,
      inner_color_hex=?,inner_color_label=?,outer_color_hex=?,outer_color_label=?,
      back_design_type=?,matte_finish=?,image_urls=?,thumbnail_index=?,purchase_sources=?,note=?,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND user_id=?
  `).run(
    b.name??'', b.brand??'',
    Number(b.width)||0, Number(b.height)||0,
    b.outerWidth??null, b.outerHeight??null,
    b.material??'', b.itemType??'sleeve',
    b.thicknessPt??null, b.thicknessMm??null,
    b.uvProtection!=null?(b.uvProtection?1:0):null,
    b.pocketCount??null, b.pocketLayout??'', b.loadingStyle??'',
    b.binderStyle??'', b.sheetSidedness??'', b.pageBacking??'',
    b.pageCount??null, b.pocketsPerPage??null,
    b.ringCount??null, b.ringLayoutNote??'',
    b.transparency??'', b.innerColorHex??'', b.innerColorLabel??'',
    b.outerColorHex??'', b.outerColorLabel??'',
    b.backDesignType??'', b.matteFinish??'',
    JSON.stringify(b.imageUrls??[]), Number(b.thumbnailIndex)||0,
    JSON.stringify(b.purchaseSources??[]), b.note??'',
    id, userId
  );
  return c.json(toSleeve(db.prepare("SELECT * FROM sleeves WHERE id=?").get(id)));
});

sleeves.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));
  const row = db.prepare("SELECT image_urls FROM sleeves WHERE id=? AND user_id=?").get(id, userId) as { image_urls?: string } | undefined;
  if (db.prepare("DELETE FROM sleeves WHERE id=? AND user_id=?").run(id, userId).changes === 0)
    return c.json({ error: "Not found" }, 404);
  for (const url of JSON.parse(row?.image_urls ?? "[]") as string[]) deleteImage(url); // 고아 파일 정리
  return c.json({ ok: true });
});

function toSleeve(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id: `sl-${r.id}`, _dbId: r.id,
    name: r.name??'', brand: r.brand??'',
    width: r.width, height: r.height,
    outerWidth: r.outer_width??null, outerHeight: r.outer_height??null,
    material: r.material??'', itemType: r.item_type??'sleeve',
    thicknessPt: r.thickness_pt??null, thicknessMm: r.thickness_mm??null,
    uvProtection: r.uv_protection!=null ? Boolean(r.uv_protection) : null,
    pocketCount: r.pocket_count??null, pocketLayout: r.pocket_layout??'',
    loadingStyle: r.loading_style??'', binderStyle: r.binder_style??'',
    sheetSidedness: r.sheet_sidedness??'', pageBacking: r.page_backing??'',
    pageCount: r.page_count??null, pocketsPerPage: r.pockets_per_page??null,
    ringCount: r.ring_count??null, ringLayoutNote: r.ring_layout_note??'',
    transparency: r.transparency??'',
    innerColorHex: r.inner_color_hex??'', innerColorLabel: r.inner_color_label??'',
    outerColorHex: r.outer_color_hex??'', outerColorLabel: r.outer_color_label??'',
    backDesignType: r.back_design_type??'', matteFinish: r.matte_finish??'',
    imageUrls: JSON.parse(r.image_urls as string ?? '[]'),
    thumbnailIndex: r.thumbnail_index??0,
    purchaseSources: JSON.parse(r.purchase_sources as string ?? '[]'),
    image: (JSON.parse(r.image_urls as string ?? '[]') as string[])[Number(r.thumbnail_index??0)] ?? '',
    note: r.note??'',
  };
}

export { toSleeve };
export default sleeves;
