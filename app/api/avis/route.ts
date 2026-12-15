import { NextResponse } from "next/server";
import { getDb, type AvisRow } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { catalogIds } from "@/lib/catalog";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  // Cible de l'avis : pro (défaut), artisan ou resto
  const KIND_MAP: Record<string, "pro" | "artisan" | "resto"> = { pro: "pro", artisan: "artisan", resto: "resto" };
  const targetKind = typeof body.targetKind === "string" && body.targetKind in KIND_MAP ? KIND_MAP[body.targetKind] : "pro";
  const targetId = (typeof body.targetId === "string" ? body.targetId : typeof body.proId === "string" ? body.proId : "").slice(0, 40);
  const rating = typeof body.rating === "number" ? Math.round(body.rating) : 0;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";

  if (!targetId) return NextResponse.json({ error: "Cible manquante." }, { status: 422 });
  if (rating < 1 || rating > 5) return NextResponse.json({ error: "Note de 1 à 5." }, { status: 422 });
  if (comment.length < 3) return NextResponse.json({ error: "Écrivez un petit mot (3 caractères min)." }, { status: 422 });
  if (comment.length > 500) return NextResponse.json({ error: "Avis trop long (500 caractères max)." }, { status: 422 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour publier un avis." }, { status: 401 });
  // La cible doit exister dans le catalogue
  if (!catalogIds(targetKind).has(targetId)) {
    return NextResponse.json({ error: "Cible inconnue." }, { status: 422 });
  }
  // 10 avis / heure par utilisateur
  if (!rateLimit(`avis:${user.id}`, 10, 60 * 60_000)) {
    return NextResponse.json({ error: "Trop d'avis envoyés. Réessayez plus tard." }, { status: 429 });
  }
  const db = getDb();

  // Un seul avis par (user, cible) : remplacement
  db.prepare("DELETE FROM avis WHERE user_id = ? AND pro_id = ? AND target_kind = ?").run(user.id, targetId, targetKind);

  const info = db.prepare(
    "INSERT INTO avis (user_id, pro_id, target_kind, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(user.id, targetId, targetKind, rating, comment, new Date().toISOString());

  return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
}

export async function GET() {
  const rows = getDb().prepare(
    `SELECT a.*, u.name AS user_name FROM avis a
     LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC LIMIT 50`
  ).all() as unknown as (AvisRow & { user_name: string | null })[];
  return NextResponse.json({
    avis: rows.map((a) => ({ id: a.id, proId: a.pro_id, targetKind: a.target_kind ?? "pro", rating: a.rating, comment: a.comment, userName: a.user_name, createdAt: a.created_at })),
  });
}
