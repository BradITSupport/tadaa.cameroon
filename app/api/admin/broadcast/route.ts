import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

// POST /api/admin/broadcast { title, body, link? } — notification à tous les membres
export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (admin.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const text = typeof body.body === "string" ? body.body.trim() : "";
  const link = typeof body.link === "string" && body.link.startsWith("/") ? body.link : undefined;
  if (title.length < 3 || title.length > 120) return NextResponse.json({ error: "Titre requis (3-120 car.)" }, { status: 422 });
  if (text.length < 5 || text.length > 500) return NextResponse.json({ error: "Message requis (5-500 car.)" }, { status: 422 });

  const db = getDb();
  const users = db.prepare("SELECT id FROM users").all() as { id: string }[];
  notifyUsers(users.map((u) => u.id), { icon: "📣", title, body: text, link });
  return NextResponse.json({ ok: true, sent: users.length });
}
