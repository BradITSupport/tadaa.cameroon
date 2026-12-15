import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

const STATUSES = ["envoyee", "preparee", "livree", "annulee"] as const;

async function adminOnly() {
  const u = await getSessionUser();
  if (!u) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (u.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });
  return null;
}

// PATCH /api/admin/orders/[id] { status } : fait avancer le cycle de la commande
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminOnly();
  if (denied) return denied;
  const { id } = await params;
  let body: { status?: unknown };
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  if (typeof body.status !== "string" || !(STATUSES as readonly string[]).includes(body.status)) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 422 });
  }
  const db = getDb();
  const order = db.prepare("SELECT user_id FROM orders WHERE id = ?").get(id) as { user_id: string } | undefined;
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(body.status, id);
  notifyUsers([order.user_id], {
    icon: body.status === "annulee" ? "❌" : "🧺",
    title: body.status === "annulee" ? "Commande annulée" : `Commande ${body.status}`,
    body: `Votre commande ${id} est maintenant : ${body.status}.`,
    link: "/compte",
  });
  return NextResponse.json({ ok: true, status: body.status });
}
