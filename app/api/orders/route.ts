import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { catalogItem } from "@/lib/catalog";
import type { Artisan } from "@/lib/data";

type OrderRow = { id: string; user_id: string; items: string; total: number; status: string; created_at: string };

// GET /api/orders -> commandes du membre connecté
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const db = getDb();
  const rows = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50").all(user.id) as unknown as OrderRow[];
  return NextResponse.json({
    orders: rows.map((o) => ({
      id: o.id, total: o.total, status: o.status, createdAt: o.created_at,
      items: safeParse(o.items),
    })),
  });
}

function safeParse(s: string) {
  try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; }
}

// POST /api/orders { items: [{id, qty}] } : total recalculé côté serveur
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  const raw = Array.isArray(body.items) ? body.items : null;
  if (!raw || raw.length === 0) return NextResponse.json({ error: "Panier vide." }, { status: 422 });
  if (raw.length > 50) return NextResponse.json({ error: "Trop d'articles." }, { status: 422 });

  // Validation + total serveur : on ne fait jamais confiance au client
  const items: { id: string; name: string; price: number; qty: number }[] = [];
  let total = 0;
  for (const it of raw) {
    const id = typeof it?.id === "string" ? it.id : "";
    const qty = typeof it?.qty === "number" && Number.isFinite(it.qty) ? Math.round(it.qty) : 0;
    const artisan = catalogItem<Artisan>("artisan", id);
    if (!artisan || qty < 1 || qty > 99) return NextResponse.json({ error: "Article invalide dans le panier." }, { status: 422 });
    items.push({ id, name: artisan.name, price: artisan.price, qty });
    total += artisan.price * qty;
  }

  const db = getDb();
  // Id client possible (localStorage) pour la synchro multi-appareils,
  // même garde-fou que les réservations : jamais l'id d'un autre compte.
  const clientId = typeof body.id === "string" ? body.id : "";
  let id = /^CD-[A-Z0-9-]+$/i.test(clientId)
    ? clientId
    : `CD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const existing = db.prepare("SELECT user_id FROM orders WHERE id = ?").get(id) as { user_id: string } | undefined;
  if (existing && existing.user_id !== user.id) {
    id = `CD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  } else if (existing) {
    return NextResponse.json({ id, total, duplicate: true }, { status: 200 });
  }
  try {
    db.prepare("INSERT INTO orders (id, user_id, items, total, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(id, user.id, JSON.stringify(items), total, new Date().toISOString());
  } catch {
    return NextResponse.json({ id, total, duplicate: true }, { status: 200 });
  }

  return NextResponse.json({ id, total, message: "Commande envoyée." }, { status: 201 });
}
