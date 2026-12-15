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
