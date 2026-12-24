"use client";

import { useEffect, useRef, useState } from "react";
import { ARTISANS, EVENTS, PROS, RESTAURANTS, formatFCFA } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import { useCatalog } from "@/lib/useCatalog";
import Stars from "@/components/Stars";
import { Icon } from "@/components/Icon";
import AuthModal, { type AuthUser } from "@/components/AuthModal";
import MessagesPanel from "@/components/MessagesPanel";

type User = { id: string; name: string; email: string; role?: string; pro_id?: string | null; created_at?: string };
type Mission = { id: string; code: string; description: string; proId?: string; status?: string; createdAt: string; payMethod?: string | null; estimation?: number | null };
type Resa = { id: string; resto: string; date: string; slot: string; guests: number; status?: string; createdAt: string };
type Avis = { id: number; proId: string; kind?: string; proName: string; rating: number; comment: string; createdAt: string };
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

// Suivi technicien : ETA déterministe par mission + compte à rebours + alerte arrivée
function TrackCard({ missionId, proName, onArrived }: { missionId: string; proName: string; onArrived: () => void }) {
  const { t } = useLang();
  const hash = [...missionId].reduce((a, c) => a + c.charCodeAt(0), 0);
  const totalSec = 180 + (hash % 420); // 3 à 10 min, stable par mission
  const [left, setLeft] = useState(totalSec);
  const [arrived, setArrived] = useState(false);
  const notified = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (left === 0 && !notified.current) {
      notified.current = true;
      setArrived(true);
      onArrived();
    }
  }, [left, onArrived]);

  const mm = String(Math.floor(left / 60)).padStart(1, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = Math.min(100, Math.round(((totalSec - left) / totalSec) * 100));

  return (
    <div className={`track-card${arrived ? " track-arrived" : ""}`}>
      <div className="track-top">
        <span className="track-dot" />
        <div>
          <div className="track-title">{arrived ? t("track.arrivedBadge") : `${t("track.title")} · ${proName}`}</div>
          <div className="track-sub">{arrived ? t("track.arrived", { name: proName }) : t("track.onTheWay")}</div>
        </div>
      </div>
      <div className="track-eta">
        <Icon name={arrived ? "check" : "truck"} size={20} />
        <b>{arrived ? "0:00" : `${mm}:${ss}`}</b>
        <span className="track-sub">{t("track.eta")}</span>
      </div>
      <div className="track-bar"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function ComptePage() {
  const { t, lang } = useLang();
  useCatalog();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [resas, setResas] = useState<Resa[]>([]);
  const [billets, setBillets] = useState<string[]>([]);
  const [ticketStatus, setTicketStatus] = useState<Record<string, string>>({});
  const [favs, setFavs] = useState<string[]>([]);
  const [avis, setAvis] = useState<Avis[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [proId, setProId] = useState(PROS[0]?.id ?? "");
  const [avisKind, setAvisKind] = useState<"pro" | "artisan" | "resto">("pro");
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
          const rows = (Array.isArray(d?.reservations) ? d.reservations : []) as Resa[];
          setResas((prev) => {
            // La version serveur fait foi (statut à jour) ; les locales servent de fallback hors-ligne
            const srvById = new Map(rows.filter((r) => r.id).map((r) => [r.id, r]));
            const merged = prev.map((x) => srvById.get(x.id) ?? x);
            const seen = new Set(prev.map((x) => x.id));
            const extra = [...srvById.values()].filter((r) => !seen.has(r.id));
            return [...extra, ...merged];
          });
        }).catch(() => {});
        fetch("/api/tickets").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.tickets) ? d.tickets : [];
          const statusMap: Record<string, string> = {};
          const annulled = new Set<string>();
          rows.forEach((t: { eventId?: string; status?: string }) => {
            if (!t.eventId) return;
            const st = t.status ?? "valide";
            statusMap[t.eventId] = st;
            if (st === "annule") annulled.add(t.eventId);
          });
          setTicketStatus(statusMap);
          setBillets((prev) => {
            const s = new Set(prev.filter((id) => !annulled.has(id)));
            rows.forEach((t: { eventId?: string; status?: string }) => {
              if (t.eventId && (t.status ?? "valide") !== "annule") s.add(t.eventId);
            });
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
    const target = avisKind === "pro" ? PROS.find((p) => p.id === proId)
      : avisKind === "artisan" ? ARTISANS.find((a) => a.id === proId)
      : RESTAURANTS.find((r) => r.id === proId);
    if (!target) return;
    const targetName = "name" in target ? target.name : proId;
    const item: Avis = { id: Date.now(), proId, kind: avisKind, proName: targetName, rating, comment: comment.trim(), createdAt: new Date().toISOString() };
    // Un seul avis par cible : un nouvel avis remplace l'ancien
    const next = [item, ...avis.filter((a) => !(a.proId === proId && (a.kind ?? "pro") === avisKind))];
    setAvis(next);
    try { localStorage.setItem("tadaa-avis", JSON.stringify(next)); } catch {}
    // Persistance serveur (best effort : la démo locale reste fonctionnelle hors-ligne)
    fetch("/api/avis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetKind: avisKind, targetId: proId, rating, comment: comment.trim() }),
    }).catch(() => {});
    setComment(""); setRating(5);
    showToast(t("page.avisThanks"));
  };
  const submitAvis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) { showToast(t("page.avisEmpty")); return; }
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
      else showToast(t("page.actionImpossible"));
    } catch { showToast(t("page.netError")); }
  };

  const MISSION_STATUS: Record<string, { label: string; cls: string }> = {
    ouverte: { label: t("page.stOuverte"), cls: "" },
    acceptee: { label: t("page.stAcceptee"), cls: "acceptee" },
    refusee: { label: t("page.stRefusee"), cls: "refusee" },
    terminee: { label: t("page.stTerminee"), cls: "acceptee" },
    annulee: { label: t("page.stAnnulee"), cls: "refusee" },
  };

  const ORDER_STATUS: Record<string, string> = {
    envoyee: t("page.orderSent"),
    preparee: t("adm.stPreparee"),
    livree: t("adm.stLivree"),
    annulee: t("adm.stAnnulee"),
  };

  const RESA_STATUS: Record<string, string> = {
    en_attente: t("adm.stEnAttente"),
    confirmee: t("adm.stConfirmee"),
    annulee: t("adm.stAnnulee"),
  };

  const TICKET_STATUS: Record<string, string> = {
    valide: t("page.ticketBadge"),
    utilise: t("adm.stUtilise"),
    annule: t("adm.stAnnule"),
  };

  const cancelResa = (id: string, resto: string) => {
    const next = resas.filter((r) => r.id !== id);
    setResas(next);
    try { localStorage.setItem("tadaa-resas", JSON.stringify(next)); } catch {}
    // Suppression côté serveur aussi (best effort)
    fetch(`/api/reservations/${id}`, { method: "DELETE" }).catch(() => {});
    showToast(t("page.resaCancelled", { name: resto }));
  };

  const removeFav = (id: string) => {
    const next = favs.filter((f) => f !== id);
    setFavs(next);
    try { localStorage.setItem("tadaa-favs", JSON.stringify(next)); } catch {}
    showToast(t("page.favRemoved"));
  };

  if (!hydrated) return <div className="wrap" style={{ padding: "120px 24px" }}><div className="skel skel-row" /></div>;

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <div className="profile-card">
            <div className="profile-ava">{user ? user.name.charAt(0).toUpperCase() : "A"}</div>
            <div>
              <h1>{user ? user.name : t("page.guest")} {user?.role === "pro" && <span className="badge" style={{ verticalAlign: "middle", marginLeft: 8 }}>Pro</span>}{user?.role === "admin" && <span className="badge new" style={{ verticalAlign: "middle", marginLeft: 8 }}>Admin</span>}</h1>
              <p className="sub">
                {user
                  ? `${user.email} · ${t("page.memberSince", { date: new Date(user.created_at ?? Date.now()).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", { month: "long", year: "numeric" }) })}`
                  : t("page.demoMember")}
                {" · "}{t("page.neighborhood")}
                {user?.role === "pro" && <> · <a href="/pro" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.proSpaceLink")}</a></>}
                {user?.role === "admin" && <> · <a href="/admin" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.adminLink")}</a></>}
              </p>
              {!user && (
                <p className="sub" style={{ marginTop: 8 }}>
                  <a href="/inscription" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.createAccount")}</a> {t("page.orLogin")}{" "}
                  <a href="/connexion" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.loginLink")}</a> {t("page.syncMissions")}
                </p>
              )}
              <div className="profile-meta">
                <span><b>{missions.length}</b> {t("page.missionsCount")}</span>
                <span><b>{favItems.length}</b> {t("page.favsCount")}</span>
                <span><b>{avis.length}</b> {t("page.avisCount")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          {convs.length > 0 && (
            <>
              <h2>{t("page.messages")}</h2>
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
          <h2>{t("page.myMissions")}</h2>
          {missions.length === 0 && <div className="mini-card"><p className="mc-sub">{t("page.missionsEmpty")} <a href="/#mission" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.missionsEmptyLink")}</a></p></div>}
          {missions.map((m) => {
            const st = MISSION_STATUS[m.status ?? "ouverte"] ?? MISSION_STATUS.ouverte;
            return (
              <div className="mini-card" key={m.id}>
                <div className="mc-top">
                  <div>
                    <b>{m.description}</b>
                    <div className="mc-sub">{m.id} · {new Date(m.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR")}{m.proId ? ` · ${PROS.find((p) => p.id === m.proId)?.name ?? "Pro"}` : ""}</div>
                    {(m.estimation != null || m.payMethod) && (
                      <div className="mc-sub" style={{ color: "var(--sage)", fontWeight: 800 }}>
                        {m.estimation != null ? formatFCFA(m.estimation, lang) : ""}{m.estimation != null && m.payMethod ? " · " : ""}{m.payMethod ? dt(m.payMethod, lang) : ""}
                      </div>
                    )}
                    {m.status && <span className={`status-chip ${st.cls}`} style={{ marginTop: 6, display: "inline-block" }}>{st.label}</span>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="code-mini"
                        title={t("miss.copyTitle")}
                        onClick={() => {
                          navigator.clipboard?.writeText(m.code).catch(() => {});
                          showToast(t("page.codeCopied", { code: m.code }));
                        }}
                      >{m.code}</button>
                      {m.proId && !["annulee", "refusee"].includes(m.status ?? "") && (
                        <button
                          className="icon-btn"
                          title={t("page.contactPro", { name: PROS.find((p) => p.id === m.proId)?.name ?? t("page.thePro") })}
                          aria-label={t("page.contactPro", { name: t("page.thePro") })}
                          onClick={() => setChat({ id: m.id, code: m.code, peer: PROS.find((p) => p.id === m.proId)?.name ?? t("page.thePro") })}
                        ><Icon name="chat" size={15} /></button>
                      )}
                    </div>
                    {m.status === "acceptee" && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setMissionStatus(m.id, "terminee")}>{t("page.done")}</button>
                    )}
                    {m.status === "terminee" && m.proId && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setProId(m.proId!);
                          document.getElementById("avis-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                      >{t("page.ratePro", { name: PROS.find((p) => p.id === m.proId)?.name ?? t("page.thePro") })}</button>
                    )}
                    {(m.status === "ouverte" || m.status === "acceptee") && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setMissionStatus(m.id, "annulee")}>{t("page.cancel")}</button>
                    )}
                  </div>
                </div>
                {m.status === "acceptee" && m.proId && (
                  <TrackCard
                    missionId={m.id}
                    proName={PROS.find((p) => p.id === m.proId)?.name ?? t("page.thePro")}
                    onArrived={() => showToast(t("track.arrived", { name: PROS.find((p) => p.id === m.proId)?.name ?? t("page.thePro") }))}
                  />
                )}
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>{t("page.myFavs")}</h2>
          {favItems.length === 0 && <div className="mini-card"><p className="mc-sub">{t("page.favsEmpty")}</p></div>}
          {favItems.map(({ id, item: it }) => {
            const priceTxt = "priceLabel" in it ? dt(it.priceLabel ?? "", lang)
              : "dishPrice" in it && it.dishPrice != null ? t("page.menuPrice", { price: formatFCFA(it.dishPrice, lang) })
              : "price" in it ? (typeof it.price === "number" ? formatFCFA(it.price, lang) : String(it.price))
              : it.priceFrom != null ? `${t("wiz.fromPrice")} ${formatFCFA(it.priceFrom, lang)}` : null;
            const subTxt = dt(it.craft ?? it.cuisine ?? it.job ?? it.where ?? "", lang);
            const titleTxt = dt(it.name ?? it.title ?? "", lang);
            return (
              <div className="mini-card" key={id}>
                <div className="mc-top">
                  <div><b>{titleTxt}</b><div className="mc-sub">{subTxt}</div></div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {priceTxt && <span className="price">{priceTxt}</span>}
                    <button className="icon-btn" onClick={() => removeFav(id)} aria-label={t("common.remove")} title={t("common.remove")}><Icon name="x" size={15} /></button>
                  </div>
                </div>
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>{t("page.myResas")}</h2>
          {resas.length === 0 && <div className="mini-card"><p className="mc-sub">{t("page.resasEmpty")}</p></div>}
          {resas.map((r) => (
            <div className="mini-card" key={r.id}>
              <div className="mc-top">
                <div><b>{r.resto}</b><div className="mc-sub">{r.date} · {r.slot} · {r.guests} {r.guests > 1 ? t("common.people") : t("common.person")} · {r.id}</div>
                  {r.status && r.status !== "confirmee" && <span className={`badge${r.status === "annulee" ? " refusee" : ""}`} style={{ marginTop: 6, display: "inline-block" }}>{RESA_STATUS[r.status] ?? r.status}</span>}
                </div>
                <button className="icon-btn" onClick={() => cancelResa(r.id, r.resto)} aria-label={t("page.cancelResa", { name: r.resto })} title={t("page.cancel")}><Icon name="x" size={15} /></button>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("page.myOrders")}</h2>
          {orders.length === 0 && <div className="mini-card"><p className="mc-sub">{t("page.ordersEmpty")} <a href="/#artisans" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.seeCrafts")}</a></p></div>}
          {orders.map((o) => (
            <div className="mini-card" key={o.id}>
              <div className="mc-top">
                <div>
                  <b>{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</b>
                  <div className="mc-sub">{o.id} · {new Date(o.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR")}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="price">{formatFCFA(o.total, lang)}</span>
                  <div><span className="badge">{ORDER_STATUS[o.status] ?? o.status}</span></div>
                </div>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("page.myTickets")}</h2>
          {billets.length === 0 && <div className="mini-card"><p className="mc-sub">{t("page.ticketsEmpty")} <a href="/#evenements" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.seeEvents")}</a></p></div>}
          {billets.map((id) => {
            const e = EVENTS.find((x) => x.id === id);
            if (!e) return null;
            return (
              <div className="mini-card" key={id}>
                <div className="mc-top">
                  <div><b><span className="ticket-emoji">{e.emoji}</span> {dt(e.title, lang)}</b><div className="mc-sub">{e.day} {dt(e.month, lang)} · {e.time} · {dt(e.where, lang)}</div></div>
                  <span className={`badge${ticketStatus[id] === "annule" ? " refusee" : ""}`}>{TICKET_STATUS[ticketStatus[id] ?? "valide"] ?? t("page.ticketBadge")}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="compte-col">
          <h2>{t("page.leaveAvis")}</h2>
          {!user && (
            <p className="mc-sub" style={{ marginBottom: 12 }}>
              {t("page.avisMembers")} <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode("login"); setAuthOpen(true); }} style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.loginLink")}</a> {t("page.orLogin")}{" "}
              <a href="/inscription" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("page.createAccount")}</a> {t("page.publishAvis")}
            </p>
          )}
          <form className="avis-form mini-card" id="avis-form" onSubmit={submitAvis}>
            <div className="field">
              <label htmlFor="avis-pro">{t("page.forWhichPro")}</label>
              <select id="avis-pro" value={`${avisKind}:${proId}`} onChange={(e) => {
                const [k, id] = e.target.value.split(":");
                setAvisKind(k as "pro" | "artisan" | "resto");
                setProId(id);
              }}>
                <optgroup label={t("page.avisPros")}>
                  {PROS.map((p) => <option key={`pro:${p.id}`} value={`pro:${p.id}`}>{p.name} · {dt(p.job, lang)}</option>)}
                </optgroup>
                <optgroup label={t("page.avisArtisans")}>
                  {ARTISANS.map((a) => <option key={`artisan:${a.id}`} value={`artisan:${a.id}`}>{a.name} · {dt(a.craft, lang)}</option>)}
                </optgroup>
                <optgroup label={t("page.avisCuisine")}>
                  {RESTAURANTS.map((r) => <option key={`resto:${r.id}`} value={`resto:${r.id}`}>{r.name} · {dt(r.cuisine, lang)}</option>)}
                </optgroup>
              </select>
            </div>
            <div className="field">
              <label>{t("page.yourRating")}</label>
              <div className="stars-input">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)} aria-label={t("page.starsAria", { n: String(n) })} aria-pressed={n === rating}>★</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="avis-text">{t("page.yourAvis")}</label>
              <textarea id="avis-text" placeholder={t("page.avisPh")} value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit">{t("page.publishBtn")}</button>
          </form>

          {avis.length > 0 && (
            <>
              <h2 style={{ marginTop: 28 }}>{t("page.myAvis")}</h2>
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

          <h2 style={{ marginTop: 28 }}>{t("page.myAddresses")}</h2>
          {ADDRESSES.map((a) => (
            <div className="addr-card" key={a.label}>
              <span className="a-ico"><Icon name={a.def ? "home" : "building"} size={20} /></span>
              <div style={{ flex: 1 }}>
                <b>{dt(a.label, lang)} {a.def && <span className="def">{t("page.defaultAddr")}</span>}</b>
                <span>{dt(a.detail, lang)}</span>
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
            >{t("page.logout")}</button>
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
