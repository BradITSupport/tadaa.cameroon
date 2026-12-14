import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/ratelimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  // 10 inscriptions / heure par IP — anti remplissage de la table subs
  if (!rateLimit(`news:${clientIp(req)}`, 10, 60 * 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 120) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 422 });
  }

  getDb().prepare(
    "INSERT INTO subs (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING"
  ).run(email, new Date().toISOString());

  return NextResponse.json({ ok: true }, { status: 201 });
}
