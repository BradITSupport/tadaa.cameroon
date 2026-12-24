// Données structurées JSON-LD pour les sous-pages catalogue (SEO local).
export function catalogLd(name: string, items: { name: string; desc?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "Thing", name: it.name, ...(it.desc ? { description: it.desc } : {}) },
    })),
  };
}
