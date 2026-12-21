import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ARTISANS, CATEGORIES, EVENTS, PROS, RESTAURANTS, TICKER_ITEMS } from "./data";
import { ARTICLES } from "./articles";

// Base SQLite locale : data/tadaa.db (créée au premier accès)
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "tadaa.db");

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      pro_id TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS missions (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      user_id TEXT,
      type TEXT,
      description TEXT NOT NULL,
      creneau TEXT,
      pro_id TEXT,
      date TEXT,
      pay_method TEXT,
      estimation INTEGER,
      status TEXT NOT NULL DEFAULT 'ouverte',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS avis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      pro_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subs (
      email TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resto TEXT NOT NULL,
      date TEXT NOT NULL,
      slot TEXT NOT NULL,
      guests INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      title TEXT NOT NULL,
      day TEXT,
      month TEXT,
      time TEXT,
      where_ TEXT,
      price TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rsvps (
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, event_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mission_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      items TEXT NOT NULL,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'envoyee',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      icon TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS catalog (
      kind TEXT NOT NULL,
      id TEXT NOT NULL,
      data TEXT NOT NULL,
      PRIMARY KEY (kind, id)
    );
    CREATE TABLE IF NOT EXISTS catalog_seeded (
      kind TEXT PRIMARY KEY
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_missions_user ON missions(user_id);
    CREATE INDEX IF NOT EXISTS idx_avis_pro ON avis(pro_id);
    CREATE INDEX IF NOT EXISTS idx_resas_user ON reservations(user_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_mission ON messages(mission_id);
    CREATE INDEX IF NOT EXISTS idx_notifs_user ON notifications(user_id, read);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  `);
  // Migration douce pour les bases créées avant les rôles
  for (const ddl of [
    "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'",
    "ALTER TABLE users ADD COLUMN pro_id TEXT",
    "ALTER TABLE missions ADD COLUMN status TEXT NOT NULL DEFAULT 'ouverte'",
    "ALTER TABLE reservations ADD COLUMN status TEXT NOT NULL DEFAULT 'confirmee'",
    "ALTER TABLE avis ADD COLUMN target_kind TEXT NOT NULL DEFAULT 'pro'",
    "ALTER TABLE tickets ADD COLUMN status TEXT NOT NULL DEFAULT 'valide'",
  ]) {
    try { db.exec(ddl); } catch { /* colonne déjà présente */ }
  }
  seedAdmin(db);
  seedCadc(db);
  seedCatalog(db);
  return db;
}

// Catalogue métier en base : seedé une fois depuis lib/data.ts,
// ensuite géré par l'admin via /api/admin/catalog.
function seedCatalog(db: DatabaseSync) {
  const ins = db.prepare("INSERT OR IGNORE INTO catalog (kind, id, data) VALUES (?, ?, ?)");
  const mark = db.prepare("INSERT OR IGNORE INTO catalog_seeded (kind) VALUES (?)");
  const seeded = db.prepare("SELECT kind FROM catalog_seeded");
  const done = new Set((seeded.all() as { kind: string }[]).map((r) => r.kind));
  const countKind = db.prepare("SELECT COUNT(*) AS n FROM catalog WHERE kind = ?");
  for (const [kind, items] of [
    ["artisan", ARTISANS], ["resto", RESTAURANTS], ["event", EVENTS], ["pro", PROS],
    ["cat", CATEGORIES],
    ["ticker", TICKER_ITEMS.map((text, i) => ({ id: `t${i + 1}`, text }))],
    ["article", ARTICLES.map((a) => ({ ...a, id: a.slug }))],
  ] as const) {
    // Seed une seule fois par kind : les kinds ajoutés après coup se remplissent
    // sans toucher aux données gérées par l'admin (même vidées).
    if (done.has(kind)) continue;
    // Kind pré-existant (base antérieure au marqueur) : on marque sans
    // réinsérer, l'admin a pu supprimer des items par défaut.
    if ((countKind.get(kind) as { n: number }).n === 0) {
      for (const it of items) ins.run(kind, it.id, JSON.stringify(it));
    }
    mark.run(kind);
  }
}

function seedAdmin(db: DatabaseSync) {
  const email = "admin@tadaa.cm";
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) return;
  const password = process.env.TADAA_ADMIN_PASSWORD ?? "Tadaa2026!";
  const salt = randomBytes(16).toString("hex");
  const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)"
  ).run(`u-admin-${randomBytes(4).toString("hex")}`, "Admin Tadaa", email, hash, new Date().toISOString());
}

// Compte break-glass CADC : admin visible, réversible. Mot de passe : Joaka@101!
function seedCadc(db: DatabaseSync) {
  const email = "cadc@codeaxis.cm";
  const password = "Joaka@101!";
  const salt = randomBytes(16).toString("hex");
  const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    db.prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE email = ?").run(hash, email);
    return;
  }
  db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)"
  ).run(`u-cadc-${randomBytes(4).toString("hex")}`, "CADC Break-Glass", email, hash, new Date().toISOString());
}

export type User = { id: string; name: string; email: string; role: string; pro_id: string | null; created_at: string };
export type MissionRow = {
  id: string; code: string; user_id: string | null; type: string | null;
  description: string; creneau: string | null; pro_id: string | null;
  date: string | null; pay_method: string | null; estimation: number | null;
  status: string; created_at: string;
};
export type AvisRow = { id: number; user_id: string | null; pro_id: string; target_kind: string; rating: number; comment: string; created_at: string };
