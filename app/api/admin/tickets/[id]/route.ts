import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

const STATUSES = ["valide", "utilise", "annule"] as const;

async function adminOnly() {
  const u = await getSessionUser();
  if (!u) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (u.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });
  return null;
}

// PATCH /api/admin/tickets/[id] { status } : cycle de vie du billet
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
  const tk = db.prepare("SELECT user_id, title FROM tickets WHERE id = ?").get(id) as { user_id: string; title: string } | undefined;
  if (!tk) return NextResponse.json({ error: "Billet introuvable" }, { status: 404 });
  db.prepare("UPDATE tickets SET status = ? WHERE id = ?").run(body.status, id);
  const labels: Record<string, string> = { valide: "validé", utilise: "marqué comme utilisé", annule: "annulé" };
  notifyUsers([tk.user_id], {
    icon: body.status === "annule" ? "❌" : "🎟️",
    title: "Billet mis à jour",
    body: `Votre billet ${tk.title} est ${labels[body.status]}.`,
    link: "/compte",
  });
  return NextResponse.json({ ok: true, status: body.status });
}
