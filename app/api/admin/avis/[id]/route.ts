import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

async function adminOnly() {
  const u = await getSessionUser();
  if (!u) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (u.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });
  return null;
}

// DELETE /api/admin/avis/[id] — modération : retire un avis de la plateforme
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminOnly();
  if (denied) return denied;
  const { id } = await params;
  const n = getDb().prepare("DELETE FROM avis WHERE id = ?").run(Number(id)).changes;
  if (!n) return NextResponse.json({ error: "Avis introuvable" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
