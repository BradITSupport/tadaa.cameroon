"use client";

import { useState } from "react";
import { ARTISANS, ITEM_ZONE, type Artisan } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import Stars from "@/components/Stars";
import { Icon } from "@/components/Icon";
import EditorialArtwork from "@/components/EditorialArtwork";
import { useCatalog } from "@/lib/useCatalog";
import SubNav, { SubFooter } from "@/components/SubNav";

function ArtisanModal({ a, onClose }: { a: Artisan; onClose: () => void }) {
  const { t, lang } = useLang();
  const zone = ITEM_ZONE[a.id];
  return (
    <div className="modal-back on" onClick={onClose} role="dialog" aria-modal="true" aria-label={a.name}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

        <EditorialArtwork src={a.img} alt={a.name} emoji={a.emoji} background={a.bg} label={dt(a.craft, lang)} className="modal-artwork" />

        <h2>{a.name}</h2>
        <p className="sub">{dt(a.craft, lang)} · <Stars rating={a.rating} /> {a.rating} ({a.reviews} {t("det.reviewsCount")})</p>
        <p style={{ marginBottom: 18 }}>{dt(a.desc, lang)}</p>

        <div className="loc-card">
          <span className="loc-ico"><Icon name="pin" size={20} /></span>
          <div className="loc-body">
            <b>{a.name}</b>
            <span className="muted" style={{ fontSize: 13 }}>{zone && zone !== "Tous" ? `${dt(zone, lang)} · ` : ""}Douala</span>
            <div className="loc-infos">
              <span className="loc-info">{dt(a.craft, lang)}</span>
              <span className="loc-info">{dt(a.priceLabel, lang)}</span>
            </div>
            <a className="loc-route"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.name} ${zone && zone !== "Tous" ? zone : ""} Douala`)}`}
              target="_blank" rel="noopener noreferrer">
              <Icon name="nav" size={14} /> {t("loc.route")}
            </a>
          </div>
        </div>

        <div className="summary-box">
          <div className="line"><span>{t("det.from")}</span><span>{dt(a.priceLabel, lang)}</span></div>
          <div className="line"><span>{t("det.craft")}</span><span>{t("det.craftVal")}</span></div>
          <div className="line"><span>{t("det.delivery")}</span><span>{t("det.deliveryVal")}</span></div>
        </div>
        <a className="btn btn-primary btn-lg" style={{ width: "100%", textAlign: "center", textDecoration: "none" }} href={`/?cart=${a.id}`}>
          {t("artisans.order")}
        </a>
      </div>
    </div>
  );
}

export default function ArtisansPage() {
  const { t, lang } = useLang();
  useCatalog();
  const [open, setOpen] = useState<Artisan | null>(null);

  return (
    <>
      <SubNav current="/artisans" />
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <span className="badge gold">{t("nav.artisans")}</span>
          <h1>{t("sec.artisans.t")}</h1>
          <p>{t("artisans.sub")}</p>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="resto-grid">
          {ARTISANS.map((a) => {
            const zone = ITEM_ZONE[a.id];
            return (
              <button key={a.id} className="resto-card" onClick={() => setOpen(a)}>
                <div className="resto-photo" style={{ background: a.bg }}>
                  <EditorialArtwork src={a.img} alt={a.name} emoji={a.emoji} background={a.bg} label={dt(a.craft, lang)} className="product-artwork" />
                </div>
                <div className="resto-body">
                  <b>{a.name}</b>
                  <span className="mc-sub">{dt(a.craft, lang)} · <Stars rating={a.rating} /> {a.rating} ({a.reviews})</span>
                  <span className="mc-sub">
                    {zone && zone !== "Tous" ? <>{dt(zone, lang)} · </> : null}{dt(a.priceLabel, lang)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

            <SubFooter />

      {open && <ArtisanModal a={open} onClose={() => setOpen(null)} />}
    </>
  );
}
