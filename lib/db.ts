import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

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
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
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
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_missions_user ON missions(user_id);
    CREATE INDEX IF NOT EXISTS idx_avis_pro ON avis(pro_id);
  `);
  return db;
}

export type User = { id: string; name: string; email: string; created_at: string };
export type MissionRow = {
  id: string; code: string; user_id: string | null; type: string | null;
  description: string; creneau: string | null; pro_id: string | null;
  date: string | null; pay_method: string | null; estimation: number | null;
  created_at: string;
};
export type AvisRow = { id: number; user_id: string | null; pro_id: string; rating: number; comment: string; created_at: string };
