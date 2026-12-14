import { NextResponse } from "next/server";
import { getDb, type MissionRow } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

function cleanBody(body: Record<string, unknown>) {
  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string).slice(0, 200) : null);
  return {
    type: str("type"),
    description: typeof body.description === "string" ? body.description.trim() : "",
    creneau: str("creneau"),
    proId: str("proId"),
    date: str("date"),
    payMethod: str("payMethod"),
    estimation: typeof body.estimation === "number" && Number.isFinite(body.estimation) ? Math.round(body.estimation) : null,
  };
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const clean = cleanBody(body);
  if (clean.description.length < 5) {
    return NextResponse.json({ error: "Décrivez votre besoin en quelques mots." }, { status: 422 });
  }
  if (clean.description.length > 500) {
    return NextResponse.json({ error: "Description trop longue (500 caractères max)." }, { status: 422 });
  }

  const user = await getSessionUser();
  const db = getDb();

  // Code unique garanti par contrainte UNIQUE + retry
  let code = "";
  let id = "";
  for (let attempt = 0; attempt < 10; attempt++) {
    code = String(Math.floor(100000 + Math.random() * 900000));
    id = `MY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    try {
      db.prepare(
        `INSERT INTO missions (id, code, user_id, type, description, creneau, pro_id, date, pay_method, estimation, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, code, user?.id ?? null, clean.type, clean.description, clean.creneau, clean.proId, clean.date, clean.payMethod, clean.estimation, new Date().toISOString());
      break;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (!msg.includes("UNIQUE") || attempt === 9) throw e;
    }
  }

  return NextResponse.json({ id, code, message: "Mission publiée avec succès." }, { status: 201 });
}

export async function GET(req: Request) {
  const db = getDb();
  const mine = new URL(req.url).searchParams.get("mine") === "1";
  const user = mine ? await getSessionUser() : null;

  let rows: MissionRow[];
  if (mine) {
    if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    rows = db.prepare("SELECT * FROM missions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
      .all(user.id) as unknown as MissionRow[];
  } else {
    rows = db.prepare("SELECT id, code, created_at, type, date FROM missions ORDER BY created_at DESC LIMIT 20")
      .all() as unknown as MissionRow[];
    return NextResponse.json({
      count: rows.length,
      missions: rows.map((m) => ({ id: m.id, code: m.code, createdAt: m.created_at, type: m.type, date: m.date })),
    });
  }

  return NextResponse.json({
    count: rows.length,
    missions: rows.map((m) => ({
      id: m.id,
      code: m.code,
      createdAt: m.created_at,
      type: m.type,
      description: m.description,
      creneau: m.creneau,
      proId: m.pro_id,
      date: m.date,
      payMethod: m.pay_method,
      estimation: m.estimation,
    })),
  });
}
