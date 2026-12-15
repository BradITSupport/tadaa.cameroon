import { getDb } from "./db";
import type { Artisan, Category, Restaurant, EventItem, Pro } from "./data";

export type CatalogKind = "artisan" | "resto" | "event" | "pro" | "cat" | "ticker";
export const CATALOG_KINDS: CatalogKind[] = ["artisan", "resto", "event", "pro", "cat", "ticker"];

export type Catalog = {
  artisans: Artisan[];
  restaurants: Restaurant[];
  events: EventItem[];
  pros: Pro[];
  categories: Category[];
  ticker: string[];
};

/** Catalogue complet depuis la base (seedé depuis lib/data.ts). */
export function getCatalog(): Catalog {
  const rows = getDb().prepare("SELECT kind, data FROM catalog").all() as { kind: string; data: string }[];
  const cat: Catalog = { artisans: [], restaurants: [], events: [], pros: [], categories: [], ticker: [] };
  for (const r of rows) {
    try {
      const item = JSON.parse(r.data);
      if (r.kind === "artisan") cat.artisans.push(item);
      else if (r.kind === "resto") cat.restaurants.push(item);
      else if (r.kind === "event") cat.events.push(item);
      else if (r.kind === "pro") cat.pros.push(item);
      else if (r.kind === "cat") cat.categories.push(item);
      else if (r.kind === "ticker") cat.ticker.push(typeof item === "string" ? item : item?.text ?? "");
    } catch { /* ligne corrompue : ignorée */ }
  }
  return cat;
}

/**
 * Catalogue avec les notes recalculées depuis les avis utilisateurs.
 * La note affichée = moyenne pondérée (note catalogue × nb avis catalogue
 * + note utilisateurs × nb avis users) / total. Le compteur d'avis
 * inclut les avis publiés.
 */
export function getCatalogLive(): Catalog {
  const cat = getCatalog();
  const rows = getDb().prepare(
    "SELECT pro_id AS id, target_kind AS kind, COUNT(*) AS n, AVG(rating) AS avg FROM avis GROUP BY pro_id, target_kind"
  ).all() as { id: string; kind: string; n: number; avg: number }[];
  const stats = new Map(rows.map((r) => [`${r.kind}:${r.id}`, r]));
  const apply = <T extends { id: string; rating: number; reviews: number }>(items: T[], kind: string) => {
    for (const it of items) {
      const s = stats.get(`${kind}:${it.id}`);
      if (!s || s.n <= 0) continue;
      const total = it.reviews + s.n;
      it.rating = Math.round(((it.rating * it.reviews + s.avg * s.n) / total) * 10) / 10;
      it.reviews = total;
    }
  };
  apply(cat.artisans, "artisan");
  apply(cat.restaurants, "resto");
  apply(cat.pros, "pro");
  return cat;
}

/** Un item du catalogue (pour validation serveur). */
export function catalogItem<T = Record<string, unknown>>(kind: CatalogKind, id: string): T | null {
  const row = getDb().prepare("SELECT data FROM catalog WHERE kind = ? AND id = ?").get(kind, id) as { data: string } | undefined;
  if (!row) return null;
  try { return JSON.parse(row.data) as T; } catch { return null; }
}

/** Liste des ids d'un kind (validation d'appartenance). */
export function catalogIds(kind: CatalogKind): Set<string> {
  const rows = getDb().prepare("SELECT id FROM catalog WHERE kind = ?").all(kind) as { id: string }[];
  return new Set(rows.map((r) => r.id));
}
