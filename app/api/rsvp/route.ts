import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const rows = getDb().prepare("SELECT event_id FROM rsvps WHERE user_id = ?").all(user.id) as { event_id: string }[];
  return NextResponse.json({ events: rows.map((r) => r.event_id) });
}

// POST { eventId, going } : inscription ou désinscription
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour participer." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const eventId = typeof body.eventId === "string" ? body.eventId.slice(0, 40) : "";
  const going = body.going === true;
  if (!eventId) return NextResponse.json({ error: "Événement manquant." }, { status: 422 });

  const db = getDb();
  if (going) {
    db.prepare("INSERT OR IGNORE INTO rsvps (user_id, event_id, created_at) VALUES (?, ?, ?)")
      .run(user.id, eventId, new Date().toISOString());
  } else {
    db.prepare("DELETE FROM rsvps WHERE user_id = ? AND event_id = ?").run(user.id, eventId);
  }
  return NextResponse.json({ ok: true, eventId, going });
}
