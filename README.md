# Tadaa Cameroun · La bonne vie du quartier

Plateforme conviviale qui réunit artisans & créations, cuisine & tables du coin, événements locaux et services à domicile. Inspirée du concept de marketplace de services (white paper Tadaa) : publication de mission, choix d'un pro vérifié, paiement sécurisé et code de fin de mission.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- API Node.js : `app/api/missions/route.ts` (POST/GET des missions)
- Système CSS maison : `app/tokens.css` (palette et tokens), `app/globals.css` (composants), `app/atelier.css` (finition éditoriale) et `app/mobile-depth.css` (responsive)

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de production
npm run lint     # eslint
```

## Structure

| Chemin | Rôle |
| --- | --- |
| `components/Site.tsx` | Tout le site côté client (état, sections, tiroirs, wizard) |
| `lib/data.ts` | Données : artisans, restaurants, événements, pros, avis |
| `app/api/missions/` | Endpoint Node pour publier une mission (code de fin généré) |
| `legacy/` | Prototype statique HTML/CSS/JS d'origine |

## Fonctionnalités

- **PWA** : manifest, service worker, installable sur mobile, nav basse dédiée
- **Mode sombre** avec persistance et contraste vérifié
- **Sélecteur de quartier** (Centre, Akwa, Bonanjo, Bali, Makepe) qui filtre tout le contenu
- **Recherche globale** sur artisans, restaurants, événements, pros et avis
- Favoris, panier artisans, réservation de table (créneaux filtrés par horaires d'ouverture)
- Wizard de mission en 3 étapes → POST `/api/missions` → code de fin unique à 6 chiffres
- Billetterie événements, agenda chronologique, notifications, mode pro (candidatures)
- Espace membre `/compte` : missions, réservations (annulables), billets, avis, adresses
- Blog `/blog` et pages légales `/legal`
- Persistance `localStorage` de l'état visiteur + **SQLite** (`data/tadaa.db`) pour users, sessions, missions, avis et inscrits newsletter
- **Comptes et rôles** : visiteur (navigation libre), membre, pro (`/pro`), admin (`/admin`)
- **Mur de connexion** : l'invité parcourt tout le site ; un compte n'est demandé qu'à la publication d'une mission, réservation, billet, commande ou RSVP
- Auth scrypt + sessions httpOnly, inscription membre ou pro (choix du profil pro), blog `/blog`, pages légales `/legal`
- Accessibilité : skip-link, `aria-*`, `prefers-reduced-motion`, raccourcis `/` et `Échap`
- Interactions visuelles sobres : profondeur pilotée par le scroll, repère de progression, cartes tactiles et relief de pointeur discret (sans animation 3D pour les appareils tactiles, économes en données ou en réduction de mouvement)

### Rôles et accès

| Rôle | Interface | Accès |
|---|---|---|
| Visiteur | Site complet, tout est consultable | Compte exigé aux actions (mission, réservation, billet, commande, RSVP) |
| Membre | `/compte` (missions, réservations, billets, avis) | `/inscription` ou mur de connexion |
| Pro | `/pro` (missions reçues, avis, revenus) | `/inscription?role=pro` + choix du profil |
| Admin | `/admin` (stats, comptes, missions, newsletter, avis) | `admin@tadaa.cm`, mot de passe `TADAA_ADMIN_PASSWORD` (défaut `Tadaa2026!`) |
