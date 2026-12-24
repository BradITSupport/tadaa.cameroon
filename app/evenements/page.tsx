"use client";

import { useState } from "react";
import { EVENTS, ITEM_ZONE, type EventItem } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";
import { useCatalog } from "@/lib/useCatalog";
import { downloadICSFile } from "@/lib/ics";

const SIB_PAGES: [string, string][] = [
  ["/restaurants", "nav.cuisine"],
  ["/artisans", "nav.artisans"],
  ["/evenements", "nav.events"],
  ["/services", "nav.services"],
];

function EventModal({ e, onClose }: { e: EventItem; onClose: () => void }) {
  const { t, lang } = useLang();
  const zone = ITEM_ZONE[e.id];
  const photos = [0, 1, 2, 3].map((i) =>
    e.img && i === 0 ? e.img : `https://picsum.photos/seed/tadaa-event-${e.id}-${i + 1}/900/420`);
  return (
    <div className="modal-back on" onClick={onClose} role="dialog" aria-modal="true" aria-label={dt(e.title, lang)}>
      <div className="modal" onClick={(ev) => ev.stopPropagation()}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

        <div className="ph-carousel">
          <div className="ph-scroll">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt={`${dt(e.title, lang)} — ${i + 1}`} loading="lazy"
                onError={(ev) => { ev.currentTarget.style.display = "none"; }} />
            ))}
          </div>
          <span className="ph-hint">{t("det.swipePhotos")}</span>
        </div>

        <h2>{dt(e.title, lang)}</h2>
        <p className="sub">{e.day} {dt(e.month, lang)} · {e.time} · {dt(e.where, lang)}</p>
        <p style={{ marginBottom: 18 }}>{e.going} {t("det.people")}</p>

        <div className="loc-card">
          <span className="loc-ico"><Icon name="pin" size={20} /></span>
          <div className="loc-body">
            <b>{dt(e.where, lang)}</b>
            <span className="muted" style={{ fontSize: 13 }}>{zone && zone !== "Tous" ? `${dt(zone, lang)} · ` : ""}Douala</span>
            <div className="loc-infos">
              <span className="loc-info">{e.day} {dt(e.month, lang)} · {e.time}</span>
              <span className="loc-info">{dt(e.tag, lang)}</span>
              <span className="loc-info">{e.price ?? t("det.free")}</span>
            </div>
            <a className="loc-route"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.where} Douala`)}`}
              target="_blank" rel="noopener noreferrer">
              <Icon name="nav" size={14} /> {t("loc.route")}
            </a>
          </div>
        </div>

        <div className="summary-box">
          <div className="line"><span>{t("det.price")}</span><span>{e.price ?? t("det.free")}</span></div>
          <div className="line"><span>{t("det.category")}</span><span>{dt(e.tag, lang)}</span></div>
          <div className="line"><span>{t("det.access")}</span><span>{t("det.accessVal")}</span></div>
        </div>
        <a className="btn btn-primary btn-lg" style={{ width: "100%", textAlign: "center", textDecoration: "none" }} href={`/?event=${e.id}`}>
          {e.price ? t("det.bookSeat") : t("det.join")}
        </a>
        <button className="btn btn-ghost btn-lg" style={{ width: "100%" }} onClick={() => downloadICSFile(e)}>
          {t("det.ics")}
        </button>
      </div>
    </div>
  );
}

export default function EvenementsPage() {
  const { t, lang } = useLang();
  useCatalog();
  const [open, setOpen] = useState<EventItem | null>(null);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <span className="badge gold">{t("nav.events")}</span>
          <h1>{t("sec.events.t")}</h1>
          <p>{t("events.sub")}</p>
          <div className="sib-links">
            <span>{t("sib.explore")}</span>
            {SIB_PAGES.filter(([href]) => href !== "/evenements").map(([href, key]) => (
              <a key={href} href={href}>{t(key)}</a>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="resto-grid">
          {EVENTS.map((e) => {
            const zone = ITEM_ZONE[e.id];
            return (
              <button key={e.id} className="resto-card" onClick={() => setOpen(e)}>
                <div className="resto-photo evo-photo" style={{ background: e.bg }}>
                  {e.img
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={e.img} alt={dt(e.title, lang)} loading="lazy" />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={`https://picsum.photos/seed/tadaa-event-${e.id}-1/640/400`} alt={dt(e.title, lang)} loading="lazy" />}
                  <span className="ev-date"><b>{e.day}</b><span>{dt(e.month, lang)}</span></span>
                </div>
                <div className="resto-body">
                  <b>{dt(e.title, lang)}</b>
                  <span className="mc-sub">{e.time} · {dt(e.where, lang)}</span>
                  <span className="mc-sub">
                    {zone && zone !== "Tous" ? <>{dt(zone, lang)} · </> : null}
                    <span className={`badge${e.tagType === "free" ? "" : " gold"}`} style={{ fontSize: 11 }}>{dt(e.tag, lang)}</span>
                    {" "}{e.price ?? t("det.free")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {open && <EventModal e={open} onClose={() => setOpen(null)} />}
    </>
  );
}
