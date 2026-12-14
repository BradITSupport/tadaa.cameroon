import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });

  const db = getDb();
  const count = (table: string) =>
    (db.prepare(`SELECT COUNT(*) n FROM ${table}`).get() as { n: number }).n;

  const users = db.prepare(
    "SELECT id, name, email, role, pro_id, created_at FROM users ORDER BY created_at DESC LIMIT 100"
  ).all();
  const missions = db.prepare(
    `SELECT m.id, m.code, m.type, m.description, m.date, m.pay_method, m.estimation, m.status, m.created_at,
            u.name AS user_name
     FROM missions m LEFT JOIN users u ON u.id = m.user_id
     ORDER BY m.created_at DESC LIMIT 100`
  ).all();
  const subs = db.prepare("SELECT email, created_at FROM subs ORDER BY created_at DESC LIMIT 100").all();
  const avis = db.prepare(
    `SELECT a.id, a.pro_id, a.rating, a.comment, a.created_at, u.name AS user_name
     FROM avis a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC LIMIT 100`
  ).all();

  return NextResponse.json({
    stats: {
      users: count("users"),
      missions: count("missions"),
      subs: count("subs"),
      avis: count("avis"),
      sessions: count("sessions"),
      reservations: count("reservations"),
      tickets: count("tickets"),
      rsvps: count("rsvps"),
      orders: count("orders"),
      messages: count("messages"),
    },
    users, missions, subs, avis,
  });
}
