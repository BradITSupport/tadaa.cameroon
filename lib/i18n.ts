"use client";

import { useSyncExternalStore } from "react";

export type Lang = "fr" | "en";

const DICT: Record<string, { fr: string; en: string }> = {
  // Navigation
  "nav.home": { fr: "Accueil", en: "Home" },
  "nav.artisans": { fr: "Artisans", en: "Artisans" },
  "nav.cuisine": { fr: "Cuisine", en: "Food" },
  "nav.events": { fr: "Événements", en: "Events" },
  "nav.services": { fr: "Services", en: "Services" },
  "search.placeholder": { fr: "Plombier, foutou, concert…  ( / )", en: "Plumber, stew, concert…  ( / )" },
  "zone.all": { fr: "Tout", en: "All" },
  "zone.allLong": { fr: "Tout le quartier", en: "Whole neighborhood" },
  // Hero
  "hero.pill": { fr: "🇨🇲 Fait avec amour, quartier par quartier", en: "🇨🇲 Made with love, neighborhood by neighborhood" },
  "hero.t1": { fr: "La bonne vie", en: "The good life" },
  "hero.t2": { fr: "du quartier", en: "of the neighborhood" },
  "hero.t3": { fr: "au même endroit.", en: "all in one place." },
  "hero.lede": { fr: "Artisans qui fabriquent, cuisinières qui régalent, concerts qui font danser et pros de confiance pour la maison. Tadaa rassemble tout ça, simplement, chaleureusement, sans prise de tête.", en: "Artisans who craft, cooks who delight, concerts that make you dance and trusted pros for home. Tadaa brings it all together, simply and warmly." },
  "hero.ctaMission": { fr: "✨ Je lance une mission", en: "✨ Start a mission" },
  "hero.ctaExplore": { fr: "Explorer les talents", en: "Explore talents" },
  "hero.live": { fr: "En direct", en: "Live" },
  "hero.trust1": { fr: "Pros vérifiés", en: "Verified pros" },
  "hero.trust2": { fr: "Paiement sécurisé", en: "Secure payment" },
  "hero.trust3": { fr: "Avis 100 % locaux", en: "100% local reviews" },
  "hero.statTalents": { fr: "talents & pros", en: "talents & pros" },
  "hero.statEvents": { fr: "événements à venir", en: "upcoming events" },
  "hero.statRating": { fr: "note moyenne", en: "average rating" },
  "hero.statZones": { fr: "quartiers couverts", en: "areas covered" },
  "hero.statMissions": { fr: "missions publiées", en: "missions posted" },
  // Catégories
  "cats.t1": { fr: "Qu'est-ce qu'on fait", en: "What are we doing" },
  "cats.t2": { fr: "aujourd'hui ?", en: "today?" },
  "cats.sub": { fr: "Quatre raisons de se connecter. Une seule pour tout trouver.", en: "Four reasons to connect. One place to find it all." },
  // Comment ça marche
  "how.title": { fr: "Comment ça marche ?", en: "How it works" },
  "how.sub": { fr: "Trois étapes, zéro prise de tête.", en: "Three steps, zero headache." },
  "how.s1t": { fr: "Décrivez", en: "Describe" },
  "how.s1d": { fr: "Un besoin, une envie de créer, une envie de sortir ? Dites-le en une phrase.", en: "A need, a desire to create, a night out? Say it in one sentence." },
  "how.s2t": { fr: "Choisissez", en: "Choose" },
  "how.s2d": { fr: "Les pros et talents du quartier vous répondent avec leur prix, clair et final.", en: "Neighborhood pros and talents reply with a clear, final price." },
  "how.s3t": { fr: "Profitez", en: "Enjoy" },
  "how.s3d": { fr: "Paiement sécurisé, code de fin de mission, et un avis qui compte vraiment.", en: "Secure payment, end-of-mission code, and reviews that truly matter." },
  // Sections
  "sec.artisans.t": { fr: "Artisans & créations", en: "Artisans & creations" },
  "sec.artisans.s": { fr: "Fait main, fait local, fait avec amour.", en: "Handmade, local, made with love." },
  "sec.cuisine.t": { fr: "Cuisine & tables du coin", en: "Food & local tables" },
  "sec.cuisine.s": { fr: "Le meilleur de la rue, sans file d'attente.", en: "The best of the street, no waiting line." },
  "sec.events.t": { fr: "Événements du quartier", en: "Neighborhood events" },
  "sec.events.s": { fr: "Sortir sans chercher. On vous prévient.", en: "Going out, hassle-free. We give you a heads-up." },
  "sec.events.agenda": { fr: "📅 Voir l'agenda", en: "📅 View agenda" },
  "sec.services.t": { fr: "Services à domicile", en: "Home services" },
  "sec.services.s": { fr: "Des pros du coin, vérifiés et notés par les voisins.", en: "Local pros, verified and rated by neighbors." },
  "sec.reviews.t": { fr: "Ce que disent les voisins", en: "What neighbors say" },
  "sec.reviews.s": { fr: "Des avis qui comptent, parce qu'ils sont vérifiés.", en: "Reviews that matter, because they're verified." },
  // CTA mission
  "cta.t1": { fr: "Besoin d'un coup de main", en: "Need a hand" },
  "cta.t2": { fr: "maintenant ?", en: "right now?" },
  "cta.p": { fr: "Décrivez votre besoin en 3 écrans. Les pros du bon métier vous répondent avec leur prix. Vous choisissez, vous payez en ligne, et tout le monde est content.", en: "Describe your need in 3 screens. The right pros reply with their price. You choose, pay online, everyone's happy." },
  "cta.l1": { fr: "Grille de prix claire, jamais de surprise", en: "Clear pricing, never a surprise" },
  "cta.l2": { fr: "Code de fin de mission : vous ne payez qu'à la fin", en: "End-of-mission code: you only pay at the end" },
  "cta.l3": { fr: "Avis possibles seulement après une vraie mission", en: "Reviews only after a real mission" },
  "cta.btn": { fr: "Lancer ma mission →", en: "Start my mission →" },
  // Boutons & labels
  "btn.add": { fr: "Ajouter", en: "Add" },
  "btn.reserve": { fr: "Réserver", en: "Book" },
  "btn.ask": { fr: "Demander →", en: "Request →" },
  "btn.coming": { fr: "Je participe", en: "I'm in" },
  "btn.joined": { fr: "✓ Participe", en: "✓ Joined" },
  "sort.label": { fr: "Trier :", en: "Sort:" },
  "sort.pertinence": { fr: "Pertinence", en: "Relevance" },
  "sort.note": { fr: "Mieux notés", en: "Top rated" },
  "sort.asc": { fr: "Prix croissant", en: "Price: low to high" },
  "sort.desc": { fr: "Prix décroissant", en: "Price: high to low" },
  "creations": { fr: "création", en: "creation" },
  "ticket.bought": { fr: "🎟️ Billet pris", en: "🎟️ Ticket bought" },
  "free": { fr: "Gratuit", en: "Free" },
  "interested": { fr: "intéressés", en: "interested" },
  "from": { fr: "dès", en: "from" },
  "perJob": { fr: "/ intervention", en: "/ job" },
  "yearsExp": { fr: "ans d'exp.", en: "yrs exp." },
  "menuOfDay": { fr: "Menu du jour :", en: "Today's menu:" },
  // Tiroirs
  "drawer.cart": { fr: "Mon panier 🧺", en: "My cart 🧺" },
  "drawer.favs": { fr: "Mes favoris ❤️", en: "My favorites ❤️" },
  "drawer.missions": { fr: "Mes missions 📋", en: "My missions 📋" },
  "drawer.emptyCart": { fr: "Votre panier est vide. Allez voir les créations des artisans →", en: "Your cart is empty. Check out the artisans' creations →" },
  "drawer.emptyFavs": { fr: "Rien pour l'instant. Touchez le cœur sur vos coups de cœur.", en: "Nothing yet. Tap the heart on your favorites." },
  "total": { fr: "Total estimé", en: "Estimated total" },
  "delivery": { fr: "Livraison quartier", en: "Neighborhood delivery" },
  "freeGift": { fr: "Offerte 🎁", en: "Free 🎁" },
  "order": { fr: "Commander", en: "Order" },
  // Footer
  "footer.tag": { fr: "La bonne vie du quartier, au même endroit.", en: "The good life of the neighborhood, all in one place." },
  "footer.news.b": { fr: "La newsletter du quartier", en: "The neighborhood newsletter" },
  "footer.news.s": { fr: "Les bons plans du week-end, une fois par semaine. Zéro spam.", en: "Weekend deals, once a week. Zero spam." },
  "footer.subscribe": { fr: "S'inscrire", en: "Subscribe" },
  "footer.copyright": { fr: "© 2026 Tadaa · Fait avec ❤️ dans notre quartier", en: "© 2026 Tadaa · Made with ❤️ in our neighborhood" },
  // États vides
  "empty.artisans": { fr: "Aucun artisan ne correspond. Essayez « Céramique », « Tissage » ou changez de quartier 📍", en: "No artisan matches. Try \"Ceramics\", \"Weaving\" or change neighborhood 📍" },
  "empty.restos": { fr: "Aucun restaurant trouvé. Essayez « sauce », « grillade » ou « pâtisserie » 🍲", en: "No restaurant found. Try \"sauce\", \"grill\" or \"pastry\" 🍲" },
  "evf.all": { fr: "Tous", en: "All" },
  "evf.weekend": { fr: "Ce week-end", en: "This weekend" },
  "evf.free": { fr: "Gratuit", en: "Free" },
  "evf.none": { fr: "Aucun événement pour ce filtre. Essayez « Tous » 🎉", en: "No events for this filter. Try \"All\" 🎉" },
  "empty.events": { fr: "Aucun événement ici. Élargissez à « Tout le quartier » ou changez de recherche 🎉", en: "No events here. Broaden to \"Whole neighborhood\" or change your search 🎉" },
  "empty.pros": { fr: "Aucun pro trouvé. Essayez « plombier », « ménage » ou « jardinier » 🔧", en: "No pro found. Try \"plumber\", \"cleaning\" or \"gardener\" 🔧" },
  "empty.reviews": { fr: "Aucun avis ne correspond à votre recherche.", en: "No review matches your search." },
  "empty.search": { fr: "Aucun résultat pour « {q} ». Essayez un métier, un plat ou un quartier 📍", en: "No results for \"{q}\". Try a craft, a dish or a neighborhood 📍" },
  // Mur de connexion
  "auth.login": { fr: "Connexion", en: "Sign in" },
  "auth.register": { fr: "Inscription", en: "Sign up" },
  "auth.back": { fr: "Bon retour 👋", en: "Welcome back 👋" },
  "auth.join": { fr: "Rejoignez le quartier", en: "Join the neighborhood" },
  "auth.loginSub": { fr: "Connectez-vous pour finaliser votre action.", en: "Sign in to complete your action." },
  "auth.registerSub": { fr: "Un compte pour vos missions, réservations et avis.", en: "An account for your missions, bookings and reviews." },
  "auth.name": { fr: "Nom complet", en: "Full name" },
  "auth.namePh": { fr: "Awa Mballa", en: "Awa Mballa" },
  "auth.email": { fr: "Email", en: "Email" },
  "auth.emailPh": { fr: "awa@exemple.cm", en: "awa@example.cm" },
  "auth.password": { fr: "Mot de passe", en: "Password" },
  "auth.passPhNew": { fr: "8 caractères minimum", en: "8 characters minimum" },
  "auth.passPhOld": { fr: "Votre mot de passe", en: "Your password" },
  "auth.moment": { fr: "Un instant…", en: "One moment…" },
  "auth.submitLogin": { fr: "Se connecter", en: "Sign in" },
  "auth.submitRegister": { fr: "Créer mon compte", en: "Create my account" },
  "auth.proLink": { fr: "Vous êtes un pro ?", en: "Are you a pro?" },
  "auth.proLinkGo": { fr: "Créez un compte pro →", en: "Create a pro account →" },
  "auth.errGeneric": { fr: "Une erreur est survenue.", en: "Something went wrong." },
  "auth.errNetwork": { fr: "Problème réseau. Réessayez.", en: "Network issue. Try again." },
  // Menu utilisateur
  "menu.proSpace": { fr: "Espace pro", en: "Pro space" },
  "menu.admin": { fr: "Administration", en: "Administration" },
  "menu.account": { fr: "Mon compte", en: "My account" },
  "menu.logout": { fr: "Se déconnecter", en: "Sign out" },
  "menu.missions": { fr: "Mes missions, réservations…", en: "My missions, bookings…" },
  "menu.create": { fr: "Créer un compte", en: "Create an account" },
  // Barre de catégories + bannière promo + nav basse
  "bnav.cat": { fr: "Catégories", en: "Categories" },
  "catbar.label": { fr: "Filtrer par univers", en: "Filter by universe" },
  "catbar.all": { fr: "Tout voir", en: "Show all" },
  "promo.eyebrow": { fr: "✨ Artisan du mois", en: "✨ Artisan of the month" },
  "promo.cta": { fr: "Voir sa boutique", en: "Visit their shop" },
  "promo.rating": { fr: "{rating}/5 · {reviews} avis voisins", en: "{rating}/5 · {reviews} neighbor reviews" },
};

let lang: Lang = "fr";
const listeners = new Set<() => void>();

export function setLang(l: Lang) {
  if (l === lang) return;
  lang = l;
  try { window.localStorage.setItem("tadaa-lang", l); } catch {}
  document.documentElement.lang = l;
  listeners.forEach((f) => f());
}

export function initLang() {
  if (typeof window === "undefined") return;
  try {
    const saved = window.localStorage.getItem("tadaa-lang") ?? window.localStorage.getItem("yeye-lang");
    if (saved === "en" || saved === "fr") lang = saved;
  } catch {}
  document.documentElement.lang = lang;
  listeners.forEach((f) => f());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useLang() {
  const l = useSyncExternalStore(subscribe, () => lang, () => "fr" as Lang);
  return {
    lang: l,
    setLang,
    t: (key: string, vars?: Record<string, string>) => {
      let s = DICT[key]?.[l] ?? DICT[key]?.fr ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
      return s;
    },
  };
}
