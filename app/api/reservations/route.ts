import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { rateLimit } from "@/lib/ratelimit";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const rows = getDb().prepare(
    "SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
  ).all(user.id) as { id: string; resto: string; date: string; slot: string; guests: number; status: string; created_at: string }[];
  return NextResponse.json({
    reservations: rows.map((r) => ({ id: r.id, resto: r.resto, date: r.date, slot: r.slot, guests: r.guests, status: r.status ?? "confirmee", createdAt: r.created_at })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour réserver." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const resto = str(body.resto);
  const date = str(body.date, 40);
  const slot = str(body.slot, 40);
  const guests = typeof body.guests === "number" && Number.isInteger(body.guests) ? body.guests : 0;
  // Le restaurant doit exister dans le catalogue (le client envoie le nom)
  if (!getCatalog().restaurants.some((r) => r.name === resto) || !date || !slot || guests < 1 || guests > 20) {
    return NextResponse.json({ error: "Réservation incomplète." }, { status: 422 });
  }
  // 20 réservations / heure par utilisateur
  if (!rateLimit(`rs:${user.id}`, 20, 60 * 60_000)) {
    return NextResponse.json({ error: "Trop de réservations. Réessayez plus tard." }, { status: 429 });
  }

  // L'id peut venir du client (localStorage) pour éviter les doublons à la synchro.
  // Attention : l'id est global — s'il appartient à un autre compte, on en régénère un.
  const clientId = str(body.id, 60);
  const db = getDb();
  let id = /^RS-[A-Z0-9-]+$/i.test(clientId)
    ? clientId
    : `RS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const existing = db.prepare("SELECT user_id FROM reservations WHERE id = ?").get(id) as { user_id: string } | undefined;
  if (existing && existing.user_id !== user.id) {
    id = `RS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  } else if (existing) {
    return NextResponse.json({ id, duplicate: true }, { status: 200 });
  }

  try {
    db.prepare(
      "INSERT INTO reservations (id, user_id, resto, date, slot, guests, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(id, user.id, resto, date, slot, guests, new Date().toISOString());
  } catch {
    return NextResponse.json({ id, duplicate: true }, { status: 200 });
  }
  return NextResponse.json({ id }, { status: 201 });
}
