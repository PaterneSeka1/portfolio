# Audit initial — mouvement, architecture et état du dépôt

> Lot 0 — réalisé le 2026-11-26 sur `main` (8b6b060), avant toute modification.
> Captures « avant » : `docs/motion/captures/before/` (desktop 1440 px, mobile iPhone 13) et `metrics.json`.

## 1. Git et environnement

| Élément | Constat |
| --- | --- |
| `main` | Référence retenue. Propre (seul `ANIMATIONS.md` non suivi). Contient la v2 complète (admin, i18n, études de cas). |
| `origin/refactor/portfolio-v2` | Entièrement fusionnée dans `main` (PR #1, 0 commit d'avance). Rien à récupérer. |
| `origin/second` | 1 commit d'avance sur une **ancienne architecture** (`app/(screen)/…`, étoiles filantes, sans i18n ni admin v2). Obsolète, non fusionnable sans régression : ignorée et documentée. |
| Travaux en cours | Aucune modification non commitée, aucun stash, aucun autre worktree. |
| Branche de travail | `feature/immersive-motion-design` créée depuis `main` (pas de worktree nécessaire : dépôt propre). |
| Versions réelles | Next.js 16.0.7, React 19.2.0, Tailwind CSS 4.1.16, Prisma 7.8, Node 24.22. Aucune bibliothèque d'animation installée. |
| Base locale | Conteneur dédié `portfolio_motion_db` (PostgreSQL 16, port 5447). Le port 5436 du `docker-compose.yml` est occupé par la base d'un autre projet : **non utilisé**. Migrations + seed appliqués uniquement à cette base locale. |

## 2. Défauts préexistants (non attribuables à la refonte)

| Prio | Défaut | Traitement |
| --- | --- | --- |
| P1 | `npm test` échouait : `node --test tests/` (répertoire) n'est plus accepté par Node ≥ 22 → 0 test exécuté. | Corrigé : glob `tests/**/*.test.mjs` (11/11 passent). |
| P2 | `npm run db:seed` ne charge pas `.env` (`SASL: client password must be a string`). | Non modifié (hors périmètre, et éviter de faciliter un seed accidentel). Contournement documenté : `set -a; . ./.env; set +a`. |
| P2 | `README` mentionne `.env.example`, absent du dépôt. | Documenté. |
| P2 | `next/image` refuse les médias du stockage distant si `STORAGE_API_URL` n'est pas défini (erreur 400 sur la photo en local). | Base **locale** uniquement : photo et CV pointés vers `public/`. Aucun code modifié. |
| P3 | `baseline-browser-mapping` obsolète (avertissement ESLint). | Sans impact. |

## 3. Architecture frontend (constat)

- App Router, `app/[locale]/…` (FR sans préfixe via `proxy.js`, EN sous `/en`), pages en **Server Components** `force-dynamic`, données Prisma via `features/*/server/*`, dictionnaires `shared/i18n/dictionaries`.
- Îlots client : `Navbar`, `MotionObserver`, `PointerTilt`, `ContactForm`, `AnalyticsListener`.
- Design system : tokens Tailwind v4 dans `globals.css` (`@theme`), polices Sora/Inter auto-hébergées, thème sombre marine.
- SEO solide : `buildMetadata`, canonical, hreflang, JSON-LD (Person, WebSite, CreativeWork), sitemap, robots, OG dynamiques.
- Accessibilité de base bonne : lien d'évitement, `aria-current`, focus visibles, menu mobile avec Échap + retour du focus, `prefers-reduced-motion` respecté.
- Confidentialité : projets privés illustrés par des schémas abstraits explicitement signalés (« Illustrations schématiques »).

## 4. Système d'animation existant

| Élément | Constat | Limites |
| --- | --- | --- |
| `MotionObserver.jsx` | IntersectionObserver unique, `data-reveal` / `data-reveal-children`, balayage après scroll rapide, bascule reduced motion. Qualités : SSR, faible coût, dégradation propre. | Une seule variante (fade-up 14 px), pas de détection des éléments ajoutés après coup, flash potentiel à l'hydratation, pas de répétition ni de seuil, état « Complet » impossible. |
| `.enter` (CSS) | Entrée du hero en fondu + 14 px, décalage 70 ms. | Aucune hiérarchie typographique : tout le hero apparaît de la même façon. |
| `PointerTilt.jsx` | Variables CSS + rAF, pointeur fin ≥ 1024 px. | Non configurable, pas d'inertie (transition CSS fixe 520 ms). |
| Header | Densification au scroll en CSS scroll-driven. | Pas de masquage/réapparition, pas d'indicateur animé. |
| `MethodTimeline` | Ligne de progression CSS scroll-driven. | Narration absente : 6 colonnes identiques. |
| `InfraFlow` | Une impulsion unique le long des connecteurs. | Pas d'interaction, pas d'étape courante, pas de rejeu. |
| Menu mobile | Apparition 8 px / 240 ms. | Ni morphing, ni masque, ni révélation des liens. |
| Pages | Aucune transition de page. | — |

**Diagnostic** : système techniquement propre mais visuellement uniforme. Toutes les sections partagent le même rythme (fondu + 14 px, 520 ms), la typographie n'est jamais mise en scène, il n'existe ni intro, ni scène liée au scroll, ni transition, ni signature reconnaissable. C'est l'impression « institutionnelle » décrite dans le cahier des charges.

## 5. Problèmes et opportunités par priorité

| Prio | Sujet | Opportunité |
| --- | --- | --- |
| P0 | — | Aucun défaut bloquant constaté (le cas « contenu invisible » observé sur une capture était un artefact de mon script : `scrollTo` intercepté par `scroll-behavior: smooth` ; vérifié à la molette réelle). |
| P1 | Hero sans hiérarchie animée | Timeline typographique (nom en masques, portrait, fenêtres en profondeur). |
| P1 | Rythme uniforme | Variantes de révélation, tonalités de sections, alternance calme/spectaculaire. |
| P1 | Absence de transitions | View Transitions (rideau + élément partagé projet). |
| P1 | Infra et méthode statiques | Simulation interactive, storytelling sticky. |
| P2 | Navigation figée | Header masqué au scroll, indicateur, menu immersif. |
| P2 | Expertises en grille uniforme | Bento + illustrations SVG. |
| P2 | Footer minimal | Conclusion typographique + CTA magnétique. |
| P3 | Préférence de mouvement | Contrôle Auto / Complet / Réduit. |

## 6. Mesures de laboratoire initiales

Script `scripts/motion-capture.cjs` (Playwright, Chromium, serveur `next start` local, données locales). **Mesures de laboratoire, pas des données terrain.**

| Page | LCP desktop | LCP mobile | CLS | JS transféré (gzip) | Erreurs console |
| --- | --- | --- | --- | --- | --- |
| Accueil FR | 200 ms | 256 ms | 0 | 143 Ko | 0 |
| Réalisations | 180 ms | 84 ms | 0 | 142 Ko | 0 |
| Étude de cas | 128 ms | 440 ms | 0 | 142 Ko | 0 |
| Expertise | 152 ms | 172 ms | 0 | 137 Ko | 0 |
| À propos | 128 ms | 112 ms | 0 | 142 Ko | 0 |
| Contact | 100 ms | 172 ms | 0 | 165 Ko | 0 |

Lighthouse : voir `BLOCKERS.md` (B-02).

## 7. Tests initiaux

- `npm run lint` : OK. `npm run typecheck` : OK. `npm test` : 11/11 après correction du script. `npm run build` : OK.
- Nouvelle suite E2E Playwright (`tests/e2e/public.spec.ts`) exécutée sur l'état initial : **52 réussis, 2 ignorés** (tests propres à un format), desktop + mobile, FR + EN.
