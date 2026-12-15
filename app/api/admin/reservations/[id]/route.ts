import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

const STATUSES = ["en_attente", "confirmee", "annulee"] as const;

async function adminOnly() {
  const u = await getSessionUser();
  if (!u) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (u.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });
  return null;
}

// PATCH /api/admin/reservations/[id] { status } : cycle de vie de la réservation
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
  const resa = db.prepare("SELECT user_id, resto FROM reservations WHERE id = ?").get(id) as { user_id: string; resto: string } | undefined;
  if (!resa) return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
  db.prepare("UPDATE reservations SET status = ? WHERE id = ?").run(body.status, id);
  const labels: Record<string, string> = { en_attente: "en attente de confirmation", confirmee: "confirmée", annulee: "annulée" };
  notifyUsers([resa.user_id], {
    icon: body.status === "annulee" ? "❌" : "📅",
    title: body.status === "annulee" ? "Réservation annulée" : "Réservation mise à jour",
    body: `Votre table chez ${resa.resto} est ${labels[body.status]}.`,
    link: "/compte",
  });
  return NextResponse.json({ ok: true, status: body.status });
}
