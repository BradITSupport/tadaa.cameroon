import { getDb } from "@/lib/db";

// Notification in-app persistée : visible dans la cloche du header,
// suit l'utilisateur d'un appareil à l'autre.
export function notifyUsers(
  userIds: (string | null | undefined)[],
  n: { icon: string; title: string; body: string; link?: string }
) {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (ids.length === 0) return;
  const db = getDb();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    "INSERT INTO notifications (user_id, icon, title, body, link, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const id of ids) stmt.run(id, n.icon, n.title.slice(0, 120), n.body.slice(0, 300), n.link ?? null, now);
}
