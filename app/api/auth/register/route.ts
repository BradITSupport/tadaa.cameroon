import { NextResponse } from "next/server";
import { createUser, findUserByEmail } from "@/lib/auth";
import { catalogIds } from "@/lib/catalog";
import { rateLimit, clientIp } from "@/lib/ratelimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  // 5 inscriptions / 10 min par IP — anti spam de comptes
  if (!rateLimit(`register:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Trop de comptes créés depuis cette connexion. Réessayez plus tard." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 60) {
    return NextResponse.json({ error: "Indiquez votre prénom et nom (2 à 60 caractères)." }, { status: 422 });
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 422 });
  }
  if (password.length < 8 || password.length > 100) {
    return NextResponse.json({ error: "Mot de passe : 8 caractères minimum." }, { status: 422 });
  }
  if (findUserByEmail(email)) {
    return NextResponse.json({ error: "Un compte existe déjà avec cet email." }, { status: 409 });
  }

  const role = body.role === "pro" ? "pro" : "user";
  const proId = role === "pro" && typeof body.proId === "string" && catalogIds("pro").has(body.proId)
    ? (body.proId as string) : null;

  const user = createUser(name, email, password, role, proId);
  const { createSession } = await import("@/lib/auth");
  await createSession(user.id);

  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, pro_id: user.pro_id } }, { status: 201 });
}
