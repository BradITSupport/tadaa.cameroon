import { NextResponse } from "next/server";
import { getDb, type MissionRow, type User } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";
import { catalogItem } from "@/lib/catalog";
import type { Pro } from "@/lib/data";
import { rateLimit, clientIp } from "@/lib/ratelimit";

type MsgRow = {
  id: number; mission_id: string; sender_id: string; body: string;
  read: number; created_at: string; sender_name: string | null;
};

// Un fil de messages = une mission. Accès : le client auteur, le pro
// assigné (son compte pro_id = mission.pro_id), ou un admin.
function canAccess(user: User, m: MissionRow) {
  if (m.user_id === user.id) return true;
  if (user.role === "admin") return true;
  return user.role === "pro" && !!user.pro_id && user.pro_id === m.pro_id;
}

function loadMission(db: ReturnType<typeof getDb>, missionId: string) {
  return db.prepare("SELECT * FROM missions WHERE id = ?").get(missionId) as MissionRow | undefined;
}

const proName = (proId: string | null) =>
  (proId ? catalogItem<Pro>("pro", proId)?.name : null) ?? proId ?? "Pro";

// GET /api/messages?mission=ID  -> fil + messages (marque comme lus)
// GET /api/messages/conversations -> fils avec activité pour l'utilisateur
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const db = getDb();
  const params = new URL(req.url).searchParams;

  if (params.get("conversations") === "1") {
    // Missions de l'utilisateur ayant au moins un message
    const scope = user.role === "admin"
      ? "1=1"
      : user.role === "pro" && user.pro_id
        ? `(m.user_id = ? OR m.pro_id = ?)`
        : `m.user_id = ?`;
    const args: string[] = user.role === "admin" ? [] : user.role === "pro" && user.pro_id ? [user.id, user.pro_id] : [user.id];
    const rows = db.prepare(
      `SELECT m.id, m.code, m.pro_id, m.status, m.created_at,
              (SELECT COUNT(*) FROM messages msg WHERE msg.mission_id = m.id) AS msg_count,
              (SELECT COUNT(*) FROM messages msg WHERE msg.mission_id = m.id AND msg.read = 0 AND msg.sender_id != ?) AS unread,
              (SELECT msg.body FROM messages msg WHERE msg.mission_id = m.id ORDER BY msg.id DESC LIMIT 1) AS last_body,
              (SELECT msg.created_at FROM messages msg WHERE msg.mission_id = m.id ORDER BY msg.id DESC LIMIT 1) AS last_at,
              u.name AS client_name
       FROM missions m LEFT JOIN users u ON u.id = m.user_id
       WHERE ${scope} AND EXISTS (SELECT 1 FROM messages msg WHERE msg.mission_id = m.id)
       ORDER BY last_at DESC LIMIT 50`
    ).all(user.id, ...args) as unknown as {
      id: string; code: string; pro_id: string | null; status: string | null;
      msg_count: number; unread: number; last_body: string | null; last_at: string | null;
      client_name: string | null;
    }[];
    return NextResponse.json({
      conversations: rows.map((r) => ({
        missionId: r.id, code: r.code, proId: r.pro_id, status: r.status,
        msgCount: r.msg_count, unread: r.unread, lastBody: r.last_body, lastAt: r.last_at,
        proName: proName(r.pro_id),
        // Le pair affiché : pour un pro c'est le client, pour un client c'est le pro
        peerName: user.role === "pro" ? (r.client_name ?? "Client") : proName(r.pro_id),
      })),
    });
  }

  const missionId = params.get("mission");
  if (!missionId) return NextResponse.json({ error: "Paramètre mission requis" }, { status: 400 });
  const mission = loadMission(db, missionId);
  if (!mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  if (!canAccess(user, mission)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const rows = db.prepare(
    `SELECT msg.*, u.name AS sender_name FROM messages msg
     LEFT JOIN users u ON u.id = msg.sender_id
     WHERE msg.mission_id = ? ORDER BY msg.id ASC LIMIT 300`
  ).all(missionId) as unknown as MsgRow[];

  // Tout message reçu devient lu à l'ouverture du fil
  db.prepare("UPDATE messages SET read = 1 WHERE mission_id = ? AND sender_id != ? AND read = 0")
    .run(missionId, user.id);

  return NextResponse.json({
    mission: { id: mission.id, code: mission.code, status: mission.status, proId: mission.pro_id, proName: proName(mission.pro_id) },
    messages: rows.map((m) => ({
      id: m.id, senderId: m.sender_id, senderName: m.sender_name ?? "?",
      body: m.body, createdAt: m.created_at, mine: m.sender_id === user.id,
    })),
  });
}

// POST /api/messages { mission_id, body }
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  // 30 messages / min par utilisateur — anti flood
  if (!rateLimit(`msg:${user.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "Trop de messages. Pausez un instant." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!missionId || text.length < 1) return NextResponse.json({ error: "Message vide" }, { status: 422 });
  if (text.length > 1000) return NextResponse.json({ error: "Message trop long (1000 car. max)" }, { status: 422 });

  const db = getDb();
  const mission = loadMission(db, missionId);
  if (!mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  if (!canAccess(user, mission)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  if (mission.status === "annulee" || mission.status === "refusee") {
    return NextResponse.json({ error: "Mission clôturée : messagerie fermée." }, { status: 409 });
  }

  const info = db.prepare(
    "INSERT INTO messages (mission_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)"
  ).run(missionId, user.id, text, new Date().toISOString());

  // Prévenir l'autre partie : le client alerte les pros du fil, le pro alerte le client
  const isClient = mission.user_id === user.id;
  const preview = text.length > 80 ? `${text.slice(0, 80)}…` : text;
  if (isClient) {
    const pros = db.prepare("SELECT id FROM users WHERE role = 'pro' AND pro_id = ?").all(mission.pro_id) as { id: string }[];
    notifyUsers(pros.map((p) => p.id), {
      icon: "💬", title: "Nouveau message client",
      body: `${user.name} · mission ${mission.code} : « ${preview} »`, link: "/pro",
    });
  } else {
    notifyUsers([mission.user_id], {
      icon: "💬", title: "Nouveau message du pro",
      body: `${user.name} · mission ${mission.code} : « ${preview} »`, link: "/compte",
    });
  }

  return NextResponse.json({ id: Number(info.lastInsertRowid), ok: true }, { status: 201 });
}
