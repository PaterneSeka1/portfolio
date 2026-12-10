# Plan d'exécution — refonte immersive & Paterne Motion Kit

Référence : [`ANIMATIONS.md`](ANIMATIONS.md). Branche : `feature/immersive-motion-design`. Détail des tâches : `TASKS.md`.

## Principes directeurs

1. **Natif d'abord** : CSS + IntersectionObserver + une boucle rAF mutualisée (technique de la référence R2, ~8 Ko de JS). Aucune bibliothèque d'animation tant qu'un besoin réel ne l'exige (voir `DECISIONS.md` D-01).
2. **Serveur d'abord** : sections en Server Components, animations portées par des attributs `data-*` et des variables CSS ; îlots client minimaux.
3. **Jamais de contenu bloqué** : état masqué uniquement sous `html[data-motion-active]` + filet de sécurité CSS.
4. **Signature cohérente, rythmes distincts** : chaque section a sa chorégraphie (voir `MOTION_SYSTEM.md`, `ANIMATION_MAP.md`).
5. **Vérifier dans le navigateur** après chaque lot (captures, tests E2E, console).

## Lots

| Lot | Objet | Livrables principaux |
| --- | --- | --- |
| 0 | Audit | `AUDIT_MOTION.md`, `REFERENCE_ANIMATIONS.md`, captures et métriques « avant », suite E2E de non-régression |
| 1 | Direction artistique | `MOTION_SYSTEM.md` (signature, chorégraphies, tokens), `ANIMATION_MAP.md` initiale |
| 2 | Fondations du kit | `core/` (tokens, profils, presets, utils, Provider, Observer, préférences), `hooks/`, styles, tests unitaires |
| 3 | Composants fondamentaux | Reveal (10 variantes), SplitText/MaskedText, ImageReveal, Parallax, MagneticButton, Spotlight, RollingText |
| 4 | Intro & Hero | IntroSequence (monogramme), Hero cinématique, HeroShowcase en profondeur, navigation |
| 5 | Projets | FeaturedProject narratif (sticky), cartes variées, liste secondaire avec aperçu, études de cas (progression, chapitres), élément partagé |
| 6 | Expertises & technologies | Bento + illustrations SVG, marquee, catégories |
| 7 | Parcours & méthode | Méthode en storytelling sticky (section claire), page À propos éditoriale (chapitres, cartes empilées) |
| 8 | Infrastructure | Simulation de requête interactive (2 scénarios), rejeu, version statique |
| 9 | Navigation & transitions | View Transitions, header masqué au scroll, menu circulaire, footer conclusif, contact (feedback réel) |
| 10 | Compléments | Comparaison avec les références, effets manquants, matrice de fidélité |
| 11 | Motion Lab | `/motion-lab` (dev ou activation explicite + session admin), catalogue, paramètres, comparateur, copie du code |
| 12 | Réutilisabilité | `INTEGRATION_GUIDE.md`, exemples par profil, frontières de packages, `CHANGELOG.md` |
| 13 | Responsive & a11y | 320 → 1920 px, clavier, lecteurs d'écran, reduced motion, `ACCESSIBILITY_REPORT.md` |
| 14 | Performance | Mesures après, budget, `PERFORMANCE_REPORT.md` |
| 15 | Recette | Tests complets, captures après, revue critique, `IMPLEMENTATION_REPORT.md` |

## Ordre et parallélisation

- 0 → 1 → 2 → 3 sont séquentiels (fondations).
- 4 → 9 touchent des fichiers distincts par section mais partagent `globals.css`, les dictionnaires et `ui.jsx` : exécution séquentielle par moi pour éviter les conflits ; les audits/documentations peuvent être délégués.
- 11 et 12 dépendent de 3. 13–15 en fin de parcours, avec vérifications intermédiaires à chaque lot.

## Vérifications par lot

`npm run lint && npm run typecheck && npm test`, `npx playwright test` (serveur de prod local sur 3100 après `npm run build`), captures `scripts/motion-capture.cjs`, contrôle visuel des captures et des animations (frames intermédiaires).
