import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const rows = getDb().prepare(
    "SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
  ).all(user.id) as { id: string; event_id: string; title: string; day: string | null; month: string | null; time: string | null; where_: string | null; price: string | null; created_at: string }[];
  return NextResponse.json({
    tickets: rows.map((t) => ({
      id: t.id, eventId: t.event_id, title: t.title, day: t.day, month: t.month,
      time: t.time, where: t.where_, price: t.price, createdAt: t.created_at,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour acheter un billet." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const ev = (body.event && typeof body.event === "object" ? body.event : {}) as Record<string, unknown>;
  const eventId = str(ev.id, 40);
  const title = str(ev.title);
  if (!eventId || !title) {
    return NextResponse.json({ error: "Événement manquant." }, { status: 422 });
  }

  const id = `TK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  getDb().prepare(
    `INSERT INTO tickets (id, user_id, event_id, title, day, month, time, where_, price, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, user.id, eventId, title, str(ev.day, 10), str(ev.month, 10), str(ev.time, 40), str(ev.where), str(ev.price, 40), new Date().toISOString());
  return NextResponse.json({ id }, { status: 201 });
}
