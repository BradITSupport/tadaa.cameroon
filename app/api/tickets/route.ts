import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { catalogItem } from "@/lib/catalog";
import type { EventItem } from "@/lib/data";
import { rateLimit } from "@/lib/ratelimit";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const rows = getDb().prepare(
    "SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
  ).all(user.id) as { id: string; event_id: string; title: string; day: string | null; month: string | null; time: string | null; where_: string | null; price: string | null; status: string; created_at: string }[];
  return NextResponse.json({
    tickets: rows.map((t) => ({
      id: t.id, eventId: t.event_id, title: t.title, day: t.day, month: t.month,
      time: t.time, where: t.where_, price: t.price, status: t.status ?? "valide", createdAt: t.created_at,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour acheter un billet." }, { status: 401 });
  // 10 billets / heure par utilisateur, anti spam
  if (!rateLimit(`tk:${user.id}`, 10, 60 * 60_000)) {
    return NextResponse.json({ error: "Trop de billets demandés. Réessayez plus tard." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const eventId = typeof body.eventId === "string" ? body.eventId.slice(0, 40) : "";
  // Les données du billet viennent du catalogue serveur, jamais du client
  const ev = catalogItem<EventItem>("event", eventId);
  if (!ev) {
    return NextResponse.json({ error: "Événement introuvable." }, { status: 422 });
  }

  const id = `TK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  getDb().prepare(
    `INSERT INTO tickets (id, user_id, event_id, title, day, month, time, where_, price, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, user.id, ev.id, ev.title, ev.day, ev.month, ev.time, ev.where, ev.price ?? null, new Date().toISOString());
  return NextResponse.json({ id }, { status: 201 });
}
