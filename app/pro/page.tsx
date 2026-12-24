"use client";

import { useEffect, useState } from "react";
import { PROS, formatFCFA } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import Stars from "@/components/Stars";
import { Icon } from "@/components/Icon";
import MessagesPanel from "@/components/MessagesPanel";
import { useCatalog } from "@/lib/useCatalog";
import SubNav from "@/components/SubNav";

type User = { id: string; name: string; email: string; role?: string; pro_id?: string | null };
type Conv = { missionId: string; code: string; proId: string | null; status: string | null; msgCount: number; unread: number; lastBody: string | null; lastAt: string | null; proName: string; peerName: string };
type Mission = {
  id: string; code: string; description: string; type?: string; creneau?: string;
  date?: string; payMethod?: string; estimation?: number | null; status?: string; clientName?: string | null; proId?: string | null; open?: boolean; createdAt: string;
};

const STATUS_LABEL: Record<string, { key: string; cls: string }> = {
  ouverte: { key: "pp.stEnAttente", cls: "" },
  acceptee: { key: "pp.stAcceptee", cls: "acceptee" },
  refusee: { key: "pp.stRefusee", cls: "refusee" },
  terminee: { key: "pp.stTerminee", cls: "acceptee" },
  annulee: { key: "pp.stAnnulee", cls: "refusee" },
};
type Avis = { id: number; proId: string; rating: number; comment: string; userName?: string; createdAt: string };

export default function ProPage() {
  const { t, lang } = useLang();
  useCatalog();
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
          setAvis((Array.isArray(d3?.avis) ? d3.avis : []).filter((a: Avis & { targetKind?: string }) => a.proId === u.pro_id && (a.targetKind ?? "pro") === "pro"));
        }).catch(() => {});
        refreshConvs();
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="wrap" style={{ padding: "120px 24px" }}><div className="skel skel-row" /></div>;

  // Pas connecté ou pas pro → on propose le parcours
  if (!user || user.role !== "pro") {
    return (
      <>
      <SubNav current="/pro" />
      <section className="page-hero">
        <div className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("pp.back")}</a>
          <h1>{t("pp.title")}</h1>
          <p>{user ? t("pp.gateMember") : t("pp.gateGuest")}</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 24, flexWrap: "wrap" }}>
            {user ? (
              <a className="btn btn-primary btn-lg" href="/inscription?role=pro">{t("pp.createPro")}</a>
            ) : (
              <>
                <a className="btn btn-primary btn-lg" href="/connexion">{t("pp.login")}</a>
                <a className="btn btn-ghost btn-lg" href="/inscription?role=pro">{t("pp.become")}</a>
              </>
            )}
          </div>
        </div>
      </section>
      </>
    );
  }

  const pro = PROS.find((p) => p.id === user.pro_id);
  const activeMissions = missions.filter((m) => m.status !== "refusee" && m.status !== "annulee");
  const totalEst = activeMissions.reduce((n, m) => n + (m.estimation ?? 0), 0);
  const avgRating = avis.length ? avis.reduce((n, a) => n + a.rating, 0) / avis.length : null;

  return (
    <>
      <SubNav current="/pro" />
      <div className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("pp.back")}</a>
          <div className="profile-card">
            <div className="profile-ava" style={pro ? { background: pro.bg } : undefined}>{pro?.img ? <img className="ava-img" src={pro.img} alt="" /> : (pro?.emoji ?? "🛠")}</div>
            <div>
              <h1>{pro?.name ?? user.name} · {pro ? dt(pro.job, lang) : "Pro"}</h1>
              <p className="sub">{user.email} · {t("pp.verifiedSub")} · {pro ? t("pp.yearsExp", { n: String(pro.years) }) : t("pp.proPlan")}</p>
              <div className="profile-meta">
                <span><b>{missions.length}</b> {t("pp.missionsCount")}</span>
                <span><b>{avis.length}</b> {t("pp.avisCount")}</span>
                {avgRating != null && <span><b><Icon name="star" size={13} /> {avgRating.toFixed(1)}</b> {t("pp.avgRating")}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap compte-grid">
        <div className="compte-col">
          {convs.length > 0 && (
            <>
              <h2>{t("pp.clientMsgs")}</h2>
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
          <h2>{t("pp.missions")}</h2>
          {missions.length === 0 && (
            <div className="mini-card"><p className="mc-sub">{t("pp.missionsEmpty")}</p></div>
          )}
          {missions.map((m) => {
            const st = STATUS_LABEL[m.status ?? "ouverte"] ?? STATUS_LABEL.ouverte;
            return (
              <div className="mini-card" key={m.id}>
                <div className="mc-top">
                  <div>
                    <b>{m.description}</b>
                    <div className="mc-sub">
                      {m.clientName ?? t("pp.aClient")} · {m.id} · {new Date(m.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR")}
                      {m.creneau ? ` · ${dt(m.creneau, lang)}` : ""}{m.date ? ` · ${m.date}` : ""}{m.payMethod ? ` · ${dt(m.payMethod, lang)}` : ""}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flex: "none" }}>
                    {m.estimation != null && <div className="price">{formatFCFA(m.estimation, lang)}</div>}
                    <span className={`status-chip ${st.cls}`} style={{ marginTop: 4, display: "inline-block" }}>{t(st.key)}</span>
                    <div style={{ marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}>
                      <button className="code-mini" title={t("miss.copyTitle")}
                        onClick={() => { navigator.clipboard?.writeText(m.code).catch(() => {}); }}>{m.code}</button>
                      {!m.open && !["annulee", "refusee"].includes(m.status ?? "ouverte") && (
                        <button className="icon-btn" title={t("pp.contactClient", { name: m.clientName ?? t("pp.theClient") })}
                          aria-label={t("pp.contactClient", { name: t("pp.theClient") })}
                          onClick={() => setChat({ id: m.id, code: m.code, peer: m.clientName ?? t("pp.theClient") })}><Icon name="chat" size={15} /></button>
                      )}
                    </div>
                  </div>
                </div>
                {(m.status ?? "ouverte") === "ouverte" && (m.open ? (
                  <div style={{ marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "acceptee")}>{t("pp.claim")}</button>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "acceptee")}>{t("pp.accept")}</button>
                    <button className="btn btn-ghost btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "refusee")}>{t("pp.refuse")}</button>
                  </div>
                ))}
                {m.status === "acceptee" && (
                  <div style={{ marginTop: 10 }}>
                    <button className="btn btn-ghost btn-sm" disabled={busy === m.id} onClick={() => setStatus(m.id, "terminee")}>{t("pp.doneMission")}</button>
                  </div>
                )}
              </div>
            );
          })}

          <h2 style={{ marginTop: 28 }}>{t("pp.revenue")}</h2>
          <div className="mini-card">
            <div className="mc-top">
              <div><b>{formatFCFA(totalEst, lang)}</b><div className="mc-sub">{t("pp.revenueSub", { n: String(activeMissions.length) })}</div></div>
              <span className="badge">{t("pp.fCFA")}</span>
            </div>
          </div>
        </div>

        <div className="compte-col">
          <h2>{t("pp.avisReceived")}</h2>
          {avis.length === 0 && <div className="mini-card"><p className="mc-sub">{t("pp.avisEmpty")}</p></div>}
          {avis.map((a) => (
            <div className="review-card" key={a.id} style={{ marginBottom: 12 }}>
              <div className="review-head">
                <div className="review-ava" style={{ background: "linear-gradient(135deg,#E9C46A,#E76F51)" }}>{(a.userName ?? "?").charAt(0).toUpperCase()}</div>
                <div><b style={{ fontSize: 15 }}>{a.userName ?? t("pp.aClient")}</b><Stars rating={a.rating} style={{ fontSize: 13, display: "block", marginTop: 2 }} /></div>
              </div>
              <p>&laquo;&nbsp;{a.comment}&nbsp;&raquo;</p>
              <div className="mc-sub" style={{ marginTop: 6 }}>{new Date(a.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", { day: "numeric", month: "long", year: "numeric" })}</div>
            </div>
          ))}

          <h2 style={{ marginTop: 28 }}>{t("pp.settings")}</h2>
          <div className="mini-card">
            <div className="mc-top"><div><b>{t("pp.visibility")}</b><div className="mc-sub">Akwa · Bonanjo · Bali · Makepe · Centre</div></div><span className="badge">{t("pp.active")}</span></div>
          </div>
          <div className="mini-card">
            <div className="mc-top"><div><b>{t("pp.proPlan")}</b><div className="mc-sub">{t("pp.subDesc")}</div></div><span className="price">{t("pp.subActive")}</span></div>
          </div>
          <a className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} href="/compte">{t("pp.backToMember")}</a>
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
