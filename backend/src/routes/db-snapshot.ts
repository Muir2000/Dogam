import { Hono } from "hono";
import db from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { parseExtra } from "../lib/extra.js";

type Env = { Variables: { userId: number } };
const snapshot = new Hono<Env>();
snapshot.use("*", requireAuth);

/** GET /api/db — 프론트엔드 INITIAL_DB 구조로 전체 데이터 반환 */
snapshot.get("/", (c) => {
  const userId = c.get("userId");

  // IPs
  const ips = db.prepare("SELECT * FROM ips WHERE user_id=? ORDER BY sort_order,id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return {
        ...parseExtra(row),
        id: `ip-${row.id}`, name: row.name, color: row.color,
        rarities: JSON.parse(row.rarities as string ?? "[]"), memo: row.memo ?? "",
      };
    });

  // Series
  const series = db.prepare("SELECT * FROM series WHERE user_id=? ORDER BY sort_order,id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return {
        ...parseExtra(row),
        id: `sr-${row.id}`, ipId: `ip-${row.ip_id}`,
        name: row.name, cover: row.cover ?? "",
        rarities: JSON.parse(row.rarities as string ?? "[]"),
        totalCount: row.total_count ?? 0, price: row.price ?? 0,
        releaseDate: row.release_date ?? "", memo: row.memo ?? "",
      };
    });

  // Items
  const items = db.prepare("SELECT * FROM items WHERE user_id=? ORDER BY sort_order,number,id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return {
        ...parseExtra(row),
        id: `it-${row.id}`, ipId: `ip-${row.ip_id}`,
        seriesId: row.series_id ? `sr-${row.series_id}` : null,
        name: row.name ?? "", rarity: row.rarity ?? "",
        number: row.number ?? 0, type: row.type ?? "카드",
        character: row.character ?? "", version: row.version ?? "",
        manufacturer: row.manufacturer ?? "", goodsType: row.goods_type ?? "",
        source: row.source ?? "", memo: row.memo ?? "",
        owned: Boolean(row.owned), quantity: row.quantity ?? 0,
        acquiredDate: row.acquired_date ?? "", condition: row.condition ?? "",
        price: row.price ?? 0, image: row.image_url ?? "",
        tags: JSON.parse(row.tags as string ?? "[]"),
      };
    });

  // Albums
  const albums = db.prepare("SELECT * FROM albums WHERE user_id=? ORDER BY id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return { ...parseExtra(row), id: `al-${row.id}`, name: row.name, cover: row.cover ?? "", note: row.note ?? "", color: row.color ?? "#facc15" };
    });

  // AlbumRefs
  const albumRefs = db.prepare("SELECT * FROM album_refs WHERE user_id=? ORDER BY id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return { id: `ar-${row.id}`, albumId: `al-${row.album_id}`, itemId: `it-${row.item_id}` };
    });

  // Sleeves
  const sleeves = db.prepare("SELECT * FROM sleeves WHERE user_id=? ORDER BY sort_order,id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      const imageUrls = JSON.parse(row.image_urls as string ?? "[]") as string[];
      return {
        id: `sl-${row.id}`, name: row.name ?? "", brand: row.brand ?? "",
        width: row.width, height: row.height,
        outerWidth: row.outer_width ?? null, outerHeight: row.outer_height ?? null,
        material: row.material ?? "", itemType: row.item_type ?? "sleeve",
        thicknessPt: row.thickness_pt ?? null, thicknessMm: row.thickness_mm ?? null,
        uvProtection: row.uv_protection != null ? Boolean(row.uv_protection) : null,
        pocketCount: row.pocket_count ?? null, pocketLayout: row.pocket_layout ?? "",
        loadingStyle: row.loading_style ?? "", binderStyle: row.binder_style ?? "",
        sheetSidedness: row.sheet_sidedness ?? "", pageBacking: row.page_backing ?? "",
        pageCount: row.page_count ?? null, pocketsPerPage: row.pockets_per_page ?? null,
        ringCount: row.ring_count ?? null, ringLayoutNote: row.ring_layout_note ?? "",
        transparency: row.transparency ?? "",
        innerColorHex: row.inner_color_hex ?? "", innerColorLabel: row.inner_color_label ?? "",
        outerColorHex: row.outer_color_hex ?? "", outerColorLabel: row.outer_color_label ?? "",
        backDesignType: row.back_design_type ?? "", matteFinish: row.matte_finish ?? "",
        imageUrls, thumbnailIndex: row.thumbnail_index ?? 0,
        image: imageUrls[Number(row.thumbnail_index ?? 0)] ?? "",
        purchaseSources: JSON.parse(row.purchase_sources as string ?? "[]"),
        note: row.note ?? "",
      };
    });

  // SleeveKits
  const sleeveKits = db.prepare("SELECT * FROM sleeve_kits WHERE user_id=? ORDER BY sort_order,id").all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return {
        id: `kit-${row.id}`, name: row.name ?? "",
        cardStdKey: row.card_std_key ?? "",
        lines: JSON.parse(row.lines as string ?? "[]"),
        imageUrls: JSON.parse(row.image_urls as string ?? "[]"),
        thumbnailIndex: row.thumbnail_index ?? 0,
        note: row.note ?? "",
      };
    });

  // CardStandards (내장 + 사용자)
  const cardStandards = db.prepare(`
    SELECT * FROM card_standards WHERE user_id IS NULL OR user_id=? ORDER BY sort_order,id
  `).all(userId)
    .map((r: unknown) => {
      const row = r as Record<string, unknown>;
      return {
        id: `cs-${row.id}`, key: row.std_key, label: row.label,
        emoji: row.emoji ?? "🃏", w: row.w, h: row.h,
        color: row.color ?? "#c9a84c", desc: row.desc ?? "",
        isBuiltin: Boolean(row.is_builtin), sort_order: row.sort_order ?? 999,
        layers: JSON.parse(row.layers as string ?? "[]"),
      };
    });

  // Sets (내장 + 사용자) — 각 세트에 entries 중첩
  const setRows = db.prepare(
    "SELECT * FROM sets WHERE user_id IS NULL OR user_id=? ORDER BY sort_order, id"
  ).all(userId) as Record<string, unknown>[];
  const setIds = setRows.map((r) => Number(r.id));
  const entriesBySet = new Map<number, Record<string, unknown>[]>();
  if (setIds.length > 0) {
    const ph = setIds.map(() => "?").join(",");
    const entRows = db.prepare(
      `SELECT * FROM set_entries WHERE set_id IN (${ph}) ORDER BY sort_order, id`
    ).all(...setIds) as Record<string, unknown>[];
    for (const e of entRows) {
      const sid = Number(e.set_id);
      if (!entriesBySet.has(sid)) entriesBySet.set(sid, []);
      entriesBySet.get(sid)!.push(e);
    }
  }
  const sets = setRows.map((row) => ({
    ...parseExtra(row),
    id:          `set-${row.id}`,
    _dbId:       row.id,
    setKey:      row.set_key,
    ipName:      row.ip_name ?? "",
    name:        row.name ?? "",
    code:        row.code ?? "",
    description: row.description ?? "",
    category:    row.category ?? "카드",
    cover:       row.cover ?? "",
    rarities:    JSON.parse((row.rarities as string) ?? "[]"),
    isBuiltin:   Boolean(row.is_builtin),
    version:     row.version ?? 1,
    author:      row.author ?? "",
    sourceUrl:   row.source_url ?? "",
    sortOrder:   row.sort_order ?? 999,
    entries: (entriesBySet.get(Number(row.id)) ?? []).map((e) => ({
      ...parseExtra(e),
      id:        `se-${e.id}`,
      _dbId:     e.id,
      name:      e.name ?? "",
      character: e.character ?? "",
      rarity:    e.rarity ?? "",
      type:      e.type ?? "카드",
      code:      e.code ?? "",
      sequence:  e.sequence ?? null,
      image:     e.image ?? "",
      price:     e.price ?? "",
      notes:     e.notes ?? "",
      sortOrder: e.sort_order ?? 0,
    })),
    entryCount: (entriesBySet.get(Number(row.id)) ?? []).length,
  }));

  // SleeveBrands (사용자별)
  const sleeveBrands = (db.prepare("SELECT name FROM sleeve_brands WHERE user_id=? ORDER BY id").all(userId) as { name: string }[])
    .map(r => r.name);

  // SleeveMaterials (사용자별, 없으면 기본값)
  const materialRows = (db.prepare("SELECT name FROM sleeve_materials WHERE user_id=? ORDER BY id").all(userId) as { name: string }[])
    .map(r => r.name);
  const sleeveMaterials = materialRows.length > 0
    ? materialRows
    : ["PP","CPP","OPP","PET","PVC","아크릴","가죽","종이","패브릭","기타"];

  return c.json({
    ips, series, items,
    albums, albumRefs,
    sleeves, sleeveKits,
    cardStandards,
    sets,
    sleeveBrands, sleeveMaterials,
  });
});

export default snapshot;
