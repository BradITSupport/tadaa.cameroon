// Limiteur en mémoire : fenêtre glissante par clé (IP ou email).
// Suffisant pour un déploiement mono-instance ; à remplacer par Redis si multi-instance.
const buckets = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > cutoff);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > MAX_KEYS) {
    // Purge des clés les plus anciennes pour éviter la fuite mémoire
    const oldest = [...buckets.entries()].sort((a, b) => (a[1][0] ?? 0) - (b[1][0] ?? 0)).slice(0, MAX_KEYS / 2);
    for (const [k] of oldest) buckets.delete(k);
  }
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "local";
}
