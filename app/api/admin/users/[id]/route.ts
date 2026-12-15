import { NextResponse } from "next/server";
import { getDb, type User } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { catalogIds } from "@/lib/catalog";

const ROLES = ["user", "pro", "admin"] as const;

// PATCH /api/admin/users/[id] { role, proId? } : gestion des rôles (admin only)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (admin.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const role = body.role as (typeof ROLES)[number];
  if (!ROLES.includes(role)) return NextResponse.json({ error: "Rôle invalide." }, { status: 422 });

  const { id } = await params;
  const db = getDb();
  const target = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
  if (!target) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  if (target.id === admin.id) return NextResponse.json({ error: "Vous ne pouvez pas modifier votre propre rôle." }, { status: 409 });

  // Anti-verrouillage : il doit toujours rester au moins un admin
  if (target.role === "admin" && role !== "admin") {
    const admins = (db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'admin'").get() as { n: number }).n;
    if (admins <= 1) return NextResponse.json({ error: "Impossible : ce serait le dernier admin." }, { status: 409 });
  }

  let proId: string | null = null;
  if (role === "pro") {
    const wanted = typeof body.proId === "string" ? body.proId : target.pro_id;
    proId = wanted && catalogIds("pro").has(wanted) ? wanted : null;
  }

  db.prepare("UPDATE users SET role = ?, pro_id = ? WHERE id = ?").run(role, proId, id);
  return NextResponse.json({ ok: true, role, pro_id: proId });
}
