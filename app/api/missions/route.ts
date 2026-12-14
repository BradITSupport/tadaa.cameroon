import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

type Mission = { id: string; code: string; createdAt: string; body: Record<string, unknown> };

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "missions.json");

function readMissions(): Mission[] {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Mission[];
  } catch {
    return [];
  }
}

function writeMissions(missions: Mission[]) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(missions, null, 2), "utf8");
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 5) {
    return NextResponse.json({ error: "Décrivez votre besoin en quelques mots." }, { status: 422 });
  }
  if (description.length > 500) {
    return NextResponse.json({ error: "Description trop longue (500 caractères max)." }, { status: 422 });
  }

  // Ne conserve que les champs connus (évite de stocker du JSON arbitraire)
  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string).slice(0, 200) : "");
  const clean = {
    type: str("type"),
    description,
    creneau: str("creneau"),
    proId: str("proId"),
    date: str("date"),
    payMethod: str("payMethod"),
    estimation: typeof body.estimation === "number" && Number.isFinite(body.estimation) ? Math.round(body.estimation) : null,
  };

  const missions = readMissions();
  const taken = new Set(missions.map((m) => m.code));
  let code = genCode();
  while (taken.has(code)) code = genCode();

  const mission: Mission = {
    id: `MY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    code,
    createdAt: new Date().toISOString(),
    body: clean,
  };

  missions.push(mission);
  writeMissions(missions);

  return NextResponse.json(
    { id: mission.id, code: mission.code, message: "Mission publiée avec succès." },
    { status: 201 }
  );
}

export async function GET() {
  const missions = readMissions().slice(-20).reverse();
  const summary = missions.map((m) => ({
    id: m.id,
    code: m.code,
    createdAt: m.createdAt,
    type: typeof m.body?.type === "string" ? m.body.type : null,
    date: typeof m.body?.date === "string" ? m.body.date : null,
  }));
  return NextResponse.json({ count: missions.length, missions: summary });
}
