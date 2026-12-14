"use client";

import { useMemo, useRef, useState } from "react";
import {
  ARTISANS, CATEGORIES, EVENTS, MISSION_TYPES, PROS, RESTAURANTS, REVIEWS,
  TICKER_ITEMS, Creneaux, formatFCFA, stars,
  type Artisan, type EventItem, type Pro, type Restaurant, type Review,
} from "@/lib/data";

// ============================================================
// Types & petits utilitaires
// ============================================================
type Toast = { msg: string; kind: "ok" | "warn" } | null;
type Cart = Record<string, number>;

type MissionForm = {
  type: string;
  description: string;
  creneau: string;
  proId: string;
  date: string;
  payMethod: string;
};

const EMPTY_MISSION: MissionForm = {
  type: "planifie",
  description: "",
  creneau: "Matin (8h–12h)",
  proId: "",
  date: "",
  payMethod: "Mobile Money",
};

function Heart({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      className={`fav${on ? " on" : ""}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
      aria-label={on ? "Retirer des favoris" : "Ajouter aux favoris"}
    >
      {on ? "❤️" : "🤍"}
    </button>
  );
}

// ============================================================
// Composant principal
// ============================================================
export default function Site() {
  const [cart, setCart] = useState<Cart>({});
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [cartOpen, setCartOpen] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [missionOpen, setMissionOpen] = useState(false);
  const [wizStep, setWizStep] = useState(0);
  const [mission, setMission] = useState<MissionForm>(EMPTY_MISSION);
  const [missionResult, setMissionResult] = useState<{ code: string; id: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resto, setResto] = useState<Restaurant | null>(null);
  const [restoDate, setRestoDate] = useState("");
  const [restoSlot, setRestoSlot] = useState("");
  const [restoGuests, setRestoGuests] = useState(2);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<Toast>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, kind: "ok" | "warn" = "ok") => {
    setToast({ msg, kind });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  };

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); showToast("Retiré des favoris"); }
      else { next.add(id); showToast("Ajouté aux favoris ❤️", "ok"); }
      return next;
    });
  };

  const addToCart = (a: Artisan) => {
    setCart((c) => ({ ...c, [a.id]: (c[a.id] ?? 0) + 1 }));
    showToast(`${a.name} ajouté au panier 🧺`);
  };

  const setQty = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id]; else next[id] = qty;
      return next;
    });

  const cartItems = useMemo(
    () => Object.entries(cart).map(([id, qty]) => ({ artisan: ARTISANS.find((a) => a.id === id)!, qty })).filter((i) => i.artisan),
    [cart]
  );
  const cartCount = cartItems.reduce((n, i) => n + i.qty, 0);
  const cartTotal = cartItems.reduce((n, i) => n + i.artisan.price * i.qty, 0);

  const q = query.trim().toLowerCase();
  const match = (...fields: (string | undefined)[]) =>
    !q || fields.some((f) => f?.toLowerCase().includes(q));

  const artisans = ARTISANS.filter((a) => match(a.name, a.craft, a.desc));
  const restaurants = RESTAURANTS.filter((r) => match(r.name, r.cuisine, r.dish));
  const events = EVENTS.filter((e) => match(e.title, e.where));
  const pros = PROS.filter((p) => match(p.name, p.job, ...p.services));
  const reviews = REVIEWS.filter((r) => match(r.name, r.text));

  const openMission = () => {
    setMission(EMPTY_MISSION);
    setMissionResult(null);
    setWizStep(0);
    setMissionOpen(true);
    document.body.style.overflow = "hidden";
  };
  const closeModal = () => {
    setMissionOpen(false);
    setResto(null);
    document.body.style.overflow = "";
  };

  const submitMission = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mission),
      });
      const data = await res.json();
      setMissionResult(data);
      setWizStep(3);
    } catch {
      showToast("Oups, problème réseau. Réessayez.", "warn");
    } finally {
      setSubmitting(false);
    }
  };

  const reserveResto = () => {
    if (!resto || !restoDate || !restoSlot) {
      showToast("Choisissez une date et un horaire 📅", "warn");
      return;
    }
    setResto(null);
    setRestoDate("");
    setRestoSlot("");
    showToast(`Table réservée chez ${resto.name} pour ${restoGuests} personne${restoGuests > 1 ? "s" : ""} 🎉`);
  };

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <Header
        favCount={favs.size}
        cartCount={cartCount}
        menuOpen={menuOpen}
        query={query}
        onQuery={setQuery}
        onMenu={() => setMenuOpen((v) => !v)}
        onFavs={() => setFavOpen(true)}
        onCart={() => setCartOpen(true)}
        onNav={scrollTo}
      />

      <main>
        <Hero onMission={openMission} />

        <section className="section" id="categories">
          <div className="wrap">
            <div className="sec-head">
              <h2>Qu&apos;est-ce qu&apos;on fait <em>aujourd&apos;hui ?</em></h2>
              <p>Quatre raisons de se connecter. Une seule pour tout trouver.</p>
            </div>
            <div className="cat-grid">
              {CATEGORIES.map((c) => (
                <a key={c.id} className={`cat-card ${c.cls}`} href={`#${c.id === "events" ? "evenements" : c.id}`}>
                  <span className="cat-emoji">{c.emoji}</span>
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        <ArtisanSection artisans={artisans} favs={favs} onFav={toggleFav} onAdd={addToCart} empty={!q || artisans.length === 0} />
        <CuisineSection restaurants={restaurants} favs={favs} onFav={toggleFav} onReserve={setResto} empty={!q || restaurants.length === 0} />
        <EventsSection events={events} favs={favs} onFav={toggleFav} empty={!q || events.length === 0} />
        <ServicesSection pros={pros} favs={favs} onFav={toggleFav} onMission={openMission} empty={!q || pros.length === 0} />

        <section className="section section-cta" id="mission">
          <div className="wrap cta-card">
            <div className="cta-art" aria-hidden="true">
              <svg viewBox="0 0 200 200" width="180" height="180">
                <circle cx="100" cy="100" r="90" fill="#FFF3E2" />
                <path d="M55 105 l20-25 15 18 20-30 20 25 15-12 20 24" fill="none" stroke="#E76F51" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="55" cy="105" r="8" fill="#E9C46A" />
                <circle cx="170" cy="105" r="8" fill="#7A9E7E" />
              </svg>
            </div>
            <div className="cta-copy">
              <h2>Besoin d&apos;un coup de main <em>maintenant ?</em></h2>
              <p>Décrivez votre besoin en 3 écrans. Les pros du bon métier vous répondent avec leur prix. Vous choisissez, vous payez en ligne, et tout le monde est content.</p>
              <ul className="cta-list">
                <li>Grille de prix claire, jamais de surprise</li>
                <li>Code de fin de mission : vous ne payez qu&apos;à la fin</li>
                <li>Avis possibles seulement après une vraie mission</li>
              </ul>
              <button className="btn btn-primary btn-lg" onClick={openMission}>Lancer ma mission →</button>
            </div>
          </div>
        </section>

        <ReviewsSection reviews={reviews} empty={!q || reviews.length === 0} />
      </main>

      <Footer onNav={scrollTo} />

      {/* Drawers */}
      <div className={`overlay${cartOpen ? " on" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`drawer${cartOpen ? " on" : ""}`} aria-label="Mon panier">
        <div className="drawer-head">
          <h3>Mon panier 🧺</h3>
          <button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Fermer">✕</button>
        </div>
        <div className="drawer-body">
          {cartItems.length === 0 && (
            <div className="empty-state"><span className="big">🧺</span>Votre panier est vide.<br />Allez voir les créations des artisans →</div>
          )}
          {cartItems.map(({ artisan, qty }) => (
            <div className="cart-item" key={artisan.id}>
              <span className="ci-emoji">{artisan.emoji}</span>
              <div className="ci-info">
                <b>{artisan.name}</b>
                <span>{artisan.craft} · {formatFCFA(artisan.price)}</span>
              </div>
              <div className="qty">
                <button onClick={() => setQty(artisan.id, qty - 1)} aria-label="Moins">−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(artisan.id, qty + 1)} aria-label="Plus">+</button>
              </div>
            </div>
          ))}
        </div>
        <div className="drawer-foot">
          <div className="summary-box">
            <div className="line"><span>Total estimé</span><span>{formatFCFA(cartTotal)}</span></div>
            <div className="line"><span>Livraison quartier</span><span>Offerte 🎁</span></div>
          </div>
          <button
            className="btn btn-primary btn-lg"
            disabled={cartItems.length === 0}
            onClick={() => { setCartOpen(false); showToast("Commande envoyée aux artisans ✨ On vous tient au courant !"); }}
          >
            Commander ({cartCount})
          </button>
        </div>
      </aside>

      {/* Favoris */}
      <div className={`overlay${favOpen ? " on" : ""}`} onClick={() => setFavOpen(false)} />
      <aside className={`drawer${favOpen ? " on" : ""}`} aria-label="Mes favoris">
        <div className="drawer-head">
          <h3>Mes favoris ❤️</h3>
          <button className="icon-btn" onClick={() => setFavOpen(false)} aria-label="Fermer">✕</button>
        </div>
        <div className="drawer-body">
          {favs.size === 0 && (
            <div className="empty-state"><span className="big">🤍</span>Rien pour l&apos;instant.<br />Touchez le cœur sur vos coups de cœur.</div>
          )}
          {[...favs].map((id) => {
            const a = ARTISANS.find((x) => x.id === id);
            const r = RESTAURANTS.find((x) => x.id === id);
            const e = EVENTS.find((x) => x.id === id);
            const p = PROS.find((x) => x.id === id);
            const item = a ?? r ?? e ?? p;
            if (!item) return null;
            const emoji = "emoji" in item ? item.emoji : "⚡";
            const title = "name" in item ? item.name : "title" in item ? item.title : "";
            const sub = a ? a.craft : r ? r.cuisine : e ? `${e.day} ${e.month} · ${e.where}` : p ? p.job : "";
            return (
              <div className="cart-item" key={id}>
                <span className="ci-emoji">{emoji}</span>
                <div className="ci-info"><b>{title}</b><span>{sub}</span></div>
                <button className="icon-btn" onClick={() => toggleFav(id)} aria-label="Retirer">✕</button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Wizard mission */}
      {missionOpen && (
        <div className="modal-back on" onClick={closeModal}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Nouvelle mission">
            <button className="modal-close" onClick={closeModal} aria-label="Fermer">✕</button>
            <MissionWizard
              step={wizStep}
              mission={mission}
              result={missionResult}
              submitting={submitting}
              setMission={setMission}
              setStep={setWizStep}
              onSubmit={submitMission}
              onClose={closeModal}
            />
          </div>
        </div>
      )}

      {/* Réservation resto */}
      {resto && (
        <div className="modal-back on" onClick={() => setResto(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Réservation">
            <button className="modal-close" onClick={() => setResto(null)} aria-label="Fermer">✕</button>
            <h2>Réserver chez {resto.name}</h2>
            <p className="sub">{resto.cuisine} · {resto.open}</p>
            <div className="resto-info">
              <div className="rest-ava" style={{ background: resto.bg }}>{resto.emoji}</div>
              <div>
                <b>Menu du jour</b>
                <div className="card-meta">{resto.dish} — {formatFCFA(resto.dishPrice)}</div>
              </div>
            </div>
            <div className="field">
              <label htmlFor="rd">Date</label>
              <input id="rd" type="date" value={restoDate} onChange={(e) => setRestoDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
            </div>
            <div className="field">
              <label>Horaire</label>
              <div className="slot-grid">
                {["12h30", "13h30", "19h", "20h", "21h", "12h", "13h", "19h30"].map((s) => (
                  <button key={s} className={`slot${restoSlot === s ? " on" : ""}`} onClick={() => setRestoSlot(s)}>{s}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="rg">Convives</label>
              <select id="rg" value={restoGuests} onChange={(e) => setRestoGuests(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n} personne{n > 1 ? "s" : ""}</option>)}
              </select>
            </div>
            <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={reserveResto}>Confirmer la table 🎉</button>
          </div>
        </div>
      )}

      <div className={`toast ${toast?.kind ?? ""}${toast ? " on" : ""}`}>{toast?.msg}</div>
    </>
  );
}

// ============================================================
// Header
// ============================================================
function Header({ favCount, cartCount, menuOpen, query, onQuery, onMenu, onFavs, onCart, onNav }: {
  favCount: number; cartCount: number; menuOpen: boolean; query: string;
  onQuery: (v: string) => void; onMenu: () => void; onFavs: () => void; onCart: () => void; onNav: (id: string) => void;
}) {
  return (
    <header className="header">
      <div className="wrap header-in">
        <a className="logo" href="#" onClick={(e) => { e.preventDefault(); onNav("hero"); }} aria-label="Yéyé — accueil">
          <span className="logo-mark">Y</span>
          <span className="logo-word">Yéyé</span>
        </a>
        <nav className={`nav${menuOpen ? " open" : ""}`} aria-label="Navigation principale">
          {[["Accueil", "hero"], ["Artisans", "artisans"], ["Cuisine", "cuisine"], ["Événements", "evenements"], ["Services", "services"]].map(([label, id]) => (
            <a key={id} href="#" className="nav-link" onClick={(e) => { e.preventDefault(); onNav(id); }}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <label className="search">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input type="search" placeholder="Plombier, foutou, concert…" value={query} onChange={(e) => onQuery(e.target.value)} aria-label="Rechercher" />
          </label>
          <button className="icon-btn" onClick={onCart} aria-label="Mon panier">
            🧺{cartCount > 0 && <span className="badge-count">{cartCount}</span>}
          </button>
          <button className="icon-btn" onClick={onFavs} aria-label="Mes favoris">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.5-9C1 8.5 3 5 6.5 5c2 0 3.5 1 4.5 2.5C12 6 13.5 5 15.5 5 19 5 21 8.5 20.5 12c-1 4.3-8.5 9-8.5 9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
            {favCount > 0 && <span className="badge-count">{favCount}</span>}
          </button>
          <button className="avatar" aria-label="Mon profil">A</button>
          <button className="burger" onClick={onMenu} aria-label="Menu" aria-expanded={menuOpen}><span /><span /><span /></button>
        </div>
      </div>
    </header>
  );
}

// ============================================================
// Hero + ticker
// ============================================================
function Hero({ onMission }: { onMission: () => void }) {
  return (
    <section className="hero" id="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <span className="pill">🇨🇲 Fait avec amour, quartier par quartier</span>
          <h1>La bonne vie<br /><em>du quartier</em>,<br />au même endroit.</h1>
          <p className="lede">Artisans qui fabriquent, cuisinières qui régalent, concerts qui font danser et pros de confiance pour la maison. Yéyé rassemble tout ça — simplement, chaleureusement, sans prise de tête.</p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={onMission}>✨ Je lance une mission</button>
            <a className="btn btn-ghost" href="#artisans">Explorer les talents</a>
          </div>
          <div className="hero-trust">
            <span><b>✓</b> Pros vérifiés</span>
            <span><b>✓</b> Paiement sécurisé</span>
            <span><b>✓</b> Avis 100 % locaux</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 520 480" className="hero-svg">
            <defs>
              <linearGradient id="hg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F4A261" /><stop offset="1" stopColor="#E76F51" /></linearGradient>
            </defs>
            <circle cx="260" cy="240" r="210" fill="#FDF0E0" />
            <circle cx="260" cy="240" r="210" fill="none" stroke="#E76F51" strokeWidth="3" strokeDasharray="4 10" />
            <g transform="translate(150,170)">
              <rect x="0" y="60" width="160" height="120" rx="10" fill="url(#hg1)" />
              <path d="M-15 70 L80 10 L175 70 Z" fill="#E9C46A" />
              <rect x="60" y="110" width="40" height="70" rx="6" fill="#FFF8F0" />
              <circle cx="80" cy="145" r="4" fill="#E76F51" />
              <rect x="18" y="95" width="30" height="30" rx="4" fill="#BFE3D0" />
              <rect x="112" y="95" width="30" height="30" rx="4" fill="#BFE3D0" />
            </g>
            <g transform="translate(360,300)">
              <path d="M0 40 h70 l-8 55 h-54 Z" fill="#C97B4A" />
              <path d="M35 40 C35 10 15 5 10 0 C30 0 35 15 35 40" fill="#588157" />
              <path d="M35 40 C35 5 55 0 60 5 C50 15 45 30 35 40" fill="#7A9E7E" />
              <circle cx="12" cy="-2" r="9" fill="#E76F51" />
              <circle cx="60" cy="-4" r="9" fill="#F4A261" />
              <circle cx="35" cy="-8" r="10" fill="#E9C46A" />
            </g>
            <g fill="#E9C46A">
              <path d="M110 90 q4 10 14 14 q-10 4 -14 14 q-4 -10 -14 -14 q10 -4 14 -14z" />
              <path d="M410 140 q3 8 11 11 q-8 3 -11 11 q-3 -8 -11 -11 q8 -3 11 -11z" />
              <circle cx="440" cy="230" r="7" />
              <circle cx="90" cy="330" r="6" />
            </g>
            <g transform="translate(70,360)">
              <ellipse cx="35" cy="45" rx="34" ry="26" fill="#8D6E63" />
              <circle cx="35" cy="18" r="20" fill="#8D6E63" />
              <path d="M18 8 L14 0 L26 6Z" fill="#8D6E63" />
              <path d="M52 8 L56 0 L44 6Z" fill="#8D6E63" />
              <path d="M20 7 L17 3 L25 6Z" fill="#F4A261" />
              <path d="M50 7 L53 3 L45 6Z" fill="#F4A261" />
              <circle cx="28" cy="16" r="3" fill="#FFF8F0" />
              <circle cx="42" cy="16" r="3" fill="#FFF8F0" />
              <path d="M34 22 q1 3 -2 4 M36 22 q1 3 3 3" stroke="#FFF8F0" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M0 45 q-20 4 -18 16" stroke="#8D6E63" strokeWidth="7" fill="none" strokeLinecap="round" />
            </g>
            <g transform="translate(300,60)">
              <rect x="0" y="0" width="34" height="30" rx="6" fill="#FFF8F0" stroke="#E76F51" strokeWidth="3" />
              <path d="M34 8 h8 a8 8 0 0 1 0 16 h-8" fill="none" stroke="#E76F51" strokeWidth="3" />
              <path d="M10 -6 q4 -6 0 -12 M18 -6 q4 -6 0 -12" stroke="#C97B4A" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((dup) => (
            <span key={dup}>
              {TICKER_ITEMS.map((t, i) => (
                <span key={i}>{t} <i>✦</i></span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// Sections
// ============================================================
function Empty({ text }: { text: string }) {
  return <div className="empty-state" style={{ gridColumn: "1/-1" }}><span className="big">🔍</span>{text}</div>;
}

function ArtisanSection({ artisans, favs, onFav, onAdd, empty }: {
  artisans: Artisan[]; favs: Set<string>; onFav: (id: string) => void; onAdd: (a: Artisan) => void; empty: boolean;
}) {
  return (
    <section className="section section-alt" id="artisans">
      <div className="wrap">
        <div className="sec-head">
          <h2>Artisans &amp; créations</h2>
          <p>Fait main, fait local, fait avec amour.</p>
        </div>
        <div className="card-grid">
          {artisans.map((a) => (
            <article className="card" key={a.id}>
              <div className="card-img" style={{ background: a.bg }}>
                <span aria-hidden="true">{a.emoji}</span>
                <Heart on={favs.has(a.id)} onClick={() => onFav(a.id)} />
              </div>
              <div className="card-body">
                <h3>{a.name}</h3>
                <div className="card-meta">{a.craft} · <span className="stars">{stars(a.rating)}</span> ({a.reviews})</div>
                <p style={{ fontSize: 13.5, color: "var(--ink-soft)", fontWeight: 700 }}>{a.desc}</p>
                <div className="card-foot">
                  <span className="price">{a.priceLabel}</span>
                  <button className="btn btn-primary btn-sm" onClick={() => onAdd(a)}>Ajouter</button>
                </div>
              </div>
            </article>
          ))}
          {empty && <Empty text="Aucun artisan ne correspond à votre recherche." />}
        </div>
      </div>
    </section>
  );
}

function CuisineSection({ restaurants, favs, onFav, onReserve, empty }: {
  restaurants: Restaurant[]; favs: Set<string>; onFav: (id: string) => void;
  onReserve: (r: Restaurant) => void; empty: boolean;
}) {
  return (
    <section className="section" id="cuisine">
      <div className="wrap">
        <div className="sec-head">
          <h2>Cuisine &amp; tables du coin</h2>
          <p>Le meilleur de la rue, sans file d&apos;attente.</p>
        </div>
        <div className="rest-grid">
          {restaurants.map((r) => (
            <article className="rest-card" key={r.id}>
              <div className="rest-head">
                <div className="rest-ava" style={{ background: r.bg }}>{r.emoji}</div>
                <div style={{ flex: 1 }}>
                  <h3>{r.name}</h3>
                  <div className="card-meta">{r.cuisine}</div>
                </div>
                <Heart on={favs.has(r.id)} onClick={() => onFav(r.id)} />
              </div>
              <div className="rest-dish"><b>Menu du jour :</b> {r.dish} — {formatFCFA(r.dishPrice)}</div>
              <div className="rest-foot">
                <span className="card-meta"><span className="stars">{stars(r.rating)}</span> {r.rating} ({r.reviews}) · {r.open}</span>
                <button className="btn btn-primary btn-sm" onClick={() => onReserve(r)}>Réserver</button>
              </div>
            </article>
          ))}
          {empty && <Empty text="Aucun restaurant ne correspond à votre recherche." />}
        </div>
      </div>
    </section>
  );
}

function EventsSection({ events, favs, onFav, empty }: {
  events: EventItem[]; favs: Set<string>; onFav: (id: string) => void; empty: boolean;
}) {
  return (
    <section className="section section-alt" id="evenements">
      <div className="wrap">
        <div className="sec-head row-head">
          <div>
            <h2>Événements du quartier</h2>
            <p>Sortir sans chercher. On vous prévient.</p>
          </div>
        </div>
        <div className="event-scroll">
          {events.map((e) => (
            <article className="event-card" key={e.id}>
              <div className="event-date">
                <span className="day">{e.day}</span>
                <span className="mon">{e.month} · {e.time}</span>
              </div>
              <div className="event-body">
                <h3>{e.title}</h3>
                <div className="event-where">📍 {e.where} · {e.going} intéressés</div>
              </div>
              <div className="event-foot">
                <span className={`event-tag ${e.tagType === "free" ? "free" : e.tagType === "pay" ? "pay" : ""}`}>{e.tag}</span>
                <span style={{ fontWeight: 800, fontSize: 13 }}>{e.price ?? "Gratuit"}</span>
                <Heart on={favs.has(e.id)} onClick={() => onFav(e.id)} />
              </div>
            </article>
          ))}
          {empty && <Empty text="Aucun événement ne correspond à votre recherche." />}
        </div>
      </div>
    </section>
  );
}

function ServicesSection({ pros, favs, onFav, onMission, empty }: {
  pros: Pro[]; favs: Set<string>; onFav: (id: string) => void; onMission: () => void; empty: boolean;
}) {
  return (
    <section className="section" id="services">
      <div className="wrap">
        <div className="sec-head">
          <h2>Services à domicile</h2>
          <p>Des pros du coin, vérifiés et notés par les voisins.</p>
        </div>
        <div className="pro-grid">
          {pros.map((p) => (
            <article className="pro-card" key={p.id}>
              <div className="pro-top">
                <div className="pro-ava" style={{ background: p.bg }}>{p.emoji}</div>
                <div style={{ flex: 1 }}>
                  <h3>{p.name}</h3>
                  <div className="card-meta">{p.job} · <span className="stars">{stars(p.rating)}</span> ({p.reviews})</div>
                </div>
                <Heart on={favs.has(p.id)} onClick={() => onFav(p.id)} />
              </div>
              <div className="pro-badges">
                {p.badges.map((b) => <span key={b} className={`badge${b === "Top pro" ? " gold" : ""}`}>{b}</span>)}
                <span className="badge mut">{p.years} ans d&apos;exp.</span>
              </div>
              <div className="pro-services">{p.services.join(" · ")}</div>
              <div className="card-foot">
                <span className="price">dès {formatFCFA(p.priceFrom)}<small> / intervention</small></span>
                <button className="btn btn-ghost btn-sm" onClick={onMission}>Demander →</button>
              </div>
            </article>
          ))}
          {empty && <Empty text="Aucun pro ne correspond à votre recherche." />}
        </div>
      </div>
    </section>
  );
}

function ReviewsSection({ reviews, empty }: { reviews: Review[]; empty: boolean }) {
  return (
    <section className="section section-alt" id="avis">
      <div className="wrap">
        <div className="sec-head">
          <h2>Ce que disent les voisins</h2>
          <p>Des avis qui comptent, parce qu&apos;ils sont vérifiés.</p>
        </div>
        <div className="review-grid">
          {reviews.map((r, i) => (
            <article className="review-card" key={i}>
              <div className="review-head">
                <div className="review-ava" style={{ background: r.bg }}>{r.name.charAt(0)}</div>
                <div>
                  <b style={{ fontSize: 15 }}>{r.name}</b>
                  <div className="stars" style={{ fontSize: 13 }}>{stars(r.rating)}</div>
                </div>
              </div>
              <p>&laquo;&nbsp;{r.text}&nbsp;&raquo;</p>
              <div className="review-meta">{r.context}</div>
            </article>
          ))}
          {empty && <Empty text="Aucun avis ne correspond à votre recherche." />}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// Footer
// ============================================================
function Footer({ onNav }: { onNav: (id: string) => void }) {
  const cols: [string, [string, string][]][] = [
    ["Artisans", [["Céramique", "artisans"], ["Tissage", "artisans"], ["Savon & cosmétiques", "artisans"], ["Couture", "artisans"]]],
    ["Cuisine", [["Menu du jour", "cuisine"], ["Plats faits maison", "cuisine"], ["Pâtisseries", "cuisine"], ["Réserver une table", "cuisine"]]],
    ["Services", [["Plomberie", "services"], ["Ménage", "services"], ["Garde d'enfants", "services"], ["Jardinage", "services"]]],
    ["Événements", [["Concerts", "evenements"], ["Marchés", "evenements"], ["Ateliers", "evenements"], ["Football du quartier", "evenements"]]],
  ];
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <a className="logo" href="#" onClick={(e) => { e.preventDefault(); onNav("hero"); }}>
            <span className="logo-mark">Y</span><span className="logo-word">Yéyé</span>
          </a>
          <p className="footer-tag">La bonne vie du quartier, au même endroit.</p>
        </div>
        {cols.map(([title, links]) => (
          <nav className="footer-col" key={title} aria-label={`Liens ${title}`}>
            <h4>{title}</h4>
            {links.map(([label, id]) => (
              <a key={label} href="#" onClick={(e) => { e.preventDefault(); onNav(id); }}>{label}</a>
            ))}
          </nav>
        ))}
      </div>
      <div className="wrap footer-bottom">
        <span>© 2026 Yéyé — Fait avec ❤️ dans notre quartier</span>
        <span className="footer-links"><a href="#">Mentions légales</a><a href="#">Confidentialité</a><a href="#">Nous contacter</a></span>
      </div>
    </footer>
  );
}

// ============================================================
// Wizard mission (3 étapes + succès)
// ============================================================
function MissionWizard({ step, mission, result, submitting, setMission, setStep, onSubmit, onClose }: {
  step: number; mission: MissionForm; result: { code: string; id: string } | null;
  submitting: boolean; setMission: (m: MissionForm) => void; setStep: (n: number) => void;
  onSubmit: () => void; onClose: () => void;
}) {
  const m = mission;
  const set = (patch: Partial<MissionForm>) => setMission({ ...m, ...patch });

  if (step === 3 && result) {
    return (
      <div className="success-hero">
        <span className="big-emoji">🎉</span>
        <h2>Mission publiée !</h2>
        <p className="sub">Les pros vérifiés du bon métier vont vous répondre sous 48 h. Gardez ce code précieusement : il confirme la fin de votre mission.</p>
        <div className="code-box">
          <div style={{ fontWeight: 800, fontSize: 13, color: "var(--ink-soft)" }}>VOTRE CODE DE FIN DE MISSION</div>
          <div className="code">{result.code}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-soft)" }}>Réf. {result.id}</div>
        </div>
        <button className="btn btn-primary btn-lg" onClick={onClose}>Parfait, merci !</button>
      </div>
    );
  }

  return (
    <>
      <div className="wiz-steps">
        {[0, 1, 2].map((i) => <div key={i} className={`wiz-dot${i === step ? " on" : ""}${i < step ? " done" : ""}`} />)}
      </div>

      {step === 0 && (
        <>
          <h2>Quel besoin ?</h2>
          <p className="sub">Étape 1/3 — Décrivez votre mission en quelques mots.</p>
          <div className="mission-type" style={{ marginBottom: 20 }}>
            {MISSION_TYPES.map((t) => (
              <button key={t.id} className={`mtype${m.type === t.id ? " on" : ""}`} onClick={() => set({ type: t.id })}>
                <span className="e">{t.emoji}</span>
                <b>{t.title}</b>
                <span>{t.desc}</span>
              </button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="w-desc">Décrivez votre besoin</label>
            <textarea id="w-desc" placeholder="Ex : la douche fuit depuis ce matin, il me faut quelqu'un vite…" value={m.description} onChange={(e) => set({ description: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="w-creneau">Créneau souhaité</label>
            <select id="w-creneau" value={m.creneau} onChange={(e) => set({ creneau: e.target.value })}>
              {Creneaux.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
            <button className="btn btn-primary" disabled={!m.description.trim()} onClick={() => setStep(1)}>Continuer →</button>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h2>Choisissez votre pro</h2>
          <p className="sub">Étape 2/3 — Les pros vérifiés de votre zone proposent leur prix.</p>
          <div className="field">
            <label htmlFor="w-date">Date souhaitée</label>
            <input id="w-date" type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} min={new Date().toISOString().slice(0, 10)} />
          </div>
          {PROS.slice(0, 4).map((p) => (
            <div key={p.id} className={`pro-choice${m.proId === p.id ? " on" : ""}`} onClick={() => set({ proId: p.id })} role="button" tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && set({ proId: p.id })}>
              <div className="pro-ava" style={{ background: p.bg }}>{p.emoji}</div>
              <div className="pc-info">
                <b>{p.name} — {p.job}</b>
                <span><span className="stars">{stars(p.rating)}</span> {p.rating} · dès {formatFCFA(p.priceFrom)}</span>
              </div>
              {m.proId === p.id && <span style={{ color: "var(--sage)", fontWeight: 800 }}>✓</span>}
            </div>
          ))}
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>← Retour</button>
            <button className="btn btn-primary" disabled={!m.proId} onClick={() => setStep(2)}>Continuer →</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>Récapitulatif</h2>
          <p className="sub">Étape 3/3 — Le prix final est affiché avant tout engagement.</p>
          <div className="summary-box">
            <div className="line"><span>Mission</span><span style={{ textAlign: "right", maxWidth: 260 }}>{m.description.slice(0, 60)}{m.description.length > 60 ? "…" : ""}</span></div>
            <div className="line"><span>Type</span><span>{MISSION_TYPES.find((t) => t.id === m.type)?.title}</span></div>
            <div className="line"><span>Créneau</span><span>{m.creneau}</span></div>
            <div className="line"><span>Pro choisi</span><span>{PROS.find((p) => p.id === m.proId)?.name}</span></div>
            <div className="line"><span>Date</span><span>{m.date || "Dès que possible"}</span></div>
            <div className="line"><span>Main-d'œuvre estimée</span><span>{formatFCFA(15000)}</span></div>
            <div className="line"><span>Coefficient créneau</span><span>× 1,00</span></div>
            <div className="line total"><span>Total à réserver</span><span>{formatFCFA(15000)}</span></div>
          </div>
          <div className="field">
            <label>Moyen de paiement</label>
            <div className="pay-methods">
              {["Mobile Money", "Carte bancaire", "Orange Money", "MTN MoMo"].map((pm) => (
                <button key={pm} className={`pay-m${m.payMethod === pm ? " on" : ""}`} onClick={() => set({ payMethod: pm })}>{pm}</button>
              ))}
            </div>
          </div>
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>← Retour</button>
            <button className="btn btn-primary btn-lg" disabled={submitting} onClick={onSubmit}>
              {submitting ? "Réservation en cours…" : "Réserver — 15 000 FCFA"}
            </button>
          </div>
        </>
      )}
    </>
  );
}
