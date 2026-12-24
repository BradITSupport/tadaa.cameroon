"use client";

import { useEffect, useState } from "react";
import { ARTISANS, PROS, RESTAURANTS, formatFCFA } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import { useCatalog } from "@/lib/useCatalog";
import { Icon } from "@/components/Icon";

type AdminData = {
  stats: { users: number; missions: number; subs: number; avis: number; sessions: number; reservations: number; tickets: number; rsvps: number; orders: number; messages: number };
  users: { id: string; name: string; email: string; role: string; pro_id: string | null; created_at: string }[];
  missions: { id: string; code: string; type: string | null; description: string; date: string | null; pay_method: string | null; estimation: number | null; status?: string; created_at: string; user_name: string | null }[];
  subs: { email: string; created_at: string }[];
  avis: { id: number; pro_id: string; target_kind?: string; rating: number; comment: string; created_at: string; user_name: string | null }[];
  orders: { id: string; items: string; total: number; status: string; created_at: string; user_name: string | null; user_email: string | null }[];
  reservations: { id: string; resto: string; date: string; slot: string; guests: number; status: string; created_at: string; user_name: string | null; user_email: string | null }[];
  tickets: { id: string; event_id: string; title: string; day: string | null; month: string | null; time: string | null; where_: string | null; price: string | null; status: string; created_at: string; user_name: string | null; user_email: string | null }[];
};

const ROLE_LABEL: Record<string, string> = { user: "adm.roleUser", pro: "adm.rolePro", admin: "adm.roleAdmin" };

// Résout le nom de la cible d'un avis (pro, artisan ou resto)
function avisTargetName(a: { pro_id: string; target_kind?: string }) {
  const kind = a.target_kind ?? "pro";
  if (kind === "artisan") return ARTISANS.find((x) => x.id === a.pro_id)?.name ?? a.pro_id;
  if (kind === "resto") return RESTAURANTS.find((x) => x.id === a.pro_id)?.name ?? a.pro_id;
  return PROS.find((p) => p.id === a.pro_id)?.name ?? a.pro_id;
}

type CatKind = "artisan" | "resto" | "event" | "pro" | "cat" | "ticker" | "article";
type FieldDef = { key: string; label: string; type?: "text" | "number" | "textarea" | "select" | "csv"; options?: string[] };

// Schéma du formulaire catalogue : un champ par propriété connue.
// "csv" = liste séparée par des virgules stockée en tableau.
const CAT_FIELDS: Record<CatKind, FieldDef[]> = {
  artisan: [
    { key: "id", label: "ID" }, { key: "name", label: "Nom" }, { key: "craft", label: "Métier" },
    { key: "emoji", label: "Emoji" }, { key: "desc", label: "Description", type: "textarea" },
    { key: "price", label: "Prix", type: "number" }, { key: "priceLabel", label: "Étiquette prix" },
    { key: "rating", label: "Note", type: "number" }, { key: "reviews", label: "Nb avis", type: "number" },
    { key: "bg", label: "Dégradé CSS" },
    { key: "img", label: "Photo (URL, optionnel)" },
  ],
  resto: [
    { key: "id", label: "ID" }, { key: "name", label: "Nom" }, { key: "cuisine", label: "Type de cuisine" },
    { key: "emoji", label: "Emoji" }, { key: "dish", label: "Plat du jour" },
    { key: "dishPrice", label: "Prix du jour", type: "number" }, { key: "open", label: "Horaires" },
    { key: "rating", label: "Note", type: "number" }, { key: "reviews", label: "Nb avis", type: "number" },
    { key: "bg", label: "Dégradé CSS" },
    { key: "img", label: "Photo (URL, optionnel)" },
  ],
  event: [
    { key: "id", label: "ID" }, { key: "title", label: "Titre" }, { key: "emoji", label: "Emoji" },
    { key: "day", label: "Jour" }, { key: "month", label: "Mois" }, { key: "time", label: "Horaire" },
    { key: "where", label: "Lieu" }, { key: "tag", label: "Badge" },
    { key: "tagType", label: "Type", type: "select", options: ["free", "pay", "event"] },
    { key: "price", label: "Prix affiché" }, { key: "going", label: "Participants", type: "number" },
    { key: "bg", label: "Dégradé CSS" },
    { key: "img", label: "Photo (URL, optionnel)" },
  ],
  pro: [
    { key: "id", label: "ID" }, { key: "name", label: "Nom" }, { key: "job", label: "Métier" },
    { key: "emoji", label: "Emoji" }, { key: "years", label: "Années exp.", type: "number" },
    { key: "priceFrom", label: "À partir de (FCFA)", type: "number" },
    { key: "rating", label: "Note", type: "number" }, { key: "reviews", label: "Nb avis", type: "number" },
    { key: "badges", label: "Badges (virgules)", type: "csv" },
    { key: "services", label: "Prestations (virgules)", type: "csv" },
    { key: "bg", label: "Dégradé CSS" },
    { key: "img", label: "Photo (URL, optionnel)" },
  ],
  cat: [
    { key: "id", label: "ID (ancre)" }, { key: "emoji", label: "Emoji" },
    { key: "title", label: "Titre" }, { key: "desc", label: "Description" },
    { key: "cls", label: "Classe CSS", type: "select", options: ["cat-artisans", "cat-cuisine", "cat-events", "cat-services"] },
    { key: "href", label: "Lien" },
  ],
  ticker: [{ key: "id", label: "ID" }, { key: "text", label: "Message", type: "textarea" }],
  // Article de blog : structure trop riche (sections, listes) → édition JSON uniquement.
  article: [],
};

const CAT_DEFAULTS: Record<CatKind, Record<string, unknown>> = {
  artisan: { id: "", name: "", craft: "", emoji: "🧺", desc: "", price: 0, priceLabel: "", rating: 5, reviews: 0, bg: "linear-gradient(135deg,#FBE3EA,#F2A7B8)" },
  resto: { id: "", name: "", cuisine: "", emoji: "🍛", dish: "", dishPrice: 0, open: "", rating: 5, reviews: 0, bg: "linear-gradient(135deg,#F7DC9A,#F4A261)" },
  event: { id: "", title: "", emoji: "🎉", bg: "linear-gradient(135deg,#FBE3EA,#E76F51)", day: "1", month: "Jan", time: "", where: "", tag: "", tagType: "free", price: "", going: 0 },
  pro: { id: "", name: "", job: "", emoji: "🛠️", years: 1, priceFrom: 0, rating: 5, reviews: 0, badges: [], services: [], bg: "linear-gradient(135deg,#DCEAF7,#8FB8DE)" },
  cat: { id: "", emoji: "✨", title: "", desc: "", cls: "cat-artisans", href: "#" },
  ticker: { id: "", text: "" },
  article: {},
};

export default function AdminPage() {
  const { t, lang } = useLang();
  useCatalog();
  const locale = lang === "en" ? "en-US" : "fr-FR";
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const [data, setData] = useState<AdminData | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied" | "guest">("loading");
  const [roleDraft, setRoleDraft] = useState<Record<string, { role: string; proId: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState("");
  const [bBody, setBBody] = useState("");
  const [bLink, setBLink] = useState("");
  const [bBusy, setBBusy] = useState(false);
  const [bMsg, setBMsg] = useState("");
  const [catKind, setCatKind] = useState<CatKind>("artisan");
  const [catItems, setCatItems] = useState<{ id: string; data: Record<string, unknown> }[]>([]);
  const [catJson, setCatJson] = useState("");
  const [catForm, setCatForm] = useState<Record<string, unknown> | null>(null);
  const [catMode, setCatMode] = useState<"form" | "json">("form");
  const [catMsg, setCatMsg] = useState("");
  const [catBusy, setCatBusy] = useState(false);

  const sendBroadcast = async () => {
    setBBusy(true); setBMsg("");
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: bTitle, body: bBody, link: bLink || undefined }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setBMsg(t("adm.bSent", { n: String(j.sent ?? 0) })); setBTitle(""); setBBody(""); setBLink(""); }
      else setBMsg(j.error ?? t("adm.bFail"));
    } finally { setBBusy(false); }
  };

  const setUserRole = async (id: string) => {
    const d = roleDraft[id];
    if (!d) return;
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: d.role, proId: d.role === "pro" ? d.proId : undefined }),
      });
      if (res.ok) {
        const j = await res.json();
        setData((prev) => prev && {
          ...prev,
          users: prev.users.map((u) => (u.id === id ? { ...u, role: j.role, pro_id: j.pro_id } : u)),
        });
      }
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    fetch("/api/admin/catalog").then((r) => r.json()).then((d) => {
      if (Array.isArray(d?.items)) {
        setCatItems(d.items
          .filter((r: { kind?: string }) => r.kind === catKind)
          .map((r: { id: string; data: string }) => {
            try { return { id: r.id, data: JSON.parse(r.data) as Record<string, unknown> }; }
            catch { return { id: r.id, data: {} }; }
          }));
      }
    }).catch(() => {});
  }, [catKind, state]);

  const saveCatalogItem = async () => {
    setCatBusy(true); setCatMsg("");
    try {
      let parsed: Record<string, unknown>;
      if (catMode === "json") {
        try { parsed = JSON.parse(catJson); } catch { setCatMsg(t("adm.catErr")); return; }
      } else {
        // Construit l'objet depuis le formulaire (champs connus + conservation
        // des propriétés supplémentaires déjà présentes)
        parsed = { ...(catForm ?? {}) };
        for (const f of CAT_FIELDS[catKind]) {
          const v = parsed[f.key];
          if (f.type === "number") parsed[f.key] = typeof v === "number" ? v : Number(v) || 0;
          else if (f.type === "csv") parsed[f.key] = typeof v === "string"
            ? v.split(",").map((s) => s.trim()).filter(Boolean)
            : Array.isArray(v) ? v : [];
          else if (v === undefined || v === null) parsed[f.key] = "";
        }
      }
      const id = typeof parsed.id === "string" && parsed.id.trim()
        ? parsed.id.trim()
        : catKind === "article" && typeof parsed.slug === "string" ? parsed.slug.trim() : "";
      if (catKind === "article" && id && !parsed.id) parsed.id = id;
      if (!id) { setCatMsg(t("adm.catErr")); return; }
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: catKind, id, data: parsed }),
      });
      setCatMsg(res.ok ? t("adm.catOk") : t("adm.catErr"));
      if (res.ok) {
        setCatJson("");
        setCatForm(null);
        const d = await fetch("/api/admin/catalog").then((r) => r.json());
        setCatItems((d?.items ?? [])
          .filter((r: { kind?: string }) => r.kind === catKind)
          .map((r: { id: string; data: string }) => {
            try { return { id: r.id, data: JSON.parse(r.data) as Record<string, unknown> }; }
            catch { return { id: r.id, data: {} }; }
          }));
      }
    } finally { setCatBusy(false); }
  };

  const deleteCatalogItem = async (id: string) => {
    if (!window.confirm(t("adm.catDelConfirm"))) return;
    const res = await fetch(`/api/admin/catalog?kind=${catKind}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setCatItems((prev) => prev.filter((x) => x.id !== id));
      setCatMsg(t("adm.catDeleted"));
    }
  };

  const setMissionStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/missions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setData((prev) => prev && { ...prev, missions: prev.missions.map((m) => (m.id === id ? { ...m, status } : m)) });
    }
  };

  const setOrderStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setData((prev) => prev && { ...prev, orders: prev.orders.map((o) => (o.id === id ? { ...o, status } : o)) });
    }
  };

  const setTicketStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/tickets/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setData((prev) => prev && { ...prev, tickets: prev.tickets.map((tk) => (tk.id === id ? { ...tk, status } : tk)) });
    }
  };

  const setResaStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/reservations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setData((prev) => prev && { ...prev, reservations: prev.reservations.map((r) => (r.id === id ? { ...r, status } : r)) });
    }
  };

  const exportTransactions = () => {
    if (!data) return;
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = ["type,date,user,email,detail,montant_fcfa,statut,id"];
    for (const o of data.orders) {
      let items = "";
      try { items = (JSON.parse(o.items) as { name?: string; qty?: number }[]).map((i) => `${i.qty ?? 1}x ${i.name}`).join(" | "); } catch {}
      lines.push(["commande", o.created_at, o.user_name, o.user_email, items, o.total, o.status, o.id].map(esc).join(","));
    }
    for (const r of data.reservations) {
      lines.push(["reservation", r.created_at, r.user_name, r.user_email, `${r.resto} ${r.date} ${r.slot} ${r.guests}p`, "", r.status ?? "", r.id].map(esc).join(","));
    }
    for (const tk of data.tickets) {
      lines.push(["billet", tk.created_at, tk.user_name, tk.user_email, `${tk.title} ${tk.day ?? ""} ${tk.month ?? ""}`, tk.price ?? "", tk.status ?? "", tk.id].map(esc).join(","));
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tadaa-transactions.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const deleteAvis = async (id: number) => {
    if (!window.confirm(t("adm.avisDelConfirm"))) return;
    const res = await fetch(`/api/admin/avis/${id}`, { method: "DELETE" });
    if (res.ok) setData((prev) => prev && { ...prev, avis: prev.avis.filter((a) => a.id !== id) });
  };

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
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <h1>{t("menu.admin")}</h1>
          <p>{state === "guest" ? t("adm.gateGuest") : t("adm.gateDenied")}</p>
          {state === "guest" && <a className="btn btn-primary btn-lg" style={{ marginTop: 20 }} href="/connexion">{t("adm.login")}</a>}
        </div>
      </section>
    );
  }

  const { stats } = data;
  const cards = [
    { n: stats.users, l: t("adm.statUsers"), ico: "user" },
    { n: stats.missions, l: t("adm.statMissions"), ico: "wrench" },
    { n: stats.subs, l: t("adm.statSubs"), ico: "bell" },
    { n: stats.avis, l: t("adm.statAvis"), ico: "star" },
    { n: stats.reservations, l: t("adm.statResas"), ico: "calendarCheck" },
    { n: stats.tickets, l: t("adm.statTickets"), ico: "cal" },
    { n: stats.rsvps, l: t("adm.statRsvps"), ico: "user" },
    { n: stats.orders, l: t("adm.statOrders"), ico: "cart" },
    { n: stats.messages, l: t("adm.statMessages"), ico: "chat" },
    { n: stats.sessions, l: t("adm.statSessions"), ico: "shield" },
  ];

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <h1>{t("adm.title")}</h1>
          <p>{t("adm.subtitle")}</p>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          <div className="profile-meta" style={{ marginBottom: 8 }}>
            {cards.map((c) => <span key={c.l}><b>{c.n}</b> <Icon name={c.ico} size={13} /> {c.l}</span>)}
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginBottom: 24 }} onClick={exportTransactions}>⬇ {t("adm.exportCsv")}</button>

          <h2>{t("adm.users")} ({data.users.length})</h2>
          {data.users.map((u) => {
            const draft = roleDraft[u.id] ?? { role: u.role, proId: u.pro_id ?? PROS[0]?.id ?? "" };
            const dirty = draft.role !== u.role || (draft.role === "pro" && draft.proId !== u.pro_id);
            return (
              <div className="mini-card" key={u.id}>
                <div className="mc-top">
                  <div><b>{u.name}</b><div className="mc-sub">{u.email} · {fmtDate(u.created_at)}{u.pro_id ? ` · ${u.pro_id}` : ""}</div></div>
                  <span className={`badge${u.role === "admin" ? " new" : ""}`}>{t(ROLE_LABEL[u.role] ?? "adm.roleUser")}</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <select
                    value={draft.role}
                    onChange={(e) => setRoleDraft((p) => ({ ...p, [u.id]: { ...draft, role: e.target.value } }))}
                    style={{ padding: "8px 10px", borderRadius: 10, border: "2px solid var(--line)", font: "700 13px Inter", background: "var(--card)" }}
                    aria-label={t("adm.roleLabel", { name: u.name })}
                  >
                    <option value="user">{t("adm.roleUser")}</option>
                    <option value="pro">{t("adm.rolePro")}</option>
                    <option value="admin">{t("adm.roleAdmin")}</option>
                  </select>
                  {draft.role === "pro" && (
                    <select
                      value={draft.proId}
                      onChange={(e) => setRoleDraft((p) => ({ ...p, [u.id]: { ...draft, proId: e.target.value } }))}
                      style={{ padding: "8px 10px", borderRadius: 10, border: "2px solid var(--line)", font: "700 13px Inter", background: "var(--card)", maxWidth: 180 }}
                      aria-label={t("adm.proProfile", { name: u.name })}
                    >
                      {PROS.map((p) => <option key={p.id} value={p.id}>{p.name} · {dt(p.job, lang)}</option>)}
                    </select>
                  )}
                  {dirty && (
                    <button className="btn btn-primary btn-sm" disabled={busy === u.id} onClick={() => setUserRole(u.id)}>
                      {busy === u.id ? "…" : t("adm.apply")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>{t("adm.missions")} ({data.missions.length})</h2>
          {data.missions.map((m) => (
            <div className="mini-card" key={m.id}>
              <div className="mc-top">
                <div><b>{m.description}</b><div className="mc-sub">{m.user_name ?? t("adm.guest")} · {fmtDate(m.created_at)} · {m.pay_method ? dt(m.pay_method, lang) : ""}</div></div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  {m.estimation != null && <div className="price">{formatFCFA(m.estimation, lang)}</div>}
                  <div className="mc-sub">{m.code}</div>
                  <select
                    value={m.status ?? "ouverte"}
                    onChange={(e) => setMissionStatus(m.id, e.target.value)}
                    style={{ padding: "4px 8px", borderRadius: 8, border: "2px solid var(--line)", font: "700 12px Inter", background: "var(--card)", marginTop: 4 }}
                    aria-label={t("adm.missionStatus", { id: m.code })}
                  >
                    <option value="ouverte">{t("page.stOuverte")}</option>
                    <option value="acceptee">{t("page.stAcceptee")}</option>
                    <option value="refusee">{t("page.stRefusee")}</option>
                    <option value="terminee">{t("page.stTerminee")}</option>
                    <option value="annulee">{t("page.stAnnulee")}</option>
                  </select>
                </div>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("adm.orders")} ({data.orders.length})</h2>
          {data.orders.length === 0 && <div className="mini-card"><p className="mc-sub">{t("adm.empty")}</p></div>}
          {data.orders.map((o) => {
            let items: { name?: string; qty?: number; price?: number }[] = [];
            try { items = JSON.parse(o.items); } catch { /* ignore */ }
            return (
              <div className="mini-card" key={o.id}>
                <div className="mc-top">
                  <div>
                    <b>{o.user_name ?? t("adm.guestShort")}</b>
                    <div className="mc-sub">{o.user_email ?? ""} · {fmtDate(o.created_at)} · {o.id}</div>
                    <div className="mc-sub" style={{ marginTop: 4 }}>
                      {items.map((it, i) => `${it.qty ?? 1}× ${it.name ?? "?"}`).join(" · ")}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flex: "none" }}>
                    <div className="price">{formatFCFA(o.total, lang)}</div>
                    <select
                      value={o.status}
                      onChange={(e) => setOrderStatus(o.id, e.target.value)}
                      style={{ padding: "4px 8px", borderRadius: 8, border: "2px solid var(--line)", font: "700 12px Inter", background: "var(--card)" }}
                      aria-label={t("adm.orderStatus", { id: o.id })}
                    >
                      <option value="envoyee">{t("adm.stEnvoyee")}</option>
                      <option value="preparee">{t("adm.stPreparee")}</option>
                      <option value="livree">{t("adm.stLivree")}</option>
                      <option value="annulee">{t("adm.stAnnulee")}</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>{t("adm.reservations")} ({data.reservations.length})</h2>
          {data.reservations.length === 0 && <div className="mini-card"><p className="mc-sub">{t("adm.empty")}</p></div>}
          {data.reservations.map((r) => (
            <div className="mini-card" key={r.id}>
              <div className="mc-top">
                <div>
                  <b>{r.resto}</b>
                  <div className="mc-sub">{r.user_name ?? t("adm.guestShort")} · {fmtDate(r.created_at)} · {r.id}</div>
                </div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  <div className="price">{t("page.guestsShort", { n: String(r.guests) })}</div>
                  <div className="mc-sub">{r.date} · {r.slot}</div>
                  <select
                    value={r.status ?? "confirmee"}
                    onChange={(e) => setResaStatus(r.id, e.target.value)}
                    style={{ padding: "4px 8px", borderRadius: 8, border: "2px solid var(--line)", font: "700 12px Inter", background: "var(--card)", marginTop: 4 }}
                    aria-label={t("adm.resaStatus", { id: r.id })}
                  >
                    <option value="en_attente">{t("adm.stEnAttente")}</option>
                    <option value="confirmee">{t("adm.stConfirmee")}</option>
                    <option value="annulee">{t("adm.stAnnulee")}</option>
                  </select>
                </div>
              </div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("adm.ticketsList")} ({data.tickets.length})</h2>
          {data.tickets.length === 0 && <div className="mini-card"><p className="mc-sub">{t("adm.empty")}</p></div>}
          {data.tickets.map((tk) => (
            <div className="mini-card" key={tk.id}>
              <div className="mc-top">
                <div>
                  <b>{tk.title}</b>
                  <div className="mc-sub">{tk.user_name ?? t("adm.guestShort")} · {fmtDate(tk.created_at)} · {tk.id}</div>
                </div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  {tk.price && <div className="price">{tk.price}</div>}
                  <div className="mc-sub">{[tk.day, tk.month, tk.time].filter(Boolean).join(" ")}</div>
                  <select
                    value={tk.status ?? "valide"}
                    onChange={(e) => setTicketStatus(tk.id, e.target.value)}
                    style={{ padding: "4px 8px", borderRadius: 8, border: "2px solid var(--line)", font: "700 12px Inter", background: "var(--card)", marginTop: 4 }}
                    aria-label={t("adm.tkStatus", { id: tk.id })}
                  >
                    <option value="valide">{t("adm.stValide")}</option>
                    <option value="utilise">{t("adm.stUtilise")}</option>
                    <option value="annule">{t("adm.stAnnule")}</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="compte-col">
          <h2>{t("adm.broadcast")}</h2>
          <div className="mini-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              value={bTitle} onChange={(e) => setBTitle(e.target.value)} maxLength={120}
              placeholder={t("adm.bTitlePh")} aria-label={t("adm.bTitleAria")}
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "700 14px Inter", background: "var(--cream)", color: "var(--ink)" }}
            />
            <textarea
              value={bBody} onChange={(e) => setBBody(e.target.value)} maxLength={500} rows={3}
              placeholder={t("adm.bBodyPh")} aria-label={t("adm.bBodyAria")}
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "600 14px Inter", background: "var(--cream)", color: "var(--ink)", resize: "vertical" }}
            />
            <input
              value={bLink} onChange={(e) => setBLink(e.target.value)} maxLength={60}
              placeholder={t("adm.bLinkPh")} aria-label={t("adm.bLinkAria")}
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "600 13px Inter", background: "var(--cream)", color: "var(--ink)" }}
            />
            <button className="btn btn-primary btn-sm" disabled={bBusy || bTitle.trim().length < 3 || bBody.trim().length < 5} onClick={sendBroadcast}>
              {bBusy ? t("adm.bSending") : t("adm.bSend")}
            </button>
            {bMsg && <p className="mc-sub" style={{ color: "var(--sage)", fontWeight: 800 }}>{bMsg}</p>}
          </div>

          <h2 style={{ marginTop: 24 }}>{t("adm.catalog")}</h2>
          <div className="mini-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className="mc-sub" style={{ fontWeight: 800 }}>{t("adm.catKind")} :</span>
              {(["artisan", "resto", "event", "pro", "cat", "ticker", "article"] as const).map((k) => (
                <button
                  key={k}
                  className={`btn btn-sm ${catKind === k ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => { setCatKind(k); setCatJson(""); setCatForm(null); setCatMode(k === "article" ? "json" : "form"); setCatMsg(""); }}
                >{({ artisan: "Artisans", resto: "Cuisine", event: "Événements", pro: "Pros", cat: "Catégories", ticker: "Ticker", article: "Blog" } as Record<string, string>)[k]}</button>
              ))}
              <span className="mc-sub">{t("adm.catItems", { n: String(catItems.length) })}</span>
            </div>
            <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {catItems.map((it) => {
                const label = String(it.data.name ?? it.data.title ?? it.data.text ?? it.id);
                const sub = String(it.data.craft ?? it.data.cuisine ?? it.data.job ?? it.data.tag ?? "");
                return (
                  <div key={it.id} className="mc-top" style={{ gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ fontSize: 13 }}>{label}</b>
                      <div className="mc-sub" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.id}{sub ? ` · ${sub}` : ""}</div>
                    </div>
                    <button className="icon-btn" title={t("adm.catEdit")} onClick={() => { setCatForm({ ...it.data }); setCatJson(JSON.stringify(it.data, null, 2)); setCatMode(catKind === "article" ? "json" : "form"); setCatMsg(""); }}><Icon name="pencil" size={14} /></button>
                    <button className="icon-btn" title={t("adm.catDel")} onClick={() => deleteCatalogItem(it.id)}><Icon name="trash" size={14} /></button>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {catKind !== "article" && (
                <>
                  <button className={`btn btn-sm ${catMode === "form" ? "btn-primary" : "btn-ghost"}`} onClick={() => setCatMode("form")}>{t("adm.catModeForm")}</button>
                  <button className={`btn btn-sm ${catMode === "json" ? "btn-primary" : "btn-ghost"}`} onClick={() => { setCatMode("json"); if (catForm) setCatJson(JSON.stringify(catForm, null, 2)); }}>{t("adm.catModeJson")}</button>
                </>
              )}
              {catKind !== "article" && !catForm && catMode === "form" && (
                <button className="btn btn-ghost btn-sm" onClick={() => setCatForm({ ...CAT_DEFAULTS[catKind] })}>{t("adm.catNew")}</button>
              )}
            </div>
            {catKind === "article" || catMode === "json" ? (
              <textarea
                value={catJson} onChange={(e) => setCatJson(e.target.value)} rows={5}
                placeholder={catJson ? "" : t("adm.catJsonPh")}
                style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "600 12px Inter, monospace", background: "var(--cream)", color: "var(--ink)", resize: "vertical" }}
              />
            ) : catForm ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 8 }}>
                {CAT_FIELDS[catKind].map((f) => {
                  const v = catForm[f.key];
                  const display = f.type === "csv" && Array.isArray(v) ? v.join(", ") : v ?? "";
                  const inputStyle = { padding: "8px 10px", borderRadius: 10, border: "2px solid var(--line)", font: "600 13px Inter", background: "var(--card)", color: "var(--ink)" };
                  return (
                    <label key={f.key} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 800, color: "var(--ink-soft, #666)" }}>
                      {f.label}
                      {f.type === "textarea" ? (
                        <textarea rows={2} value={String(display)} style={{ ...inputStyle, resize: "vertical" }}
                          onChange={(e) => setCatForm((p) => p && { ...p, [f.key]: e.target.value })} />
                      ) : f.type === "select" ? (
                        <select value={String(display)} style={inputStyle}
                          onChange={(e) => setCatForm((p) => p && { ...p, [f.key]: e.target.value })}>
                          {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input type={f.type === "number" ? "number" : "text"} value={String(display)} style={inputStyle}
                          onChange={(e) => setCatForm((p) => p && { ...p, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
                      )}
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mc-sub">{t("adm.catPick")}</p>
            )}
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button className="btn btn-primary btn-sm" disabled={catBusy || (catMode === "form" ? !catForm : !catJson.trim())} onClick={saveCatalogItem}>
                {catBusy ? "…" : catMode === "form" ? (catForm ? t("adm.catSave") : t("adm.catPick")) : (catJson.trim() ? t("adm.catSave") : t("adm.catNew"))}
              </button>
              {catMsg && <span className="mc-sub" style={{ color: "var(--sage)", fontWeight: 800 }}>{catMsg}</span>}
            </div>
          </div>

          <h2 style={{ marginTop: 24 }}>{t("adm.newsletter")} ({data.subs.length}){" "}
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
          {data.subs.length === 0 && <div className="mini-card"><p className="mc-sub">{t("adm.none")}</p></div>}
          {data.subs.map((s) => (
            <div className="mini-card" key={s.email}>
              <div className="mc-top"><div><b>{s.email}</b><div className="mc-sub">{fmtDate(s.created_at)}</div></div><span className="badge">{t("adm.subscribed")}</span></div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("adm.avis")} ({data.avis.length})</h2>
          {data.avis.map((a) => (
            <div className="mini-card" key={a.id}>
              <div className="mc-top">
                <div style={{ flex: 1 }}><b>{"★".repeat(a.rating)}{"☆".repeat(5 - a.rating)}</b><div className="mc-sub">{a.user_name ?? t("adm.anonymous")} → {avisTargetName(a)} · {fmtDate(a.created_at)}</div></div>
                <button className="icon-btn" title={t("adm.catDel")} onClick={() => deleteAvis(a.id)}><Icon name="trash" size={14} /></button>
              </div>
              <p className="mc-sub" style={{ marginTop: 6 }}>{a.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
