# Tâches

Statuts : TODO · IN_PROGRESS · DONE · BLOCKED · TO_VERIFY. Priorités : P0 critique → P3 facultatif.
Chemins relatifs à la racine ; `M/` = `app/_components/motion/`.

| ID | Lot | Prio | Description | Dépend. | Critères d'acceptation | Statut | Fichiers | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T0.1 | 0 | P0 | Audit Git, branches, choix de la référence, branche dédiée | — | Branches analysées, `feature/immersive-motion-design` créée depuis `main` | DONE | `AUDIT_MOTION.md` | — |
| T0.2 | 0 | P0 | Environnement local isolé (base dédiée, seed local) | T0.1 | Site et admin servis localement sans toucher aux autres bases | DONE | `.env` (non suivi) | curl 200 |
| T0.3 | 0 | P0 | Baseline : lint, types, tests, build, captures, métriques | T0.2 | Résultats consignés | DONE | `captures/before/`, `scripts/motion-capture.cjs` | — |
| T0.4 | 0 | P1 | Suite E2E de non-régression (FR/EN, nav, reduced motion, clavier, menu) | T0.3 | Verte sur l'état initial | DONE | `playwright.config.ts`, `tests/e2e/public.spec.ts` | 52 ✓ |
| T0.5 | 0 | P0 | Analyse réelle des 2 références (Playwright) | — | Catalogue confirmé/hypothèse | DONE | `REFERENCE_ANIMATIONS.md` | — |
| T0.6 | 0 | P1 | Corriger `npm test` (Node ≥ 22) | — | Tests réellement exécutés | DONE | `package.json` | 11 ✓ |
| T1.1 | 1 | P0 | Direction artistique, signature, chorégraphies, tokens | T0.5 | `MOTION_SYSTEM.md` complet | DONE | `MOTION_SYSTEM.md` | — |
| T1.2 | 1 | P1 | Animation Map initiale | T1.1 | Pages/sections/effets cartographiés | DONE | `ANIMATION_MAP.md` | — |
| T2.1 | 2 | P0 | Tokens, profils (6), presets, types, utils | T1.1 | Testés, miroir CSS vérifié | DONE | `M/core/motion.*.ts` | `tests/motion/motion-core.test.mjs` |
| T2.2 | 2 | P0 | MotionProvider + préférences Auto/Complet/Réduit + script de démarrage | T2.1 | Bascule live sans rechargement, pas d'erreur d'hydratation | DONE | `M/core/MotionProvider.tsx`, `MotionPreferences.tsx`, `layout.jsx` | unit + E2E |
| T2.3 | 2 | P0 | MotionObserver v2 (variantes, ajout dynamique, répétition, seuils, bfcache, failsafe) | T2.1 | Aucun élément invisible durablement | DONE | `M/core/MotionObserver.jsx`, `styles/motion.css` | E2E « fast jump », reduced |
| T2.4 | 2 | P1 | PointerTilt configurable (intensité, inertie, perspective, rotation, largeur min.) | T2.1 | Pas de rendu React par mouvement | DONE | `M/interactions/PointerTilt.jsx` | E2E à ajouter |
| T2.5 | 2 | P1 | Compatibilité des anciens imports | T2.3 | `motion/MotionObserver`, `motion/PointerTilt` réexportés | DONE | `M/*.jsx` | build |
| T3.1 | 3 | P0 | Reveal : 10 variantes + options (durée, délai, intensité, easing, seuil, répétition) | T2.3 | Variantes visibles dans le Lab | DONE | `M/scroll/ScrollReveal.tsx`, `ui.jsx` | unit |
| T3.2 | 3 | P0 | SplitText / MaskedText / RollingText / RotatingText / TextScramble | T2.1 | Texte accessible lu une fois, FR (insécables, accents) | DONE | `M/text/*` | unit splitText, E2E a11y |
| T3.3 | 3 | P1 | ScrollScene / Parallax / ScrollProgress / StickyStory | T2.1 | Boucle rAF unique, pas de scroll-jacking | DONE | `M/scroll/*`, `M/core/motion.loop.ts` | E2E |
| T3.4 | 3 | P1 | MagneticButton, SpotlightCard, CustomCursor | T2.1 | Pointeur fin uniquement | DONE | `M/interactions/*` | E2E |
| T3.5 | 3 | P1 | InfiniteMarquee, AnimatedSVG, AnimatedCounter, SuccessCheck | T2.1 | Pause hors écran / focus | DONE | `M/visuals/*`, `M/feedback/*` | E2E |
| T4.1 | 4 | P0 | IntroSequence (monogramme dessiné + rideau), visites répétées, fallback | T3.2 | ≤ 2 s, 1re visite seulement, auto-terminée sans JS | DONE | `M/transitions/IntroSequence.tsx`, `Hero.jsx` | E2E intro |
| T4.2 | 4 | P0 | Hero cinématique (nom en masques, portrait, CTA magnétiques, rotation des domaines) | T4.1 | Timeline hiérarchisée, LCP < 2,5 s | DONE | `Hero.jsx`, dictionnaires | E2E + captures |
| T4.3 | 4 | P1 | HeroShowcase : profondeur, entrée en perspective, parallaxe scroll | T4.2 | Captures réelles ou schémas signalés | DONE | `HeroShowcase.jsx` | captures |
| T4.4 | 4/9 | P1 | Navigation : header masqué au scroll, indicateur animé, liens roulants, menu circulaire | T3.4 | Échap, clic extérieur, focus, scroll verrouillé | DONE | `Navbar.jsx` | E2E menu |
| T5.1 | 5 | P0 | FeaturedProject narratif (sticky, étapes, image reveal) | T3.3 | Contenu lisible sans scroll | DONE | `ProjectCards.jsx` | E2E |
| T5.2 | 5 | P1 | Cartes projets variées (spotlight, tilt léger, image reveal) | T3.4 | Compositions non identiques | DONE | `ProjectCards.jsx`, `page.jsx` | captures |
| T5.3 | 5 | P1 | Projets secondaires : liste animée + aperçu au survol (alternative tactile) | T3.4 | Rien d'essentiel au survol | DONE | `ProjectCards.jsx`, `work/page.jsx` | E2E |
| T5.4 | 5 | P1 | Étude de cas : progression, sommaire actif, masques, projet suivant | T3.3 | Confidentialité inchangée | DONE | `work/[slug]/page.jsx` | E2E |
| T5.5 | 5/9 | P2 | Élément partagé vignette → étude de cas (`view-transition-name` natif, vérifié : paire old/new) | T9.1 | Fallback instantané | DONE | `PageTransition.jsx`, `ProjectCards.jsx` | E2E |
| T6.1 | 6 | P1 | Expertises en Bento + illustrations SVG pédagogiques | T3.1 | 5 illustrations distinctes, statiques en reduced | DONE | `expertise/page.jsx`, `ExpertiseIllustration.jsx` | captures |
| T6.2 | 6 | P2 | Technologies : marquee + catégories (données admin) | T3.5 | Pause, pas de % inventé | DONE | `expertise/page.jsx` | E2E |
| T7.1 | 7 | P1 | Méthode : storytelling sticky (section claire), étapes cliquables | T3.3 | Lisible sans scroll ; mobile vertical | DONE | `MethodTimeline.jsx` | E2E |
| T7.2 | 7 | P1 | À propos éditorial : chapitres, dates typographiques, cartes empilées | T3.3 | Données réelles uniquement | DONE | `about/page.jsx` | captures |
| T8.1 | 8 | P1 | Infra : simulation interactive (requête + déploiement), rejeu, statique | T3.3 | « Simulation pédagogique » affiché, aucune requête réelle | DONE | `InfraFlow.jsx` | E2E |
| T9.1 | 9 | P0 | Transitions de pages (View Transitions, sans délai) | T2.2 | Back/forward, ancres, langue OK | DONE | `M/transitions/PageTransition.jsx` | E2E nav |
| T9.2 | 9 | P1 | Footer conclusif (grande typo, CTA magnétique, monogramme, retour en haut, préférences) | T3.* | Pas de répétition inutile | DONE | `Footer.jsx` | E2E |
| T9.3 | 9 | P1 | Contact : titre animé, champs, feedback réel (succès/erreur) | T3.5 | Confirmation = réponse serveur | DONE | `ContactForm.jsx` | E2E |
| T10.1 | 10 | P1 | Comparaison références + matrice de fidélité | T4–T9 | Écarts expliqués | DONE | `REFERENCE_ANIMATIONS.md` | — |
| T11.1 | 11 | P1 | Motion Lab (catalogue, recherche, paramètres, comparateur, copie) | T3.* | Inaccessible en prod sans activation + admin | DONE | `app/[locale]/motion-lab/*` | E2E |
| T12.1 | 12 | P1 | Guide d'intégration, exemples par profil, CHANGELOG, frontières de packages | T11.1 | Kit sans import d'app | DONE | `INTEGRATION_GUIDE.md`, `CHANGELOG.md` | test d'indépendance |
| T13.1 | 13 | P0 | Responsive 320→1920, clavier, lecteurs d'écran, reduced motion | T4–T9 | Rapport factuel | DONE | `ACCESSIBILITY_REPORT.md` | E2E |
| T14.1 | 14 | P1 | Mesures après + budget | T4–T9 | Comparaison avant/après | DONE | `PERFORMANCE_REPORT.md` | script |
| T15.1 | 15 | P0 | Recette, revue critique, rapport final | tout | Critères d'ANIMATIONS.md vérifiés | DONE | `IMPLEMENTATION_REPORT.md` | tout |

## Phase 2 (V2)

| ID | Lot | Prio | Description | Statut | Fichiers | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| V2-0 | 0 | P0 | Worktree, reprise des travaux de main, baseline vidéo V1, mesures V1 | DONE | `V2_AUDIT.md`, `captures/v1` | — |
| V2-2 | 2 | P0 | Profil showcase, capacités, niveaux graphiques, vélocité, adaptateurs | DONE | `M/core`, `M/engines` | `motion-v2.test.mjs` |
| V2-3 | 3 | P0 | ScrollSequence + seq(), StackedCards, HorizontalGallery | DONE | `M/scenes` | E2E V2 |
| V2-4 | 4 | P0 | Hero épinglé 5 phases, shader, intro en couches | DONE | `Hero.jsx`, `HeroShowcase.jsx` | E2E V2, scrub |
| V2-5 | 5 | P0 | Cartes empilées, projet recomposé, galerie, 3D Pin, holographique | DONE | `ProjectCards.jsx`, `work/page.jsx` | E2E V2 |
| V2-6 | 6 | P1 | Bandeaux de vélocité, texte rempli, nom monumental | DONE | `M/text`, `page.jsx`, `Footer.jsx` | E2E V2, axe |
| V2-9 | 9 | P1 | Parcours, chapitres, bento 3D, méthode, infra | DONE | `about`, `expertise`, `MethodTimeline.jsx`, `InfraFlow.jsx` | vidéos |
| V2-10 | 10 | P1 | Pilule, transition circulaire, tonalités, curseur contextuel | DONE | `Navbar.jsx`, `M/transitions`, `M/scroll/ToneShift.tsx` | E2E V2 |
| V2-11 | 11 | P1 | Motion Lab V2, registre, Timeline Inspector | DONE | `motion-lab/*`, `M/registry` | `motion-registry.test.mjs` |
| V2-14 | 14 | P0 | Régression de défilement (layout thrashing) | DONE | `M/core/motion.loop.ts`, … | `motion-perf.cjs` |
| V2-15 | 15 | P0 | Recette finale et rapports | DONE | `V2_*.md` | tout |
| V2-16 | 14 | P1 | Mesure sur GPU réel et navigateurs non Chromium | TODO | — | — |
