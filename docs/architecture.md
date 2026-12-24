# Tadaa Cameroun — Plan d'architecture & ADRs

Refonte « Éditorial Chaud & Net » : marketplace de services à domicile, artisans,
cuisine locale et vie de quartier à Douala. Niveau de finition CODE AXIS,
esthétique propre au quartier (ivoire/sable, vert profond, terracotta, bleu ardoise).

Contraintes terrain : Android milieu de gamme, réseau instable (3G/4G),
animations GPU-only (`transform`/`opacity`), zéro émoji dans titres/CTA,
prix toujours honnêtes (« dès X » ou fourchette réelle).

## Architecture cible

```
app/                     # routes Next.js (App Router)
  tokens.css             # design tokens éditoriaux (CSS variables)
  globals.css            # couche composants sur les tokens
components/              # UI transverse (Site, AuthModal, Splash…)
lib/                     # data, i18n, catalog, db (SQLite), useCatalog
features/                # (cible) missions, artisans, cuisine, events,
                         #         diaspora, enterprise — extraction progressive
```

Décision : on conserve `app/ + components/ + lib/` existants (App Router l'exige)
et on adopte la nomenclature `features/` de façon progressive plutôt qu'une
migration big-bang risquée. Tailwind est **différé** : les tokens CSS variables
couvrent le besoin aujourd'hui ; adoption Tailwind v4 prévue si le nombre de
composants l'exige (ADR-3).

## ADR-1 — Navigation : rail latéral numéroté + bottom-nav mobile

**Contexte** : CODE AXIS utilise une side-nav par sections ; Tadaa est une
marketplace scrollable avec bottom-nav mobile déjà en place.

**Décision** : navigation hybride.
- Desktop ≥1366px : rail latéral fixe numéroté (01-08) synchronisé avec la
  section visible (IntersectionObserver existant), labels au survol.
- Mobile ≤860px : bottom-nav 4 destinations max (Accueil, Catégories,
  Missions/Panier, Compte) + header sobre (logo, recherche, quartier, compte).
- Catbar horizontale conservée comme filtre métier (pattern Uber Eats/Glovo).

**Conséquences** : pas de router client lourd ; ancrage `scrollTo` existant
réutilisé ; le rail est purement additif (display:none sous 1366px).

## ADR-2 — Escrow UX : « Garantie Tadaa » comme strip de preuve, pas de page dédiée

**Contexte** : le paiement bloqué (MoMo/Orange Money) + code de fin est
l'atout différenciant vs WhatsApp/bouche-à-oreille.

**Décision** : `TrustGuaranteeStrip` = 3 colonnes permanentes au-dessus de la
ligne de flottaison (Paiement bloqué / Code de fin / Recours absence) avec lien
vers le détail escrow (`/legal#garantie` ou page dédiée ultérieure). Les pages
`/diaspora` et `/entreprises` portent le même message en contexte.

**Conséquences** : la garantie est visible avant toute vitrine ; le tunnel de
mission (/wizard) rappelle le code de fin à la validation ; aucune promesse
technique non implémentée (le flux réel : mission → code → statut).

## ADR-3 — Cache & hors-ligne : localStorage first, API en renforcement

**Contexte** : réseau instable ; la PWA existe déjà (sw.js, manifest).

**Décision** : conserver le pattern actuel — toutes les actions utilisateur
(missions, panier, favoris, réservations, billets, avis) sont **d'abord
persistées en localStorage** puis synchronisées vers l'API ; la fusion côté
`/compte` privilégie la version serveur (statuts admin toujours à jour).
Étendre : file de retry pour les POST en échec (aujourd'hui silencieux),
indicateur « hors-ligne » déjà présent via `updateSyncPill` côté EVO —
équivalent à ajouter côté Tadaa si absent.

**Conséquences** : pas de base IndexedDB (complexité injustifiée) ; la file de
retry est le seul ajout requis ; le SW existant garde le shell hors-ligne.

## Checklist QA

- [ ] Contraste AA : `--ink-primary #0F172A` sur `--bg-canvas #F7F5F0` (≈14:1)
- [ ] CTA `--brand-primary #0F5C4C` + texte blanc (≈6:1)
- [ ] Zéro émoji dans titres/CTA (i18n + JSX)
- [ ] Zéro `min===max` sur les prix (baromètre « dès X »)
- [ ] Pas de bandeau défilant au-dessus de la ligne de flottaison
- [ ] Animations : `transform`/`opacity` uniquement
- [ ] `aspect-ratio` réservé sur toutes les images (pas de CLS)
- [ ] Budget : pas de nouvelle dépendance lourde (pas de Tailwind pour l'instant)
