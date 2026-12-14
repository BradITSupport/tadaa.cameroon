# Yéyé · La bonne vie du quartier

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

- Recherche globale qui filtre artisans, restaurants, événements, pros et avis
- Favoris (cœur) + tiroir "Mes favoris"
- Panier artisans avec quantités et total
- Réservation de table restaurant (date, horaire, convives)
- Wizard de mission en 3 étapes → POST `/api/missions` → code de fin à 6 chiffres
- Design responsive, mobile-first, thème chaleureux sans aucune référence à l'IA
