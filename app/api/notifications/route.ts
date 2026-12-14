import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

// GET /api/notifications -> les 30 dernières notifications du membre
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const db = getDb();
  const rows = db.prepare(
    `SELECT id, icon, title, body, link, read, created_at FROM notifications
     WHERE user_id = ? ORDER BY id DESC LIMIT 30`
  ).all(user.id) as { id: number; icon: string; title: string; body: string; link: string | null; read: number; created_at: string }[];
  return NextResponse.json({
    notifications: rows.map((n) => ({
      id: n.id, icon: n.icon, title: n.title, body: n.body, link: n.link,
      read: n.read === 1, createdAt: n.created_at,
    })),
  });
}

// PATCH /api/notifications { ids?: number[], all?: boolean } -> marque lu
export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const db = getDb();
  if (body.all === true) {
    db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0").run(user.id);
  } else if (Array.isArray(body.ids)) {
    const ids = body.ids.filter((x): x is number => typeof x === "number" && Number.isInteger(x)).slice(0, 50);
    const stmt = db.prepare("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?");
    for (const id of ids) stmt.run(id, user.id);
  } else {
    return NextResponse.json({ error: "ids ou all requis" }, { status: 422 });
  }
  return NextResponse.json({ ok: true });
}
