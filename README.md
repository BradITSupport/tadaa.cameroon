# Tadaa Cameroun · La bonne vie du quartier

Plateforme conviviale qui réunit artisans & créations, cuisine & tables du coin, événements locaux et services à domicile. Inspirée du concept de marketplace de services (white paper Tadaa) : publication de mission, choix d'un pro vérifié, paiement sécurisé et code de fin de mission.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- API Node.js : `app/api/missions/route.ts` (POST/GET des missions)
- CSS maison dans `app/globals.css` (thème chaud : crème, terracotta, moutarde, sauge)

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
- Persistance `localStorage` de tout l'état utilisateur + missions en `data/missions.json`
- Accessibilité : skip-link, `aria-*`, `prefers-reduced-motion`, raccourcis `/` et `Échap`
