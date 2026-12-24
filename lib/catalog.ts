import { getDb } from "./db";
import type { Artisan, Category, Restaurant, EventItem, Pro } from "./data";

export type CatalogKind = "artisan" | "resto" | "event" | "pro" | "cat" | "ticker" | "article";
export const CATALOG_KINDS: CatalogKind[] = ["artisan", "resto", "event", "pro", "cat", "ticker", "article"];

export type Catalog = {
  artisans: Artisan[];
  restaurants: Restaurant[];
  events: EventItem[];
  pros: Pro[];
  categories: Category[];
  ticker: string[];
  articles: Article[];
};

/** Catalogue complet depuis la base (seedé depuis lib/data.ts). */
export function getCatalog(): Catalog {
  const rows = getDb().prepare("SELECT kind, data FROM catalog").all() as { kind: string; data: string }[];
  const cat: Catalog = { artisans: [], restaurants: [], events: [], pros: [], categories: [], ticker: [], articles: [] };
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
    cat.articles = getArticles();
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
import { ARTICLES, type Article } from "./articles";

/** Articles de blog depuis la base (seedés depuis lib/articles.ts). */
export function getArticles(): Article[] {
  const rows = getDb().prepare("SELECT id, data FROM catalog WHERE kind = 'article' ORDER BY id").all() as { id: string; data: string }[];
  if (rows.length === 0) return ARTICLES;
  const out: Article[] = [];
  for (const r of rows) {
    try {
      const a = JSON.parse(r.data) as Article;
      out.push({ ...a, slug: a.slug || r.id });
    } catch { /* ignoré */ }
  }
  return out.length ? out : ARTICLES;
}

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
