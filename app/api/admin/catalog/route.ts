import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { CATALOG_KINDS, type CatalogKind } from "@/lib/catalog";

async function adminOnly() {
  const u = await getSessionUser();
  if (!u) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (u.role !== "admin") return NextResponse.json({ error: "Réservé à l'admin" }, { status: 403 });
  return null;
}

function validKind(k: unknown): k is CatalogKind {
  return typeof k === "string" && (CATALOG_KINDS as string[]).includes(k);
}

// GET /api/admin/catalog?kind=artisan — liste brute (kind + id + data)
export async function GET(req: Request) {
  const denied = await adminOnly();
  if (denied) return denied;
  const kind = new URL(req.url).searchParams.get("kind");
  const db = getDb();
  const rows = kind && validKind(kind)
    ? db.prepare("SELECT kind, id, data FROM catalog WHERE kind = ? ORDER BY id").all(kind)
    : db.prepare("SELECT kind, id, data FROM catalog ORDER BY kind, id").all();
  return NextResponse.json({ items: rows });
}

// POST /api/admin/catalog { kind, id, data } — crée ou remplace un item
export async function POST(req: Request) {
  const denied = await adminOnly();
  if (denied) return denied;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  if (!validKind(body.kind)) return NextResponse.json({ error: "Kind invalide" }, { status: 422 });
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!/^[a-z0-9-]{1,40}$/i.test(id)) return NextResponse.json({ error: "Id invalide (a-z, 0-9, -)" }, { status: 422 });
  if (!body.data || typeof body.data !== "object") return NextResponse.json({ error: "data objet requis" }, { status: 422 });
  // L'id dans le payload doit correspondre (cohérence)
  const data = { ...(body.data as Record<string, unknown>), id };
  getDb().prepare(
    "INSERT INTO catalog (kind, id, data) VALUES (?, ?, ?) ON CONFLICT(kind, id) DO UPDATE SET data = excluded.data"
  ).run(body.kind, id, JSON.stringify(data));
  return NextResponse.json({ ok: true, kind: body.kind, id });
}

// DELETE /api/admin/catalog?kind=artisan&id=a1
export async function DELETE(req: Request) {
  const denied = await adminOnly();
  if (denied) return denied;
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("kind");
  const id = sp.get("id") ?? "";
  if (!validKind(kind) || !id) return NextResponse.json({ error: "kind et id requis" }, { status: 422 });
  getDb().prepare("DELETE FROM catalog WHERE kind = ? AND id = ?").run(kind, id);
  return NextResponse.json({ ok: true });
}
