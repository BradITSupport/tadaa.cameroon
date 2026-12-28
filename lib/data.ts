// ============================================================
// Tadaa : Données du quartier (vitrine + démonstration)
// ============================================================

export type Category = { id: string; emoji: string; title: string; desc: string; cls: string; href: string };
export const CATEGORIES: Category[] = [
  { id: 'artisans', emoji: '🧺', title: 'Artisans & créations', desc: 'Fait main, fait local', cls: 'cat-artisans', href: '#artisans' },
  { id: 'cuisine', emoji: '🍲', title: 'Cuisine & tables', desc: 'Le meilleur de la rue', cls: 'cat-cuisine', href: '#cuisine' },
  { id: 'events', emoji: '🎉', title: 'Événements', desc: 'Sortir sans chercher', cls: 'cat-events', href: '#evenements' },
  { id: 'services', emoji: '🔧', title: 'Services à domicile', desc: 'Des pros vérifiés', cls: 'cat-services', href: '#services' },
  { id: 'maison', emoji: '🏠', title: 'Maison & famille', desc: 'Ménage, garde, couture', cls: 'cat-maison', href: '#services' },
  { id: 'jardin', emoji: '🌿', title: 'Jardin & extérieur', desc: 'Taille, arrosage, aménagement', cls: 'cat-jardin', href: '#services' },
  { id: 'tech', emoji: '🔌', title: 'Électricité & plomberie', desc: 'Dépannage, installations', cls: 'cat-tech', href: '#services' },
  { id: 'cours', emoji: '📚', title: 'Cours & formation', desc: 'Soutien scolaire, langues', cls: 'cat-cours', href: '#services' },
];

export const TICKER_ITEMS = [
  'Marché artisanal sam. 8h · Place du marché',
  'Concert rumba · Chez Mama, vendredi 20h',
  'Atelier tissage · Inscriptions ouvertes',
  'Pluie prévue dimanche · pensez au pressing',
  'Nouveau : traiteur pour événements privés',
  'Tournoi de foot du quartier · dimanche 16h',
];

// ---------- Artisans ----------
export type Artisan = {
  id: string; name: string; craft: string; price: number; priceLabel: string;
  rating: number; reviews: number; emoji: string; bg: string; desc: string; img?: string;
  quote?: string; zone?: string;
};
export const ARTISANS: Artisan[] = [
  { id: 'a1', name: 'Atelier Koki', craft: 'Céramique', price: 4500, priceLabel: 'dès 4 500 FCFA', rating: 4.9, reviews: 128, emoji: '🏺', bg: 'linear-gradient(135deg,#FBE3EA,#F2A7B8)', desc: 'Poteries et vases cuits au feu de bois', quote: 'Chaque pot part au four trois jours. Ce qui sort est unique — c\'est pour ça qu\'on attend.', zone: 'Akwa' },
  { id: 'a2', name: 'Mains de Fils', craft: 'Tissage', price: 12000, priceLabel: 'dès 12 000 FCFA', rating: 4.8, reviews: 86, emoji: '🧵', bg: 'linear-gradient(135deg,#F7DC9A,#F4A261)', desc: 'Pagne tissé, sacs et nappes sur mesure', quote: 'Le pagne d\'un mariage, c\'est le temps du tissage. On ne presse pas la trame.', zone: 'Bali' },
  { id: 'a3', name: 'Savon Nat', craft: 'Cosmétiques', price: 2500, priceLabel: 'dès 2 500 FCFA', rating: 5.0, reviews: 214, emoji: '🧼', bg: 'linear-gradient(135deg,#DCEBDD,#7A9E7E)', desc: 'Savons au karité et beurre de cacahuète', quote: 'Le karité vient du Grand Nord, le beurre de cacahuète du Marché Central. Rien ne voyage loin.', zone: 'Makepe' },
  { id: 'a4', name: 'Coupe & Cire', craft: 'Couture', price: 8000, priceLabel: 'dès 8 000 FCFA', rating: 4.7, reviews: 64, emoji: '✂️', bg: 'linear-gradient(135deg,#DCEAF7,#8FB8DE)', desc: 'Boubous et ensembles pour toute la famille', quote: 'Mesures prises chez vous, retouches comprises. Une pièce qui vous va, pas un modèle.', zone: 'Bonanjo' },
  { id: 'a5', name: 'Bois Sacré', craft: 'Ébénisterie', price: 25000, priceLabel: 'dès 25 000 FCFA', rating: 4.9, reviews: 41, emoji: '🪵', bg: 'linear-gradient(135deg,#F5E3CE,#C97B4A)', desc: 'Sculptures et objets en bois précieux', quote: 'Le bois me parle avant la gouge. Je taille ce qu\'il veut devenir, pas ce que le client imagine.', zone: 'Centre' },
  { id: 'a6', name: 'Fleurs du Wouri', craft: 'Fleuriste', price: 3000, priceLabel: 'dès 3 000 FCFA', rating: 4.6, reviews: 97, emoji: '💐', bg: 'linear-gradient(135deg,#FBE3EA,#F7DC9A)', desc: 'Bouquets frais et compositions du jour', quote: 'Le marché aux fleurs ouvre à 5h. Ce qui est dans votre bouquet a été coupé la veille au plus tard.', zone: 'Akwa' },
];

// ---------- Restaurants ----------
export type Restaurant = {
  id: string; name: string; cuisine: string; rating: number; reviews: number;
  emoji: string; bg: string; dish: string; dishPrice: number; open: string; img?: string;
};
export const RESTAURANTS: Restaurant[] = [
  { id: 'r1', name: 'Chez Mama', cuisine: 'Camerounaise · style', rating: 4.8, reviews: 342, emoji: '🍛', bg: 'linear-gradient(135deg,#F7DC9A,#F4A261)', dish: 'Ndolé + poulet DG', dishPrice: 3500, open: '11h-22h' },
  { id: 'r2', name: 'Le Biniou', cuisine: 'Braisés & grillades', rating: 4.6, reviews: 189, emoji: '🍗', bg: 'linear-gradient(135deg,#FBE3EA,#E76F51)', dish: 'Poulet braisé + plantain', dishPrice: 4000, open: '18h-minuit' },
  { id: 'r3', name: 'Awa Saveurs', cuisine: 'Plats faits maison', rating: 4.9, reviews: 156, emoji: '🥘', bg: 'linear-gradient(135deg,#DCEBDD,#588157)', dish: 'Eru + miondo du jour', dishPrice: 3000, open: '7h-15h' },
  { id: 'r4', name: 'Pâtisserie Soleil', cuisine: 'Pâtisseries & jus', rating: 4.7, reviews: 203, emoji: '🧁', bg: 'linear-gradient(135deg,#DCEAF7,#8FB8DE)', dish: 'Beignets + jus de gingembre', dishPrice: 1500, open: '6h-19h' },
];

// ---------- Événements ----------
export type EventItem = {
  id: string; title: string; emoji: string; bg: string; day: string; month: string;
  time: string; where: string; tag: string; tagType: 'free' | 'pay' | 'event'; img?: string;
  price?: string; going: number;
};
export const EVENTS: EventItem[] = [
  { id: 'e1', title: 'Concert rumba live', emoji: '🎸', bg: 'linear-gradient(135deg,#FBE3EA,#E76F51)', day: '19', month: 'Déc', time: '20h-23h', where: 'Chez Mama, salle arrière', tag: 'Concert', tagType: 'pay', price: '2 000 FCFA', going: 84 },
  { id: 'e2', title: 'Marché artisanal du dimanche', emoji: '🧺', bg: 'linear-gradient(135deg,#F7DC9A,#F4A261)', day: '21', month: 'Déc', time: '8h-14h', where: 'Place du marché', tag: 'Gratuit', tagType: 'free', going: 210 },
  { id: 'e3', title: 'Atelier tissage pour enfants', emoji: '🧵', bg: 'linear-gradient(135deg,#DCEBDD,#7A9E7E)', day: '23', month: 'Déc', time: '10h-12h', where: 'Mains de Fils', tag: 'Atelier', tagType: 'event', price: '1 000 FCFA', going: 32 },
  { id: 'e4', title: 'Tournoi de foot du quartier', emoji: '⚽', bg: 'linear-gradient(135deg,#DCEAF7,#8FB8DE)', day: '28', month: 'Déc', time: '16h-19h', where: 'Terrain municipal', tag: 'Gratuit', tagType: 'free', going: 156 },
  { id: 'e5', title: 'Soirée cinema en plein air', emoji: '🎬', bg: 'linear-gradient(135deg,#F5E3CE,#C97B4A)', day: '2', month: 'Jan', time: '19h-22h', where: 'Cours de la mairie', tag: 'Gratuit', tagType: 'free', going: 98 },
  { id: 'e6', title: 'Cueillette de mangues', emoji: '🥭', bg: 'linear-gradient(135deg,#DCEBDD,#F4A261)', day: '5', month: 'Jan', time: '7h-11h', where: 'Verger de M. Etoundi', tag: 'Sortie', tagType: 'event', price: '500 FCFA', going: 47 },
];

// ---------- Pros à domicile ----------
export type Pro = {
  id: string; name: string; job: string; rating: number; reviews: number;
  emoji: string; bg: string; years: number; priceFrom: number; badges: string[]; img?: string;
  services: string[];
};
export const PROS: Pro[] = [
  { id: 'p1', name: 'Serge M.', job: 'Plombier', rating: 4.9, reviews: 178, emoji: '🔧', bg: 'linear-gradient(135deg,#DCEAF7,#8FB8DE)', years: 12, priceFrom: 5000, badges: ['Vérifié', 'Expert'], services: ['Fuites', 'Installation', 'Dépannage urgent'] },
  { id: 'p2', name: 'Fatou N.', job: 'Ménage & entretien', rating: 4.8, reviews: 243, emoji: '🧽', bg: 'linear-gradient(135deg,#FBE3EA,#F2A7B8)', years: 8, priceFrom: 8000, badges: ['Vérifiée', 'Top pro'], services: ['Ménage', 'Repassage', 'Gros nettoyage'] },
  { id: 'p3', name: 'Jean-Paul K.', job: 'Électricien', rating: 4.7, reviews: 96, emoji: '⚡', bg: 'linear-gradient(135deg,#F7DC9A,#F4A261)', years: 15, priceFrom: 6000, badges: ['Vérifié'], services: ['Tableaux', 'Installations', 'Dépannage'] },
  { id: 'p4', name: 'Aminata D.', job: 'Garde d\'enfants', rating: 5.0, reviews: 67, emoji: '🧸', bg: 'linear-gradient(135deg,#DCEBDD,#588157)', years: 6, priceFrom: 3000, badges: ['Vérifiée', 'Top pro'], services: ['Garde ponctuelle', 'Sorties', 'Devoirs'] },
  { id: 'p5', name: 'Brice O.', job: 'Jardinier', rating: 4.6, reviews: 54, emoji: '🌿', bg: 'linear-gradient(135deg,#F5E3CE,#C97B4A)', years: 10, priceFrom: 7000, badges: ['Vérifié'], services: ['Taille', 'Arrosage', 'Aménagement'] },
  { id: 'p6', name: 'Clarisse B.', job: 'Couturière à domicile', rating: 4.9, reviews: 121, emoji: '🪡', bg: 'linear-gradient(135deg,#DCEAF7,#F2A7B8)', years: 9, priceFrom: 4000, badges: ['Vérifiée'], services: ['Retouches', 'Confection', 'Repassage'] },
];

// ---------- Avis ----------
export type Review = { name: string; text: string; rating: number; context: string; bg: string };
export const REVIEWS: Review[] = [
  { name: 'Nadège P.', text: 'J\'ai trouvé un plombier en 20 minutes. Le prix affiché était le prix payé, pas un FCFA de plus. Le code de fin, c\'est malin !', rating: 5, context: 'Mission plomberie · Il y a 3 jours', bg: 'linear-gradient(135deg,#F7DC9A,#F4A261)' },
  { name: 'Alain T.', text: 'Les avis sont vrais : on ne peut laisser un commentaire qu\'après une vraie mission. Ça change tout, on sait à quoi s\'en tenir.', rating: 5, context: 'Ménage régulier · Il y a 1 semaine', bg: 'linear-gradient(135deg,#DCEBDD,#588157)' },
  { name: 'Sandrine L.', text: 'J\'ai commandé les beignets du matin depuis mon lit. Chauds à 7h30, comme promis. Le quartier n\'a jamais été aussi simple.', rating: 5, context: 'Commande cuisine · Hier', bg: 'linear-gradient(135deg,#FBE3EA,#F2A7B8)' },
  { name: 'Moïse E.', text: 'En tant que pro, les candidatures arrivent déjà qualifiées. Pas de numéros volés, pas de négociation bizarre. Propre.', rating: 4, context: 'Pro électricien · Il y a 5 jours', bg: 'linear-gradient(135deg,#DCEAF7,#8FB8DE)' },
];

// ---------- Missions (formulaire) ----------
export const MISSION_TYPES = [
  { id: 'urgent', emoji: '⚡', title: 'C\'est urgent', desc: 'Dès que possible, coefficient majoré' },
  { id: 'planifie', emoji: '📅', title: 'À planifier', desc: 'Créneau qui vous arrange, prix doux' },
  { id: 'ponctuel', emoji: '✨', title: 'Prestation unique', desc: 'Un coup de main, une fois' },
  { id: 'regulier', emoji: '🔁', title: 'Récurrent', desc: 'Chaque semaine ou chaque mois' },
] as const;

export const Creneaux = ['Matin (8h-12h)', 'Après-midi (12h-17h)', 'Soir (17h-20h)', 'Week-end', 'Soirée / week-end majoré'];

export function formatFCFA(n: number, lang: "fr" | "en" = "fr"): string {
  return n.toLocaleString(lang === "en" ? "en-US" : "fr-FR") + ' FCFA';
}

// ---------- Quartiers ----------
export const QUARTIERS = ["Tous", "Centre", "Akwa", "Bonanjo", "Bali", "Makepe"] as const;
export type Quartier = (typeof QUARTIERS)[number];

// Zone de chaque élément (clé = id)
export const ITEM_ZONE: Record<string, Quartier> = {
  a1: "Akwa", a2: "Makepe", a3: "Centre", a4: "Bali", a5: "Bonanjo", a6: "Centre",
  r1: "Akwa", r2: "Bonanjo", r3: "Makepe", r4: "Centre",
  e1: "Akwa", e2: "Centre", e3: "Makepe", e4: "Bali", e5: "Centre", e6: "Bonanjo",
  p1: "Centre", p2: "Akwa", p3: "Bonanjo", p4: "Bali", p5: "Makepe", p6: "Centre",
};

// ---------- Notifications ----------
export type Notif = { id: number; icon: string; title: string; body: string; time: string; read: boolean; ts?: number; link?: string };
// Heure relative pour les notifs récentes ("il y a 5 min" / "5 min ago")
const REL_FR = { now: "À l'instant", min: (m: number) => `Il y a ${m} min`, h: (h: number) => `Il y a ${h} h`, d: (d: number) => `Il y a ${d} j` };
const REL_EN = { now: "Just now", min: (m: number) => `${m} min ago`, h: (h: number) => `${h} h ago`, d: (d: number) => `${d} d ago` };
export function relTime(ts: number, lang: "fr" | "en" = "fr"): string {
  const R = lang === "en" ? REL_EN : REL_FR;
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return R.now;
  if (m < 60) return R.min(m);
  const h = Math.floor(m / 60);
  if (h < 24) return R.h(h);
  return R.d(Math.floor(h / 24));
}
export const SEED_NOTIFS: Notif[] = [
  { id: 1, icon: "🎉", title: "Soirée cinéma", body: "La séance de samedi est complète à 80 %. Réservez vite !", time: "Il y a 2 h", read: false },
  { id: 2, icon: "🛠️", title: "Candidature reçue", body: "Serge M. (plombier) a répondu à votre mission « fuite douche ».", time: "Il y a 5 h", read: false },
  { id: 3, icon: "🧺", title: "Commande artisan", body: "Atelier Koki confirme la livraison de vos céramiques demain.", time: "Hier", read: true },
];

// ---------- Mode pro : candidatures simulées ----------
export type Candidature = { id: number; client: string; job: string; zone: string; budget: string; date: string; status: "nouvelle" | "acceptee" | "refusee" };
export const PRO_CANDIDATURES: Candidature[] = [
  { id: 1, client: "Nadège P.", job: "Fuite sous l'évier", zone: "Centre", budget: "12 000 FCFA", date: "Demain 10h", status: "nouvelle" },
  { id: 2, client: "Alain T.", job: "Installation chauffe-eau", zone: "Akwa", budget: "25 000 FCFA", date: "Samedi 14h", status: "acceptee" },
  { id: 3, client: "Sandrine L.", job: "Robinet qui goutte", zone: "Makepe", budget: "5 000 FCFA", date: "Lundi 9h", status: "nouvelle" },
];
