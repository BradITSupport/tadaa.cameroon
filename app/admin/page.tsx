"use client";

import { useEffect, useState } from "react";

type AdminData = {
  stats: { users: number; missions: number; subs: number; avis: number; sessions: number; reservations: number; tickets: number; rsvps: number };
  users: { id: string; name: string; email: string; role: string; pro_id: string | null; created_at: string }[];
  missions: { id: string; code: string; type: string | null; description: string; date: string | null; pay_method: string | null; estimation: number | null; status?: string; created_at: string; user_name: string | null }[];
  subs: { email: string; created_at: string }[];
  avis: { id: number; pro_id: string; rating: number; comment: string; created_at: string; user_name: string | null }[];
};

const ROLE_LABEL: Record<string, string> = { user: "Membre", pro: "Pro", admin: "Admin" };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied" | "guest">("loading");

  useEffect(() => {
    fetch("/api/admin/stats").then(async (r) => {
      if (r.status === 401) { setState("guest"); return; }
      if (r.status === 403) { setState("denied"); return; }
      const d = await r.json();
      setData(d);
      setState("ok");
    }).catch(() => setState("denied"));
  }, []);

  if (state === "loading") return <div className="wrap" style={{ padding: "120px 24px" }}><div className="skel skel-row" /></div>;

  if (state !== "ok" || !data) {
    return (
      <section className="page-hero">
        <div className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <h1>Administration</h1>
          <p>{state === "guest" ? "Connectez-vous avec un compte administrateur pour accéder à cette page." : "Cette page est réservée à l'équipe Tadaa."}</p>
          {state === "guest" && <a className="btn btn-primary btn-lg" style={{ marginTop: 20 }} href="/connexion">Se connecter</a>}
        </div>
      </section>
    );
  }

  const { stats } = data;
  const cards = [
    { n: stats.users, l: "Comptes", ico: "👥" },
    { n: stats.missions, l: "Missions", ico: "🛠️" },
    { n: stats.subs, l: "Newsletter", ico: "📧" },
    { n: stats.avis, l: "Avis", ico: "⭐" },
    { n: stats.reservations, l: "Réservations", ico: "🍽️" },
    { n: stats.tickets, l: "Billets", ico: "🎟️" },
    { n: stats.rsvps, l: "Participations", ico: "🙋" },
    { n: stats.sessions, l: "Sessions actives", ico: "🔑" },
  ];

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <h1>Tableau de <em>bord</em></h1>
          <p>Pilotage de la plateforme Tadaa Cameroun.</p>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          <div className="profile-meta" style={{ marginBottom: 24 }}>
            {cards.map((c) => <span key={c.l}><b>{c.n}</b> {c.ico} {c.l}</span>)}
          </div>

          <h2>👥 Comptes ({data.users.length})</h2>
          {data.users.map((u) => (
            <div className="mini-card" key={u.id}>
              <div className="mc-top">
                <div><b>{u.name}</b><div className="mc-sub">{u.email} · {fmtDate(u.created_at)}{u.pro_id ? ` · ${u.pro_id}` : ""}</div></div>
                <span className={`badge${u.role === "admin" ? " new" : ""}`}>{ROLE_LABEL[u.role] ?? u.role}</span>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>🛠️ Missions ({data.missions.length})</h2>
          {data.missions.map((m) => (
            <div className="mini-card" key={m.id}>
              <div className="mc-top">
                <div><b>{m.description}</b><div className="mc-sub">{m.user_name ?? "Invité"} · {fmtDate(m.created_at)} · {m.pay_method ?? ""}{m.status && m.status !== "ouverte" ? ` · ${m.status}` : ""}</div></div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  {m.estimation != null && <div className="price">{m.estimation.toLocaleString("fr-FR")} FCFA</div>}
                  <div className="mc-sub">{m.code}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="compte-col">
          <h2>📧 Inscrits newsletter ({data.subs.length}){" "}
            {data.subs.length > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                style={{ fontSize: 12 }}
                onClick={() => {
                  const csv = "email,date_inscription\n" + data.subs.map((s) => `${s.email},${s.created_at}`).join("\n");
                  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "tadaa-inscrits.csv";
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
              >⬇ CSV</button>
            )}
          </h2>
          {data.subs.length === 0 && <div className="mini-card"><p className="mc-sub">Aucun inscrit pour l'instant.</p></div>}
          {data.subs.map((s) => (
            <div className="mini-card" key={s.email}>
              <div className="mc-top"><div><b>{s.email}</b><div className="mc-sub">{fmtDate(s.created_at)}</div></div><span className="badge">Inscrit</span></div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>⭐ Avis ({data.avis.length})</h2>
          {data.avis.map((a) => (
            <div className="mini-card" key={a.id}>
              <div className="mc-top">
                <div><b>{"★".repeat(a.rating)}{"☆".repeat(5 - a.rating)}</b><div className="mc-sub">{a.user_name ?? "Anonyme"} → {a.pro_id} · {fmtDate(a.created_at)}</div></div>
              </div>
              <p className="mc-sub" style={{ marginTop: 6 }}>{a.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
