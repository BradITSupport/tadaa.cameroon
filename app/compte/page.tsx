"use client";

import { useEffect, useRef, useState } from "react";
import { ARTISANS, EVENTS, PROS, RESTAURANTS, formatFCFA } from "@/lib/data";
import Stars from "@/components/Stars";
import AuthModal, { type AuthUser } from "@/components/AuthModal";
import MessagesPanel from "@/components/MessagesPanel";

type User = { id: string; name: string; email: string; role?: string; pro_id?: string | null; created_at?: string };
type Mission = { id: string; code: string; description: string; proId?: string; status?: string; createdAt: string; payMethod?: string | null; estimation?: number | null };
type Resa = { id: string; resto: string; date: string; slot: string; guests: number; createdAt: string };
type Avis = { id: number; proId: string; proName: string; rating: number; comment: string; createdAt: string };
type Conv = { missionId: string; code: string; proId: string | null; status: string | null; msgCount: number; unread: number; lastBody: string | null; lastAt: string | null; proName: string; peerName: string };
type Order = { id: string; total: number; status: string; createdAt: string; items: { id: string; name: string; price: number; qty: number }[] };

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function loadArr<T>(key: string): T[] {
  const v = load<unknown>(key, null);
  return Array.isArray(v) ? (v as T[]) : [];
}

const ADDRESSES = [
  { label: "Maison", detail: "Rue Joffre, Akwa · Repère : pharmacie du coin", def: true },
  { label: "Bureau", detail: "Bd de la Liberté, Centre · Étage 3", def: false },
];

export default function ComptePage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [resas, setResas] = useState<Resa[]>([]);
  const [billets, setBillets] = useState<string[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [avis, setAvis] = useState<Avis[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [proId, setProId] = useState(PROS[0].id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [toast, setToast] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [convs, setConvs] = useState<Conv[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [chat, setChat] = useState<{ id: string; code: string; peer: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  };
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    // Migration une seule fois : clés legacy "yeye-*" -> "tadaa-*"
    for (const k of ["resas", "tickets", "favs", "avis", "missions"]) {
      try {
        const old = window.localStorage.getItem(`yeye-${k}`);
        if (old !== null && window.localStorage.getItem(`tadaa-${k}`) === null) {
          window.localStorage.setItem(`tadaa-${k}`, old);
        }
        window.localStorage.removeItem(`yeye-${k}`);
      } catch {}
    }
    setResas(loadArr<Resa>("tadaa-resas"));
    setBillets(loadArr<string>("tadaa-tickets").filter((x) => typeof x === "string"));
    setFavs(loadArr<string>("tadaa-favs").filter((x) => typeof x === "string"));
    setAvis(loadArr<Avis>("tadaa-avis"));

    // Auth + missions serveur (si connecté)
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const u = d?.user as User | null;
      setUser(u);
      if (u) {
        // Synchro serveur : réservations et billets suivent le compte
        fetch("/api/reservations").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.reservations) ? d.reservations : [];
          setResas((prev) => {
            const ids = new Set(prev.map((x) => x.id));
            const merged = rows
              .filter((r: { id?: string }) => r.id && !ids.has(r.id))
              .map((r: { id: string; resto: string; date: string; slot: string; guests: number; createdAt: string }) => ({
                id: r.id, resto: r.resto, date: r.date, slot: r.slot, guests: r.guests, createdAt: r.createdAt,
              }));
            return [...merged, ...prev];
          });
        }).catch(() => {});
        fetch("/api/tickets").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.tickets) ? d.tickets : [];
          setBillets((prev) => {
            const s = new Set(prev);
            rows.forEach((t: { eventId?: string }) => { if (t.eventId) s.add(t.eventId); });
            return [...s];
          });
        }).catch(() => {});
        fetch("/api/missions?mine=1").then((r) => r.json()).then((d2) => {
          const rows = Array.isArray(d2?.missions) ? d2.missions : [];
          setMissions(rows.map((m: { id: string; code: string; description?: string; proId?: string; status?: string; createdAt?: string; created_at?: string; payMethod?: string | null; estimation?: number | null }) => ({
            id: m.id, code: m.code, description: m.description ?? "", proId: m.proId, status: m.status,
            payMethod: m.payMethod, estimation: m.estimation,
            createdAt: m.createdAt ?? m.created_at ?? new Date().toISOString(),
          })));
        }).catch(() => {});
        fetch("/api/orders").then((r) => r.json()).then((d) => {
          const srv = Array.isArray(d?.orders) ? (d.orders as Order[]) : [];
          // Fusion avec le secours localStorage : les commandes dont l'envoi
          // API a échoué restent visibles (dédup par id, le serveur fait foi).
          const local = loadArr<Order>("tadaa-orders").filter(
            (o) => o && typeof o.id === "string" && !srv.some((s) => s.id === o.id)
          );
          setOrders([...srv, ...local].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        }).catch(() => setOrders(loadArr<Order>("tadaa-orders")));
        refreshConvs();
      } else {
        setMissions(loadArr<Mission>("tadaa-missions"));
        setOrders(loadArr<Order>("tadaa-orders"));
      }
    }).catch(() => setMissions(loadArr<Mission>("tadaa-missions")));

    setHydrated(true);
  }, []);

  const favItems = (favs.map((id) => ({
    id,
    item: ARTISANS.find((a) => a.id === id) ?? RESTAURANTS.find((r) => r.id === id) ??
      EVENTS.find((e) => e.id === id) ?? PROS.find((p) => p.id === id),
  })).filter((x) => x.item != null)) as { id: string; item: { name?: string; title?: string; craft?: string; cuisine?: string; job?: string; where?: string; priceLabel?: string; price?: number | string; priceFrom?: number; dishPrice?: number } }[];

  const refreshConvs = () => {
    fetch("/api/messages?conversations=1").then((r) => r.json()).then((d) => {
      if (Array.isArray(d?.conversations)) setConvs(d.conversations as Conv[]);
    }).catch(() => {});
  };

  const pendingAvis = useRef(false);
  const publishAvis = () => {
    const pro = PROS.find((p) => p.id === proId)!;
    const item: Avis = { id: Date.now(), proId, proName: pro.name, rating, comment: comment.trim(), createdAt: new Date().toISOString() };
    // Un seul avis par pro : un nouvel avis remplace l'ancien
    const next = [item, ...avis.filter((a) => a.proId !== proId)];
    setAvis(next);
    try { localStorage.setItem("tadaa-avis", JSON.stringify(next)); } catch {}
    // Persistance serveur (best effort : la démo locale reste fonctionnelle hors-ligne)
    fetch("/api/avis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proId, rating, comment: comment.trim() }),
    }).catch(() => {});
    setComment(""); setRating(5);
    showToast("Merci pour votre avis ! Il aide tout le quartier ❤️");
  };
  const submitAvis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) { showToast("Écrivez un petit mot pour le pro 💬"); return; }
    // Un avis est une participation : compte requis
    if (!user) {
      pendingAvis.current = true;
      setAuthMode("login");
      setAuthOpen(true);
      return;
    }
    publishAvis();
  };

  const setMissionStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/missions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setMissions((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      else showToast("Action impossible sur cette mission.");
    } catch { showToast("Problème réseau."); }
  };

  const MISSION_STATUS: Record<string, { label: string; cls: string }> = {
    ouverte: { label: "En attente de pro", cls: "" },
    acceptee: { label: "Acceptée par le pro", cls: "acceptee" },
    refusee: { label: "Refusée", cls: "refusee" },
    terminee: { label: "Terminée ✓", cls: "acceptee" },
    annulee: { label: "Annulée", cls: "refusee" },
  };

  const cancelResa = (id: string, resto: string) => {
    const next = resas.filter((r) => r.id !== id);
    setResas(next);
    try { localStorage.setItem("tadaa-resas", JSON.stringify(next)); } catch {}
    // Suppression côté serveur aussi (best effort)
    fetch(`/api/reservations/${id}`, { method: "DELETE" }).catch(() => {});
    showToast(`Réservation chez ${resto} annulée.`);
  };

  const removeFav = (id: string) => {
    const next = favs.filter((f) => f !== id);
    setFavs(next);
    try { localStorage.setItem("tadaa-favs", JSON.stringify(next)); } catch {}
    showToast("Retiré des favoris.");
  };

  if (!hydrated) return <div className="wrap" style={{ padding: "120px 24px" }}><div className="skel skel-row" /></div>;

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <div className="profile-card">
            <div className="profile-ava">{user ? user.name.charAt(0).toUpperCase() : "A"}</div>
            <div>
              <h1>{user ? user.name : "Invité·e"} {user?.role === "pro" && <span className="badge" style={{ verticalAlign: "middle", marginLeft: 8 }}>Pro</span>}{user?.role === "admin" && <span className="badge new" style={{ verticalAlign: "middle", marginLeft: 8 }}>Admin</span>}</h1>
              <p className="sub">
                {user
                  ? `${user.email} · Membre depuis ${new Date(user.created_at ?? Date.now()).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`
                  : "Membre démo · vos données restent sur cet appareil"}
                {" · "}Quartier Akwa
                {user?.role === "pro" && <> · <a href="/pro" style={{ color: "var(--terra)", fontWeight: 800 }}>Espace pro →</a></>}
                {user?.role === "admin" && <> · <a href="/admin" style={{ color: "var(--terra)", fontWeight: 800 }}>Administration →</a></>}
              </p>
              {!user && (
                <p className="sub" style={{ marginTop: 8 }}>
                  <a href="/inscription" style={{ color: "var(--terra)", fontWeight: 800 }}>Créez un compte</a> ou{" "}
                  <a href="/connexion" style={{ color: "var(--terra)", fontWeight: 800 }}>connectez-vous</a> pour synchroniser vos missions.
                </p>
              )}
              <div className="profile-meta">
                <span><b>{missions.length}</b> mission{missions.length > 1 ? "s" : ""}</span>
                <span><b>{favItems.length}</b> favori{favItems.length > 1 ? "s" : ""}</span>
                <span><b>{avis.length}</b> avis donné{avis.length > 1 ? "s" : ""}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          {convs.length > 0 && (
            <>
              <h2>💬 Messages</h2>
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
          <h2>📋 Mes missions</h2>
          {missions.length === 0 && <div className="mini-card"><p className="mc-sub">Aucune mission pour l'instant. <a href="/#mission" style={{ color: "var(--terra)", fontWeight: 800 }}>Lancez votre première mission →</a></p></div>}
          {missions.map((m) => {
            const st = MISSION_STATUS[m.status ?? "ouverte"] ?? MISSION_STATUS.ouverte;
            return (
              <div className="mini-card" key={m.id}>
                <div className="mc-top">
                  <div>
                    <b>{m.description}</b>
                    <div className="mc-sub">{m.id} · {new Date(m.createdAt).toLocaleDateString("fr-FR")}{m.proId ? ` · ${PROS.find((p) => p.id === m.proId)?.name ?? "Pro"}` : ""}</div>
                    {(m.estimation != null || m.payMethod) && (
                      <div className="mc-sub" style={{ color: "var(--sage)", fontWeight: 800 }}>
                        {m.estimation != null ? formatFCFA(m.estimation) : ""}{m.estimation != null && m.payMethod ? " · " : ""}{m.payMethod ?? ""}
                      </div>
                    )}
                    {m.status && <span className={`status-chip ${st.cls}`} style={{ marginTop: 6, display: "inline-block" }}>{st.label}</span>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="code-mini"
                        title="Copier le code de fin"
                        onClick={() => {
                          navigator.clipboard?.writeText(m.code).catch(() => {});
                          showToast(`Code ${m.code} copié 📋`);
                        }}
                      >{m.code}</button>
                      {m.proId && !["annulee", "refusee"].includes(m.status ?? "") && (
                        <button
                          className="icon-btn"
                          title={`Contacter ${PROS.find((p) => p.id === m.proId)?.name ?? "le pro"}`}
                          aria-label="Contacter le pro"
                          onClick={() => setChat({ id: m.id, code: m.code, peer: PROS.find((p) => p.id === m.proId)?.name ?? "Le pro" })}
                        >💬</button>
                      )}
                    </div>
                    {m.status === "acceptee" && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setMissionStatus(m.id, "terminee")}>Terminée ✓</button>
                    )}
                    {m.status === "terminee" && m.proId && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setProId(m.proId!);
                          document.getElementById("avis-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                      >⭐ Noter {PROS.find((p) => p.id === m.proId)?.name ?? "le pro"}</button>
                    )}
                    {(m.status === "ouverte" || m.status === "acceptee") && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setMissionStatus(m.id, "annulee")}>Annuler</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>❤️ Mes favoris</h2>
          {favItems.length === 0 && <div className="mini-card"><p className="mc-sub">Touchez le cœur sur vos coups de cœur pour les retrouver ici.</p></div>}
          {favItems.map(({ id, item: it }) => {
            const priceTxt = "priceLabel" in it ? it.priceLabel
              : "dishPrice" in it && it.dishPrice != null ? `menu ${formatFCFA(it.dishPrice)}`
              : "price" in it ? (typeof it.price === "number" ? formatFCFA(it.price) : it.price)
              : it.priceFrom != null ? `dès ${formatFCFA(it.priceFrom)}` : null;
            return (
              <div className="mini-card" key={id}>
                <div className="mc-top">
                  <div><b>{it.name ?? it.title}</b><div className="mc-sub">{it.craft ?? it.cuisine ?? it.job ?? it.where ?? ""}</div></div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {priceTxt && <span className="price">{priceTxt}</span>}
                    <button className="icon-btn" onClick={() => removeFav(id)} aria-label="Retirer des favoris" title="Retirer">✕</button>
                  </div>
                </div>
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>🍽️ Mes réservations</h2>
          {resas.length === 0 && <div className="mini-card"><p className="mc-sub">Aucune table réservée pour l'instant.</p></div>}
          {resas.map((r) => (
            <div className="mini-card" key={r.id}>
              <div className="mc-top">
                <div><b>{r.resto}</b><div className="mc-sub">{r.date} · {r.slot} · {r.guests} pers. · {r.id}</div></div>
                <button className="icon-btn" onClick={() => cancelResa(r.id, r.resto)} aria-label={`Annuler la réservation chez ${r.resto}`} title="Annuler">✕</button>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>🧺 Mes commandes</h2>
          {orders.length === 0 && <div className="mini-card"><p className="mc-sub">Aucune commande pour l'instant. <a href="/#artisans" style={{ color: "var(--terra)", fontWeight: 800 }}>Voir les créations →</a></p></div>}
          {orders.map((o) => (
            <div className="mini-card" key={o.id}>
              <div className="mc-top">
                <div>
                  <b>{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</b>
                  <div className="mc-sub">{o.id} · {new Date(o.createdAt).toLocaleDateString("fr-FR")}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="price">{formatFCFA(o.total)}</span>
                  <div><span className="badge">{o.status === "envoyee" ? "Envoyée ✓" : o.status}</span></div>
                </div>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>🎟️ Mes billets</h2>
          {billets.length === 0 && <div className="mini-card"><p className="mc-sub">Aucun billet pour l'instant. <a href="/#evenements" style={{ color: "var(--terra)", fontWeight: 800 }}>Voir les événements →</a></p></div>}
          {billets.map((id) => {
            const e = EVENTS.find((x) => x.id === id);
            if (!e) return null;
            return (
              <div className="mini-card" key={id}>
                <div className="mc-top">
                  <div><b>{e.emoji} {e.title}</b><div className="mc-sub">{e.day} {e.month} · {e.time} · {e.where}</div></div>
                  <span className="badge">Billet ✓</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="compte-col">
          <h2>⭐ Laisser un avis</h2>
          {!user && (
            <p className="mc-sub" style={{ marginBottom: 12 }}>
              Les avis sont réservés aux membres : <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode("login"); setAuthOpen(true); }} style={{ color: "var(--terra)", fontWeight: 800 }}>connectez-vous</a> ou <a href="/inscription" style={{ color: "var(--terra)", fontWeight: 800 }}>créez un compte</a> pour publier.
            </p>
          )}
          <form className="avis-form mini-card" id="avis-form" onSubmit={submitAvis}>
            <div className="field">
              <label htmlFor="avis-pro">Pour quel pro ?</label>
              <select id="avis-pro" value={proId} onChange={(e) => setProId(e.target.value)}>
                {PROS.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.job}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Votre note</label>
              <div className="stars-input">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} aria-pressed={n === rating}>★</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="avis-text">Votre avis</label>
              <textarea id="avis-text" placeholder="Ponctualité, travail soigné, gentillesse…" value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit">Publier mon avis</button>
          </form>

          {avis.length > 0 && (
            <>
              <h2 style={{ marginTop: 28 }}>Mes avis publiés</h2>
              {avis.map((a) => (
                <div className="review-card" key={a.id} style={{ marginBottom: 12 }}>
                  <div className="review-head">
                    <div className="review-ava" style={{ background: "linear-gradient(135deg,#E9C46A,#E76F51)" }}>A</div>
                    <div><b style={{ fontSize: 15 }}>Awa M. → {a.proName}</b><Stars rating={a.rating} style={{ fontSize: 13, display: "block", marginTop: 2 }} /></div>
                  </div>
                  <p>&laquo;&nbsp;{a.comment}&nbsp;&raquo;</p>
                </div>
              ))}
            </>
          )}

          <h2 style={{ marginTop: 28 }}>📍 Mes adresses</h2>
          {ADDRESSES.map((a) => (
            <div className="addr-card" key={a.label}>
              <span className="a-ico">{a.def ? "🏠" : "🏢"}</span>
              <div style={{ flex: 1 }}>
                <b>{a.label} {a.def && <span className="def">Par défaut</span>}</b>
                <span>{a.detail}</span>
              </div>
            </div>
          ))}
          {user && (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 16 }}
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/";
              }}
            >Se déconnecter</button>
          )}
        </div>
      </div>

      {authOpen && (
        <AuthModal
          mode={authMode}
          setMode={setAuthMode}
          onClose={() => setAuthOpen(false)}
          onAuth={(u: AuthUser) => {
            setUser({ id: "", name: u.name, email: u.email, role: u.role, pro_id: u.pro_id ?? null });
            setAuthOpen(false);
            if (pendingAvis.current) { pendingAvis.current = false; publishAvis(); }
          }}
        />
      )}

      {chat && (
        <MessagesPanel
          missionId={chat.id}
          missionCode={chat.code}
          peerName={chat.peer}
          onClose={() => { setChat(null); refreshConvs(); }}
        />
      )}

      <div className={`toast ok${toast ? " on" : ""}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
