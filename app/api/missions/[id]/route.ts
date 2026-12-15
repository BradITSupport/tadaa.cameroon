import { NextResponse } from "next/server";
import { getDb, type MissionRow } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

const STATUSES = ["ouverte", "acceptee", "refusee", "terminee", "annulee"] as const;
type Status = (typeof STATUSES)[number];

// Le pro accepte/refuse ses missions ; le client annule ou clôt ; l'admin tout change
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const status = body.status as Status;
  if (!STATUSES.includes(status)) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 422 });
  }

  const { id } = await params;
  const db = getDb();
  const mission = db.prepare("SELECT * FROM missions WHERE id = ?").get(id) as MissionRow | undefined;
  if (!mission) return NextResponse.json({ error: "Mission introuvable." }, { status: 404 });

  const isOwner = mission.user_id === user.id;
  const isTargetedPro = user.role === "pro" && mission.pro_id != null && mission.pro_id === user.pro_id;
  const isAdmin = user.role === "admin";
  // Réclamation : un pro prend une mission libre (sans assigné, encore ouverte)
  const isClaim = !isAdmin && user.role === "pro" && !!user.pro_id
    && mission.pro_id == null && mission.status === "ouverte" && status === "acceptee";

  const roleAllows =
    isAdmin || isClaim ||
    (isTargetedPro && (status === "acceptee" || status === "refusee" || status === "terminee")) ||
    (isOwner && (status === "annulee" || status === "terminee"));

  if (!roleAllows) return NextResponse.json({ error: "Action non autorisée sur cette mission." }, { status: 403 });

  // Machine à états : ouverte → acceptee/refusee/annulee ; acceptee → terminee/annulee.
  // Les statuts terminaux (refusee, terminee, annulee) sont définitifs hors admin.
  const NEXT: Record<Status, Status[]> = {
    ouverte: ["acceptee", "refusee", "annulee"],
    acceptee: ["terminee", "annulee"],
    refusee: [], terminee: [], annulee: [],
  };
  const current = mission.status as Status;
  if (!isAdmin && status !== current && !(NEXT[current] ?? []).includes(status)) {
    return NextResponse.json({ error: "Transition de statut impossible." }, { status: 409 });
  }

  if (isClaim) {
    // Atomique : le WHERE pro_id IS NULL garantit qu'un seul pro gagne la course
    const res = db.prepare(
      "UPDATE missions SET status = 'acceptee', pro_id = ? WHERE id = ? AND pro_id IS NULL AND status = 'ouverte'"
    ).run(user.pro_id, id);
    if (res.changes === 0) {
      return NextResponse.json({ error: "Mission déjà prise." }, { status: 409 });
    }
    notifyUsers([mission.user_id], {
      icon: "🛠️", title: "Mission acceptée ✓",
      body: `Un pro a pris votre mission ${mission.code}.`, link: "/compte",
    });
    return NextResponse.json({ ok: true, status: "acceptee" });
  }

  db.prepare("UPDATE missions SET status = ? WHERE id = ?").run(status, id);

  // Notifier l'autre partie : le pro prévient le client, le client prévient les pros
  const LABEL: Record<Status, string> = {
    ouverte: "ouverte", acceptee: "acceptée ✓", refusee: "refusée",
    terminee: "terminée ✓", annulee: "annulée",
  };
  const proUsers = db.prepare("SELECT id FROM users WHERE role = 'pro' AND pro_id = ?").all(mission.pro_id) as { id: string }[];
  if (isTargetedPro || isAdmin) {
    notifyUsers([mission.user_id], {
      icon: "🛠️", title: `Mission ${LABEL[status]}`,
      body: `Votre mission ${mission.code} est ${LABEL[status]}.`, link: "/compte",
    });
  }
  if (isOwner || isAdmin) {
    notifyUsers(proUsers.map((p) => p.id), {
      icon: "📋", title: `Mission ${LABEL[status]}`,
      body: `La mission ${mission.code} est ${LABEL[status]}.`, link: "/pro",
    });
  }

  return NextResponse.json({ ok: true, status });
}
