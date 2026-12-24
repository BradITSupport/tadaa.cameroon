import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://tadaa.cm";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: BASE, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/blog/marches-du-coin`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/blog/ndole-parfait`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/blog/tournoi-foot-rejoindre`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/restaurants`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/artisans`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/evenements`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/diaspora`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/entreprises`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/connexion`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/inscription`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE}/compte`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/pro`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/legal`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
