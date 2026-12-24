"use client";

import { useState } from "react";
import { ITEM_ZONE, RESTAURANTS, formatFCFA, type Restaurant } from "@/lib/data";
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

function RestoPhoto({ r, seedIdx = 0 }: { r: Restaurant; seedIdx?: number }) {
  const src = r.img || `https://picsum.photos/seed/tadaa-resto-${r.id}-${seedIdx}/640/400`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={r.name} loading="lazy"
      onError={(e) => { e.currentTarget.style.display = "none"; }} />
  );
}

function RestoModal({ r, onClose }: { r: Restaurant; onClose: () => void }) {
  const { t, lang } = useLang();
  const zone = ITEM_ZONE[r.id];
  const photos = [0, 1, 2, 3].map((i) =>
    r.img && i === 0 ? r.img : `https://picsum.photos/seed/tadaa-resto-${r.id}-${i + 1}/900/420`);
  return (
    <div className="modal-back on" onClick={onClose} role="dialog" aria-modal="true" aria-label={r.name}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

        <div className="ph-carousel">
          <div className="ph-scroll">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt={`${r.name} — ${i + 1}`} loading="lazy"
                onError={(e) => { e.currentTarget.style.display = "none"; }} />
            ))}
          </div>
          <span className="ph-hint">{t("det.swipePhotos")}</span>
        </div>

        <h2>{r.name}</h2>
        <p className="sub">{dt(r.cuisine, lang)} · <Stars rating={r.rating} /> {r.rating} ({r.reviews} {t("det.reviewsCount")}) · {r.open}</p>
        <div className="rest-dish" style={{ margin: "0 0 18px" }}><b>{t("footer.menuOfDay")}:</b> {dt(r.dish, lang)} · {formatFCFA(r.dishPrice, lang)}</div>

        <div className="loc-card">
          <span className="loc-ico"><Icon name="pin" size={20} /></span>
          <div className="loc-body">
            <b>{r.name}</b>
            <span className="muted" style={{ fontSize: 13 }}>{zone && zone !== "Tous" ? `${dt(zone, lang)} · ` : ""}Douala</span>
            <div className="loc-infos">
              <span className="loc-info">{dt(r.cuisine, lang)}</span>
              <span className="loc-info">{r.open}</span>
              <span className="loc-info">{dt(r.dish, lang)}</span>
            </div>
            <a className="loc-route"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} Douala`)}`}
              target="_blank" rel="noopener noreferrer">
              <Icon name="nav" size={14} /> {t("loc.route")}
            </a>
          </div>
        </div>

        <div className="summary-box">
          <div className="line"><span>{t("det.bookingFree")}</span><span>{t("det.bookingVal")}</span></div>
          <div className="line"><span>{t("det.hours")}</span><span>{r.open}</span></div>
        </div>
        <a className="btn btn-primary btn-lg" style={{ width: "100%", textAlign: "center", textDecoration: "none" }} href={`/?reserve=${r.id}`}>
          {t("resto.reserve")}
        </a>
      </div>
    </div>
  );
}

export default function RestaurantsPage() {
  const { t, lang } = useLang();
  useCatalog();
  const [open, setOpen] = useState<Restaurant | null>(null);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <span className="badge gold">{t("nav.cuisine")}</span>
          <h1>{t("resto.title")}</h1>
          <p>{t("resto.sub")}</p>
          <div className="sib-links">
            <span>{t("sib.explore")}</span>
            {SIB_PAGES.filter(([href]) => href !== "/restaurants").map(([href, key]) => (
              <a key={href} href={href}>{t(key)}</a>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="resto-grid">
          {RESTAURANTS.map((r) => {
            const zone = ITEM_ZONE[r.id];
            return (
              <button key={r.id} className="resto-card" onClick={() => setOpen(r)}>
                <div className="resto-photo" style={{ background: r.bg }}>
                  <RestoPhoto r={r} />
                </div>
                <div className="resto-body">
                  <b>{r.name}</b>
                  <span className="mc-sub">{dt(r.cuisine, lang)} · <Stars rating={r.rating} /> {r.rating} ({r.reviews})</span>
                  <span className="mc-sub">
                    {zone && zone !== "Tous" ? <>{dt(zone, lang)} · </> : null}{r.open}
                  </span>
                  <span className="resto-dish"><b>{t("footer.menuOfDay")}:</b> {dt(r.dish, lang)} · {formatFCFA(r.dishPrice, lang)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {open && <RestoModal r={open} onClose={() => setOpen(null)} />}
    </>
  );
}
