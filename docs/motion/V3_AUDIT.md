# V3 — Audit initial « Immersive Motion System » (Phase 0)

Date : 2026-12-04. Branche : `feat/immersive-motion-system`, créée depuis `origin/main` `e872aca` (après récupération des 12 commits PWA admin / rédaction IA absents du `main` local). Aucun travail non commité trouvé ; `feature/immersive-motion-design` déjà fusionnée.

## 1. Point de départ

Le portfolio n'est pas à reconstruire : deux missions motion (V1 `ANIMATIONS.md`, V2 `ANIMATIONS_V2.md`) ont produit un kit complet dans `app/_components/motion/` (7 profils, 4 niveaux de qualité, observer unique, GSAP / Lenis / WebGL différés, registre de 47 entrées, `/motion-lab`). La V3 comble des écarts précis, à commencer par les transitions de pages.

Stack réelle : Next.js 16.0.7 (App Router), React 19.2.0, JavaScript + TypeScript mixtes, Tailwind 4, GSAP 3.15.1, Lenis 1.3.29. Pas de Motion / Framer Motion (non ajouté : GSAP + CSS + WAAPI couvrent les besoins, un seul moteur par propriété).

## 2. Références réellement analysées (Playwright, 2026-12-04)

| Site | Accès | Constats vérifiés |
| --- | --- | --- |
| R1 `elmachhoune.me` | OK | Next.js (Turbopack). Transitions CSS Tailwind `cubic-bezier(.4,0,.2,1)` 200–700 ms (500 ms majoritaire), `spin 2s linear`, `spotlight 2s ease`, marquees `scroll 30s/80s linear`. **Aucune transition de page** : la route change en ~300 ms sans overlay. Analyse détaillée V1 : `REFERENCE_ANIMATIONS.md`. |
| R2 `nenefofana.up.railway.app` | OK | Astro `ClientRouter`. Courbes `cubic-bezier(.22,.8,.2,1)` (entrées 0,45–1,8 s) et `cubic-bezier(.77,0,.18,1)` (masques 1,1 s). Sticky : `.hero-pin`, `.figs-pin`, `.scard` ×4. **Transition de page mesurée** (échantillons toutes les 80 ms) : deux panneaux `.wipe i` montent de 900 px à 0 en ~650 ms (2e panneau décalé ~90 ms, courbe in-out) → **changement de route à ~800 ms, une fois l'écran couvert** → les panneaux continuent vers le haut jusqu'à −900 px (~640 ms). Total ≈ 1,4 s. |
| R3 `dominium-civ.com` | **Bloqué** | Page de challenge anti-robots (Anubis) : seuls ses scripts de vérification sont chargés. Protection non contournée volontairement. **Aucune animation de ce site n'est revendiquée** ; les intentions citées dans le cahier (présentation professionnelle, fluidité de navigation) sont traitées comme des objectifs, pas comme des mesures. |

Captures et rapports bruts : hors dépôt (scratchpad de session), régénérables avec un script Playwright équivalent à `scripts/motion-vitals.cjs`.

## 3. Mesures initiales (build de production local, Chromium headless, WSL, rendu logiciel)

Valeurs de laboratoire, comparables uniquement entre elles (même machine, mêmes scripts). Lighthouse indisponible sous WSL (B-02).

| Page | LCP | CLS | Long tasks (chargement) | JS (compressé) |
| --- | ---: | ---: | ---: | ---: |
| `/` desktop | 472 ms | 0 | 11 / 755 ms | 214 Ko |
| `/` mobile (Pixel 7) | 232 ms | 0 | 6 / 420 ms | 208 Ko |
| `/work` desktop | 192 ms | 0 | 2 / 169 ms | 203 Ko |
| `/work` mobile | 176 ms | 0 | 1 / 51 ms | 153 Ko |
| `/about` | 192 ms | 0 | 0 | 157 Ko |
| `/expertise` | 168 ms | 0 | 0 | 153 Ko |
| `/contact` | 104 ms | 0 | 0 | 179 Ko |
| `/work/rh-vedem` desktop | 720 ms | 0 | 1 / 76 ms | 158 Ko |
| `/work/rh-vedem` mobile | 276 ms | 0 | 0 | 152 Ko |

Défilement (`scripts/motion-perf.cjs`) : accueil desktop p50 16,7 ms / p95 50 ms, 187 images > 20 ms sur 681 ; accueil mobile p95 16,8 ms ; `/work` desktop p95 33,3 ms ; `/work` mobile p95 16,7 ms. Aucune erreur JavaScript.

Navigation accueil → À propos (clic → URL changée) : 409–553 ms, transition View Transitions circulaire, aucun overlay.

Qualité : lint ✓, typecheck ✓, tests unitaires 132/132 ✓, build ✓.

## 4. Matrice des animations

Qualité : A = réussie, B = correcte, C = insuffisante. Priorité : P1 (bloquant cahier), P2, P3. Coût : faible / moyen / élevé.

| Animation | Emplacement | Comportement actuel | Qualité | Problèmes | Amélioration V3 | Prio. | Coût perf. | État après intervention |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Transition de page | `transitions/PageTransition.jsx`, layout | `<ViewTransition>` du React canary, variante `circle` unique | C | API expérimentale **sans repli** (Firefox / Safari < 18 : bascule sèche) ; pas de phase de sortie, pas d'overlay, pas de synchronisation avec le chargement réel (`loading.jsx`) ; une seule variante | Système orchestré `TransitionProvider` (sortie → couverture → navigation → attente du contenu → révélation → entrée), 12 variantes, politique déterministe, gardes (timeout, clics multiples, popstate, reduced) | P1 | faible (WAAPI, aucun moteur ajouté) | voir § 6 |
| Élément partagé carte → projet | `ProjectCards.jsx` (`SharedElement`) | `view-transition-name` natif | B | Dépend de la même API ; aucun retour inverse ; inopérant hors Chromium | Clone FLIP dans l'overlay : agrandissement → hero de la page de détail ; inverse au retour vers `/work` | P1 | faible | voir § 6 |
| Intro première visite | `IntroSequence.tsx`, `transitions.css` | Monogramme tracé + rideau en couches, CSS pur, auto-terminée | A | — (pas de faux pourcentage, raccourcie aux visites suivantes) | Conservée ; le monogramme est réutilisé par la variante `logo` | — | faible | conservée |
| Hero épinglé 5 phases | `Hero.jsx`, `ScrollSequence.tsx` | GSAP scrub, réversible | A | Mobile non épinglé (choix assumé V2) | Conservé ; entrée rejouée après une transition de page | P3 | moyen | conservé |
| Révélations scroll | `MotionObserver.jsx`, `motion.css` | IO unique, 10 variantes | A | Rejouées à la navigation sous l'overlay (invisibles) | Déclenchées après la révélation de l'overlay | P2 | faible | voir § 6 |
| Navbar | `Navbar.jsx` | Masquée au scroll, pilule flottante, indicateur glissant, menu mobile circulaire | A | Pas de progression de navigation ; pas d'accès clavier rapide aux pages | `NavigationProgress` + palette `Ctrl/⌘ K` | P2 | faible | voir § 6 |
| Cartes empilées, galerie horizontale, bandeaux vélocité, texte rempli, méthode, bento 3D, parcours | voir `V2_ANIMATION_MAP.md` | Scènes V2 | A/B | Effets images limités par l'absence de captures en base (V2 § 8) | Conservés | P3 | moyen | conservés |
| Curseur contextuel, magnétique, tilt, holographique, spotlight | `interactions/*` | rAF partagé, absents au tactile | A | — | Conservés ; le curseur affiche « Ouvrir » pendant l'expansion | — | faible | conservés |
| Profils | `core/motion.config.ts` | 7 profils (showcase…reduced) | B | Pas de profils `premium` / `functional` demandés | Ajout `premium`, `functional` + correspondance des 4 familles | P2 | nul | voir § 6 |
| Admin | `app/admin/admin.css` | CSS court, `prefers-reduced-motion` respecté, aucun moteur public chargé | A | — | Inchangé (déjà « Functional ») | — | nul | inchangé |

## 5. Risques de régression identifiés

1. Interception des clics : ne jamais toucher aux liens externes, `target`, `download`, touches de modification, ancres de la même page, `/admin`, `/api`.
2. `next/link` abandonne sa navigation si `defaultPrevented` (vérifié dans `next/dist/client/app-dir/link.js`) : l'écouteur global en capture prend la main proprement, sans modifier chaque lien.
3. Les pages projet ont un `loading.jsx` : `usePathname` change dès le squelette → attendre la fin du `aria-busy` (plafonnée).
4. Scènes GSAP épinglées : `ScrollTrigger.refresh()` après révélation (positions calculées sous l'overlay).
5. Tests E2E V2 qui supposent la transition View Transitions (`showcase-v2.spec.ts`) : à adapter.

## 6. Plan d'implémentation retenu

Phase 1 fondations (tokens de route, profils, politique de transition pure et testée) → Phase 2 système de transitions + progression + palette → Phase 4 élément partagé projets → Phase 7 tests E2E, Motion Lab (comparateur de transitions), mesures après, `ANIMATIONS.md` référentiel. Phases 3, 5 et 6 : la V2 couvre déjà l'essentiel (scènes, interactions, responsive) ; seules des retouches ciblées sont prévues, listées dans le rapport final.
