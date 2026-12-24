# Tadaa — Checklist QA & migration « Éditorial Chaud & Net »

Refonte vers la direction artistique éditoriale claire (ivoire/sable, vert
profond, terracotta, bleu ardoise). Mobile-first, terrain Douala (3G, Android
milieu de gamme).

## 1. Tokens & thème

- [x] `app/tokens.css` : palette éditoriale complète (`--bg-canvas`,
      `--bg-surface`, `--ink-*`, `--brand-primary/accent/trust`), alias legacy
      (`--bg`, `--surface`, `--primary`, `--gold`…) pour la couche composants,
      `color-scheme: light`.
- [x] Importé dans `app/layout.tsx` **avant** `globals.css`.
- [x] `:root` sombre de `globals.css` supprimé ; blocs `[data-theme="light"]`
      morts supprimés (14 règles).
- [x] Pas de Tailwind dans le projet : `tokens.css` + alias est le système de
      tokens (décision ADR-001).
- [x] Thème unique clair — le forçage `data-theme='dark'` dans `layout.tsx`
      est neutre (aucune règle ne dépend plus de l'attribut).

## 2. Contraste (WCAG)

| Paire | Ratio estimé | Verdict |
|---|---|---|
| `--ink-primary` #0F172A sur #F7F5F0 | ~16:1 | AAA |
| `--ink-secondary` #475569 sur #F7F5F0 | ~7:1 | AA/AAA |
| `--brand-primary` #0F5C4C sur blanc | ~7:1 | AA |
| blanc sur `--brand-primary` (CTA) | ~7:1 | AA |
| `--brand-accent` #C85A2B sur blanc | ~4.6:1 | AA (texte grand/UI) |
| `--brand-trust` #1E3A5F sur `--trust-t` | ~8:1 | AAA |

- [ ] Re-vérifier visuellement les badges `.badge.gold` (terracotta sur teinte).
- [ ] `--ink-faint` #94A3B8 réservé aux placeholders/décorations, jamais au texte courant.

## 3. Hygiène données

- [x] Zéro emoji dans les titres/CTA marketing : `hero.pill`, `hero.greet1`,
      `hero.ctaMission`, `promo.eyebrow`, `sec.events.agenda`, `bnav.cat`→"Explorer".
- [x] Fini les gabarits bruts (`6 création s` → clés `creations.one/many`,
      `{(Pertinence)}` déjà propre).
- [x] Baromètre : "dès X FCFA" quand fourchette min=max (pas de `5 000 à 5 000`).
- [x] "Fleurs du Wouri" (ancrage Douala, plus de Brazzaville).
- [x] `/legal` décrit la vraie plateforme (plus de "profils fictifs").
- [x] Icônes vectorielles (set unique style Lucide, stroke 2px) : piliers,
      catbar, bottom-nav, header (pin/search/bell/compte/rôles).
- [x] ~90 valeurs i18n débarrassées des emojis de titre ; emojis restants
      uniquement dans toasts, messages, états vides et données catalogue
      (warmth conservée hors titres/CTA).
- [x] OG image régénérée en palette éditoriale (ivoire/vert/terracotta).
- [ ] Reste : émojis dans les données catalogue (admin) et quelques
      meta-inline 📍 — volontairement conservés comme marqueurs de lieu.

## 4. Mobile-first (≤640px prioritaire)

- [x] `.mission-bar` : grille 3 col → 1 col à ≤640px, CTA pleine largeur.
- [x] Inputs ≥16px (pas de zoom iOS), `env(safe-area-inset-bottom)` sur body.
- [x] Grilles `minmax(min(300px,100%),1fr)` — pas de débordement 320px.
- [x] Bottom-nav = 4 destinations (Accueil, Explorer, Panier, Compte).
- [x] Recherche mobile : toggle 🔍 + autofocus.
- [x] `color-scheme: light` → contrôles natifs (select, date) cohérents.
- [x] Pinch-zoom bloqué : `maximumScale:1` + `userScalable:false`,
      `themeColor` ivoire.
- [x] Scroll horizontal : `overflow-x:clip` html+body, `minmax(min(X,100%))`
      partout, menus déroulants bornés à `100vw-24px`, padding mobile 14px.
- [x] Splash : fondu de sortie corrigé (`.is-exit` opacity), safe-area
      insets, anneau aux couleurs de la marque.
- [x] Bandeau hors-ligne (`navigator.onLine` + events) pour le terrain 3G.
- [ ] Test réel sur Android entrée de gamme + 3G : LCP < 2,5s visé,
      animations `transform`/`opacity` uniquement (ripple, compteurs,
      halo hero = GPU-only).

## 5. Architecture d'accueil (6 blocs)

1. Header + nav sobre (recherche, quartier, CTA pro) + CatBar sticky.
2. Hero action-first : titre éditorial + **barre de mission**
   (besoin + quartier + CTA) + 3 preuves (paiement bloqué MoMo/OM,
   pros vérifiés, avis post-mission). **Ticker supprimé.**
3. 3 Piliers (compteurs réels, filtrage instantané).
4. Bandeau Garantie Tadaa (bleu ardoise, 3 colonnes + lien `/legal`).
5. Grilles métier filtrables : promo artisan du mois → 8 familles →
   artisans/cuisine/événements/services → baromètre prix.
6. Pôles B2B/Diaspora + avis vérifiés + CTA final.

- [x] `HowItWorks` et `NewsSection` retirés de l'accueil (composants
      supprimés ; le blog reste accessible via `/blog`).

## 6. Perf & budget

- [x] Aucun asset lourd ajouté ; covers = SVG inline existants.
- [ ] Mesurer le JS bundle : `npm run build` → auditer `.next` si régression.
- [ ] `next/image` : les avatars/catalogue passent par URLs externes
      (picsum) — prévoir `sizes` stricts lors de la migration photos réelles.
- [ ] Mode hors-ligne : non implémenté (service worker = cache shell only).
      Piste ADR-003 : file de missions en `localStorage` + sync au retour réseau.

## 7. Artefacts legacy supprimés

- [x] `:root` palette sombre, 14 blocs `[data-theme="light"]`, ticker hero,
      toggle de thème, `TICKER_ITEMS`/`HowItWorks`/`NewsSection` inutilisés.
- [ ] Restes connus : classes `.cv-*` sombres réutilisées comme couvertures
      (volontaire — illustrations), `.chip`/`.cat` emoji (cf. §3).

## 8. Sous-pages catalogue & suivi (ajout)

- [x] `/restaurants`, `/artisans`, `/evenements`, `/services` : grilles photo,
      fiches détail (carrousel scroll-snap + `LocCard` + itinéraire Maps),
      metadata + OG image dédiées, sitemap, `useCatalog` (contenu admin).
- [x] Deep-linking accueil : `/?reserve=`, `/?cart=`, `/?mission=`,
      `/?resto|artisan|event|pro=` ouvrent action ou fiche.
- [x] `TrackCard` (ETA persistée localStorage) sur `/compte` + tiroir missions ;
      notification toast + centre à l'arrivée.
- [x] Set d'icônes SVG unique (`components/Icon.tsx`) : chrome, tiroirs,
      `/compte`, `/pro`, `MessagesPanel`, `AuthModal`, stats admin.
- [ ] Photos réelles : seeds picsum en attendant `img` admin par item
      (le champ existe déjà dans le formulaire catalogue).
