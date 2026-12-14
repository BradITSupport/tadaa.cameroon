"use client";

import { useEffect, useState } from "react";
import { PROS, formatFCFA } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";

type AdminData = {
  stats: { users: number; missions: number; subs: number; avis: number; sessions: number; reservations: number; tickets: number; rsvps: number; orders: number; messages: number };
  users: { id: string; name: string; email: string; role: string; pro_id: string | null; created_at: string }[];
  missions: { id: string; code: string; type: string | null; description: string; date: string | null; pay_method: string | null; estimation: number | null; status?: string; created_at: string; user_name: string | null }[];
  subs: { email: string; created_at: string }[];
  avis: { id: number; pro_id: string; rating: number; comment: string; created_at: string; user_name: string | null }[];
};

const ROLE_LABEL: Record<string, string> = { user: "adm.roleUser", pro: "adm.rolePro", admin: "adm.roleAdmin" };

export default function AdminPage() {
  const { t, lang } = useLang();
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
    { n: stats.users, l: t("adm.statUsers"), ico: "👥" },
    { n: stats.missions, l: t("adm.statMissions"), ico: "🛠️" },
    { n: stats.subs, l: t("adm.statSubs"), ico: "📧" },
    { n: stats.avis, l: t("adm.statAvis"), ico: "⭐" },
    { n: stats.reservations, l: t("adm.statResas"), ico: "🍽️" },
    { n: stats.tickets, l: t("adm.statTickets"), ico: "🎟️" },
    { n: stats.rsvps, l: t("adm.statRsvps"), ico: "🙋" },
    { n: stats.orders, l: t("adm.statOrders"), ico: "🧺" },
    { n: stats.messages, l: t("adm.statMessages"), ico: "💬" },
    { n: stats.sessions, l: t("adm.statSessions"), ico: "🔑" },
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
          <div className="profile-meta" style={{ marginBottom: 24 }}>
            {cards.map((c) => <span key={c.l}><b>{c.n}</b> {c.ico} {c.l}</span>)}
          </div>

          <h2>{t("adm.users")} ({data.users.length})</h2>
          {data.users.map((u) => {
            const draft = roleDraft[u.id] ?? { role: u.role, proId: u.pro_id ?? PROS[0].id };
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
                    style={{ padding: "8px 10px", borderRadius: 10, border: "2px solid var(--line)", font: "700 13px 'Nunito'", background: "var(--card)" }}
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
                      style={{ padding: "8px 10px", borderRadius: 10, border: "2px solid var(--line)", font: "700 13px 'Nunito'", background: "var(--card)", maxWidth: 180 }}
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
                <div><b>{m.description}</b><div className="mc-sub">{m.user_name ?? t("adm.guest")} · {fmtDate(m.created_at)} · {m.pay_method ? dt(m.pay_method, lang) : ""}{m.status && m.status !== "ouverte" ? ` · ${m.status}` : ""}</div></div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  {m.estimation != null && <div className="price">{formatFCFA(m.estimation, lang)}</div>}
                  <div className="mc-sub">{m.code}</div>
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
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "700 14px 'Nunito'", background: "var(--cream)", color: "var(--ink)" }}
            />
            <textarea
              value={bBody} onChange={(e) => setBBody(e.target.value)} maxLength={500} rows={3}
              placeholder={t("adm.bBodyPh")} aria-label={t("adm.bBodyAria")}
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "600 14px 'Nunito'", background: "var(--cream)", color: "var(--ink)", resize: "vertical" }}
            />
            <input
              value={bLink} onChange={(e) => setBLink(e.target.value)} maxLength={60}
              placeholder={t("adm.bLinkPh")} aria-label={t("adm.bLinkAria")}
              style={{ padding: "10px 14px", borderRadius: 12, border: "2px solid var(--line)", font: "600 13px 'Nunito'", background: "var(--cream)", color: "var(--ink)" }}
            />
            <button className="btn btn-primary btn-sm" disabled={bBusy || bTitle.trim().length < 3 || bBody.trim().length < 5} onClick={sendBroadcast}>
              {bBusy ? t("adm.bSending") : t("adm.bSend")}
            </button>
            {bMsg && <p className="mc-sub" style={{ color: "var(--sage)", fontWeight: 800 }}>{bMsg}</p>}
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
                <div><b>{"★".repeat(a.rating)}{"☆".repeat(5 - a.rating)}</b><div className="mc-sub">{a.user_name ?? t("adm.anonymous")} → {PROS.find((p) => p.id === a.pro_id)?.name ?? a.pro_id} · {fmtDate(a.created_at)}</div></div>
              </div>
              <p className="mc-sub" style={{ marginTop: 6 }}>{a.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
