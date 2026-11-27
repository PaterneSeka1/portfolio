# V2 — Plan d'exécution (tel qu'exécuté)

Ordre retenu : moteur d'abord, puis la scène la plus visible (Hero), vérifiée dans le navigateur avant d'étendre. Le Motion Lab (fichiers disjoints) a été confié en parallèle à un second agent.

| Lot | Contenu | Commits | Vérification |
| --- | --- | --- | --- |
| 0 Audit | Git, worktree, reprise des travaux de `main`, baseline vidéo V1, réobservation des références | `0e1eea3` | Vidéos + planches `captures/v1` |
| 1 Direction | Signature S8–S13, chorégraphies | docs | `V2_MOTION_SYSTEM.md`, `V2_SCENE_CATALOG.md` |
| 2 Moteur | Profil showcase, qualité, vélocité, adaptateurs GSAP / Lenis / WebGL | `063cf36` | Tests unitaires |
| 3 Primitives | ScrollSequence + `seq()`, StackedCards, HorizontalGallery, VelocityMarquee, ScrollTextFill, ShaderBackground | `063cf36` | Captures temporelles |
| 4 Hero | Intro en couches, Hero épinglé 5 phases | `238a7b6`, `62d0b37` | `motion-scrub.cjs` (diff entre états) |
| 5 Projets | Cartes empilées, projet à la une recomposé, galerie horizontale, 3D Pin, holographique | `c784b62` | Vidéos accueil / work |
| 6 Typographie | Bandeaux de vélocité, texte rempli, nom monumental | `c784b62` | Vidéos |
| 7 Images | ImageTrail, LiquidImage, ImageSliceReveal (laboratoire) | agent Lab | Captures Lab |
| 8 Creative coding | Shader blueprint, aurora, ripple-grid, particules | `063cf36` + agent Lab | Captures |
| 9 Storytelling | Parcours, chapitres, bento 3D, figure de méthode | `7f2453f`, `f3f37a1` | Vidéos about / expertise |
| 10 Navigation | Pilule flottante, transition circulaire, tonalités, footer révélé | `62d0b37`, `f3f37a1` | E2E + screencast |
| 11 Motion Lab | Registre, catalogue, Timeline Inspector, comparateur | agent Lab | E2E + captures |
| 12 Réutilisation | Registre, frontières, dépendances optionnelles | agent Lab + tests d'indépendance | `npm test` |
| 13 Responsive | Mobile non épinglé, tactile natif | — | Vidéo mobile, E2E mobile |
| 14 Optimisation | Chargements différés, pause hors écran, nettoyage | — | `V2_PERFORMANCE_REPORT.md` |
| 15 Recette | lint, types, tests, build, E2E, vidéos V2 | — | `V2_VISUAL_TEST_REPORT.md` |
