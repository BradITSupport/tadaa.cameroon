"use client";

import { useEffect, useState } from "react";
import { PROS, formatFCFA } from "@/lib/data";
import Stars from "@/components/Stars";
import MessagesPanel from "@/components/MessagesPanel";

type User = { id: string; name: string; email: string; role?: string; pro_id?: string | null };
type Conv = { missionId: string; code: string; proId: string | null; status: string | null; msgCount: number; unread: number; lastBody: string | null; lastAt: string | null; proName: string; peerName: string };
type Mission = {
  id: string; code: string; description: string; type?: string; creneau?: string;
  date?: string; payMethod?: string; estimation?: number | null; status?: string; clientName?: string | null; createdAt: string;
};

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  ouverte: { label: "En attente", cls: "" },
  acceptee: { label: "Acceptée ✓", cls: "acceptee" },
  refusee: { label: "Refusée", cls: "refusee" },
  terminee: { label: "Terminée", cls: "acceptee" },
  annulee: { label: "Annulée", cls: "refusee" },
};
type Avis = { id: number; proId: string; rating: number; comment: string; userName?: string; createdAt: string };

export default function ProPage() {
  const [user, setUser] = useState<User | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [avis, setAvis] = useState<Avis[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [convs, setConvs] = useState<Conv[]>([]);
  const [chat, setChat] = useState<{ id: string; code: string; peer: string } | null>(null);

  const refreshConvs = () => {
    fetch("/api/messages?conversations=1").then((r) => r.json()).then((d) => {
      if (Array.isArray(d?.conversations)) setConvs(d.conversations as Conv[]);
    }).catch(() => {});
  };

  const setStatus = async (id: string, status: string) => {
    setBusy(id);
    try {
      const res = await fetch(`/api/missions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setMissions((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const u = d?.user as User | null;
      setUser(u);
      if (u?.role === "pro") {
        fetch("/api/missions?forPro=1").then((r) => r.json()).then((d2) => {
          setMissions(Array.isArray(d2?.missions) ? d2.missions : []);
        }).catch(() => {});
        fetch("/api/avis").then((r) => r.json()).then((d3) => {
          setAvis((Array.isArray(d3?.avis) ? d3.avis : []).filter((a: Avis) => a.proId === u.pro_id));
        }).catch(() => {});
        refreshConvs();
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="wrap" style={{ padding: "120px 24px" }}><div className="skel skel-row" /></div>;

  // Pas connecté ou pas pro → on propose le parcours
  if (!user || user.role !== "pro") {
    return (
      <section className="page-hero">
        <div className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <h1>Espace <em>pro</em></h1>
          <p>{user ? "Votre compte est un compte membre. L'espace pro est réservé aux artisans et prestataires vérifiés." : "Connectez-vous avec un compte pro pour gérer vos missions, votre note et vos avis."}</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 24, flexWrap: "wrap" }}>
            {user ? (
              <a className="btn btn-primary btn-lg" href="/inscription?role=pro">Créer un compte pro</a>
            ) : (
              <>
                <a className="btn btn-primary btn-lg" href="/connexion">Se connecter</a>
                <a className="btn btn-ghost btn-lg" href="/inscription?role=pro">Devenir pro</a>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  const pro = PROS.find((p) => p.id === user.pro_id);
  const activeMissions = missions.filter((m) => m.status !== "refusee" && m.status !== "annulee");
  const totalEst = activeMissions.reduce((n, m) => n + (m.estimation ?? 0), 0);
  const avgRating = avis.length ? avis.reduce((n, a) => n + a.rating, 0) / avis.length : null;

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <div className="profile-card">
            <div className="profile-ava" style={pro ? { background: pro.bg } : undefined}>{pro?.emoji ?? "🛠️"}</div>
            <div>
              <h1>{pro?.name ?? user.name} · {pro?.job ?? "Pro"}</h1>
              <p className="sub">{user.email} · Profil vérifié ✓ · {pro ? `${pro.years} ans d'expérience` : "Abonnement Pro"}</p>
              <div className="profile-meta">
                <span><b>{missions.length}</b> mission{missions.length > 1 ? "s" : ""}</span>
                <span><b>{avis.length}</b> avis reçu{avis.length > 1 ? "s" : ""}</span>
                {avgRating != null && <span><b>{avgRating.toFixed(1)} ★</b> note moyenne</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          {convs.length > 0 && (
            <>
              <h2>💬 Messages clients</h2>
              {convs.map((c) => (
                <button
                  key={c.missionId}
                  className="mini-card"
                  style={{ width: "100%", textAlign: "left", cursor: "pointer", border: "none", font: "inherit", marginBottom: 10 }}
                  onClick={() => setChat({ id: c.missionId, code: c.code, peer: c.peerName })}
                >
                  <div className="mc-top">
                    <div>
                      <b>{c.peerName}</b>
                      <div className="mc-sub">Mission {c.code} · {c.lastBody ?? "…"}</div>
                    </div>
                    {c.unread > 0 && <span className="badge new">{c.unread}</span>}
                  </div>
                </button>
              ))}
            </>
          )}
          <h2>🛠️ Missions reçues</h2>
          {missions.length === 0 && (
            <div className="mini-card"><p className="mc-sub">Aucune mission pour l'instant. Les clients du quartier vous trouveront via votre profil.</p></div>
          )}
          {missions.map((m) => {
            const st = STATUS_LABEL[m.status ?? "ouverte"] ?? STATUS_LABEL.ouverte;
            return (
              <div className="mini-card" key={m.id}>
                <div className="mc-top">
                  <div>
                    <b>{m.description}</b>
                    <div className="mc-sub">
                      {m.clientName ?? "Un client"} · {m.id} · {new Date(m.createdAt).toLocaleDateString("fr-FR")}
                      {m.creneau ? ` · ${m.creneau}` : ""}{m.date ? ` · ${m.date}` : ""}{m.payMethod ? ` · ${m.payMethod}` : ""}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flex: "none" }}>
                    {m.estimation != null && <div className="price">{formatFCFA(m.estimation)}</div>}
                    <span className={`status-chip ${st.cls}`} style={{ marginTop: 4, display: "inline-block" }}>{st.label}</span>
                    <div style={{ marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}>
                      <button className="code-mini" title="Copier le code de fin"
                        onClick={() => { navigator.clipboard?.writeText(m.code).catch(() => {}); }}>{m.code}</button>
                      {!["annulee", "refusee"].includes(m.status ?? "ouverte") && (
                        <button className="icon-btn" title={`Contacter ${m.clientName ?? "le client"}`}
                          aria-label="Contacter le client"
                          onClick={() => setChat({ id: m.id, code: m.code, peer: m.clientName ?? "Le client" })}>💬</button>
                      )}
                    </div>
                  </div>
                </div>
                {(m.status ?? "ouverte") === "ouverte" && (
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "acceptee")}>✓ Accepter</button>
                    <button className="btn btn-ghost btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "refusee")}>Refuser</button>
                  </div>
                )}
                {m.status === "acceptee" && (
                  <div style={{ marginTop: 10 }}>
                    <button className="btn btn-ghost btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "terminee")}>Mission terminée ✓</button>
                  </div>
                )}
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>💰 Revenu estimé</h2>
          <div className="mini-card">
            <div className="mc-top">
              <div><b>{formatFCFA(totalEst)}</b><div className="mc-sub">Total des estimations de vos {activeMissions.length} mission{activeMissions.length > 1 ? "s" : ""} en cours ou terminées</div></div>
              <span className="badge">En FCFA</span>
            </div>
          </div>
        </div>

        <div className="compte-col">
          <h2>⭐ Avis reçus</h2>
          {avis.length === 0 && <div className="mini-card"><p className="mc-sub">Les avis de vos clients apparaîtront ici après chaque mission.</p></div>}
          {avis.map((a) => (
            <div className="review-card" key={a.id} style={{ marginBottom: 12 }}>
              <div className="review-head">
                <div className="review-ava" style={{ background: "linear-gradient(135deg,#E9C46A,#E76F51)" }}>{(a.userName ?? "?").charAt(0).toUpperCase()}</div>
                <div><b style={{ fontSize: 15 }}>{a.userName ?? "Un client"}</b><Stars rating={a.rating} style={{ fontSize: 13, display: "block", marginTop: 2 }} /></div>
              </div>
              <p>&laquo;&nbsp;{a.comment}&nbsp;&raquo;</p>
              <div className="mc-sub" style={{ marginTop: 6 }}>{new Date(a.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>⚙️ Réglages pro</h2>
          <div className="mini-card">
            <div className="mc-top"><div><b>Visibilité quartier</b><div className="mc-sub">Akwa · Bonanjo · Bali · Makepe · Centre</div></div><span className="badge">Actif</span></div>
          </div>
          <div className="mini-card">
            <div className="mc-top"><div><b>Abonnement Pro</b><div className="mc-sub">Candidatures qualifiées · Badge vérifié</div></div><span className="price">Actif ✓</span></div>
          </div>
          <a className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} href="/compte">← Mon compte membre</a>
        </div>
      </div>

      {chat && (
        <MessagesPanel
          missionId={chat.id}
          missionCode={chat.code}
          peerName={chat.peer}
          onClose={() => { setChat(null); refreshConvs(); }}
        />
      )}
    </>
  );
}
