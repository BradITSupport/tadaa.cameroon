// Traductions des contenus métier (lib/data.ts) : les valeurs stockées
// restent en français (elles sont envoyées à l'API et parsées par le code),
// seule l'affichage est traduit via dt().
import type { Lang } from "./i18n";

const MAP: Record<string, string> = {
  // Catégories
  "Artisans & créations": "Artisans & crafts",
  "Fait main, fait local": "Handmade, homegrown",
  "Cuisine & tables": "Food & tables",
  "Le meilleur de la rue": "The best of the street",
  "Événements": "Events",
  "Sortir sans chercher": "Going out, hassle-free",
  "Services à domicile": "Home services",
  "Maison & famille": "Home & family",
  "Jardin & extérieur": "Garden & outdoors",
  "Électricité & plomberie": "Electrical & plumbing",
  "Cours & formation": "Tutoring & training",
  "Des pros vérifiés": "Verified pros",

  // Ticker
  "Marché artisanal sam. 8h · Place du marché": "Craft market Sat. 8am · Market square",
  "Concert rumba · Chez Mama, vendredi 20h": "Rumba concert · Chez Mama, Friday 8pm",
  "Atelier tissage · Inscriptions ouvertes": "Weaving workshop · Sign-ups open",
  "Pluie prévue dimanche · pensez au pressing": "Rain expected Sunday · think dry cleaning",
  "Nouveau : traiteur pour événements privés": "New: caterer for private events",
  "Tournoi de foot du quartier · dimanche 16h": "Neighborhood football tournament · Sunday 4pm",

  // Métiers artisans
  "Céramique": "Ceramics", "Tissage": "Weaving", "Cosmétiques": "Cosmetics",
  "Couture": "Tailoring", "Ébénisterie": "Woodwork", "Fleuriste": "Florist",

  // Descriptions artisans
  "Poteries et vases cuits au feu de bois": "Pottery and vases fired over wood fire",
  "Pagne tissé, sacs et nappes sur mesure": "Woven fabric, bags and custom tablecloths",
  "Savons au karité et beurre de cacahuète": "Soaps with shea butter and peanut butter",
  "Boubous et ensembles pour toute la famille": "Boubous and outfits for the whole family",
  "Sculptures et objets en bois précieux": "Sculptures and objects in precious wood",
  "Bouquets frais et compositions du jour": "Fresh bouquets and arrangements of the day",

  // Prix artisans
  "dès 4 500 FCFA": "from 4,500 FCFA", "dès 12 000 FCFA": "from 12,000 FCFA",
  "dès 2 500 FCFA": "from 2,500 FCFA", "dès 8 000 FCFA": "from 8,000 FCFA",
  "dès 25 000 FCFA": "from 25,000 FCFA", "dès 3 000 FCFA": "from 3,000 FCFA",

  // Cuisines & plats
  "Camerounaise · style": "Cameroonian · style",
  "Braisés & grillades": "Grills & barbecue",
  "Plats faits maison": "Home cooking",
  "Pâtisseries & jus": "Pastries & juices",
  "Ndolé + poulet DG": "Ndolé + DG chicken",
  "Poulet braisé + plantain": "Grilled chicken + plantain",
  "Eru + miondo du jour": "Eru + miondo of the day",
  "Beignets + jus de gingembre": "Doughnuts + ginger juice",

  // Événements
  "Concert rumba live": "Live rumba concert",
  "Marché artisanal du dimanche": "Sunday craft market",
  "Atelier tissage pour enfants": "Weaving workshop for kids",
  "Tournoi de foot du quartier": "Neighborhood football tournament",
  "Soirée cinema en plein air": "Open-air cinema night",
  "Cueillette de mangues": "Mango picking",
  "Déc": "Dec", "Jan": "Jan",
  "Concert": "Concert", "Gratuit": "Free", "Atelier": "Workshop", "Sortie": "Outing",
  "Chez Mama, salle arrière": "Chez Mama, back room",
  "Place du marché": "Market square",
  "Terrain municipal": "Municipal field",
  "Cours de la mairie": "Town hall courtyard",
  "Verger de M. Etoundi": "M. Etoundi's orchard",

  // Métiers pros
  "Plombier": "Plumber", "Ménage & entretien": "Cleaning & upkeep",
  "Électricien": "Electrician", "Garde d'enfants": "Babysitter",
  "Jardinier": "Gardener", "Couturière à domicile": "Home tailor",

  // Badges & services pros
  "Vérifié": "Verified", "Vérifiée": "Verified", "Expert": "Expert", "Top pro": "Top pro",
  "Fuites": "Leaks", "Installation": "Installation", "Dépannage urgent": "Emergency repair",
  "Ménage": "Cleaning", "Repassage": "Ironing", "Gros nettoyage": "Deep cleaning",
  "Tableaux": "Panels", "Installations": "Installations", "Dépannage": "Repairs",
  "Garde ponctuelle": "Occasional sitting", "Sorties": "Outings", "Devoirs": "Homework",
  "Taille": "Pruning", "Arrosage": "Watering", "Aménagement": "Landscaping",
  "Retouches": "Alterations", "Confection": "Sewing",

  // Avis
  "J'ai trouvé un plombier en 20 minutes. Le prix affiché était le prix payé, pas un FCFA de plus. Le code de fin, c'est malin !":
    "I found a plumber in 20 minutes. The displayed price was the price paid, not a FCFA more. The end code is clever!",
  "Mission plomberie · Il y a 3 jours": "Plumbing mission · 3 days ago",
  "Les avis sont vrais : on ne peut laisser un commentaire qu'après une vraie mission. Ça change tout, on sait à quoi s'en tenir.":
    "The reviews are real: you can only leave a comment after an actual mission. That changes everything, you know what to expect.",
  "Ménage régulier · Il y a 1 semaine": "Regular cleaning · 1 week ago",
  "J'ai commandé les beignets du matin depuis mon lit. Chauds à 7h30, comme promis. Le quartier n'a jamais été aussi simple.":
    "I ordered morning doughnuts from my bed. Hot at 7:30am, as promised. The neighborhood has never been this easy.",
  "Commande cuisine · Hier": "Food order · Yesterday",
  "En tant que pro, les candidatures arrivent déjà qualifiées. Pas de numéros volés, pas de négociation bizarre. Propre.":
    "As a pro, applications arrive pre-qualified. No stolen numbers, no weird haggling. Clean.",
  "Pro électricien · Il y a 5 jours": "Electrician pro · 5 days ago",

  // Types de mission
  "C'est urgent": "It's urgent", "Dès que possible, coefficient majoré": "As soon as possible, premium rate",
  "À planifier": "To schedule", "Créneau qui vous arrange, prix doux": "A slot that suits you, fair price",
  "Prestation unique": "One-off job", "Un coup de main, une fois": "A one-time hand",
  "Récurrent": "Recurring", "Chaque semaine ou chaque mois": "Every week or every month",

  // Créneaux (valeurs stockées, affichage traduit uniquement)
  "Matin (8h-12h)": "Morning (8am-12pm)",
  "Après-midi (12h-17h)": "Afternoon (12-5pm)",
  "Soir (17h-20h)": "Evening (5-8pm)",
  "Week-end": "Weekend",
  "Soirée / week-end majoré": "Evening / weekend (premium)",

  // Quartiers
  "Tous": "All", "Centre": "Downtown",

  // Notifications seed
  "Soirée cinéma": "Cinema night",
  "La séance de samedi est complète à 80 %. Réservez vite !": "Saturday's screening is 80% full. Book fast!",
  "Candidature reçue": "Application received",
  "Serge M. (plombier) a répondu à votre mission « fuite douche ».": "Serge M. (plumber) replied to your \"shower leak\" mission.",
  "Commande artisan": "Craft order",
  "Atelier Koki confirme la livraison de vos céramiques demain.": "Atelier Koki confirms your ceramics delivery tomorrow.",
  "À l'instant": "Just now",

  // Candidatures pro
  "Fuite sous l'évier": "Leak under the sink",
  "Installation chauffe-eau": "Water heater installation",
  "Robinet qui goutte": "Dripping faucet",
  "Demain 10h": "Tomorrow 10am", "Samedi 14h": "Saturday 2pm", "Lundi 9h": "Monday 9am",

  // Méthodes de paiement
  "Carte bancaire": "Bank card",

  // Divers affiché
  "Nouveau": "New",
  "Il y a 2 h": "2 h ago", "Il y a 5 h": "5 h ago", "Hier": "Yesterday",

  // Liens footer
  "Menu du jour": "Menu of the day", "Pâtisseries": "Pastries",
  "Réserver une table": "Book a table", "Plomberie": "Plumbing",
  "Jardinage": "Gardening", "Concerts": "Concerts", "Marchés": "Markets",
  "Ateliers": "Workshops", "Football du quartier": "Neighborhood football",
  "Savon & cosmétiques": "Soap & cosmetics",

  // Candidatures simulées
  "Tableau électrique": "Electrical panel", "Gros ménage": "Deep cleaning",
  "Taille de haie": "Hedge trimming", "Installation lampe": "Lamp installation",
  "Cette semaine": "This week",

  // Adresses /compte
  "Maison": "Home", "Bureau": "Office",
  "Rue Joffre, Akwa · Repère : pharmacie du coin": "Joffre street, Akwa · Landmark: corner pharmacy",
  "Bd de la Liberté, Centre · Étage 3": "Liberty Ave, Downtown · 3rd floor",
};

/** Traduit une chaîne de données métier pour l'affichage. */
export function dt(fr: string, lang: Lang): string {
  if (lang !== "en") return fr;
  return MAP[fr] ?? fr;
}

/** Liste de chaînes traduites (services, badges…). */
export function dtAll(list: string[], lang: Lang): string[] {
  return list.map((s) => dt(s, lang));
}

/** formatFCFA localisé : "4 500 FCFA" (fr) / "4,500 FCFA" (en). */
export function fmtPrice(n: number, lang: Lang): string {
  return n.toLocaleString(lang === "en" ? "en-US" : "fr-FR") + " FCFA";
}
