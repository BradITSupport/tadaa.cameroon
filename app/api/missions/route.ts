import { NextResponse } from "next/server";

// Stockage en mémoire pour la démonstration (à remplacer par une BDD en prod)
const missions: { id: string; code: string; createdAt: string; body: unknown }[] = [];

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

  const id = `MY-${Date.now().toString(36).toUpperCase()}`;
  const code = genCode();
  missions.push({ id, code, createdAt: new Date().toISOString(), body });

  return NextResponse.json({ id, code, message: "Mission publiée avec succès." }, { status: 201 });
}

export async function GET() {
  return NextResponse.json({ count: missions.length, missions: missions.slice(-10).reverse() });
}
