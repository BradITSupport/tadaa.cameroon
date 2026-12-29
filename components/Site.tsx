"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import TrackCard from "./TrackCard";
import TactileStamp3D from "./TactileStamp3D";
import { MONTH_RANK, eventDate, eventICS, downloadICSFile } from "@/lib/ics";
import {
  ARTISANS, CATEGORIES, EVENTS, ITEM_ZONE, MISSION_TYPES, PROS, PRO_CANDIDATURES,
  QUARTIERS, RESTAURANTS, REVIEWS, SEED_NOTIFS, Creneaux, relTime,
  formatFCFA,
  type Artisan, type Candidature, type EventItem, type Notif, type Pro,
  type Quartier, type Restaurant, type Review,
} from "@/lib/data";
import { ARTICLES } from "@/lib/articles";
import Stars from "@/components/Stars";
import AuthModal from "@/components/AuthModal";
import SplashScreen from "@/components/SplashScreen";
import ScrollEffects from "@/components/ScrollEffects";
import { useLang, initLang } from "@/lib/i18n";
import { dt, dtAll } from "@/lib/i18n-data";
import { useCatalog } from "@/lib/useCatalog";

// ============================================================
// Persistance locale
// ============================================================
function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { }
}
// Variante sûre : retourne [] si la valeur stockée n'est pas un tableau
function loadArr<T>(key: string, fallback: T[]): T[] {
  const v = load<unknown>(key, null);
  return Array.isArray(v) ? (v as T[]) : fallback;
}

// ============================================================
// Types & petits utilitaires
// ============================================================
type Toast = { msg: string; kind: "ok" | "warn"; action?: { label: string; fn: () => void } } | null;
type Cart = Record<string, number>;
type Detail = { type: "artisan" | "pro" | "event" | "resto"; id: string } | null;
type SavedMission = { id: string; code: string; description: string; proId?: string; createdAt: string; status?: string };
type LocalAvis = { id: number; proId: string; kind?: string; proName: string; rating: number; comment: string; createdAt: string };
type Resa = { id: string; resto: string; date: string; slot: string; guests: number; createdAt: string };

type MissionForm = {
  type: string;
  description: string;
  creneau: string;
  proId: string;
  anyPro?: boolean;
  date: string;
  payMethod: string;
};

const EMPTY_MISSION: MissionForm = {
  type: "planifie",
  description: "",
  creneau: "Matin (8h-12h)",
  proId: "",
  date: "",
  payMethod: "Mobile Money",
};

// Rang du mois "à venir" : un mois déjà passé cette année est projeté l'année prochaine
function monthRank(month: string): number {
  const r = MONTH_RANK[month] ?? 99;
  const nowM = new Date().getMonth() + 1;
  return r < nowM ? r + 12 : r;
}

// Coefficient de prix : créneau × type de mission
function missionPricing(m: MissionForm): { coefCreneau: number; typeCoef: number; coef: number; total: number } {
  const coefCreneau = m.creneau.includes("majoré") ? 1.5
    : m.creneau === "Week-end" ? 1.15
      : m.creneau.startsWith("Soir") ? 1.25 : 1;
  const typeCoef = { urgent: 1.4, planifie: 1, ponctuel: 1, regulier: 0.85 }[m.type] ?? 1;
  const coef = coefCreneau * typeCoef;
  return { coefCreneau, typeCoef, coef, total: Math.round(15000 * coef) };
}



// Ex. "11h-22h", "18h-minuit", "7h-15h" → plage [debut, fin] en heures
function parseOpenHours(open: string): [number, number] {
  const m = open.match(/(\d+)h(?:-(\d+)h|minuit)?/);
  if (!m) return [0, 24];
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : open.includes("minuit") ? 24 : start + 12;
  return [start, Math.min(end, 24)];
}
function slotHour(slot: string): number {
  const [h, m] = slot.replace("h", ":").split(":");
  return Number(h) + (Number(m) || 0) / 60;
}

// Piège le focus dans une modale : Tab/Shift+Tab bouclent à l'intérieur
function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const root = e.currentTarget;
  const items = root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// Samedi et dimanche du week-end à venir (ou en cours)
function weekendRange(): [Date, Date] {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dow = now.getDay(); // 0 = dimanche
  const sat = new Date(now);
  sat.setDate(sat.getDate() - ((dow + 1) % 7)); // samedi de ce week-end
  const sun = new Date(sat);
  sun.setDate(sun.getDate() + 1);
  if (sun < now) { sat.setDate(sat.getDate() + 7); sun.setDate(sun.getDate() + 7); }
  return [sat, sun];
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Heart({ on, onClick }: { on: boolean; onClick: () => void }) {
  const { t } = useLang();
  return (
    <button
      className={`fav${on ? " on" : ""}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
      aria-label={on ? t("fav.remove") : t("fav.add")}
      aria-pressed={on}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"
        fill={on ? "var(--brand-accent)" : "none"} stroke={on ? "var(--brand-accent)" : "var(--ink-faint)"}
        strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
}

// ============================================================
// Composant principal
// ============================================================
export default function Site() {
  const { t, lang } = useLang();
  const [cart, setCart] = useState<Cart>({});
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [missions, setMissions] = useState<SavedMission[]>([]);
  const [resas, setResas] = useState<Resa[]>([]);
  const [craft, setCraft] = useState<string>("Tous");
  const [sortBy, setSortBy] = useState<"pertinence" | "prix-asc" | "prix-desc" | "note">("pertinence");
  const [detail, setDetail] = useState<Detail>(null);
  const [rsvps, setRsvps] = useState<Set<string>>(new Set());
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [newsletter, setNewsletter] = useState("");
  const [dark] = useState(true);
  const [zone, setZone] = useState<Quartier>("Tous");
  // Filtre global par univers (barre de catégories style marketplace)
  const [catFilter, setCatFilter] = useState<"tous" | "artisans" | "cuisine" | "evenements" | "services" | "saveurs">("tous");
  const [zoneOpen, setZoneOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>(SEED_NOTIFS);
  const [notifOpen, setNotifOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [cands, setCands] = useState<Candidature[]>(PRO_CANDIDATURES);
  const [localAvis, setLocalAvis] = useState<LocalAvis[]>([]);
  const [offline, setOffline] = useState(false);
  const [serverAvis, setServerAvis] = useState<LocalAvis[]>([]);
  const [user, setUser] = useState<{ name: string; email: string; role?: string; proId?: string | null } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const pendingAction = useRef<(() => void) | null>(null);
  const [missionTotal, setMissionTotal] = useState<number | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [ticket, setTicket] = useState<{ event: EventItem; method: string } | null>(null);
  const [ticketed, setTicketed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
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
  const [activeNav, setActiveNav] = useState("hero");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifPoll = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (notifPoll.current) clearInterval(notifPoll.current);
  }, []);

  // Scroll-spy : met en surbrillance la section visible dans le header
  useEffect(() => {
    const ids = ["hero", "artisans", "cuisine", "evenements", "services"];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveNav(visible.target.id);
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [catFilter]);

  // Hydratation : charge le localStorage après le montage (évite le mismatch SSR)
  // Chaque valeur est validée : une entrée corrompue ne doit jamais crasher la page
  useEffect(() => {
    // Migration une seule fois : clés legacy "yeye-*" -> "tadaa-*"
    for (const k of ["cart", "favs", "missions", "resas", "rsvp", "tickets", "zone", "notifs", "cands", "avis", "subs", "theme", "lang"]) {
      try {
        const old = window.localStorage.getItem(`yeye-${k}`);
        if (old !== null && window.localStorage.getItem(`tadaa-${k}`) === null) {
          window.localStorage.setItem(`tadaa-${k}`, old);
        }
        window.localStorage.removeItem(`yeye-${k}`);
      } catch { }
    }
    const rawCart = load<Record<string, unknown>>("tadaa-cart", {});
    setCart(Object.fromEntries(
      Object.entries(rawCart && typeof rawCart === "object" ? rawCart : {})
        .filter(([, q]) => typeof q === "number" && q > 0 && Number.isFinite(q))
    ) as Cart);
    setFavs(new Set(loadArr<string>("tadaa-favs", []).filter((x) => typeof x === "string")));
    setMissions(loadArr<SavedMission>("tadaa-missions", []));
    setResas(loadArr<Resa>("tadaa-resas", []));
    setRsvps(new Set(loadArr<string>("tadaa-rsvp", []).filter((x) => typeof x === "string")));
    setTicketed(new Set(loadArr<string>("tadaa-tickets", []).filter((x) => typeof x === "string")));
    const z = load<string>("tadaa-zone", "Tous");
    setZone((QUARTIERS as readonly string[]).includes(z) ? (z as Quartier) : "Tous");
    setNotifs(loadArr<Notif>("tadaa-notifs", SEED_NOTIFS));
    setCands(loadArr<Candidature>("tadaa-cands", PRO_CANDIDATURES));
    setLocalAvis(loadArr<LocalAvis>("tadaa-avis", []));
    initLang();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Session + avis publiés par les membres (API)
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const u = d?.user;
      if (u?.name) {
        setUser({ name: u.name, email: u.email ?? "", role: u.role, proId: u.pro_id ?? null });
        // Synchro serveur : réservations, billets et RSVP suivent le compte
        fetch("/api/reservations").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.reservations) ? d.reservations : [];
          setResas((prev) => {
            const ids = new Set(prev.map((x) => x.id));
            const merged = rows
              .filter((r: { id?: string }) => r.id && !ids.has(r.id))
              .map((r: { id: string; resto: string; date: string; slot: string; guests: number; createdAt: string }) => ({
                id: r.id, resto: r.resto, date: r.date, slot: r.slot, guests: r.guests, createdAt: r.createdAt,
              }));
            return [...prev, ...merged];
          });
        }).catch(() => { });
        fetch("/api/tickets").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.tickets) ? d.tickets : [];
          setTicketed((prev) => new Set([...prev, ...rows.map((t: { eventId?: string }) => t.eventId).filter(Boolean)]));
        }).catch(() => { });
        fetch("/api/rsvp").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.events) ? d.events : [];
          setRsvps((prev) => new Set([...prev, ...rows.filter((x: unknown) => typeof x === "string")]));
        }).catch(() => { });
        // Notifications serveur (persistées, multi-appareils)
        // id négatif = notification serveur (les locales restent positives)
        const loadSrvNotifs = () => fetch("/api/notifications").then((r) => r.json()).then((d) => {
          const rows = Array.isArray(d?.notifications) ? d.notifications : [];
          setNotifs((prev) => {
            const srv = rows.map((n: { id: number; icon: string; title: string; body: string; link?: string | null; read: boolean; createdAt: string }) => ({
              id: -n.id, icon: n.icon, title: n.title, body: n.body,
              time: "", read: n.read, ts: Date.parse(n.createdAt) || Date.now(),
              link: n.link ?? undefined,
            }));
            return [...srv, ...prev.filter((n) => n.id > 0)].slice(0, 50);
          });
        }).catch(() => { });
        loadSrvNotifs();
        if (notifPoll.current) clearInterval(notifPoll.current);
        notifPoll.current = setInterval(() => { if (!document.hidden) loadSrvNotifs(); }, 60000);
      }
    }).catch(() => { });
    fetch("/api/avis").then((r) => r.json()).then((d) => {
      const rows = Array.isArray(d?.avis) ? d.avis : [];
      setServerAvis(rows
        .filter((a: { proId?: string; rating?: number; comment?: string }) => a.proId && a.comment)
        .map((a: { proId: string; targetKind?: string; rating: number; comment: string; createdAt?: string }) => {
          const kind = a.targetKind ?? "pro";
          const proName = kind === "artisan" ? ARTISANS.find((x) => x.id === a.proId)?.name
            : kind === "resto" ? RESTAURANTS.find((x) => x.id === a.proId)?.name
              : PROS.find((p) => p.id === a.proId)?.name ?? "Un pro";
          return {
            proId: a.proId, kind, proName: proName ?? "Un pro",
            rating: a.rating, comment: a.comment, createdAt: a.createdAt ?? new Date().toISOString(),
          };
        }));
    }).catch(() => { });
    fetch("/api/missions").then((r) => r.json()).then((d) => {
      if (typeof d?.count === "number") setMissionTotal(d.count);
    }).catch(() => { });
  }, []);

  // Catalogue dynamique : le contenu vient de la base (géré par l'admin).
  // Les tableaux de lib/data.ts sont mutés en place puis on force un re-render.
  useCatalog();

  // Deep-link : /?reserve=restoId, /?cart=artisanId, /?mission=proId
  // et /?resto|artisan|event|pro=id pour ouvrir la fiche détail
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const reserveId = q.get("reserve");
    if (reserveId) {
      const r = RESTAURANTS.find((x) => x.id === reserveId);
      if (r) { openResto(r); return; }
    }
    const cartId = q.get("cart");
    if (cartId) {
      const a = ARTISANS.find((x) => x.id === cartId);
      if (a) { addToCart(a); return; }
    }
    const missionPro = q.get("mission");
    if (missionPro) { openMission({ proId: missionPro }); return; }
    const searchQ = q.get("q");
    if (searchQ) { setQuery(searchQ); scrollTo("categories"); return; }
    const pairs: [string, NonNullable<Detail>["type"]][] = [["resto", "resto"], ["artisan", "artisan"], ["event", "event"], ["pro", "pro"]];
    for (const [k, type] of pairs) {
      const id = q.get(k);
      if (id) { setDetail({ type, id }); return; }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persistance
  useEffect(() => { save("tadaa-cart", cart); }, [cart]);
  useEffect(() => { save("tadaa-favs", [...favs]); }, [favs]);
  useEffect(() => { save("tadaa-missions", missions); }, [missions]);

  // Statuts réels des missions (acceptée, terminée...) quand le tiroir s'ouvre
  useEffect(() => {
    if (!missionsOpen) return;
    fetch("/api/missions?mine=1").then((r) => r.json()).then((d) => {
      const rows = Array.isArray(d?.missions) ? d.missions : [];
      const byId = new Map<string, string | undefined>(rows.map((m: { id: string; status?: string }) => [m.id, m.status] as [string, string | undefined]));
      setMissions((prev) => prev.map((m) => (byId.has(m.id) && byId.get(m.id) !== m.status ? { ...m, status: byId.get(m.id) } : m)));
    }).catch(() => {});
  }, [missionsOpen]);
  useEffect(() => { save("tadaa-resas", resas); }, [resas]);
  useEffect(() => { save("tadaa-rsvp", [...rsvps]); }, [rsvps]);

  // Verrouillage du scroll quand une couche est ouverte
  const anyOverlay = missionOpen || !!detail || !!resto || !!ticket || agendaOpen || authOpen
    || cartOpen || favOpen || missionsOpen || proOpen;
  useEffect(() => {
    document.body.style.overflow = anyOverlay ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyOverlay]);

  // Animations d'apparition au scroll (se relance quand les listes changent :
  // les cartes sont rendues après le skeleton et à chaque filtre)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add("in")),
      { threshold: 0.12 }
    );
    document.querySelectorAll<HTMLElement>(".reveal:not(.in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [loading, query, craft, sortBy, zone]);

  // Carrousels horizontaux : drag à la souris + molette -> scroll fluide sur PC
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLElement>(".drag-scroll").forEach((el) => {
      let down = false, startX = 0, startL = 0, moved = false;
      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        down = true; moved = false;
        startX = e.clientX; startL = el.scrollLeft;
        el.style.cursor = "grabbing";
      };
      const onMove = (e: PointerEvent) => {
        if (!down) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5) moved = true;
        el.scrollLeft = startL - dx;
      };
      const onUp = () => { down = false; el.style.cursor = ""; };
      const onClick = (e: MouseEvent) => {
        if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
      };
      const onWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        const max = el.scrollWidth - el.clientWidth;
        if (max <= 0) return;
        const next = el.scrollLeft + e.deltaY;
        if ((e.deltaY > 0 && el.scrollLeft < max - 1) || (e.deltaY < 0 && el.scrollLeft > 1)) {
          e.preventDefault();
          el.scrollBy({ left: e.deltaY, behavior: "smooth" });
        }
      };
      el.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      el.addEventListener("click", onClick, true);
      el.addEventListener("wheel", onWheel, { passive: false });
      cleanups.push(() => {
        el.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        el.removeEventListener("click", onClick, true);
        el.removeEventListener("wheel", onWheel);
      });
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);

  // Raccourci "/" : focus la recherche depuis n'importe quelle section
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,select,[contenteditable]")) return;
      const inp = document.querySelector<HTMLInputElement>(".search input");
      if (inp) { e.preventDefault(); inp.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Effet ripple sur les boutons (style CADC), délégué au document
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest(".btn, .chip, .cat-tile") as HTMLElement | null;
      if (!el || getComputedStyle(el).position === "static") return;
      const r = el.getBoundingClientRect();
      const d = Math.max(r.width, r.height);
      const s = document.createElement("span");
      s.className = "ripple-effect";
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      el.appendChild(s);
      setTimeout(() => s.remove(), 650);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Mode sombre : applique le thème et persiste
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    save("tadaa-theme", dark ? "dark" : "light");
  }, [dark]);

  // Tickets persistés
  useEffect(() => { save("tadaa-tickets", [...ticketed]); }, [ticketed]);
  useEffect(() => { save("tadaa-zone", zone); }, [zone]);

  // Indicateur hors-ligne (terrain 3G) : bandeau discret tant que navigator.onLine est false
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    setOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  useEffect(() => { save("tadaa-notifs", notifs.filter((n) => n.id > 0)); }, [notifs]);
  useEffect(() => { save("tadaa-cands", cands); }, [cands]);

  // Skeleton : faux chargement initial
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  // Raccourcis clavier : "/" focus recherche, Échap ferme
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        setSearchOpen(true);
        document.getElementById("globalSearch")?.focus();
      }
      if (e.key === "Escape") closeAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg: string, kind: "ok" | "warn" = "ok", action?: { label: string; fn: () => void }) => {
    setToast({ msg, kind, action: action ?? undefined });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 3200);
  };

  const closeAll = () => {
    setMissionOpen(false);
    setResto(null);
    setDetail(null);
    setCartOpen(false);
    setFavOpen(false);
    setMissionsOpen(false);
    setNotifOpen(false);
    setProOpen(false);
    setZoneOpen(false);
    setAgendaOpen(false);
    setTicket(null);
    setSearchOpen(false);
    setMenuOpen(false);
    setAuthOpen(false);
  };

  // Mur de connexion : l'invité parcourt librement, on ne demande
  // un compte qu'au moment d'une action (mission, réservation, billet, commande, RSVP)
  const guardAuth = (fn: () => void) => {
    if (user) { fn(); return; }
    pendingAction.current = fn;
    setAuthMode("login");
    setAuthOpen(true);
  };
  const handleAuth = (u: { name: string; email: string; role?: string; pro_id?: string | null }) => {
    setUser({ name: u.name, email: u.email, role: u.role, proId: u.pro_id ?? null });
    setAuthOpen(false);
    const fn = pendingAction.current;
    pendingAction.current = null;
    if (fn) setTimeout(fn, 60);
  };

  const addNotif = (icon: string, title: string, body: string) => {
    setNotifs((prev) => [{ id: Date.now(), icon, title, body, time: "À l'instant", read: false, ts: Date.now() }, ...prev].slice(0, 20));
  };

  // Mini-confettis maison (canvas)
  const burst = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d")!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#E76F51", "#E9C46A", "#588157", "#8FB8DE", "#F2A7B8"];
    const parts = Array.from({ length: 120 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 4,
      s: 6 + Math.random() * 8,
      c: colors[Math.floor(Math.random() * colors.length)],
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
    }));
    let frames = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        ctx.restore();
      });
      if (++frames < 140) requestAnimationFrame(tick);
      else canvas.remove();
    };
    tick();
  };

  const toggleFav = (id: string) => {
    const has = favs.has(id);
    setFavs((prev) => {
      const next = new Set(prev);
      if (has) next.delete(id); else next.add(id);
      return next;
    });
    showToast(has ? "Retiré des favoris" : "Ajouté aux favoris");
  };

  const toggleRsvp = (id: string) => {
    const has = rsvps.has(id);
    const e = EVENTS.find((x) => x.id === id);
    // Persistance serveur (best effort : invité = localStorage seul)
    fetch("/api/rsvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: id, going: !has }),
    }).catch(() => { });
    setRsvps((prev) => {
      const next = new Set(prev);
      if (has) next.delete(id); else next.add(id);
      return next;
    });
    showToast(has ? "Participation annulée" : `C'est noté ! On se voit ${e ? `le ${e.day} ${e.month}` : ""} 🎉`);
  };

  const subscribeNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletter.trim())) { showToast("Entrez une adresse email valide 📧", "warn"); return; }
    const subs = load<string[]>("tadaa-subs", []);
    if (!subs.includes(newsletter.trim().toLowerCase())) save("tadaa-subs", [...subs, newsletter.trim().toLowerCase()]);
    // Persistance serveur (best effort : la liste locale reste le fallback)
    fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newsletter.trim().toLowerCase() }),
    }).catch(() => { });
    setNewsletter("");
    burst();
    showToast("Inscription confirmée — un mémo par semaine, rien de plus.");
  };

  const addToCart = (a: Artisan) => {
    setCart((c) => ({ ...c, [a.id]: (c[a.id] ?? 0) + 1 }));
    showToast(`${a.name} ajouté au panier 🧺`, "ok", { label: "Voir le panier", fn: () => setCartOpen(true) });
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

  const inZone = (id: string) => zone === "Tous" || ITEM_ZONE[id] === zone;
  const crafts = useMemo(() => ["Tous", ...Array.from(new Set(ARTISANS.map((a) => a.craft)))], []);

  const artisans = useMemo(() => {
    const list = ARTISANS.filter((a) => match(a.name, a.craft, a.desc) && inZone(a.id) && (craft === "Tous" || a.craft === craft));
    if (sortBy === "prix-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "prix-desc") return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "note") return [...list].sort((a, b) => b.rating - a.rating);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, craft, sortBy, zone]);
  const restaurants = RESTAURANTS.filter((r) => match(r.name, r.cuisine, r.dish) && inZone(r.id));
  const events = EVENTS.filter((e) => match(e.title, e.where) && inZone(e.id));
  const pros = PROS.filter((p) => match(p.name, p.job, ...p.services) && inZone(p.id));
  // Les avis laissés sur /compte remontent dans le fil : la boucle est bouclée
  // (locaux + publiés via l'API ; dédupliqués par pro + commentaire)
  const seenAvis = new Set(localAvis.map((a) => `${a.kind ?? "pro"}|${a.proId}|${a.comment}`));
  const userReviews: Review[] = [...localAvis, ...serverAvis.filter((a) => !seenAvis.has(`${a.kind ?? "pro"}|${a.proId}|${a.comment}`))].map((a) => ({
    name: user ? user.name : t("rev.you"), text: a.comment, rating: a.rating,
    context: t("rev.forPro", { name: dt(a.proName, lang) }) + ` · ${new Date(a.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", { day: "numeric", month: "short" })}`,
    bg: "linear-gradient(135deg,#E9C46A,#E76F51)",
  }));
  const reviews = [...userReviews, ...REVIEWS].filter((r) => match(r.name, r.text));
  // Recherche sans aucun résultat : un seul état vide global au lieu de 5
  const globalEmpty = !!q && !artisans.length && !restaurants.length && !events.length && !pros.length && !reviews.length;

  // Avis propres à la fiche ouverte (artisan, pro ou resto), dédupliqués
  const detailAvis: LocalAvis[] = (() => {
    if (!detail || detail.type === "event") return [];
    const kind = detail.type === "resto" ? "resto" : detail.type === "artisan" ? "artisan" : "pro";
    const seen = new Set<string>();
    return [...localAvis, ...serverAvis]
      .filter((a) => (a.kind ?? "pro") === kind && a.proId === detail.id)
      .filter((a) => !seen.has(a.comment) && seen.add(a.comment) !== undefined)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3);
  })();

  const openMission = (prefill?: { proId?: string; description?: string }) => {
    setMission({ ...EMPTY_MISSION, proId: prefill?.proId ?? "", description: prefill?.description ?? "" });
    setMissionResult(null);
    setWizStep(0);
    // Ferme les tiroirs pour éviter les calques empilés
    setCartOpen(false);
    setFavOpen(false);
    setMissionsOpen(false);
    setProOpen(false);
    setAgendaOpen(false);
    setMissionOpen(true);
  };
  const closeModal = () => {
    setMissionOpen(false);
    setResto(null);
    setDetail(null);
  };

  const submitMission = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...mission, estimation: missionPricing(mission).total }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("err.server"));
      setMissionResult(data);
      setMissions((prev) => [
        { id: data.id, code: data.code, description: mission.description.slice(0, 80), proId: mission.proId || undefined, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      setWizStep(3);
      burst();
      addNotif("wrench", t("notif.mission.title"), t("notif.mission.sub", { id: String(data.id) }));
    } catch (err) {
      showToast(err instanceof Error && err.message !== "Failed to fetch" ? err.message : t("err.network"), "warn");
    } finally {
      setSubmitting(false);
    }
  };

  const openResto = (r: Restaurant) => {
    setResto(r);
    setRestoDate("");
    setRestoSlot("");
    setRestoGuests(2);
  };

  const reserveResto = () => {
    if (!resto || !restoDate || !restoSlot) {
      showToast(t("resv.pickDate"), "warn");
      return;
    }
    setResto(null);
    setRestoDate("");
    setRestoSlot("");
    burst();
    const resaId = `RS-${Date.now().toString(36).toUpperCase()}`;
    setResas((prev) => [{
      id: resaId,
      resto: resto.name, date: restoDate, slot: restoSlot, guests: restoGuests,
      createdAt: new Date().toISOString(),
    }, ...prev]);
    // Persistance serveur (best effort : le localStorage reste le fallback invité)
    fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: resaId, resto: resto.name, date: restoDate, slot: restoSlot, guests: restoGuests }),
    }).catch(() => { });
    addNotif("chef", t("notif.resa.title"), t("notif.resa.sub", { resto: resto.name, date: restoDate, slot: restoSlot, guests: `${restoGuests} ${restoGuests > 1 ? t("common.people") : t("common.person")}` }));
    showToast(t("resv.done", { name: resto.name }));
  };

  const placeOrder = () => {
    const items = cartItems.map((i) => ({ id: i.artisan.id, qty: i.qty }));
    // Id client : la commande est aussi gardée en localStorage (secours hors-ligne
    // ou si l'API est injoignable) et /compte déduplique par id.
    const orderId = `CD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const snapshot = {
      id: orderId, total: cartTotal, status: "envoyee",
      createdAt: new Date().toISOString(),
      items: cartItems.map((i) => ({ id: i.artisan.id, name: i.artisan.name, price: i.artisan.price, qty: i.qty })),
    };
    try {
      const prev = loadArr<Record<string, unknown>>("tadaa-orders", []);
      save("tadaa-orders", [snapshot, ...prev.filter((o) => o.id !== orderId)].slice(0, 50));
    } catch { }
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, items }),
    }).catch(() => { });
    setCart({});
    setCartOpen(false);
    burst();
    addNotif("cart", t("notif.order.title"), t("notif.order.sub", { count: String(cartCount), total: formatFCFA(cartTotal, lang) }));
    showToast(t("toast.orderSent"));
  };

  // RSVP : on ne demande le compte qu'à l'inscription, pas à l'annulation
  const handleRsvp = (id: string) => {
    if (rsvps.has(id)) { toggleRsvp(id); return; }
    guardAuth(() => toggleRsvp(id));
  };

  const downloadICS = (e: EventItem) => {
    downloadICSFile(e);
    showToast(t("toast.ics", { title: dt(e.title, lang) }));
  };

  // Démo mode pro : simule l'arrivée d'une candidature entrante
  const simulateCand = () => {
    const clients = ["Nadège P.", "Alain T.", "Sandrine L.", "Moïse E.", "Clarisse B."];
    const jobs = ["Fuite sous l'évier", "Tableau électrique", "Gros ménage", "Taille de haie", "Installation lampe"];
    const zones: Quartier[] = ["Centre", "Akwa", "Bonanjo", "Bali", "Makepe"];
    const c: Candidature = {
      id: Date.now(),
      client: clients[Math.floor(Math.random() * clients.length)],
      job: jobs[Math.floor(Math.random() * jobs.length)],
      zone: zones[Math.floor(Math.random() * zones.length)],
      budget: formatFCFA((4 + Math.floor(Math.random() * 20)) * 1000, lang),
      date: dt("Cette semaine", lang),
      status: "nouvelle",
    };
    setCands((prev) => [c, ...prev]);
    addNotif("wrench", t("notif.cand.title"), t("notif.cand.sub", { client: c.client, job: dt(c.job, lang), zone: dt(c.zone, lang) }));
    showToast(t("toast.cand"));
  };

  const buyTicket = () => {
    if (!ticket || ticketed.has(ticket.event.id)) { setTicket(null); return; }
    setTicketed((prev) => new Set(prev).add(ticket.event.id));
    // Persistance serveur du billet (l'API recopie les données depuis le catalogue)
    fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: ticket.event.id }),
    }).catch(() => { });
    addNotif("cal", t("notif.ticket.title"), t("notif.ticket.sub", { title: dt(ticket.event.title, lang), day: ticket.event.day, month: dt(ticket.event.month, lang), method: dt(ticket.method, lang) }));
    burst();
    showToast(t("toast.ticket", { title: dt(ticket.event.title, lang) }));
    setTicket(null);
  };

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    // La navigation repart sur "tout voir" : une section masquée par le filtre
    // ne peut pas être la cible d'un ancres (nav, cartes catégories, footer).
    setCatFilter("tous");
    // Laisse React démonter/masquer les sections avant de scroller
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  };

  return (
    <>
      <SplashScreen />
      <ScrollEffects />
      <a className="skip-link" href="#artisans">{t("common.skip")}</a>
      <Header
        favCount={favs.size}
        cartCount={cartCount}
        missionCount={missions.length}
        menuOpen={menuOpen}
        query={query}
        onQuery={setQuery}
        onMenu={() => setMenuOpen((v) => !v)}
        onFavs={() => { setCartOpen(false); setMissionsOpen(false); setFavOpen(true); }}
        onCart={() => { setFavOpen(false); setMissionsOpen(false); setCartOpen(true); }}
        onMissions={() => { setCartOpen(false); setFavOpen(false); setMissionsOpen(true); }}
        onNav={scrollTo}
        dark={dark}
        zone={zone}
        onZone={setZone}
        zoneOpen={zoneOpen}
        setZoneOpen={setZoneOpen}
        notifs={notifs}
        notifOpen={notifOpen}
        setNotifOpen={setNotifOpen}
        onReadAll={() => {
          setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
          fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) }).catch(() => { });
        }}
        onReadOne={(id) => {
          setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
          if (id < 0) {
            fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [-id] }) }).catch(() => { });
          }
          const n = notifs.find((x) => x.id === id);
          if (n?.link) window.location.href = n.link;
        }}
        unreadCount={notifs.filter((n) => !n.read).length}
        onPro={() => { setCartOpen(false); setFavOpen(false); setMissionsOpen(false); setProOpen(true); }}
        searchOpen={searchOpen}
        onSearchToggle={() => setSearchOpen((v) => !v)}
        activeNav={activeNav}
        user={user}
      />

      <main>
        {offline && (
          <div className="offline-bar" role="status">
            <Icon name="alert" size={16} /> {t("offline.bar")}
          </div>
        )}
        <Hero onMission={(d) => openMission(d ? { description: d } : undefined)} missionTotal={missionTotal} zone={zone} onZone={setZone} />

        <div className="wrap" style={{ paddingBottom: 24 }}>
          <PillarBar onPick={(f, anchor) => { setCatFilter(f); scrollTo(anchor); }} />
        </div>
        <div className="wrap" style={{ paddingBottom: 24 }}>
          <StrengthsBento onMission={() => openMission()} />
        </div>
        <div className="wrap" style={{ paddingBottom: 24 }}>
          <GuaranteeCard />
        </div>

        <section className="section" id="categories">
          <div className="wrap">
            <div className="sec-head">
              <span className="sec-kicker">01 · {lang === "en" ? "Explore" : "Univers du quartier"}</span>
              <h2>{t("cats.t1")} <em>{t("cats.t2")}</em></h2>
              <p>{t("cats.sub")}</p>
            </div>
            <div className="cat-grid">
              {CATEGORIES.map((c) => {
                const counts: Record<string, number | undefined> = {
                  artisans: ARTISANS.length, cuisine: RESTAURANTS.length,
                  events: EVENTS.length, services: PROS.length,
                  ...Object.fromEntries(Object.keys(FAMILY_RE).map((id) => [id, pros.filter((p) => FAMILY_RE[id].test(`${p.job} ${p.services.join(" ")}`)).length])),
                };
                const cvs: Record<string, string> = {
                  artisans: "cv-menage", cuisine: "cv-cuisine", events: "cv-hero", services: "cv-bricolage",
                  maison: "cv-menage", jardin: "cv-jardin", tech: "cv-plomberie", cours: "cv-cours",
                };
                const n = counts[c.id];
                return (
                  <button key={c.id} className="cat-tile reveal" onClick={() => scrollTo(c.href.replace("#", ""))}>
                    <div className={`cover ${cvs[c.id] ?? "cv-menage"}`}></div>
                    <div className="t">{dt(c.title, lang)}<span>{n ? `${n} pro${n > 1 ? "s" : ""}` : ""}</span></div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="wrap" style={{ paddingBottom: 24 }}><PromoBanner onOpen={(a) => setDetail({ type: "artisan", id: a.id })} /></div>

        {(catFilter === "tous" || catFilter === "artisans" || catFilter === "saveurs") && (
          <ArtisanSection
            artisans={artisans} crafts={crafts} craft={craft} sortBy={sortBy} loading={loading}
            favs={favs} onFav={toggleFav} onAdd={addToCart} onOpen={(a) => setDetail({ type: "artisan", id: a.id })}
            onCraft={setCraft} onSort={setSortBy} empty={!globalEmpty && artisans.length === 0}
          />
        )}
        {(catFilter === "tous" || catFilter === "cuisine" || catFilter === "saveurs") && (
          <CuisineSection restaurants={restaurants} favs={favs} loading={loading} onFav={toggleFav} onReserve={openResto} onOpen={(r) => setDetail({ type: "resto", id: r.id })} empty={!globalEmpty && restaurants.length === 0} />
        )}
        {(catFilter === "tous" || catFilter === "evenements") && (
          <EventsSection events={events} favs={favs} rsvps={rsvps} loading={loading} ticketed={ticketed} onFav={toggleFav} onRsvp={handleRsvp} onOpen={(e) => setDetail({ type: "event", id: e.id })} onAgenda={() => setAgendaOpen(true)} empty={!globalEmpty && events.length === 0} />
        )}
        {(catFilter === "tous" || catFilter === "services") && (
          <ServicesSection pros={pros} favs={favs} loading={loading} onFav={toggleFav} onMission={(p) => openMission({ proId: p.id })} onOpen={(p) => setDetail({ type: "pro", id: p.id })} empty={!globalEmpty && pros.length === 0} />
        )}

        <section className="section section-cta" id="mission">
          <div className="wrap cta-card">
            <div className="cover cv-hero" style={{ aspectRatio: "1", borderRadius: 16, minHeight: 200 }} role="img" aria-label="" />
            <div className="cta-copy">
              <h2>{t("cta.t1")} <em>{t("cta.t2")}</em></h2>
              <p>{t("cta.p")}</p>
              <ul className="cta-list">
                <li>{t("cta.l1")}</li>
                <li>{t("cta.l2")}</li>
                <li>{t("cta.l3")}</li>
              </ul>
              <button className="btn btn-primary btn-lg" onClick={() => openMission()}>{t("cta.btn")}</button>
            </div>
          </div>
        </section>

        <div className="wrap" style={{ paddingBottom: 24 }}><PriceBarometer pros={pros} /></div>
        <div className="wrap" style={{ paddingBottom: 24 }}><PromoPair /></div>

        <ReviewsSection reviews={reviews} empty={!globalEmpty && reviews.length === 0} />

        {globalEmpty && (
          <section className="section">
            <div className="wrap">
              <Empty text={t("empty.search", { q: query.trim() })} />
            </div>
          </section>
        )}
      </main>

      {/* Navigation basse mobile */}
      <nav className="bottom-nav" aria-label={t("aria.navQuick")}>
        <button onClick={() => scrollTo("hero")}><Icon name="home" size={20} />{t("nav.home")}</button>
        <button onClick={() => scrollTo("categories")}><Icon name="compass" size={20} />{t("bnav.cat")}</button>
        <button onClick={() => { setFavOpen(false); setMissionsOpen(false); setCartOpen(true); }}>
          <Icon name="cart" size={20} />{t("drawer.cart")}
          {cartCount > 0 && <b className="bn-badge">{cartCount}</b>}
        </button>
        <a href="/compte"><Icon name="user" size={20} />{t("menu.account")}</a>
      </nav>

      <SideRail activeNav={activeNav} onNav={scrollTo} />

      <Footer onNav={scrollTo} newsletter={newsletter} onNewsletter={setNewsletter} onSubscribe={subscribeNewsletter} />

      {/* Drawers */}
      <div className={`overlay${cartOpen ? " on" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`drawer${cartOpen ? " on" : ""}`} aria-label={t("drawer.cart")}>
        <div className="drawer-head">
          <h3>{t("drawer.cart")}</h3>
          <button className="icon-btn" onClick={() => setCartOpen(false)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
        </div>
        <div className="drawer-body">
          {cartItems.length === 0 && (
            <div className="empty-state"><span className="big">🧺</span>{t("drawer.emptyCart")}</div>
          )}
          {cartItems.map(({ artisan, qty }) => (
            <div className="cart-item" key={artisan.id}>
              <span className="ci-emoji ci-tile" style={{ background: artisan.bg }}>{artisan.emoji}</span>
              <div className="ci-info">
                <b>{artisan.name}</b>
                <span>{dt(artisan.craft, lang)} · {formatFCFA(artisan.price, lang)}</span>
              </div>
              <div className="qty">
                <button onClick={() => setQty(artisan.id, qty - 1)} aria-label={t("common.less")}>-</button>
                <span>{qty}</span>
                <button onClick={() => setQty(artisan.id, qty + 1)} aria-label={t("common.more")}>+</button>
              </div>
            </div>
          ))}
        </div>
        <div className="drawer-foot">
          <div className="summary-box">
            <div className="line"><span>{t("total")}</span><span>{formatFCFA(cartTotal, lang)}</span></div>
            <div className="line"><span>{t("delivery")}</span><span>{t("freeGift")}</span></div>
          </div>
          <button
            className="btn btn-primary btn-lg"
            disabled={cartItems.length === 0}
            onClick={() => guardAuth(placeOrder)}
          >
            {t("order")} ({cartCount})
          </button>
        </div>
      </aside>

      {/* Favoris */}
      <div className={`overlay${favOpen ? " on" : ""}`} onClick={() => setFavOpen(false)} />
      <aside className={`drawer${favOpen ? " on" : ""}`} aria-label={t("drawer.favs")}>
        <div className="drawer-head">
          <h3>{t("drawer.favs")}</h3>
          <button className="icon-btn" onClick={() => setFavOpen(false)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
        </div>
        <div className="drawer-body">
          {favs.size === 0 && (
            <div className="empty-state"><span className="big"><Icon name="heart" size={40} sw={1.5} /></span>{t("drawer.emptyFavs")}</div>
          )}
          {[...favs].map((id) => {
            const a = ARTISANS.find((x) => x.id === id);
            const r = RESTAURANTS.find((x) => x.id === id);
            const e = EVENTS.find((x) => x.id === id);
            const p = PROS.find((x) => x.id === id);
            const item = a ?? r ?? e ?? p;
            if (!item) return null;
            const emoji = "emoji" in item ? item.emoji : "⚡";
            const sub = a ? dt(a.craft, lang) : r ? dt(r.cuisine, lang) : e ? `${e.day} ${dt(e.month, lang)} · ${dt(e.where, lang)}` : p ? dt(p.job, lang) : "";
            return (
              <div className="cart-item" key={id}>
                <span className="ci-emoji ci-tile" style={{ background: "bg" in item ? (item as { bg?: string }).bg : undefined }}>{emoji}</span>
                <div className="ci-info"><b>{"title" in item ? dt(item.title, lang) : item.name}</b><span>{sub}</span></div>
                <button className="icon-btn" onClick={() => toggleFav(id)} aria-label={t("common.remove")}><Icon name="x" size={15} /></button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Wizard mission */}
      {missionOpen && (
        <div className="modal-back on" onClick={closeModal} onKeyDown={trapTab}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("wiz.need")}>
            <button className="modal-close" autoFocus onClick={closeModal} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
            <MissionWizard
              step={wizStep}
              zone={zone}
              mission={mission}
              result={missionResult}
              submitting={submitting}
              setMission={setMission}
              setStep={setWizStep}
              onSubmit={() => guardAuth(submitMission)}
              onClose={closeModal}
            />
          </div>
        </div>
      )}

      {/* Réservation resto */}
      {resto && (
        <div className="modal-back on" onClick={() => setResto(null)} onKeyDown={trapTab}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("resv.aria")}>
            <button className="modal-close" autoFocus onClick={() => setResto(null)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
            <h2>{t("resv.title", { name: resto.name })}</h2>
            <p className="sub">{dt(resto.cuisine, lang)} · {resto.open}</p>
            <div className="resto-info">
              <div className="rest-ava" style={{ background: resto.bg }}>{resto.img ? <img className="ava-img" src={resto.img} alt="" /> : resto.emoji}</div>
              <div>
                <b>{t("footer.menuOfDay")}</b>
                <div className="card-meta">{dt(resto.dish, lang)} · {formatFCFA(resto.dishPrice, lang)}</div>
              </div>
            </div>
            <div className="field">
              <label htmlFor="rd">{t("resv.date")}</label>
              <input id="rd" type="date" value={restoDate} onChange={(e) => setRestoDate(e.target.value)} min={todayStr()} />
            </div>
            <div className="field">
              <label>{t("resv.time")}</label>
              <div className="slot-grid">
                {(() => {
                  const [openH, closeH] = parseOpenHours(resto.open);
                  const slots = ["12h", "12h30", "13h", "13h30", "19h", "19h30", "20h", "21h"]
                    .filter((s) => { const h = slotHour(s); return h >= openH && h <= closeH; });
                  if (!slots.length) return <p className="mc-sub">{t("resv.noSlot", { open: resto.open })}</p>;
                  return slots.map((s) => (
                    <button key={s} className={`slot${restoSlot === s ? " on" : ""}`} onClick={() => setRestoSlot(s)}>{s}</button>
                  ));
                })()}
              </div>
            </div>
            <div className="field">
              <label htmlFor="rg">{t("resv.guests")}</label>
              <select id="rg" value={restoGuests} onChange={(e) => setRestoGuests(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n} {n > 1 ? t("common.people") : t("common.person")}</option>)}
              </select>
            </div>
            <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => guardAuth(reserveResto)}>{t("resv.confirm")}</button>
          </div>
        </div>
      )}

      {/* Mes missions */}
      <div className={`overlay${missionsOpen ? " on" : ""}`} onClick={() => setMissionsOpen(false)} />
      <aside className={`drawer${missionsOpen ? " on" : ""}`} aria-label={t("aria.myMissions")}>
        <div className="drawer-head">
          <h3>{t("drawer.missions")}</h3>
          <button className="icon-btn" onClick={() => setMissionsOpen(false)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
        </div>
        <div className="drawer-body">
          {missions.length === 0 && (
            <div className="empty-state"><span className="big">📋</span>{t("miss.emptyA")}<br />{t("miss.emptyB")}</div>
          )}
          {missions.map((mi) => (
            <div className="cart-item" key={mi.id}>
              <span className="ci-ico"><Icon name="wrench" size={19} /></span>
              <div className="ci-info">
                <b>{mi.description}</b>
                <span>{mi.id} · {new Date(mi.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR")}{mi.proId ? ` · ${PROS.find((p) => p.id === mi.proId)?.name ?? "Pro"}` : ""}</span>
              </div>
              {mi.status === "acceptee" && mi.proId && (
                <TrackCard
                  missionId={mi.id}
                  proName={PROS.find((p) => p.id === mi.proId)?.name ?? "Pro"}
                  onArrived={() => {
                    const name = PROS.find((p) => p.id === mi.proId)?.name ?? "Pro";
                    showToast(t("track.arrived", { name }));
                    addNotif("pin", t("track.arrivedBadge"), t("track.arrived", { name }));
                  }}
                />
              )}
              <button
                className="code-mini"
                title={t("miss.copyTitle")}
                onClick={() => { navigator.clipboard?.writeText(mi.code).catch(() => { }); showToast(t("miss.copied", { code: mi.code })); }}
              >{mi.code}</button>
            </div>
          ))}
          {missions.length > 0 && (
            <div className="mini-card" style={{ marginTop: 10 }}>
              <p className="mc-sub">{t("miss.reviewQ")} <a href="/compte" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("miss.reviewLink")}</a></p>
            </div>
          )}
        </div>
      </aside>

      {/* Modale détail */}
      {detail && (
        <div className="modal-back on" onClick={closeModal} onKeyDown={trapTab}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <DetailModal detail={detail} onClose={closeModal} onReserve={openResto} onMission={(p) => openMission({ proId: p?.id })} onRsvp={handleRsvp} rsvps={rsvps} onAdd={addToCart} ticketed={ticketed} onTicket={(e) => setTicket({ event: e, method: "Mobile Money" })} onICS={downloadICS} avis={detailAvis} />
          </div>
        </div>
      )}

      {/* Toast */}
      <div className={`toast ${toast?.kind ?? ""}${toast ? " on" : ""}`} role="status" aria-live="polite">
        {toast?.msg}
        {toast?.action && (
          <button className="toast-action" onClick={() => { toast.action!.fn(); setToast(null); }}>{toast.action.label}</button>
        )}
      </div>

      {/* Espace pro */}
      <div className={`overlay${proOpen ? " on" : ""}`} onClick={() => setProOpen(false)} />
      <aside className={`drawer${proOpen ? " on" : ""}`} aria-label={t("pro.title")}>
        <div className="drawer-head">
          <h3>{t("pro.title")}</h3>
          <button className="icon-btn" onClick={() => setProOpen(false)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
        </div>
        <div className="drawer-body">
          {user?.role === "pro" ? (
            <>
              <div className="pro-banner" style={{ marginBottom: 18 }}>
                <div>
                  <b>{PROS.find((p) => p.id === user.proId)?.name ?? user.name} · {dt(PROS.find((p) => p.id === user.proId)?.job ?? "Pro", lang)}</b><br />
                  <span>{t("pro.verified")}</span>
                </div>
                <span className="status-chip acceptee">{t("pro.online")}</span>
              </div>
              <div className="pro-stats">
                <div className="pro-stat"><div className="n">{missions.length}</div><div className="l">{t("pro.myMissions")}</div></div>
                <div className="pro-stat"><div className="n">4,9 ★</div><div className="l">{t("pro.myRating")}</div></div>
                <div className="pro-stat"><div className="n"><a href="/pro" style={{ color: "inherit" }}>{t("pro.dashboard")}</a></div><div className="l">{t("menu.proSpace")}</div></div>
              </div>
            </>
          ) : (
            <div className="pro-banner" style={{ marginBottom: 18, flexDirection: "column", alignItems: "flex-start", gap: 10 }}>
              <div>
                <b>{t("pro.ctaTitle")}</b><br />
                <span>{t("pro.ctaSub")}</span>
              </div>
              <a className="btn btn-primary btn-sm" href="/inscription?role=pro">{t("pro.become")}</a>
            </div>
          )}
          <div className="pro-stats">
            <div className="pro-stat"><div className="n">{cands.filter((c) => c.status === "nouvelle").length}</div><div className="l">{t("pro.new")}</div></div>
            <div className="pro-stat"><div className="n">{cands.filter((c) => c.status === "acceptee").length}</div><div className="l">{t("pro.accepted")}</div></div>
            <div className="pro-stat"><div className="n">4,9 ★</div><div className="l">{t("pro.myRating")}</div></div>
          </div>
          <h3 style={{ fontSize: 16, marginBottom: 12 }}>{t("pro.cands")}</h3>
          {cands.map((c) => (
            <div className="cand-card" key={c.id}>
              <div className="cc-info">
                <b>{c.client} · {dt(c.job, lang)}</b>
                <span><Icon name="pin" size={11} /> {dt(c.zone, lang)} · {c.budget} · {dt(c.date, lang)}</span>
              </div>
              <div className="cand-actions">
                <span className={`status-chip ${c.status}`}>{t(`pro.status${c.status === "nouvelle" ? "New" : c.status === "acceptee" ? "Acc" : "Ref"}`)}</span>
                {c.status === "nouvelle" && (
                  <>
                    <button className="btn btn-primary btn-sm" onClick={() => setCands((p) => p.map((x) => x.id === c.id ? { ...x, status: "acceptee" } : x))}>{t("pro.accept")}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setCands((p) => p.map((x) => x.id === c.id ? { ...x, status: "refusee" } : x))}>{t("pro.decline")}</button>
                  </>
                )}
              </div>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={simulateCand}>{t("pro.simulate")}</button>
        </div>
      </aside>

      {/* Agenda */}
      {agendaOpen && (
        <div className="modal-back on" onClick={() => setAgendaOpen(false)} onKeyDown={trapTab}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("agenda.title")}>
            <button className="modal-close" autoFocus onClick={() => setAgendaOpen(false)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
            <h2>{t("agenda.title")}</h2>
            <p className="sub">{t("agenda.sub")}</p>
            <div className="agenda-list">
              {[...events].sort((a, b) => monthRank(a.month) - monthRank(b.month) || Number(a.day) - Number(b.day)).map((e) => (
                <div className="agenda-day" key={e.id}>
                  <div className="agenda-date"><b>{e.day}</b><span>{dt(e.month, lang)}</span></div>
                  <div className="agenda-info">
                    <b><span className="event-emoji">{e.emoji}</span>{dt(e.title, lang)}</b>
                    <span>{e.time} · <Icon name="pin" size={11} /> {dt(e.where, lang)} · {t("agenda.going", { n: String(e.going) })} · {e.price ?? t("det.free")}</span>
                  </div>
                  <button className="icon-btn" onClick={() => downloadICS(e)} aria-label={t("agenda.addAria", { title: dt(e.title, lang) })} title={t("agenda.addTitle")} style={{ flex: "none" }}><Icon name="cal" size={15} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Billetterie événement */}
      {ticket && (
        <div className="modal-back on" onClick={() => setTicket(null)} onKeyDown={trapTab}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("tick.aria")}>
            <button className="modal-close" autoFocus onClick={() => setTicket(null)} aria-label={t("common.close")}><Icon name="x" size={16} /></button>
            <h2>{t("tick.title", { title: dt(ticket.event.title, lang) })}</h2>
            <p className="sub">{ticket.event.day} {dt(ticket.event.month, lang)} · {ticket.event.time} · {dt(ticket.event.where, lang)}</p>
            <div className="summary-box">
              <div className="line"><span>{t("tick.price")}</span><span>{ticket.event.price}</span></div>
              <div className="line"><span>{t("tick.fees")}</span><span>{t("tick.feesVal")}</span></div>
              <div className="line total"><span>{t("tick.total")}</span><span>{ticket.event.price}</span></div>
            </div>
            <div className="field">
              <label>{t("wiz.payLabel")}</label>
              <div className="pay-methods">
                {["Mobile Money", "Carte bancaire", "Orange Money", "MTN MoMo"].map((pm) => (
                  <button key={pm} className={`pay-m${ticket.method === pm ? " on" : ""}`} onClick={() => setTicket({ ...ticket, method: pm })}>{dt(pm, lang)}</button>
                ))}
              </div>
            </div>
            <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => guardAuth(buyTicket)}>{t("tick.payBtn", { price: ticket.event.price ?? "" })}</button>
          </div>
        </div>
      )}

      {/* Mur de connexion */}
      {authOpen && (
        <AuthModal mode={authMode} setMode={setAuthMode} onAuth={handleAuth} onClose={() => { setAuthOpen(false); pendingAction.current = null; }} />
      )}

    </>
  );
}

// ============================================================
// Header
// ============================================================
function Header({ favCount, cartCount, missionCount, menuOpen, query, onQuery, onMenu, onFavs, onCart, onMissions, onNav,
  dark, zone, onZone, zoneOpen, setZoneOpen, notifs, notifOpen, setNotifOpen, onReadAll, onReadOne, unreadCount, onPro, searchOpen, onSearchToggle, activeNav, user }: {
    favCount: number; cartCount: number; missionCount: number; menuOpen: boolean; query: string;
    onQuery: (v: string) => void; onMenu: () => void; onFavs: () => void; onCart: () => void;
    onMissions: () => void; onNav: (id: string) => void;
    dark: boolean; zone: Quartier; onZone: (z: Quartier) => void;
    zoneOpen: boolean; setZoneOpen: (v: boolean) => void;
    notifs: Notif[]; notifOpen: boolean; setNotifOpen: (v: boolean) => void;
    onReadAll: () => void; onReadOne: (id: number) => void; unreadCount: number; onPro: () => void; searchOpen: boolean; onSearchToggle: () => void; activeNav: string;
    user: { name: string; email: string; role?: string; proId?: string | null } | null;
  }) {
  const { t, lang, setLang } = useLang();
  const [userMenu, setUserMenu] = useState(false);
  // Ferme les panneaux au clic en dehors (le backdrop-filter du header piège le position:fixed)
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (zoneOpen && !t.closest(".zone-wrap")) setZoneOpen(false);
      if (notifOpen && !t.closest(".notif-wrap")) setNotifOpen(false);
      if (userMenu && !t.closest(".avatar-wrap")) setUserMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [zoneOpen, notifOpen, userMenu, setZoneOpen, setNotifOpen]);

  // Mobile : ouvre la recherche plein largeur et focus l'input
  useEffect(() => {
    if (searchOpen) {
      const inp = document.getElementById("globalSearch") as HTMLInputElement | null;
      inp?.focus();
    }
  }, [searchOpen]);

  const logout = async () => {
    setUserMenu(false);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => { });
    window.location.href = "/";
  };

  return (
    <header className="header">
      <div className="wrap header-in">
        <a className="logo" href="#" onClick={(e) => { e.preventDefault(); onNav("hero"); }} aria-label="Tadaa, accueil">
          <span className="logo-mark">T</span>
          <span className="logo-word">Tadaa</span>
        </a>
        <nav className={`nav${menuOpen ? " open" : ""}`} aria-label={t("aria.navMain")}>
          {[[t("nav.home"), "hero"], [t("nav.artisans"), "artisans"], [t("nav.cuisine"), "cuisine"], [t("nav.events"), "evenements"], [t("nav.services"), "services"]].map(([label, id]) => (
            <a key={id} href="#" className={`nav-link${activeNav === id ? " on" : ""}`} aria-current={activeNav === id ? "page" : undefined} onClick={(e) => { e.preventDefault(); onNav(id); }}>{label}</a>
          ))}
          <div className="nav-actions">
            <button onClick={() => { onCart(); onMenu(); }}><Icon name="cart" size={15} /> {t("drawer.cart")}{cartCount > 0 ? ` (${cartCount})` : ""}</button>
            <button onClick={() => { onMissions(); onMenu(); }}><Icon name="cal" size={15} /> {t("drawer.missions")}{missionCount > 0 ? ` (${missionCount})` : ""}</button>
            <button onClick={() => { onFavs(); onMenu(); }}><Icon name="heart" size={15} /> {t("drawer.favs")}{favCount > 0 ? ` (${favCount})` : ""}</button>
            <button onClick={() => { onPro(); onMenu(); }}><Icon name="wrench" size={15} /> {t("menu.proSpace")}</button>
            <button onClick={() => setLang(lang === "fr" ? "en" : "fr")}><Icon name="globe" size={15} /> {lang === "fr" ? "English (EN)" : "Français (FR)"}</button>
            <a href="/compte" onClick={onMenu}><Icon name="user" size={15} /> {user ? t("menu.account") : t("auth.login")}</a>
            {!user && <a href="/inscription" onClick={onMenu}><Icon name="star" size={15} /> {t("menu.create")}</a>}
          </div>
        </nav>
        <div className="header-actions">
          <div className="zone-wrap">
            <button className="zone-pill" onClick={() => { setZoneOpen(!zoneOpen); setNotifOpen(false); }} aria-haspopup="listbox" aria-expanded={zoneOpen}>
              <Icon name="pin" size={14} /> {zone === "Tous" ? t("zone.all") : zone} <Icon name="chevronDown" size={13} />
            </button>
            {zoneOpen && (
              <div className="zone-menu" role="listbox">
                {QUARTIERS.map((z) => (
                  <button key={z} role="option" aria-selected={zone === z} className={zone === z ? "on" : ""}
                    onClick={() => { onZone(z); setZoneOpen(false); }}>{z === "Tous" ? t("zone.allLong") : z}</button>
                ))}
              </div>
            )}
          </div>
          <button className="icon-btn m-show" onClick={onSearchToggle} aria-label={t("search.toggle")} title={t("search.toggle")} aria-expanded={searchOpen}><Icon name="search" size={18} /></button>
          <label className={`search${searchOpen ? " mobile-on" : ""}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input id="globalSearch" type="search" placeholder={t("search.placeholder")} value={query} onChange={(e) => onQuery(e.target.value)} aria-label="Rechercher" />
            {!query && <kbd className="search-kbd" aria-hidden="true">/</kbd>}
          </label>
          <button
            className="icon-btn lang-btn m-hide"
            onClick={() => setLang(lang === "fr" ? "en" : "fr")}
            aria-label={lang === "fr" ? "Switch to English" : "Passer en français"}
            title={lang === "fr" ? "English" : "Français"}
          >{lang === "fr" ? "EN" : "FR"}</button>
          <div className="notif-wrap">
            <button className="icon-btn" onClick={() => { setNotifOpen(!notifOpen); setZoneOpen(false); }} aria-label="Notifications" aria-expanded={notifOpen}>
              <Icon name="bell" size={18} />{unreadCount > 0 && <span className="badge-count" key={unreadCount}>{unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="notif-panel" role="dialog" aria-label="Notifications">
                <div className="notif-head">
                  <b>{t("notif.title")}</b>
                  <button onClick={onReadAll}>{t("notif.readAll")}</button>
                </div>
                {notifs.length === 0 && <div className="notif-empty">{t("notif.empty")}</div>}
                {notifs.map((n) => (
                  <div key={n.id} className={`notif-item${n.read ? "" : " unread"}`} role="button" tabIndex={0}
                    onClick={() => onReadOne(n.id)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onReadOne(n.id))}
                    style={{ cursor: "pointer" }}>
                    <span className="ni-icon">{/^[a-zA-Z]+$/.test(n.icon) ? <Icon name={n.icon} size={16} /> : n.icon}</span>
                    <div className="ni-body">
                      <div className="ni-title">{n.title}</div>
                      <div className="ni-text">{n.body}</div>
                      <div className="ni-time">{n.ts ? relTime(n.ts, lang) : dt(n.time, lang)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button className="icon-btn m-hide" onClick={onPro} aria-label={t("menu.proSpace")} title={t("menu.proSpace")}>🛠️</button>
          <button className="icon-btn m-hide" onClick={onCart} aria-label={t("drawer.cart")}>
            🧺{cartCount > 0 && <span className="badge-count" key={cartCount}>{cartCount}</span>}
          </button>
          <button className="icon-btn m-hide" onClick={onMissions} aria-label={t("drawer.missions")} title={t("drawer.missions")}>
            📋{missionCount > 0 && <span className="badge-count" key={missionCount}>{missionCount}</span>}
          </button>
          <button className="icon-btn m-hide" onClick={onFavs} aria-label={t("drawer.favs")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.5-9C1 8.5 3 5 6.5 5c2 0 3.5 1 4.5 2.5C12 6 13.5 5 15.5 5 19 5 21 8.5 20.5 12c-1 4.3-8.5 9-8.5 9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
            {favCount > 0 && <span className="badge-count" key={favCount}>{favCount}</span>}
          </button>
          <a className="btn btn-primary btn-sm m-hide" href="/pro" style={{ textDecoration: "none" }}>{t("nav.becomePro")}</a>
          <div className="avatar-wrap">
            {user ? (
              <button
                className="avatar avatar-btn"
                onClick={() => setUserMenu((v) => !v)}
                aria-label={`Menu du compte : ${user.name}`}
                aria-expanded={userMenu}
                title={user.name}
              >{user.name.charAt(0).toUpperCase()}</button>
            ) : (
              <a className="avatar avatar-guest" href="/connexion" aria-label={t("auth.login")} title={t("auth.login")}>?</a>
            )}
            {user && userMenu && (
              <div className="user-menu" role="menu">
                <div className="um-head"><b>{user.name}</b><span>{user.email}</span></div>
                <a href={user.role === "pro" ? "/pro" : user.role === "admin" ? "/admin" : "/compte"} role="menuitem" onClick={() => setUserMenu(false)}>
                  {user.role === "pro" ? t("menu.proSpace") : user.role === "admin" ? t("menu.admin") : t("menu.account")}
                </a>
                {user.role !== "admin" && <a href="/compte" role="menuitem" onClick={() => setUserMenu(false)}>📋 {t("menu.missions")}</a>}
                <button role="menuitem" onClick={logout}>🚪 {t("menu.logout")}</button>
              </div>
            )}
          </div>
          <button className="burger" onClick={onMenu} aria-label="Menu" aria-expanded={menuOpen}><span /><span /><span /></button>
        </div>
      </div>
    </header>
  );
}

// ============================================================
// Compteur animé (style CADC) : easing cubic, respecte prefers-reduced-motion
function CountStat({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1100;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setN(Math.round(value * e));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <b>{n}{suffix}</b>;
}

// Hero + ticker
// ============================================================
function Hero({ onMission, missionTotal, zone, onZone }: {
  onMission: (description?: string) => void; missionTotal: number | null;
  zone: Quartier; onZone: (z: Quartier) => void;
}) {
  const { t, lang } = useLang();
  const [need, setNeed] = useState("");
  return (
    <section className="hero" id="hero">
      <div className="wrap">
        <div className="card herocard">
          <div className="herocard-grid">
            <div className="hero-copy">
            <span className="badge gold" style={{ alignSelf: "flex-start" }}>{t("hero.pill")}</span>
            <h1>{t("hero.greet1")} <em>{t("hero.greet2")}</em></h1>
            <p className="hero-lede">{t("hero.lede")}</p>
            <form
              className="mission-bar"
              onSubmit={(e) => { e.preventDefault(); onMission(need.trim() || undefined); }}
            >
              <label className="mb-field">
                <span>{t("hero.mbar.need")}</span>
                <input
                  className="inp" value={need} onChange={(e) => setNeed(e.target.value)}
                  placeholder={t("hero.mbar.ph")} maxLength={140}
                />
              </label>
              <label className="mb-field">
                <span>{t("hero.mbar.zone")}</span>
                <select className="inp" value={zone} onChange={(e) => onZone(e.target.value as Quartier)}>
                  {QUARTIERS.map((z) => (
                    <option key={z} value={z}>{z === "Tous" ? t("zone.allLong") : z}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-primary btn-lg mb-cta">{t("hero.mbar.cta")}</button>
            </form>
            <div className="mb-suggest" role="group" aria-label={t("hero.mbar.cta")}>
              {(["hero.sug1", "hero.sug2", "hero.sug3"] as const).map((k) => (
                <button key={k} type="button" className="mb-sug" onClick={() => setNeed(t(k))}>
                  {t(k)}
                </button>
              ))}
            </div>
            <div className="hero-trust">
              <span><b>✓</b> {t("hero.trust1")}</span>
              <span><b>✓</b> {t("hero.trust2")}</span>
              <span><b>✓</b> {t("hero.trust3")}</span>
            </div>
            <div className="hero-stats">
              <div className="hs"><CountStat value={ARTISANS.length + PROS.length} /><span>{t("hero.statTalents")}</span></div>
              <div className="hs"><CountStat value={EVENTS.length} /><span>{t("hero.statEvents")}</span></div>
              <div className="hs"><b>{(() => {
                const all = [...ARTISANS, ...RESTAURANTS, ...PROS].map((x) => x.rating);
                return (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1).replace(".", ",");
              })()}/5</b><span>{t("hero.statRating")}</span></div>
              <div className="hs"><CountStat value={QUARTIERS.length - 1} /><span>{t("hero.statZones")}</span></div>
              {missionTotal != null && missionTotal > 0 && (
                <div className="hs"><CountStat value={missionTotal} /><span>{t("hero.statMissions")}</span></div>
              )}
            </div>
            <div className="zone-strip" role="group" aria-label={t("hero.mbar.zone")}>
              <span className="zone-strip-lbl">{lang === "en" ? "District" : "Quartier"}</span>
              {QUARTIERS.map((z) => (
                <button
                  key={z}
                  type="button"
                  className={`zone-chip${zone === z ? " on" : ""}`}
                  aria-pressed={zone === z}
                  onClick={() => onZone(z)}
                >
                  {z === "Tous" ? (lang === "en" ? "All Douala" : "Tout Douala") : z}
                </button>
              ))}
            </div>
            </div>
            <div className="hero-3d-stage" aria-hidden="true">
              <div className="hero-3d-chip c1">
                <span className="hero-3d-chip-ico"><Icon name="shield" size={15} sw={2} /></span>
                <div>
                  <b>{lang === "en" ? "Escrow 6 digits" : "Code à 6 chiffres"}</b>
                  <span>{lang === "en" ? "Mobile Money safe" : "Paiement protégé"}</span>
                </div>
              </div>
              <div className="hero-3d-orb">
                <div className="hero-3d-ring" />
                <div className="hero-3d-ring r2" />
                <div className="hero-3d-core">
                  <span className="hero-3d-live"><i />{lang === "en" ? "Live" : "En direct"}</span>
                  <div className="hero-3d-city">{zone === "Tous" ? "Douala" : zone}</div>
                  <div className="hero-3d-sub">Akwa · Bonanjo · Bali · Makepe</div>
                </div>
              </div>
              <div className="hero-3d-chip c2">
                <span className="hero-3d-chip-ico"><Icon name="badgeCheck" size={15} sw={2} /></span>
                <div>
                  <b>{ARTISANS.length + PROS.length}+ {lang === "en" ? "verified pros" : "pros vérifiés"}</b>
                  <span>4,9 ★ · {lang === "en" ? "Fast reply" : "Réponse rapide"}</span>
                </div>
              </div>
              <div className="hero-escrow-pill">
                <Icon name="shield" size={13} sw={2} />
                <span>{lang === "en" ? "Escrow Code" : "Code Séquestre"}</span>
                <code>482 913</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


function PromoBanner({ onOpen }: { onOpen: (a: Artisan) => void }) {
  const { t, lang } = useLang();
  const artisan = [...ARTISANS].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)[0];
  return (
    <aside className="feat-artisan" aria-label={t("promo.eyebrow")}>
      <div className="feat-copy">
        <span className="promo-eyebrow">{t("promo.eyebrow")} · {artisan.zone ?? ITEM_ZONE[artisan.id] ?? "Douala"}</span>
        <h2 className="feat-name">{artisan.name}</h2>
        <span className="feat-craft">{dt(artisan.craft, lang)}</span>
        {artisan.quote && (
          <blockquote className="feat-quote">
            <Icon name="quote" size={22} sw={1.5} />
            <p>{artisan.quote}</p>
            <cite>{t("promo.says")}</cite>
          </blockquote>
        )}
        <div className="feat-meta">
          <span><Stars rating={artisan.rating} /> <b>{artisan.rating.toFixed(1).replace(".", ",")}/5</b> · {artisan.reviews} {t("promo.reviews")}</span>
          <span className="feat-price">{dt(artisan.priceLabel, lang)}</span>
        </div>
        <button className="btn btn-primary" onClick={() => onOpen(artisan)}>{t("promo.cta")}</button>
      </div>
      <div className="feat-visual" style={{ background: artisan.bg }} aria-hidden="true">
        {artisan.img
          ? <img className="hero-img" src={artisan.img} alt="" />
          : <span className="feat-glyph"><Icon name={craftIcon(artisan.craft)} size={64} sw={1.25} /></span>}
      </div>
    </aside>
  );
}

// Barre de catégories collante : filtre les sections catalogue en direct
const CAT_FILTERS = [
  { id: "tous", icon: "grid", key: "zone.all" },
  { id: "artisans", icon: "bag", key: "nav.artisans" },
  { id: "cuisine", icon: "chef", key: "nav.cuisine" },
  { id: "evenements", icon: "cal", key: "nav.events" },
  { id: "services", icon: "wrench", key: "nav.services" },
] as const;

// Rail latéral numéroté (desktop large) : sections principales, style CODE AXIS
function SideRail({ activeNav, onNav }: { activeNav: string; onNav: (id: string) => void }) {
  const { t } = useLang();
  const items: [string, string][] = [
    ["hero", t("nav.home")],
    ["categories", t("rail.cat")],
    ["artisans", t("nav.artisans")],
    ["cuisine", t("nav.cuisine")],
    ["evenements", t("nav.events")],
    ["services", t("nav.services")],
    ["avis", t("sec.reviews.t")],
    ["actus", t("news.t")],
  ];
  return (
    <nav className="side-rail" aria-label={t("aria.navMain")}>
      {items.map(([id, label], i) => (
        <button key={id} className={activeNav === id ? "on" : ""} onClick={() => onNav(id)} title={label}>
          <span className="sr-num">{String(i + 1).padStart(2, "0")}</span>
          <span className="sr-label">{label}</span>
        </button>
      ))}
    </nav>
  );
}

function CatBar({ catFilter, onFilter }: {
  catFilter: "tous" | "artisans" | "cuisine" | "evenements" | "services" | "saveurs";
  onFilter: (c: typeof catFilter) => void;
}) {
  const { t } = useLang();
  return (
    <nav className="catbar" role="group" aria-label={t("catbar.label")}>
      <div className="wrap" style={{ display: "flex", gap: 2, overflowX: "auto", padding: 0 }}>
        {CAT_FILTERS.map((c) => (
          <button
            key={c.id}
            className={catFilter === c.id ? "on" : ""}
            style={catFilter === c.id ? { color: "var(--text)", borderBottomColor: "var(--gold)" } : undefined}
            aria-pressed={catFilter === c.id}
            onClick={() => onFilter(c.id)}
          >
            <Icon name={c.icon} size={16} /> {t(c.key)}
          </button>
        ))}
      </div>
    </nav>
  );
}

// ============================================================
// Sections
// ============================================================
function Empty({ text }: { text: string }) {
  return <div className="empty-state" style={{ gridColumn: "1/-1" }}><span className="big">🔍</span>{text}</div>;
}

// Couverture illustrative d'un pro selon son métier (classes cv-* du prototype)
function proCover(job: string): string {
  const j = job.toLowerCase();
  if (/plomb|eau|fuite/.test(j)) return "cv-plomberie";
  if (/coiff|tress|cheveu/.test(j)) return "cv-coiffure";
  if (/jardin|plante|arros/.test(j)) return "cv-jardin";
  if (/peint|décor/.test(j)) return "cv-peinture";
  if (/déménag|demenag|transport/.test(j)) return "cv-demenagement";
  if (/cours|prof|étud|ecole|scol/.test(j)) return "cv-cours";
  if (/cuisin|cuisine|chef|traiteur/.test(j)) return "cv-cuisine";
  if (/moto|chauffeur|conduite|voiture/.test(j)) return "cv-moto";
  if (/ménage|menage|entretien|repass/.test(j)) return "cv-menage";
  if (/aide|senior|personne|accompagn/.test(j)) return "cv-senior";
  if (/famille|enfant|bébé|bebe/.test(j)) return "cv-famille";
  return "cv-bricolage";
}

// Icône métier pour la pastille des cartes artisan (zéro emoji)
function craftIcon(craft: string): string {
  const c = craft.toLowerCase();
  if (/céram|ceram|poterie|argile/.test(c)) return "vase";
  if (/tiss|pag|nipp|brod/.test(c)) return "layers";
  if (/cosm|savon|beauté|beaute|naturel/.test(c)) return "sparkles";
  if (/couture|coup|mode|vêt|vet|tailleur/.test(c)) return "scissors";
  if (/bois|ébén|eben|menuis|sculpt|sacré|sacre/.test(c)) return "tree";
  if (/fleur|bouquet|jardin/.test(c)) return "flower";
  return "bag";
}

// Bento des forces & atouts de Tadaa Cameroun
function StrengthsBento({ onMission }: { onMission: () => void }) {
  const { lang } = useLang();
  const isEn = lang === "en";
  return (
    <section aria-label={isEn ? "Why Tadaa Cameroun" : "Les forces de Tadaa Cameroun"}>
      <div className="strengths-bento">
        <article className="sb-card sb-ink sb-span-6 reveal" onClick={onMission} style={{ cursor: "pointer" }}>
          <div className="sb-top">
            <span className="sb-num">01 · {isEn ? "Zero-risk escrow" : "Séquestre zéro risque"}</span>
            <span className="sb-ico"><Icon name="shield" size={20} sw={1.75} /></span>
          </div>
          <h3>{isEn ? "Pay via Mobile Money, release only with your 6-digit code" : "Mobile Money bloqué, libéré uniquement par votre code à 6 chiffres"}</h3>
          <p>{isEn ? "MTN & Orange Money funds stay protected until the job is done to your satisfaction." : "Vos fonds MTN & Orange Money restent protégés jusqu'à la fin réelle de la prestation."}</p>
          <span className="sb-tag">{isEn ? "100% protected · Start a mission →" : "100 % protégé · Publier une mission →"}</span>
        </article>

        <article className="sb-card sb-accent sb-span-3 reveal" style={{ "--rd": "80ms" } as React.CSSProperties}>
          <div className="sb-top">
            <span className="sb-num">02</span>
            <span className="sb-ico"><Icon name="badgeCheck" size={20} sw={1.75} /></span>
          </div>
          <h3>{isEn ? "Vetted local pros" : "Pros vérifiés du quartier"}</h3>
          <p>{isEn ? "ID-checked artisans, cooks & technicians across Akwa, Bonanjo, Bali & Makepe." : "Identité contrôlée et avis réels à Akwa, Bonanjo, Bali et Makepe."}</p>
          <span className="sb-tag">{isEn ? "Reply < 30 min" : "Réponse < 30 min"}</span>
        </article>

        <article className="sb-card sb-span-3 reveal" style={{ "--rd": "160ms" } as React.CSSProperties}>
          <div className="sb-top">
            <span className="sb-num">03</span>
            <span className="sb-ico"><Icon name="sparkles" size={20} sw={1.75} /></span>
          </div>
          <h3>{isEn ? "Douala & Diaspora" : "Douala, 3G & Diaspora"}</h3>
          <p>{isEn ? "Lightweight offline-ready PWA. Book for yourself or for family in Cameroon." : "PWA fluide même en 3G. Commandez ou réservez pour vos proches au pays."}</p>
          <span className="sb-tag">{isEn ? "Transparent FCFA" : "Prix clairs en FCFA"}</span>
        </article>
      </div>
    </section>
  );
}

// Carte "Garantie Tadaa" : paiement bloqué, code de fin, remboursement (style prototype)
function GuaranteeCard() {
  const { t } = useLang();
  const steps: [string, string, string][] = [
    ["wallet", t("guar.s1t"), t("guar.s1d")],
    ["badgeCheck", t("guar.s2t"), t("guar.s2d")],
    ["alert", t("guar.s3t"), t("guar.s3d")],
  ];
  return (
    <div className="card guar-strip">
      <div className="guar-head">
        <TactileStamp3D
          frontLabel={t("guar.badge")}
          backTitle={t("guar.s2t")}
          backSub={t("guar.s2d")}
          ariaLabel={t("guar.badge")}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span className="badge ink">{t("guar.badge")}</span>
          <strong className="guar-title">{t("guar.title")}</strong>
          <a className="guar-link" href="/legal">{t("guar.link")}</a>
        </div>
      </div>
      {steps.map(([icon, tt, dd]) => (
        <div className="guar-step" key={tt}>
          <span className="guar-ico"><Icon name={icon} size={20} sw={1.75} /></span>
          <div><strong>{tt}</strong><div className="guar-desc">{dd}</div></div>
        </div>
      ))}
    </div>
  );
}

// Baromètre des prix : fourchettes réelles calculées depuis le catalogue
// Cartes promo Diaspora + Entreprises (style prototype)
function PromoPair() {
  const { t } = useLang();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))", gap: 16 }}>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="badge gold">{t("diao.badge")}</span>
        <strong style={{ fontSize: 18 }}>{t("diao.title")}</strong>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{t("diao.sub")}</p>
        <a className="btn btn-ghost btn-sm" href="/diaspora" style={{ alignSelf: "flex-start", marginTop: 4 }}>{t("diao.cta")} →</a>
      </div>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="badge">{t("ent.badge")}</span>
        <strong style={{ fontSize: 18 }}>{t("ent.title")}</strong>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{t("ent.sub")}</p>
        <a className="btn btn-ghost btn-sm" href="/entreprises" style={{ alignSelf: "flex-start", marginTop: 4 }}>{t("ent.cta")} →</a>
      </div>
    </div>
  );
}

// Les 3 piliers de Tadaa : univers rapides qui filtrent et scrollent
function PillarBar({ onPick }: { onPick: (f: "services" | "saveurs" | "evenements", anchor: string) => void }) {
  const { t } = useLang();
  const pillars = [
    { f: "services" as const, anchor: "services", icon: "wrench", tint: "var(--greent)", fg: "var(--brand-primary)", t: t("pil.t1"), d: t("pil.d1"), n: PROS.length },
    { f: "saveurs" as const, anchor: "artisans", icon: "chef", tint: "var(--goldt)", fg: "var(--brand-accent)", t: t("pil.t2"), d: t("pil.d2"), n: ARTISANS.length + RESTAURANTS.length },
    { f: "evenements" as const, anchor: "evenements", icon: "cal", tint: "var(--brand-trust-t)", fg: "var(--brand-trust)", t: t("pil.t3"), d: t("pil.d3"), n: EVENTS.length },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 14 }}>
      {pillars.map((p) => (
        <button key={p.f} className="card pillar-card" onClick={() => onPick(p.f, p.anchor)} style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", gap: 10, padding: 20, border: "1px solid var(--border)" }}>
          <span className="pil-ico" style={{ background: p.tint, color: p.fg }}><Icon name={p.icon} size={26} /></span>
          <strong style={{ fontSize: 18 }}>{p.t}</strong>
          <span className="muted" style={{ fontSize: 13 }}>{p.d}</span>
          <span className="badge mut" style={{ alignSelf: "flex-start" }}>{p.n}</span>
        </button>
      ))}
    </div>
  );
}

function PriceBarometer({ pros }: { pros: Pro[] }) {
  const { t, lang } = useLang();
  const rows = useMemo(() => {
    const byJob = new Map<string, number[]>();
    for (const p of pros) {
      const k = dt(p.job, lang);
      byJob.set(k, [...(byJob.get(k) ?? []), p.priceFrom]);
    }
    return [...byJob.entries()]
      .map(([job, prices]) => ({ job, min: Math.min(...prices), max: Math.max(...prices), n: prices.length }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 6);
  }, [pros, lang]);
  if (rows.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="sec"><h2 className="h2">{t("baro.title")}</h2><span className="muted" style={{ fontSize: 13 }}>{t("baro.sub")}</span></div>
      <div className="baro-card">
        <div className="baro-head">
          <h3>{t("baro.title")}</h3>
          <span>{t("baro.sub")}</span>
        </div>
        {rows.map((r) => (
          <div className="baro-row" key={r.job}>
            <span className="baro-job">{r.job}</span>
            <span className="baro-dots" aria-hidden="true" />
            <span className="baro-price">
              {r.min === r.max ? `${t("baro.from")} ${formatFCFA(r.min, lang)}` : `${formatFCFA(r.min, lang)} ${t("baro.to")} ${formatFCFA(r.max, lang)}`}
            </span>
          </div>
        ))}
        <p className="baro-note">{t("baro.note")}</p>
      </div>
    </div>
  );
}

// Familles de métiers : comptage des pros correspondants par mots-clés
const FAMILY_RE: Record<string, RegExp> = {
  maison: /ménage|menage|garde|enfant|bébé|bebe|couture|repass/i,
  jardin: /jardin|plante|arros|extérieur|exterieur/i,
  tech: /plomb|électric|electric|dépann|depann|install/i,
  cours: /cours|prof|étud|scol|langue/i,
};


function ArtisanSection({ artisans, crafts, craft, sortBy, loading, favs, onFav, onAdd, onOpen, onCraft, onSort, empty }: {
  artisans: Artisan[]; crafts: string[]; craft: string; loading: boolean;
  sortBy: "pertinence" | "prix-asc" | "prix-desc" | "note"; favs: Set<string>;
  onFav: (id: string) => void; onAdd: (a: Artisan) => void; onOpen: (a: Artisan) => void;
  onCraft: (c: string) => void; onSort: (s: "pertinence" | "prix-asc" | "prix-desc" | "note") => void; empty: boolean;
}) {
  const { t, lang } = useLang();
  return (
    <section className="section section-alt" id="artisans">
      <div className="wrap">
        <div className="sec-head row-head">
          <div>
            <span className="sec-kicker">02 · {lang === "en" ? "Local Craft" : "Savoir-faire & Créations"}</span>
            <h2>{t("sec.artisans.t")}</h2>
            <p>{t("sec.artisans.s")}</p>
            <a className="sec-more" href="/artisans">{t("sec.more")} →</a>
          </div>
          <div className="chips" role="group" aria-label={t("aria.filterCraft")}>
            {crafts.map((c) => (
              <button key={c} className={`chip${craft === c ? " on" : ""}`} aria-pressed={craft === c} onClick={() => onCraft(c)}>{dt(c, lang)}</button>
            ))}
          </div>
        </div>
        <div className="toolbar">
          <span className="toolbar-count">{t(artisans.length > 1 ? "creations.many" : "creations.one", { n: String(artisans.length) })}</span>
          <label className="toolbar-sort">
            {t("sort.label")}
            <select value={sortBy} onChange={(e) => onSort(e.target.value as typeof sortBy)}>
              <option value="pertinence">{t("sort.pertinence")}</option>
              <option value="note">{t("sort.note")}</option>
              <option value="prix-asc">{t("sort.asc")}</option>
              <option value="prix-desc">{t("sort.desc")}</option>
            </select>
          </label>
        </div>
        <span className="rail-hint" aria-hidden="true">{lang === "en" ? "Swipe to explore →" : "Glisser pour explorer →"}</span>
        <div className="card-grid">
          {loading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skel skel-card" />)}
          {!loading && artisans.map((a, i) => (
            <article className="card reveal" key={a.id} style={{ "--rd": `${Math.min(i, 8) * 60}ms` } as React.CSSProperties}>
              <div className="card-img" style={{ background: a.bg }} onClick={() => onOpen(a)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.img || `https://picsum.photos/seed/tadaa-${a.id}/640/480`} alt={a.name} loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                <span className="craft-tile" aria-hidden="true"><Icon name={craftIcon(a.craft)} size={22} sw={1.75} /></span>
                <Heart on={favs.has(a.id)} onClick={() => onFav(a.id)} />
                <button
                  className="quick-add"
                  onClick={(e) => { e.stopPropagation(); onAdd(a); }}
                  aria-label={`Ajouter ${a.name} au panier`}
                  title={t("btn.add")}
                >+</button>
              </div>
              <div className="card-body">
                <h3><button className="linklike" onClick={() => onOpen(a)}>{a.name}</button></h3>
                <div className="card-meta">{dt(a.craft, lang)} · <Stars rating={a.rating} /> ({a.reviews}){ITEM_ZONE[a.id] ? <>{" · "}<Icon name="pin" size={11} /> {dt(ITEM_ZONE[a.id], lang)}</> : ""}</div>
                <div className="card-foot">
                  <span className="price">{dt(a.priceLabel, lang)}</span>
                  <button className="btn btn-primary btn-sm" onClick={() => onAdd(a)}>{t("btn.add")}</button>
                </div>
                {i % 3 === 0 && <span className="avail-pill"><Icon name="check" size={11} sw={2.5} /> {t("art.avail")}</span>}
              </div>
            </article>
          ))}
          {!loading && empty && <Empty text={t("empty.artisans")} />}
        </div>
      </div>
    </section>
  );
}

function CuisineSection({ restaurants, favs, loading, onFav, onReserve, onOpen, empty }: {
  restaurants: Restaurant[]; favs: Set<string>; loading: boolean; onFav: (id: string) => void;
  onReserve: (r: Restaurant) => void; onOpen: (r: Restaurant) => void; empty: boolean;
}) {
  const { t, lang } = useLang();
  return (
    <section className="section" id="cuisine">
      <div className="wrap">
        <div className="sec-head">
          <span className="sec-kicker">03 · {lang === "en" ? "Tables & Flavors" : "Tables & Saveurs"}</span>
          <h2>{t("sec.cuisine.t")}</h2>
          <p>{t("sec.cuisine.s")}</p>
          <a className="sec-more" href="/restaurants">{t("sec.more")} →</a>
        </div>
        <span className="rail-hint" aria-hidden="true">{lang === "en" ? "Swipe to explore →" : "Glisser pour explorer →"}</span>
        <div className="rest-grid">
          {loading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skel skel-row" />)}
          {!loading && restaurants.map((r, i) => (
            <article className="rest-card reveal" key={r.id} style={{ "--rd": `${Math.min(i, 8) * 70}ms` } as React.CSSProperties}>
              <div className="rest-head">
                <div className="rest-ava" style={{ background: r.bg }} role="button" tabIndex={0} onClick={() => onOpen(r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(r))} aria-label={`Voir ${r.name}`}>{r.img ? <img className="ava-img" src={r.img} alt="" loading="lazy" /> : r.emoji}</div>
                <div style={{ flex: 1 }}>
                  <h3><button className="linklike" onClick={() => onOpen(r)}>{r.name}</button></h3>
                  <div className="card-meta">{dt(r.cuisine, lang)}</div>
                </div>
                <Heart on={favs.has(r.id)} onClick={() => onFav(r.id)} />
              </div>
              <div className="rest-dish"><b>{t("menuOfDay")}</b> {dt(r.dish, lang)} · <span className="rest-price">{formatFCFA(r.dishPrice, lang)}</span></div>
              <div className="rest-foot">
                <span className="card-meta"><Stars rating={r.rating} /> {r.rating} ({r.reviews}){ITEM_ZONE[r.id] ? <>{" · "}<Icon name="pin" size={11} /> {dt(ITEM_ZONE[r.id], lang)}</> : ""}</span>
                <button className="btn btn-primary btn-sm" onClick={() => onReserve(r)}>{t("btn.reserve")}</button>
              </div>
            </article>
          ))}
          {!loading && empty && <Empty text={t("empty.restos")} />}
        </div>
      </div>
    </section>
  );
}

function EventsSection({ events, favs, rsvps, loading, ticketed, onFav, onRsvp, onOpen, onAgenda, empty }: {
  events: EventItem[]; favs: Set<string>; rsvps: Set<string>; loading: boolean; ticketed: Set<string>;
  onFav: (id: string) => void; onRsvp: (id: string) => void; onOpen: (e: EventItem) => void;
  onAgenda: () => void; empty: boolean;
}) {
  const { t, lang } = useLang();
  const [evFilter, setEvFilter] = useState<"tous" | "weekend" | "gratuit">("tous");
  // Les dates réelles sont calculées côté client (new Date() interdit au prerender)
  const [weekendIds, setWeekendIds] = useState<Set<string>>(new Set());
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    const [sat, sun] = weekendRange();
    const soon = new Date();
    soon.setDate(soon.getDate() + 7);
    setWeekendIds(new Set(EVENTS.filter((e) => {
      const d = eventDate(e);
      return d >= sat && d <= sun;
    }).map((e) => e.id)));
    setNewIds(new Set(EVENTS.filter((e) => {
      const d = eventDate(e);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      return d >= today && d <= soon;
    }).map((e) => e.id)));
  }, []);
  const filtered = events.filter((e) => {
    if (evFilter === "gratuit") return e.tagType === "free" || !e.price;
    if (evFilter === "weekend") return weekendIds.has(e.id);
    return true;
  });
  return (
    <section className="section section-alt" id="evenements">
      <div className="wrap">
        <div className="sec-head row-head">
          <div>
            <span className="sec-kicker">04 · {lang === "en" ? "Local Agenda" : "Agenda Local"}</span>
            <h2>{t("sec.events.t")}</h2>
            <p>{t("sec.events.s")}</p>
            <a className="sec-more" href="/evenements">{t("sec.more")} →</a>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onAgenda}>{t("sec.events.agenda")}</button>
        </div>
        <div className="chips" role="group" aria-label={t("aria.filterEvents")} style={{ marginBottom: 18 }}>
          {([["tous", t("evf.all")], ["weekend", t("evf.weekend")], ["gratuit", t("evf.free")]] as const).map(([k, label]) => (
            <button key={k} className={`chip${evFilter === k ? " on" : ""}`} aria-pressed={evFilter === k} onClick={() => setEvFilter(k)}>{label}</button>
          ))}
        </div>
        <div className="event-scroll drag-scroll">
          {loading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skel" style={{ flex: "0 0 300px", height: 220, borderRadius: "var(--r-lg)" }} />)}
          {!loading && filtered.map((e, i) => {
            const going = e.going + (rsvps.has(e.id) ? 1 : 0);
            const rsvped = rsvps.has(e.id);
            return (
              <article className="event-card reveal" key={e.id} style={{ "--rd": `${Math.min(i, 8) * 70}ms` } as React.CSSProperties}>
                <div className="event-date" role="button" tabIndex={0} onClick={() => onOpen(e)} onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), onOpen(e))}>
                  <span className="day">{e.day}</span>
                  <span className="mon">{dt(e.month, lang)} · {e.time}</span>
                </div>
                <div className="event-body" role="button" tabIndex={0} onClick={() => onOpen(e)} onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), onOpen(e))}>
                  <h3>{dt(e.title, lang)}{newIds.has(e.id) && <span className="new-tag">{dt("Nouveau", lang)}</span>}</h3>
                  <div className="event-where"><Icon name="pin" size={11} /> {dt(e.where, lang)}{ITEM_ZONE[e.id] ? ` · ${dt(ITEM_ZONE[e.id], lang)}` : ""} · {going} {t("interested")}</div>
                </div>
                <div className="event-foot">
                  <span className={`event-tag ${e.tagType === "free" ? "free" : e.tagType === "pay" ? "pay" : ""}`}>{dt(e.tag, lang)}</span>
                  <span style={{ fontWeight: 800, fontSize: 13 }}>{ticketed.has(e.id) ? t("ticket.bought") : (e.price ?? t("free"))}</span>
                  <button
                    className={`like${rsvped ? " on" : ""}`}
                    onClick={() => onRsvp(e.id)}
                    aria-pressed={rsvped}
                    title={rsvped ? t("rsvp.cancelTitle") : t("rsvp.joinTitle")}
                  >
                    {rsvped ? t("btn.joined") : t("btn.coming")}
                  </button>
                  <Heart on={favs.has(e.id)} onClick={() => onFav(e.id)} />
                </div>
              </article>
            );
          })}
          {!loading && empty && filtered.length === 0 && <Empty text={t("empty.events")} />}
          {!loading && !empty && filtered.length === 0 && <Empty text={t("evf.none")} />}
        </div>
      </div>
    </section>
  );
}

function ServicesSection({ pros, favs, loading, onFav, onMission, onOpen, empty }: {
  pros: Pro[]; favs: Set<string>; loading: boolean; onFav: (id: string) => void;
  onMission: (p: Pro) => void; onOpen: (p: Pro) => void; empty: boolean;
}) {
  const { t, lang } = useLang();
  return (
    <section className="section" id="services">
      <div className="wrap">
        <div className="sec-head">
          <span className="sec-kicker">05 · {lang === "en" ? "Verified Pros" : "Pros à Domicile"}</span>
          <h2>{t("sec.services.t")}</h2>
          <p>{t("sec.services.s")}</p>
          <a className="sec-more" href="/services">{t("sec.more")} →</a>
        </div>
        <span className="rail-hint" aria-hidden="true">{lang === "en" ? "Swipe to explore →" : "Glisser pour explorer →"}</span>
        <div className="pro-grid">
          {loading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skel skel-row" />)}
          {!loading && pros.map((p, i) => (
            <article className="pro-card reveal" key={p.id} style={{ "--rd": `${Math.min(i, 8) * 60}ms`, overflow: "hidden" } as React.CSSProperties}>
              {p.img
                ? <img src={p.img} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "16/10", objectFit: "cover", display: "block" }} />
                : <div className={`cover ${proCover(p.job)}`} style={{ aspectRatio: "16/10" }} aria-hidden="true" />}
              <div className="pro-top">
                <div className="pro-ava" style={{ background: p.bg }} role="button" tabIndex={0} onClick={() => onOpen(p)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(p))} aria-label={`Voir ${p.name}`}>{p.img ? <img className="ava-img" src={p.img} alt="" loading="lazy" /> : p.emoji}</div>
                <div style={{ flex: 1 }}>
                  <h3><button className="linklike" onClick={() => onOpen(p)}>{p.name}</button></h3>
                  <div className="card-meta">{dt(p.job, lang)} · <Stars rating={p.rating} /> ({p.reviews}){ITEM_ZONE[p.id] ? <>{" · "}<Icon name="pin" size={11} /> {dt(ITEM_ZONE[p.id], lang)}</> : ""}</div>
                </div>
                <Heart on={favs.has(p.id)} onClick={() => onFav(p.id)} />
              </div>
              <div className="pro-badges">
                {p.badges.slice(0, 2).map((b) => <span key={b} className={`badge${b === "Top pro" ? " gold" : ""}`}>{dt(b, lang)}</span>)}
                <span className="badge mut">{p.years} {t("yearsExp")}</span>
              </div>
              <div className="pro-services">{dtAll(p.services, lang).join(" · ")}</div>
              <div className="card-foot">
                <span className="price">{t("from")} {formatFCFA(p.priceFrom, lang)}<small> {t("perJob")}</small></span>
                <button className="btn btn-ghost btn-sm" onClick={() => onMission(p)}>{t("btn.ask")}</button>
              </div>
            </article>
          ))}
          {!loading && empty && <Empty text={t("empty.pros")} />}
        </div>
      </div>
    </section>
  );
}

// Bandeau actualités : 3 derniers articles du blog (gérés en admin)

function ReviewsSection({ reviews, empty }: { reviews: Review[]; empty: boolean }) {
  const { t, lang } = useLang();
  const shown = reviews.slice(0, 6);
  return (
    <section className="section section-alt" id="avis">
      <div className="wrap">
        <div className="sec-head">
          <span className="sec-kicker">06 · {lang === "en" ? "Neighborhood Voices" : "Voix du Quartier"}</span>
          <h2>{t("sec.reviews.t")}</h2>
          <p>{t("sec.reviews.s")}</p>
        </div>
        <span className="rail-hint" aria-hidden="true">{lang === "en" ? "Swipe to explore →" : "Glisser pour explorer →"}</span>
        <div className="review-grid">
          {shown.map((r, i) => (
            <article className="review-card reveal" key={i} style={{ "--rd": `${i * 90}ms` } as React.CSSProperties}>
              <div className="review-head">
                <div className="review-ava" style={{ background: r.bg }}>{r.name.charAt(0)}</div>
                <div>
                  <b style={{ fontSize: 15 }}>{r.name}</b>
                  <div><Stars rating={r.rating} style={{ fontSize: 13 }} /></div>
                </div>
              </div>
              <p>&laquo;&nbsp;{dt(r.text, lang)}&nbsp;&raquo;</p>
              <div className="review-meta">{dt(r.context, lang)}</div>
            </article>
          ))}
          {empty && <Empty text={t("empty.reviews")} />}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// Footer
// ============================================================
function Footer({ onNav, newsletter, onNewsletter, onSubscribe }: {
  onNav: (id: string) => void; newsletter: string;
  onNewsletter: (v: string) => void; onSubscribe: (e: React.FormEvent) => void;
}) {
  const { t, lang } = useLang();
  const cols: [string, string, [string, string][]][] = [
    [t("nav.artisans"), "nav.artisans", [["Céramique", "artisans"], ["Tissage", "artisans"], ["Savon & cosmétiques", "artisans"], ["Couture", "artisans"]]],
    [t("nav.cuisine"), "nav.cuisine", [["Menu du jour", "cuisine"], ["Plats faits maison", "cuisine"], ["Pâtisseries", "cuisine"], ["Réserver une table", "cuisine"]]],
    [t("nav.services"), "nav.services", [["Plomberie", "services"], ["Ménage", "services"], ["Garde d'enfants", "services"], ["Jardinage", "services"]]],
    [t("nav.events"), "nav.events", [["Concerts", "evenements"], ["Marchés", "evenements"], ["Ateliers", "evenements"], ["Football du quartier", "evenements"]]],
  ];
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <a className="logo" href="#" onClick={(e) => { e.preventDefault(); onNav("hero"); }}>
            <span className="logo-mark">T</span><span className="logo-word">Tadaa</span>
          </a>
          <p className="footer-tag">{t("footer.tag")}</p>
        </div>
        {cols.map(([title, key, links]) => (
          <nav className="footer-col" key={key} aria-label={`Liens ${title}`}>
            <h4>{title}</h4>
            {links.map(([label, id]) => (
              <a key={label} href="#" onClick={(e) => { e.preventDefault(); onNav(id); }}>{dt(label, lang)}</a>
            ))}
          </nav>
        ))}
      </div>
      <div className="wrap footer-bottom">
        <span>{t("footer.copyright")}</span>
        <span className="footer-links"><a href="/restaurants">{t("nav.cuisine")}</a><a href="/artisans">{t("nav.artisans")}</a><a href="/evenements">{t("nav.events")}</a><a href="/services">{t("nav.services")}</a><a href="/blog">{t("footer.blog")}</a><a href="/legal">{t("footer.legal")}</a><a href="/legal#confidentialite">{t("footer.privacy")}</a><a href="/legal#contact">{t("footer.contact")}</a></span>
      </div>
      <div className="wrap footer-news">
        <form onSubmit={onSubscribe} className="news-form">
          <div>
            <b>{t("footer.news.b")}</b>
            <span>{t("footer.news.s")}</span>
          </div>
          <div className="news-row">
            <input type="email" placeholder="votre@email.com" value={newsletter} onChange={(e) => onNewsletter(e.target.value)} aria-label={t("aria.newsletterEmail")} />
            <button className="btn btn-primary" type="submit">{t("footer.subscribe")}</button>
          </div>
        </form>
      </div>
    </footer>
  );
}

// ============================================================
// Wizard mission (3 étapes + succès)
// ============================================================
function MissionWizard({ step, zone, mission, result, submitting, setMission, setStep, onSubmit, onClose }: {
  step: number; zone: Quartier; mission: MissionForm; result: { code: string; id: string } | null;
  submitting: boolean; setMission: (m: MissionForm) => void; setStep: (n: number) => void;
  onSubmit: () => void; onClose: () => void;
}) {
  const { t, lang } = useLang();
  const m = mission;
  const set = (patch: Partial<MissionForm>) => setMission({ ...m, ...patch });

  const { coefCreneau, coef, total } = missionPricing(m);
  const TYPE_LABEL_KEYS: Record<string, string> = { urgent: "typeUrgent", planifie: "typePlanifie", ponctuel: "typePonctuel", regulier: "typeRegulier" };

  if (step === 3 && result) {
    return (
      <div className="success-hero">
        <span className="big-emoji">🎉</span>
        <h2>{t("wiz.successTitle")}</h2>
        <p className="sub">{t("wiz.successSub")}</p>
        <div className="code-box">
          <div style={{ fontWeight: 800, fontSize: 13, color: "var(--ink-soft)" }}>{t("wiz.codeLabel")}</div>
          <div className="code">{result.code}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-soft)" }}>N° {result.id}</div>
          <button
            className="btn btn-ghost"
            style={{ marginTop: 10 }}
            onClick={() => { navigator.clipboard?.writeText(result.code).catch(() => { }); }}
          >
            {t("wiz.copy")}
          </button>
        </div>
        <button className="btn btn-primary btn-lg" onClick={onClose}>{t("wiz.done")}</button>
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
          <h2>{t("wiz.need")}</h2>
          <p className="sub">{t("wiz.step1")}</p>
          <div className="mission-type" style={{ marginBottom: 20 }}>
            {MISSION_TYPES.map((mt) => (
              <button key={mt.id} className={`mtype${m.type === mt.id ? " on" : ""}`} onClick={() => set({ type: mt.id })}>
                <span className="e">{mt.emoji}</span>
                <b>{dt(mt.title, lang)}</b>
                <span>{dt(mt.desc, lang)}</span>
              </button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="w-desc">{t("wiz.descLabel")}</label>
            <textarea id="w-desc" maxLength={500} placeholder={t("wiz.descPh")} value={m.description} onChange={(e) => set({ description: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="w-creneau">{t("wiz.slotLabel")}</label>
            <select id="w-creneau" value={m.creneau} onChange={(e) => set({ creneau: e.target.value })}>
              {Creneaux.map((c) => <option key={c} value={c}>{dt(c, lang)}</option>)}
            </select>
          </div>
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={onClose}>{t("wiz.cancel")}</button>
            <button className="btn btn-primary" disabled={!m.description.trim()} onClick={() => setStep(1)}>{t("wiz.next")}</button>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h2>{t("wiz.choosePro")}</h2>
          <p className="sub">{t("wiz.step2")}</p>
          <div className="field">
            <label htmlFor="w-date">{t("wiz.dateLabel")}</label>
            <input id="w-date" type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} min={todayStr()} />
          </div>
          <div className={`pro-choice${m.anyPro ? " on" : ""}`} onClick={() => set({ proId: "", anyPro: true })} role="button" tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), set({ proId: "", anyPro: true }))}>
            <div className="pro-ava" style={{ background: "linear-gradient(135deg,#E9C46A,#E76F51)" }}>🌐</div>
            <div className="pc-info">
              <b>{t("wiz.anyPro")}</b>
              <span>{t("wiz.anyProSub")}</span>
            </div>
            {m.anyPro && <span style={{ color: "var(--sage)", fontWeight: 800 }}>✓</span>}
          </div>
          {PROS.filter((p) => zone === "Tous" || ITEM_ZONE[p.id] === zone)
            .sort((a, b) => Number(b.id === m.proId) - Number(a.id === m.proId))
            .slice(0, 4).map((p) => (
              <div key={p.id} className={`pro-choice${m.proId === p.id && !m.anyPro ? " on" : ""}`} onClick={() => set({ proId: p.id, anyPro: false })} role="button" tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), set({ proId: p.id, anyPro: false }))}>
                <div className="pro-ava" style={{ background: p.bg }}>{p.img ? <img className="ava-img" src={p.img} alt="" loading="lazy" /> : p.emoji}</div>
                <div className="pc-info">
                  <b>{p.name} · {dt(p.job, lang)}</b>
                  <span><Stars rating={p.rating} /> {p.rating} · {t("wiz.fromPrice")} {formatFCFA(p.priceFrom, lang)}</span>
                </div>
                {m.proId === p.id && !m.anyPro && <span style={{ color: "var(--sage)", fontWeight: 800 }}>✓</span>}
              </div>
            ))}
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>{t("wiz.back")}</button>
            <button className="btn btn-primary" disabled={!m.proId && !m.anyPro} onClick={() => setStep(2)}>{t("wiz.next")}</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>{t("wiz.summary")}</h2>
          <p className="sub">{t("wiz.step3")}</p>
          <div className="summary-box">
            <div className="line"><span>{t("wiz.lMission")}</span><span style={{ textAlign: "right", maxWidth: 260 }}>{m.description.slice(0, 60)}{m.description.length > 60 ? "…" : ""}</span></div>
            <div className="line"><span>{t("wiz.lType")}</span><span>{MISSION_TYPES.find((mt) => mt.id === m.type) ? dt(MISSION_TYPES.find((mt) => mt.id === m.type)!.title, lang) : ""}</span></div>
            <div className="line"><span>{t("wiz.lSlot")}</span><span>{dt(m.creneau, lang)}</span></div>
            <div className="line"><span>{t("wiz.lPro")}</span><span>{m.anyPro ? t("wiz.anyProShort") : PROS.find((p) => p.id === m.proId)?.name}</span></div>
            <div className="line"><span>{t("wiz.lDate")}</span><span>{m.date || t("wiz.lAsap")}</span></div>
            <div className="line"><span>{t("wiz.lLabor")}</span><span>{formatFCFA(15000, lang)}</span></div>
            <div className="line"><span>{t("wiz.lCoef", { slot: dt(m.creneau, lang) })}</span><span>× {coefCreneau.toFixed(2).replace(".", ",")}</span></div>
            <div className="line"><span>{t("wiz.lMissionType")}</span><span>{TYPE_LABEL_KEYS[m.type] ? t(TYPE_LABEL_KEYS[m.type]) : m.type}</span></div>
            <div className="line total"><span>{t("wiz.lTotal")}</span><span>{formatFCFA(total, lang)}</span></div>
          </div>
          <div className="field">
            <label>{t("wiz.payLabel")}</label>
            <div className="pay-methods">
              {["Mobile Money", "Carte bancaire", "Orange Money", "MTN MoMo"].map((pm) => (
                <button key={pm} className={`pay-m${m.payMethod === pm ? " on" : ""}`} onClick={() => set({ payMethod: pm })}>{dt(pm, lang)}</button>
              ))}
            </div>
          </div>
          <div className="wiz-nav">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>{t("wiz.back")}</button>
            <button className="btn btn-primary btn-lg" disabled={submitting} onClick={onSubmit}>
              {submitting ? t("wiz.booking") : `${t("wiz.book")} (${formatFCFA(total, lang)})`}
            </button>
          </div>
        </>
      )}
    </>
  );
}

// Carrousel photos (scroll-snap) : galerie déterministe par seed picsum
function PhotoCarousel({ seed, name }: { seed: string; name: string }) {
  const { t } = useLang();
  const photos = [1, 2, 3, 4].map((i) => `https://picsum.photos/seed/tadaa-${seed}-${i}/900/420`);
  return (
    <div className="ph-carousel">
      <div className="ph-scroll" role="list" aria-label={t("det.photos")}>
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt={`${name} — ${i + 1}`} loading="lazy"
            onError={(e) => { e.currentTarget.style.display = "none"; }} />
        ))}
      </div>
      <span className="ph-hint">{t("det.swipePhotos")}</span>
    </div>
  );
}

// Carte localisation + infos utiles : quartier, horaires, lien Itinéraire Google Maps
function LocCard({ title, zone, infos, mapsQuery }: {
  title: string; zone?: string; infos: string[]; mapsQuery: string;
}) {
  const { t, lang } = useLang();
  const z = zone && zone !== "Tous" ? dt(zone, lang) : null;
  return (
    <div className="loc-card">
      <span className="loc-ico"><Icon name="pin" size={20} /></span>
      <div className="loc-body">
        <b>{title}</b>
        <span className="muted" style={{ fontSize: 13 }}>{z ? `${z} · ` : ""}Douala</span>
        {infos.length > 0 && (
          <div className="loc-infos">
            {infos.filter(Boolean).map((i) => <span key={i} className="loc-info">{i}</span>)}
          </div>
        )}
        <a
          className="loc-route"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
          target="_blank" rel="noopener noreferrer"
        >
          <Icon name="nav" size={14} /> {t("loc.route")}
        </a>
      </div>
    </div>
  );
}

// ============================================================
// Modale de détail (artisan, pro, événement, restaurant)
// ============================================================
function DetailModal({ detail, onClose, onReserve, onMission, onRsvp, rsvps, onAdd, ticketed, onTicket, onICS, avis }: {
  detail: NonNullable<Detail>; onClose: () => void;
  onReserve: (r: Restaurant) => void; onMission: (p?: Pro) => void;
  onRsvp: (id: string) => void; rsvps: Set<string>; onAdd: (a: Artisan) => void;
  ticketed: Set<string>; onTicket: (e: EventItem) => void; onICS: (e: EventItem) => void;
  avis: LocalAvis[];
}) {
  const { t, lang } = useLang();
  const artisan = detail.type === "artisan" ? ARTISANS.find((a) => a.id === detail.id) : undefined;
  const pro = detail.type === "pro" ? PROS.find((p) => p.id === detail.id) : undefined;
  const event = detail.type === "event" ? EVENTS.find((e) => e.id === detail.id) : undefined;
  const resto = detail.type === "resto" ? RESTAURANTS.find((r) => r.id === detail.id) : undefined;

  if (!artisan && !pro && !event && !resto) return null;

  return (
    <>
      <button className="modal-close" autoFocus onClick={onClose} aria-label={t("common.close")}><Icon name="x" size={16} /></button>

      {artisan && (
        <div className="detail-hero" style={{ background: artisan.bg }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artisan.img || `https://picsum.photos/seed/tadaa-${artisan.id}/800/400`} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          <span className="emoji-badge" style={{ position: "absolute", bottom: 14, right: 14 }}>{artisan.emoji}</span>
        </div>
      )}
      {artisan && <PhotoCarousel seed={`artisan-${artisan.id}`} name={artisan.name} />}
      {pro && (
        <div className="detail-hero" style={{ background: pro.bg }}>
          <div className="pro-ava lg" style={{ background: "rgba(255,255,255,.25)" }}>{pro.img ? <img className="ava-img" src={pro.img} alt="" /> : pro.emoji}</div>
        </div>
      )}
      {event && (
        <div className="detail-hero" style={{ background: event.bg }}>
          {event.img && <img src={event.img} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.9 }} />}
          <div className="detail-date" style={{ position: "relative" }}>
            <b>{event.day}</b>
            <span>{dt(event.month, lang)}</span>
          </div>
        </div>
      )}
      {event && <PhotoCarousel seed={`event-${event.id}`} name={dt(event.title, lang)} />}
      {resto && (
        <div className="detail-hero" style={{ background: resto.bg }}>
          <span className="detail-emoji">{resto.img ? <img className="hero-img" src={resto.img} alt="" /> : resto.emoji}</span>
        </div>
      )}
      {resto && <PhotoCarousel seed={`resto-${resto.id}`} name={resto.name} />}

      {artisan && (
        <>
          <h2>{artisan.name}</h2>
          <p className="sub">{dt(artisan.craft, lang)} · <Stars rating={artisan.rating} /> {artisan.rating} ({artisan.reviews} {t("det.reviewsCount")})</p>
          <p style={{ marginBottom: 18 }}>{dt(artisan.desc, lang)}. {t("det.artisanDesc")}</p>
          <LocCard
            title={artisan.name}
            zone={ITEM_ZONE[artisan.id]}
            infos={[dt(artisan.craft, lang), dt(artisan.priceLabel, lang)]}
            mapsQuery={`${artisan.name} ${ITEM_ZONE[artisan.id] ?? ""} Douala`.trim()}
          />
          <div className="summary-box">
            <div className="line"><span>{t("det.from")}</span><span>{dt(artisan.priceLabel, lang)}</span></div>
            <div className="line"><span>{t("det.craft")}</span><span>{t("det.craftVal")}</span></div>
            <div className="line"><span>{t("det.delivery")}</span><span>{t("det.deliveryVal")}</span></div>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => onAdd(artisan)}>{t("det.addCart")}</button>
        </>
      )}

      {pro && (
        <>
          <h2>{pro.name}</h2>
          <p className="sub">{dt(pro.job, lang)} · <Stars rating={pro.rating} /> {pro.rating} ({pro.reviews} {t("det.reviewsCount")}) · {pro.years} {t("det.yearsExp")}</p>
          <div className="pro-badges" style={{ marginBottom: 14 }}>
            {pro.badges.map((b) => <span key={b} className="badge">{dt(b, lang)}</span>)}
          </div>
          <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>{t("det.services")}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
            {pro.services.map((s) => <span key={s} className="chip on" style={{ cursor: "default" }}>{dt(s, lang)}</span>)}
          </div>
          <div className="summary-box">
            <div className="line"><span>{t("det.priceHint")}</span><span>{t("wiz.fromPrice")} {formatFCFA(pro.priceFrom, lang)}</span></div>
            <div className="line"><span>{t("det.zone")}</span><span>{t("det.zoneVal")}</span></div>
            <div className="line"><span>{t("det.file")}</span><span>{t("det.fileVal")}</span></div>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => { onClose(); onMission(pro); }}>{t("det.askMission")}</button>
        </>
      )}

      {event && (
        <>
          <h2>{dt(event.title, lang)}</h2>
          <p className="sub">{event.day} {dt(event.month, lang)} · {event.time} · <Icon name="pin" size={11} /> {dt(event.where, lang)}</p>
          <p style={{ marginBottom: 18 }}>{event.going + (rsvps.has(event.id) ? 1 : 0)} {t("det.people")}</p>
          <LocCard
            title={dt(event.where, lang)}
            zone={ITEM_ZONE[event.id]}
            infos={[`${event.day} ${dt(event.month, lang)} · ${event.time}`, dt(event.tag, lang), event.price ?? t("det.free")]}
            mapsQuery={`${event.where} Douala`}
          />
          <div className="summary-box">
            <div className="line"><span>{t("det.price")}</span><span>{event.price ?? t("det.free")}</span></div>
            <div className="line"><span>{t("det.category")}</span><span>{dt(event.tag, lang)}</span></div>
            <div className="line"><span>{t("det.access")}</span><span>{t("det.accessVal")}</span></div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {event.price && (
              ticketed.has(event.id) ? (
                <div className="summary-box" style={{ textAlign: "center", fontWeight: 800, color: "var(--sage)" }}>{t("det.ticketOk")}</div>
              ) : (
                <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => { onTicket(event); onClose(); }}>
                  {t("det.bookSeat")} · {event.price}
                </button>
              )
            )}
            <button
              className={`btn ${rsvps.has(event.id) ? "btn-ghost" : "btn-primary"} btn-lg`}
              style={{ width: "100%" }}
              onClick={() => onRsvp(event.id)}
            >
              {rsvps.has(event.id) ? t("det.joined") : t("det.join")}
            </button>
            <button className="btn btn-ghost btn-lg" style={{ width: "100%" }} onClick={() => onICS(event)}>
              {t("det.ics")}
            </button>
          </div>
        </>
      )}

      {resto && (
        <>
          <h2>{resto.name}</h2>
          <p className="sub">{dt(resto.cuisine, lang)} · <Stars rating={resto.rating} /> {resto.rating} ({resto.reviews} {t("det.reviewsCount")}) · {resto.open}</p>
          <div className="rest-dish" style={{ margin: "0 0 18px" }}><b>{t("footer.menuOfDay")}:</b> {dt(resto.dish, lang)} · {formatFCFA(resto.dishPrice, lang)}</div>
          <LocCard
            title={resto.name}
            zone={ITEM_ZONE[resto.id]}
            infos={[dt(resto.cuisine, lang), resto.open, dt(resto.dish, lang)]}
            mapsQuery={`${resto.name} Douala`}
          />
          <div className="summary-box">
            <div className="line"><span>{t("det.bookingFree")}</span><span>{t("det.bookingVal")}</span></div>
            <div className="line"><span>{t("det.address")}</span><span>{t("det.addressVal")}</span></div>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={() => { onReserve(resto); onClose(); }}>{t("det.reserveTable")}</button>
        </>
      )}

      {avis.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>{t("det.recentAvis")}</p>
          {avis.map((a) => (
            <div className="review-card" key={`${a.kind ?? "pro"}-${a.proId}-${a.id}`} style={{ marginBottom: 10 }}>
              <div className="review-head">
                <div className="review-ava" style={{ background: "linear-gradient(135deg,#E9C46A,#E76F51)" }}>★</div>
                <div><b style={{ fontSize: 14 }}><Stars rating={a.rating} style={{ fontSize: 12 }} /></b><span className="mc-sub" style={{ marginLeft: 6 }}>{new Date(a.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", { day: "numeric", month: "short" })}</span></div>
              </div>
              <p>&laquo;&nbsp;{a.comment}&nbsp;&raquo;</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

