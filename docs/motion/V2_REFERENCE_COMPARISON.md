# V2 — Comparaison avec les références

R1 = elmachhoune.me, R2 = nenefofana.up.railway.app. Fiches détaillées : `REFERENCE_ANIMATIONS.md` (V1).
Réobservation V2 (2026-11-27, Chromium Playwright, 1440×900, défilement par pas de 700 px) : planches locales `captures/references/` (non versionnées, D-19).
Observations confirmées : R2 enchaîne un preloader en pourcentage, un portrait géant, des chapitres épinglés à forte bascule de tonalité (sombre / orange / crème) avec chiffres, puis des cartes de chapitre empilées à chiffres romains ; R1 ouvre sur une carte de hero à révélation pixel, puis bento, grille de projets, témoignages et marquee de logos.

Fidélité : Élevée (comportement reproduit) · Adaptée (même principe, valeurs ou contexte différents) · Réinterprétée (même intention, autre technique) · Non retenue.

| Animation | Réf. | V1 | V2 | Fidélité | Statut |
| --- | --- | --- | --- | --- | --- |
| Bordure conique rotative | R1-04 | Non retenue | `BorderBeam variant="conic"` (laboratoire) + `beam` sur le projet à la une | Adaptée | Intégrée |
| Carte projet 3D (rotateX 40°) | R1-08 | Plan 16–26° au scroll | `Pin3D` 32° (galerie `/work`), Hero en perspective 58° → 0° | Élevée | Intégrée |
| Lumière parcourant les bords | R1-09 | Bordure de spotlight | `BorderBeam variant="beam"` (projet à la une, bento au survol) | Élevée | Intégrée |
| Canvas reveal WebGL | R1-10 | SVG | `ShaderBackground` WebGL (fond du Hero) | Réinterprétée | Intégrée |
| Pile d'images | R1-12 | Non retenue | `ImageTrail` / `ImageStack` (laboratoire) | Adaptée | Laboratoire (aucune capture de projet en base) |
| Hero épinglé, lettres qui s'écartent | R2-06 | Dérive non épinglée | Hero épinglé 5 phases : lignes séparées, lettres dispersées, portrait qui s'envole | Élevée (dépasse : scène produit en perspective) | Intégrée |
| Section chiffres épinglée | R2-08 | Récit sticky | Projet à la une recomposé à chaque étape ; pas de chiffres (D-18) | Réinterprétée | Intégrée |
| Reveal 40 px / 1000 ms | R2-09 | 24 px / 720 ms | Profil showcase : 34 px / 790 ms | Adaptée | Intégrée |
| Années sticky + chiffres roulants | R2-12 | Chiffres romains sticky | Chiffres romains qui se remplissent au scroll ; périodes réelles si saisies | Adaptée | Intégrée |
| Cartes empilées sticky | R2-13 | Non retenue | `StackedCards` (accueil, cartes compactes, recul en perspective) | Élevée | Intégrée |
| Retour en haut avec anneau | R2-19 | Lien simple | `BackToTop` flottant, anneau de progression | Élevée | Intégrée |
| Bascule de tonalité par section | R2 | Une bascule (méthode) | `ToneShift` sur toutes les sections (deep / ink / surface / paper) | Adaptée (tonalités de la marque, pas d'orange) | Intégrée |
| Marquee | R1-07 | Vitesse fixe | `VelocityMarquee` (vitesse, direction, inclinaison) | Dépasse | Intégrée |
| Preloader 0→100 % | R2-01 | Monogramme | Intro en couches + monogramme qui traverse (pas de faux pourcentage) | Réinterprétée | Intégrée |
| Rideau de page | R2-17 | View Transitions masque | View Transition circulaire depuis le clic, sans délai | Adaptée | Intégrée |

## Détail par animation intégrée

| Animation | Implémentation | Mobile | Accessibilité | Performances | Dépendances | Fichier source | Lab |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hero épinglé | CSS sticky + timeline GSAP `seq()` | Non épinglé (dérive V1) | `focusReset`, statique en reduced | GSAP différé, transform/opacity | gsap | `scenes/ScrollSequence.tsx`, `Hero.jsx` | Timeline Inspector |
| Cartes empilées | sticky + scrub GSAP | Oui | Liste en reduced | 3 tweens scrubbés | gsap (optionnel : sticky seul sans JS) | `scenes/StackedCards.tsx` | Oui |
| Galerie horizontale | ScrollTrigger pin + containerAnimation | Scroll-snap natif | Piste focalisable, liens normaux | 1 tween + parallaxe | gsap | `scenes/HorizontalGallery.tsx` | Oui |
| Fond shader | Fragment shader, 60 % de résolution | DPR 1,25 | aria-hidden, calque CSS | Pause hors écran / onglet masqué | aucune | `backgrounds/ShaderBackground.tsx` | Oui |
| Bandeaux de vélocité | rAF + vélocité partagée | Oui | Décoratifs (aria-hidden) | Pause hors écran | aucune | `text/VelocityMarquee.tsx` | Oui |
| 3D Pin | CSS | Libellé visible, plat | `:focus-within` | CSS seul | aucune | `interactions/Pin3D.tsx` | Oui |
| Faisceau de bordure | `@property` + conic-gradient | Oui | Statique en reduced | Pause hors écran | aucune | `interactions/BorderBeam.tsx` | Oui |

Mesures : `V2_PERFORMANCE_REPORT.md`. Comportement vérifié : `V2_VISUAL_TEST_REPORT.md`.
