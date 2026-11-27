# V2 — Motion System (moteur, profils, qualité, signature)

Complète `MOTION_SYSTEM.md` (V1, toujours valable pour les tokens et les règles de base).

## 1. Changement de philosophie

V1 : sobriété, CSS seul, révélations ponctuelles. V2 : la page entière est une expérience — scènes épinglées, transformations continues réversibles, profondeur, typographie cinétique, fonds vivants — **sans** détourner le défilement : la page défile toujours nativement ; les scènes suivent le scroll, elles ne le pilotent pas.

## 2. Moteurs et responsabilités

| Moteur | Responsabilité | Chargement |
| --- | --- | --- |
| CSS (transitions, keyframes, `animation-timeline`) | Micro-interactions, entrées au chargement, effets scroll-driven simples (bento 3D) | Toujours |
| IntersectionObserver (`MotionObserver`) | Révélations, pause des boucles hors écran | Toujours |
| Boucle rAF du kit (`motion.loop.ts`) | `--progress` des `ScrollScene`, suivi pointeur (tilt, magnétique, holographique, curseur) | Toujours |
| `motion.velocity.ts` | Vitesse / direction du scroll (`--pm-velocity`), retour progressif au repos | À la demande (ref-count) |
| GSAP + ScrollTrigger (`engines/gsap-adapter.ts`) | Chorégraphies scrubbées : Hero, cartes empilées, galerie horizontale | `import()` dynamique, chunk séparé |
| Lenis (`engines/smooth-scroll.tsx`) | Inertie de la molette sur pointeur fin | `import()` dynamique, profil `showcase` uniquement |
| WebGL (`engines/webgl-adapter.ts`) | Fonds shader, distorsion d'images | Après l'idle, niveau `high`/`balanced` |
| View Transitions | Transitions de pages (variante `circle`), éléments partagés | Natif |

Règle : un moteur par propriété et par élément. Exemples : l'entrée CSS des lettres anime `translate`, la scène GSAP anime `transform` et ne démarre qu'après la fin des animations CSS du sous-arbre (`ScrollSequence` attend `getAnimations()`), sinon GSAP figerait l'entrée en cours.

## 3. Profil `showcase` (7e profil)

Facteurs : durée × 1,1, distance × 1,4. Ce qui le distingue réellement, ce sont ses **capacités** (`MotionCapabilities`) :

| Capacité | showcase | cinematic | immersive | playful | professional / minimal / reduced |
| --- | --- | --- | --- | --- | --- |
| pin (scènes épinglées) | ✓ | — | — | — | — |
| scrub (timelines scrubbées) | ✓ | ✓ | ✓ | — | — |
| velocity | ✓ | ✓ | ✓ | ✓ | — |
| webgl | ✓ | — | — | — | — |
| smoothScroll | ✓ | — | — | — | — |
| depth (3D expressive) | ✓ | — | ✓ | — | — |

## 4. Niveaux de qualité graphique (`core/motion.quality.ts`)

| Niveau | Quand | Effets |
| --- | --- | --- |
| high | Mouvement autorisé, ≥ 6 cœurs, ≥ 4 Go, WebGL, ≥ 768 px | WebGL (DPR ≤ 2), scènes épinglées (≥ 1024 px), Lenis (pointeur fin) |
| balanced | Téléphone ou machine moyenne capable | Mêmes scènes ; DPR ≤ 1,25 ; particules × 0,5 ; épinglage seulement ≥ 1024 px |
| lightweight | `saveData`, ≤ 2 cœurs, ≤ 1 Go | CSS / SVG uniquement, pas de WebGL, pas d'épinglage, pas de Lenis |
| reduced | `prefers-reduced-motion` ou profil reduced | Contenu immédiat, aucune animation non essentielle |

Un téléphone récent n'est **pas** déclassé par défaut. Signaux lus localement (cœurs, mémoire, `saveData`, largeur, WebGL, type de pointeur) : jamais stockés ni transmis. Le script de démarrage pose une estimation (`data-motion-quality`, `data-pin`) avant la première peinture, puis `MotionProvider` l'affine (WebGL) et la met à jour au redimensionnement.

## 5. Signature V2 (s'ajoute à S1–S7)

| # | Effet | Où | Jamais |
| --- | --- | --- | --- |
| S8 | **Décomposition** (le nom se sépare, les lettres se dispersent) | Hero épinglé | Textes à lire |
| S9 | **Perspective scrubbée** (plan incliné qui se redresse, couches en profondeur) | Hero, bento, cartes empilées | Formulaires |
| S10 | **Vélocité** (bandeaux qui accélèrent, s'inversent, s'inclinent) | Bandeaux typographiques, technologies | Paragraphes |
| S11 | **Recomposition** (une figure change d'état à chaque étape) | Projet à la une, méthode | Plus d'une par écran |
| S12 | **Remplissage au scroll** (contour → plein, mots qui s'allument) | Intro des capacités, chiffres romains, nom du pied de page | Paragraphes longs |
| S13 | **Lumière de bord** (beam qui fait le tour) | Visuel du projet à la une, bento au survol | En boucle hors écran |

Règles ajoutées : une scène épinglée par page au maximum (Hero sur l'accueil, galerie sur `/work`) ; toute scène épinglée laisse ses liens atteignables (`focusReset`) ; toute transformation continue est réversible (scroll inverse).

## 6. Fallbacks

| Situation | Comportement |
| --- | --- |
| Pas de JS | Aucun attribut `data-motion-active` : tout est visible, mise en page statique |
| GSAP ne charge pas | `data-pin` retiré : mise en page statique |
| WebGL indisponible / contexte perdu | Calque CSS du shader conservé sous le canvas |
| `animation-timeline` non supporté | Bento statique (règle sous `@supports`) |
| View Transitions absentes | Navigation instantanée |
| Reduced motion (y compris en cours de session) | `MotionProvider` retire `data-motion-active` et `data-pin` à chaud ; les scènes GSAP sont annulées (`ctx.revert()`) |
