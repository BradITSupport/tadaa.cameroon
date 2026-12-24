"use client";

import { useState } from "react";
import { PROS, formatFCFA, type Pro } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import Stars from "@/components/Stars";
import { Icon } from "@/components/Icon";
import { useCatalog } from "@/lib/useCatalog";

const SIB_PAGES: [string, string][] = [
  ["/restaurants", "nav.cuisine"],
  ["/artisans", "nav.artisans"],
  ["/evenements", "nav.events"],
  ["/services", "nav.services"],
];

function ProModal({ p, onClose }: { p: Pro; onClose: () => void }) {
  const { t, lang } = useLang();
  const photos = [0, 1, 2, 3].map((i) =>
    p.img && i === 0 ? p.img : `https://picsum.photos/seed/tadaa-pro-${p.id}-${i + 1}/900/420`);
  return (
    <div className="modal-back on" onClick={onClose} role="dialog" aria-modal="true" aria-label={p.name}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

        <div className="ph-carousel">
          <div className="ph-scroll">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt={`${p.name} — ${i + 1}`} loading="lazy"
                onError={(e) => { e.currentTarget.style.display = "none"; }} />
            ))}
          </div>
          <span className="ph-hint">{t("det.swipePhotos")}</span>
        </div>

        <h2>{p.name}</h2>
        <p className="sub">{dt(p.job, lang)} · <Stars rating={p.rating} /> {p.rating} ({p.reviews} {t("det.reviewsCount")}) · {p.years} {t("det.yearsExp")}</p>
        <div className="pro-badges" style={{ marginBottom: 14 }}>
          {p.badges.map((b) => <span key={b} className="badge">{dt(b, lang)}</span>)}
        </div>
        <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>{t("det.services")}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
          {p.services.map((sv) => <span key={sv} className="chip on" style={{ cursor: "default" }}>{dt(sv, lang)}</span>)}
        </div>

        <div className="summary-box">
          <div className="line"><span>{t("det.priceHint")}</span><span>{t("wiz.fromPrice")} {formatFCFA(p.priceFrom, lang)}</span></div>
          <div className="line"><span>{t("det.zone")}</span><span>{t("det.zoneVal")}</span></div>
          <div className="line"><span>{t("det.file")}</span><span>{t("det.fileVal")}</span></div>
        </div>
        <a className="btn btn-primary btn-lg" style={{ width: "100%", textAlign: "center", textDecoration: "none" }} href={`/?mission=${p.id}`}>
          {t("det.askMission")}
        </a>
        <a href="/pro" style={{ display: "block", textAlign: "center", marginTop: 10, fontSize: 13, fontWeight: 700, color: "var(--brand-trust)" }}>
          {t("services.becomePro")}
        </a>
      </div>
    </div>
  );
}

export default function ServicesPage() {
  const { t, lang } = useLang();
  useCatalog();
  const [open, setOpen] = useState<Pro | null>(null);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <span className="badge gold">{t("nav.services")}</span>
          <h1>{t("sec.services.t")}</h1>
          <p>{t("services.sub")}</p>
          <div className="sib-links">
            <span>{t("sib.explore")}</span>
            {SIB_PAGES.filter(([href]) => href !== "/services").map(([href, key]) => (
              <a key={href} href={href}>{t(key)}</a>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="resto-grid">
          {PROS.map((p) => (
            <button key={p.id} className="resto-card" onClick={() => setOpen(p)}>
              <div className="resto-photo" style={{ background: p.bg }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img || `https://picsum.photos/seed/tadaa-pro-${p.id}-1/640/400`} alt={p.name} loading="lazy"
                  onError={(e) => { e.currentTarget.style.display = "none"; }} />
              </div>
              <div className="resto-body">
                <b>{p.name}</b>
                <span className="mc-sub">{dt(p.job, lang)} · <Stars rating={p.rating} /> {p.rating} ({p.reviews})</span>
                <span className="mc-sub">{p.years} {t("det.yearsExp")} · {t("wiz.fromPrice")} {formatFCFA(p.priceFrom, lang)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {open && <ProModal p={open} onClose={() => setOpen(null)} />}
    </>
  );
}
