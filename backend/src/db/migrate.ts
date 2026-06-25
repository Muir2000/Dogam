import db from "./connection.js";
import { genPublicId } from "../lib/publicId.js";

export function migrate() {
  db.exec(`
    -- ── 사용자 ──────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      provider    TEXT    NOT NULL,
      provider_id TEXT    NOT NULL,
      email       TEXT    DEFAULT '',
      nickname    TEXT    NOT NULL DEFAULT '',
      avatar_url  TEXT    DEFAULT '',
      created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(provider, provider_id)
    );

    -- ── OAuth state (CSRF 방지) ───────────────────────
    CREATE TABLE IF NOT EXISTS oauth_states (
      state      TEXT PRIMARY KEY,
      provider   TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    -- ── Refresh 토큰 ─────────────────────────────────
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT    NOT NULL UNIQUE,
      expires_at TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);

    -- ── IP ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS ips (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT    NOT NULL,
      color      TEXT    NOT NULL DEFAULT '#4a9eff',
      rarities   TEXT    NOT NULL DEFAULT '[]',
      memo       TEXT    DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_ips_user ON ips(user_id);

    -- ── 시리즈 ───────────────────────────────────────
    CREATE TABLE IF NOT EXISTS series (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ip_id          INTEGER NOT NULL REFERENCES ips(id) ON DELETE CASCADE,
      name           TEXT    NOT NULL,
      cover          TEXT    DEFAULT '',
      rarities       TEXT    NOT NULL DEFAULT '[]',
      total_count    INTEGER DEFAULT 0,
      price          REAL    DEFAULT 0,
      release_date   TEXT    DEFAULT '',
      number_pattern TEXT    DEFAULT '{}',
      memo           TEXT    DEFAULT '',
      sort_order     INTEGER DEFAULT 0,
      created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_series_user ON series(user_id);
    CREATE INDEX IF NOT EXISTS idx_series_ip   ON series(ip_id);

    -- ── 아이템 ───────────────────────────────────────
    CREATE TABLE IF NOT EXISTS items (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ip_id         INTEGER NOT NULL REFERENCES ips(id) ON DELETE CASCADE,
      series_id     INTEGER REFERENCES series(id) ON DELETE SET NULL,
      name          TEXT    NOT NULL DEFAULT '',
      rarity        TEXT    DEFAULT '',
      number        INTEGER DEFAULT 0,
      type          TEXT    DEFAULT '카드',
      character     TEXT    DEFAULT '',
      version       TEXT    DEFAULT '',
      manufacturer  TEXT    DEFAULT '',
      goods_type    TEXT    DEFAULT '',
      source        TEXT    DEFAULT '',
      memo          TEXT    DEFAULT '',
      owned         INTEGER NOT NULL DEFAULT 0,
      quantity      INTEGER DEFAULT 0,
      acquired_date TEXT    DEFAULT '',
      condition     TEXT    DEFAULT '',
      price         REAL    DEFAULT 0,
      image_url     TEXT    DEFAULT '',
      tags          TEXT    NOT NULL DEFAULT '[]',
      sort_order    INTEGER DEFAULT 0,
      created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_items_user   ON items(user_id);
    CREATE INDEX IF NOT EXISTS idx_items_ip     ON items(ip_id);
    CREATE INDEX IF NOT EXISTS idx_items_series ON items(series_id);
    CREATE INDEX IF NOT EXISTS idx_items_owned  ON items(user_id, owned);

    -- ── 앨범 ─────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS albums (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT    NOT NULL,
      cover      TEXT    DEFAULT '',
      note       TEXT    DEFAULT '',
      color      TEXT    DEFAULT '#facc15',
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_albums_user ON albums(user_id);

    -- ── 앨범 참조 ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS album_refs (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      album_id   INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
      item_id    INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      UNIQUE(album_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_album_refs_album ON album_refs(album_id);
    CREATE INDEX IF NOT EXISTS idx_album_refs_item  ON album_refs(item_id);

    -- ── 슬리브 ───────────────────────────────────────
    CREATE TABLE IF NOT EXISTS sleeves (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name              TEXT    NOT NULL DEFAULT '',
      brand             TEXT    DEFAULT '',
      width             REAL    DEFAULT 0,
      height            REAL    DEFAULT 0,
      outer_width       REAL,
      outer_height      REAL,
      material          TEXT    DEFAULT '',
      item_type         TEXT    DEFAULT 'sleeve',
      thickness_pt      REAL,
      thickness_mm      REAL,
      uv_protection     INTEGER,
      pocket_count      INTEGER,
      pocket_layout     TEXT    DEFAULT '',
      loading_style     TEXT    DEFAULT '',
      binder_style      TEXT    DEFAULT '',
      sheet_sidedness   TEXT    DEFAULT '',
      page_backing      TEXT    DEFAULT '',
      page_count        INTEGER,
      pockets_per_page  INTEGER,
      ring_count        INTEGER,
      ring_layout_note  TEXT    DEFAULT '',
      transparency      TEXT    DEFAULT '',
      inner_color_hex   TEXT    DEFAULT '',
      inner_color_label TEXT    DEFAULT '',
      outer_color_hex   TEXT    DEFAULT '',
      outer_color_label TEXT    DEFAULT '',
      back_design_type  TEXT    DEFAULT '',
      matte_finish      TEXT    DEFAULT '',
      image_urls        TEXT    NOT NULL DEFAULT '[]',
      thumbnail_index   INTEGER DEFAULT 0,
      purchase_sources  TEXT    NOT NULL DEFAULT '[]',
      note              TEXT    DEFAULT '',
      sort_order        INTEGER DEFAULT 0,
      created_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_sleeves_user ON sleeves(user_id);

    -- ── 슬리브 키트 ──────────────────────────────────
    CREATE TABLE IF NOT EXISTS sleeve_kits (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name            TEXT    NOT NULL DEFAULT '',
      card_std_key    TEXT    DEFAULT '',
      lines           TEXT    NOT NULL DEFAULT '[]',
      image_urls      TEXT    NOT NULL DEFAULT '[]',
      thumbnail_index INTEGER DEFAULT 0,
      note            TEXT    DEFAULT '',
      sort_order      INTEGER DEFAULT 0,
      created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_sleeve_kits_user ON sleeve_kits(user_id);

    -- ── 카드 규격 ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS card_standards (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      std_key    TEXT    NOT NULL,
      label      TEXT    NOT NULL,
      emoji      TEXT    DEFAULT '🃏',
      w          REAL    NOT NULL DEFAULT 0,
      h          REAL    NOT NULL DEFAULT 0,
      color      TEXT    DEFAULT '#c9a84c',
      desc       TEXT    DEFAULT '',
      is_builtin INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 999,
      layers     TEXT    NOT NULL DEFAULT '[]',
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_card_std_key ON card_standards(std_key);

    -- ── 슬리브 브랜드 (사용자별) ──────────────────────
    CREATE TABLE IF NOT EXISTS sleeve_brands (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name    TEXT    NOT NULL,
      UNIQUE(user_id, name)
    );
    CREATE INDEX IF NOT EXISTS idx_sleeve_brands_user ON sleeve_brands(user_id);

    -- ── 슬리브 소재 (사용자별) ────────────────────────
    CREATE TABLE IF NOT EXISTS sleeve_materials (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name    TEXT    NOT NULL,
      UNIQUE(user_id, name)
    );
    CREATE INDEX IF NOT EXISTS idx_sleeve_materials_user ON sleeve_materials(user_id);

    -- ── 사용자 설정 (k/v) ─────────────────────────────
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      key        TEXT    NOT NULL,
      value      TEXT    DEFAULT '',
      updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      PRIMARY KEY(user_id, key)
    );

    -- ── 앱 전역 설정 (k/v) — 가입 정책 등 ──────────────
    CREATE TABLE IF NOT EXISTS app_settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    -- ── 감사 로그 (관리자 행위 추적) ───────────────────
    CREATE TABLE IF NOT EXISTS audit_log (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action         TEXT    NOT NULL,
      target_user_id INTEGER,
      detail         TEXT    DEFAULT '',
      ip             TEXT    DEFAULT '',
      created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);

    -- ── 세트 (시리즈 템플릿 / 공유 데이터) ──────────────
    -- user_id NULL = 내장(공유) 세트. set_key 에 전역 UNIQUE 인덱스를 두지 않는다
    -- (전역 유일이면 같은 공유 세트를 여러 사용자가 가질 수 없어 공유가 깨짐 — 동일성은 정수 id 로 판단).
    CREATE TABLE IF NOT EXISTS sets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- NULL = 내장(공유)
      set_key     TEXT    NOT NULL,
      ip_name     TEXT    NOT NULL DEFAULT '',
      name        TEXT    NOT NULL DEFAULT '',
      code        TEXT    DEFAULT '',
      description TEXT    DEFAULT '',
      category    TEXT    DEFAULT '카드',
      cover       TEXT    DEFAULT '',
      rarities    TEXT    NOT NULL DEFAULT '[]',   -- JSON RarityDef[]
      is_builtin  INTEGER NOT NULL DEFAULT 0,
      version     INTEGER NOT NULL DEFAULT 1,
      author      TEXT    DEFAULT '',
      source_url  TEXT    DEFAULT '',
      sort_order  INTEGER DEFAULT 999,
      extra       TEXT    NOT NULL DEFAULT '{}',   -- numberPattern/banner/bannerPosition/tags 등
      created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_sets_user ON sets(user_id);

    -- ── 세트 엔트리 (한 세트의 카드/아이템 표준 사양) ──────
    -- user_id 없음 — 부모 sets.user_id 로만 스코프(쓰기 시 부모 소유권 검증).
    CREATE TABLE IF NOT EXISTS set_entries (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      set_id     INTEGER NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
      name       TEXT    NOT NULL DEFAULT '',
      character  TEXT    DEFAULT '',
      rarity     TEXT    DEFAULT '',
      type       TEXT    DEFAULT '카드',
      code       TEXT    DEFAULT '',
      sequence   INTEGER,
      image      TEXT    DEFAULT '',
      price      TEXT    DEFAULT '',
      notes      TEXT    DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      extra      TEXT    NOT NULL DEFAULT '{}'
    );
    CREATE INDEX IF NOT EXISTS idx_set_entries_set ON set_entries(set_id);

    -- ── 업로드 소유권 (이미지 삭제 인가용 — IDOR 방어) ───
    CREATE TABLE IF NOT EXISTS uploads (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      url        TEXT    NOT NULL UNIQUE,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_uploads_user ON uploads(user_id);

    -- ── 앨범 공유 (링크 1개/앨범, 단계별 권한) ───────────
    CREATE TABLE IF NOT EXISTS album_shares (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      album_id      INTEGER NOT NULL UNIQUE REFERENCES albums(id) ON DELETE CASCADE,
      owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token         TEXT    NOT NULL UNIQUE,               -- 링크 능력치(비밀)
      permission    TEXT    NOT NULL DEFAULT 'viewer',     -- 'viewer' | 'commenter' | 'editor'
      created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_album_shares_token ON album_shares(token);

    -- ── 앨범 댓글 (공유 댓글/편집 권한용, 로그인 작성) ────
    CREATE TABLE IF NOT EXISTS album_comments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      album_id   INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body       TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_album_comments_album ON album_comments(album_id);

    -- ── 알림 / 활동 로그 (공유 앨범 댓글 등) ─────────────
    CREATE TABLE IF NOT EXISTS notifications (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- 받는 사람(소유자)
      type          TEXT    NOT NULL DEFAULT 'comment',
      album_id      INTEGER,
      item_id       INTEGER,
      actor_user_id INTEGER,
      excerpt       TEXT    NOT NULL DEFAULT '',
      is_read       INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
  `);

  // 기존 DB 호환 — ALTER TABLE은 IF NOT EXISTS 미지원이므로 멱등 헬퍼로 처리
  addColumnIfMissing("users", "password_hash", "TEXT DEFAULT NULL");
  addColumnIfMissing("users", "role",   "TEXT NOT NULL DEFAULT 'user'");   // 'master' | 'user'
  addColumnIfMissing("users", "status", "TEXT NOT NULL DEFAULT 'active'"); // 'active' | 'suspended'

  // 공유·권한 기반 — 비추측 공개 식별자(순차 id 비노출). 기존 사용자 백필 + 유니크 인덱스.
  addColumnIfMissing("users", "public_id", "TEXT");
  {
    const need = db.prepare("SELECT id FROM users WHERE public_id IS NULL OR public_id=''").all() as { id: number }[];
    if (need.length) {
      const existing = new Set(
        (db.prepare("SELECT public_id FROM users WHERE public_id IS NOT NULL AND public_id<>''").all() as { public_id: string }[]).map(r => r.public_id)
      );
      const upd = db.prepare("UPDATE users SET public_id=? WHERE id=?");
      const tx = db.transaction(() => {
        for (const u of need) {
          let code: string;
          do { code = genPublicId(); } while (existing.has(code));
          existing.add(code);
          upd.run(code, u.id);
        }
      });
      tx();
      console.log(`[DB] users.public_id 백필: ${need.length}명`);
    }
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_public_id ON users(public_id)").run();
  }

  // 클라이언트 전용 필드(thumbnail/banner/bannerPosition/numberPattern/sequence/description 등)를
  // 손실 없이 보존하기 위한 JSON 컬럼. 타입 컬럼에 없는 키를 통째로 저장한다.
  for (const t of ["ips", "series", "items", "albums"])
    addColumnIfMissing(t, "extra", "TEXT NOT NULL DEFAULT '{}'");

  // 아이템별 댓글 지원 — null=앨범 단위 스레드, 값=해당 아이템 댓글
  addColumnIfMissing("album_comments", "item_id", "INTEGER");

  // 공유 링크 만료·조회수
  addColumnIfMissing("album_shares", "expires_at", "TEXT");
  addColumnIfMissing("album_shares", "view_count", "INTEGER NOT NULL DEFAULT 0");

  // 가입 정책 기본값 (최초 1회만 설정) — 'open' | 'closed'
  db.prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('registration_mode', 'open')").run();

  // 업그레이드 보정: 마스터가 없는데 기존 사용자가 있으면 가장 먼저 가입한 사용자를 마스터로 승격.
  // (역할 컬럼 도입 이전에 만들어진 DB 대비 — 멱등: 마스터가 있으면 아무것도 안 함)
  const hasMaster = db.prepare("SELECT 1 FROM users WHERE role='master' LIMIT 1").get();
  if (!hasMaster) {
    const first = db.prepare("SELECT id FROM users ORDER BY id LIMIT 1").get() as { id: number } | undefined;
    if (first) {
      db.prepare("UPDATE users SET role='master' WHERE id=?").run(first.id);
      console.log(`[DB] 마스터 없음 → user #${first.id} 를 마스터로 승격`);
    }
  }

  console.log("[DB] Migration complete");
}

/** 컬럼이 없을 때만 ALTER TABLE ADD COLUMN (멱등). */
function addColumnIfMissing(table: string, column: string, ddl: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((c) => c.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}
