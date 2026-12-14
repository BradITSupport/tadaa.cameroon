import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { getDb, type User } from "./db";

const SESSION_COOKIE = "tadaa_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Purge des sessions expirées, au plus une fois par heure (évite la croissance infinie de la table)
let lastSessionCleanup = 0;
function cleanupSessions() {
  const now = Date.now();
  if (now - lastSessionCleanup < 3600_000) return;
  lastSessionCleanup = now;
  try {
    getDb().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date(now).toISOString());
  } catch { /* table pas encore créée */ }
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  getDb().prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run(hashToken(token), userId, expires, new Date().toISOString());
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  return token;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb().prepare("DELETE FROM sessions WHERE token = ?").run(hashToken(token));
  }
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  cleanupSessions();
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getDb().prepare(
    `SELECT u.id, u.name, u.email, u.role, u.pro_id, u.created_at FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ?`
  ).get(hashToken(token), new Date().toISOString()) as User | undefined;
  return row ?? null;
}

export function findUserByEmail(email: string): (User & { password_hash: string }) | undefined {
  return getDb().prepare("SELECT id, name, email, role, pro_id, password_hash, created_at FROM users WHERE email = ?")
    .get(email.toLowerCase().trim()) as (User & { password_hash: string }) | undefined;
}

export function createUser(name: string, email: string, password: string, role = "user", proId: string | null = null): User {
  const id = `u-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
  const now = new Date().toISOString();
  getDb().prepare("INSERT INTO users (id, name, email, password_hash, role, pro_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, name.trim(), email.toLowerCase().trim(), hashPassword(password), role, proId, now);
  return { id, name: name.trim(), email: email.toLowerCase().trim(), role, pro_id: proId, created_at: now };
}
