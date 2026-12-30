"use client";

import { useState } from "react";
import { EVENTS, ITEM_ZONE, type EventItem } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";
import EditorialArtwork from "@/components/EditorialArtwork";
import { useCatalog } from "@/lib/useCatalog";
import SubNav, { SubFooter } from "@/components/SubNav";
import { downloadICSFile } from "@/lib/ics";

function EventModal({ e, onClose }: { e: EventItem; onClose: () => void }) {
  const { t, lang } = useLang();
  const zone = ITEM_ZONE[e.id];
  return (
    <div className="modal-back on" onClick={onClose} role="dialog" aria-modal="true" aria-label={dt(e.title, lang)}>
      <div className="modal" onClick={(ev) => ev.stopPropagation()}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

        <EditorialArtwork src={e.img} alt={dt(e.title, lang)} emoji={e.emoji} background={e.bg} label={dt(e.tag, lang)} className="modal-artwork" />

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
      <SubNav current="/evenements" />
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
          <span className="badge gold">{t("nav.events")}</span>
          <h1>{t("sec.events.t")}</h1>
          <p>{t("events.sub")}</p>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 60 }}>
        <div className="resto-grid">
          {EVENTS.map((e) => {
            const zone = ITEM_ZONE[e.id];
            return (
              <button key={e.id} className="resto-card" onClick={() => setOpen(e)}>
                <div className="resto-photo evo-photo" style={{ background: e.bg }}>
                  <EditorialArtwork src={e.img} alt={dt(e.title, lang)} emoji={e.emoji} background={e.bg} label={dt(e.tag, lang)} className="product-artwork" />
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

            <SubFooter />

      {open && <EventModal e={open} onClose={() => setOpen(null)} />}
    </>
  );
}
