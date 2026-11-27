# Décisions techniques

Format : contexte → décision → justification → conséquences.

## D-01 — Aucune bibliothèque d'animation à l'exécution (ni GSAP, ni Motion, ni Lenis)
- **Contexte** : le cahier des charges cite Motion, GSAP/ScrollTrigger et Lenis, mais demande de ne pas ajouter de bibliothèque si les outils existants suffisent.
- **Observation** : R2 (la référence la plus immersive) n'utilise **aucune** bibliothèque : ~7,7 Ko de JS natif (rAF, IntersectionObserver) + CSS. R1 utilise Motion/Aceternity mais **ne respecte pas** reduced motion. Aucune des deux n'utilise GSAP ni Lenis.
- **Décision** : CSS (transitions, keyframes, `clip-path`, scroll-driven animations) + IntersectionObserver + **une** boucle rAF partagée (`core/motion.loop.ts`) + View Transitions API.
- **Justification** : poids JS quasi nul, aucune dépendance pour le futur package, SSR natif (animations portées par des attributs), pas de conflit entre moteurs.
- **Conséquences** : les timelines sont exprimées en CSS (délais calculés depuis `--intro-offset`, `--i`, `--wi`). Si un besoin de timeline complexe synchronisée apparaît (séquence > 5 pistes interdépendantes), GSAP pourra être ajouté **dans un îlot importé dynamiquement**, derrière un adaptateur du kit.

## D-02 — Lenis non retenu
Le défilement fluide détourne la molette, complique clavier, ancres, restauration du scroll et lecteurs d'écran, et aucune des références ne l'utilise. `scroll-behavior: smooth` natif (désactivé en mouvement réduit) suffit pour les ancres.

## D-03 — IntersectionObserver conservé et étendu
Qualités du système existant préservées (SSR, mutualisation, dégradation). Ajouts : variantes, seuils, répétition, détection des éléments ajoutés (MutationObserver), bascule live, bfcache. L'état masqué s'applique dès le premier rendu sous `html[data-motion-active]` (posé par un script inline avant peinture) → plus de flash à l'hydratation ; **filet de sécurité CSS** : tout redevient visible après 2,5 s si le script ne démarre pas.

## D-04 — Reveals sur `translate` / `scale` / `clip-path`, survols sur `transform`
Propriétés individuelles distinctes : une apparition et un effet de survol ne contrôlent jamais la même propriété (exigence § 13 et § 20).

## D-05 — Transitions de pages via `ViewTransition` (React canary embarqué par Next 16)
Vérifié dans le navigateur : la navigation cliente déclenche `document.startViewTransition` sans flag expérimental ni erreur. Aucun délai artificiel avant navigation (contrairement au rideau R2 qui retarde l'URL de ~800 ms). Fallback : navigation instantanée (navigateurs sans API, mouvement réduit).

## D-06 — Préférence de mouvement : Auto / Complet / Réduit
Auto suit le système. « Complet » ne s'active que par un choix explicite de l'utilisateur (contrôle dans le pied de page). Stockage `localStorage` (`pm-motion`), sans compte.

## D-07 — Durées en millisecondes dans toute l'API
Une seule unité (celle des variables CSS) pour éviter l'incohérence ms/s entre composants. Documenté dans `motion.types.ts`.
Exception assumée : `InfiniteMarquee.speed` s'exprime en **secondes par boucle** (ordre de grandeur 20–80 s, unité explicitée dans la doc du composant et dans le Motion Lab).

## D-08 — Modules cœur en TypeScript importés avec l'extension `.ts`
`allowImportingTsExtensions` (avec `noEmit`) : Node 24 exécute les tests du cœur sans transpileur ni nouvelle dépendance (`node --test`).

## D-09 — Kit indépendant de l'application
Le kit ne lit ni Prisma, ni dictionnaires, ni routes. Les libellés (préférences), logos (intro, monogramme) et contenus arrivent par props/slots. Seuls deux fichiers connaissent Next.js (`core/MotionObserver.jsx`, `transitions/PageTransition.jsx`) : futurs `@paterne/motion-next`.

## D-10 — Barrel `index.ts` autorisé
Sans bibliothèque lourde, un barrel ne charge rien d'inutile (tree-shaking). Les adaptateurs Next n'y figurent pas.

# Phase 2 (V2 — Creative Showcase)

`ANIMATIONS_V2.md` prévaut sur les restrictions artistiques de la V1 ; D-01 et D-02 sont révisées ci-dessous, les exigences d'accessibilité et de préservation restent.

## D-11 — GSAP + ScrollTrigger adoptés (révise D-01), chargés à la demande
- **Contexte** : les scènes V2 (Hero en 5 phases, cartes empilées, galerie horizontale) dépassent le seuil fixé par D-01 (« > 5 pistes interdépendantes »).
- **Décision** : GSAP 3.15 + ScrollTrigger derrière `engines/gsap-adapter.ts`, importés dynamiquement (chunk séparé), contexte `gsap.context()` annulé au démontage, au changement de route ou de préférence.
- **Licence** : « Standard no-charge license » (gratuite, ScrollTrigger inclus depuis 3.13).
- **Conséquences** : une page sans scène GSAP ne télécharge pas GSAP ; le test d'indépendance exige l'import dynamique.

## D-12 — Épinglage CSS `sticky` + scrub GSAP, jamais de scroll-jacking
Le Hero et les cartes empilées s'épinglent par `position: sticky` dans un conteneur plus haut (mise en page posée **avant la première peinture** via `html[data-pin]`, donc sans décalage de mise en page) ; GSAP ne fait que suivre la progression. Seule la galerie horizontale utilise `pin: true` de ScrollTrigger (largeur mesurée). Le défilement reste natif, réversible, interruptible ; les CTA estompés ramènent au début de la scène quand ils reçoivent le focus.

## D-13 — Timelines déclaratives `seq()` dans les Server Components
Les étapes d'une scène sont décrites en JSON dans des attributs `data-seq` (helper `seq()` serveur) ; `ScrollSequence` construit la timeline côté client. Les pages restent des Server Components, le SEO et le HTML serveur sont inchangés, et les scènes sont lisibles dans le Timeline Inspector.

## D-14 — Lenis adopté sous conditions (révise D-02)
Profil `showcase`, mouvement autorisé, pointeur fin, niveau ≠ lightweight. Le tactile reste natif (`syncTouch: false`), ancres gérées, arrêt pendant le verrouillage du scroll (menu), synchronisation ScrollTrigger. Clavier, recherche dans la page et restauration du scroll restent natifs.

## D-15 — WebGL sans Three.js
Les effets retenus (fond shader, distorsion d'images) sont des fragment shaders plein écran : un moteur de ~200 lignes (`engines/webgl-adapter.ts`) suffit, contre ~150 Ko gzip pour Three.js / React Three Fiber. Three.js reste une option documentée pour de vraies scènes 3D futures. Gestion de la perte de contexte, DPR plafonné, rendu à 60 % de la résolution pour les fonds, démarrage après l'idle.

## D-16 — Niveaux de qualité graphique mesurés localement
`high / balanced / lightweight / reduced` à partir de signaux grossiers non stockés (cœurs, mémoire, `saveData`, largeur, WebGL, pointeur). Les téléphones capables gardent les scènes (balanced) ; aucun épinglage sous 1024 px.

## D-17 — Cartes empilées compactes (révise le refus V1 de R2-13)
Les cartes empilées ne contiennent que l'essentiel (visuel, titre, accroche, technologies, lien) et sont plafonnées à la hauteur de l'écran : aucun contenu n'est jamais masqué durablement ; le détail vit dans l'étude de cas.

## D-18 — Pas de chiffres ni de captures inventés
R2-08 / R2-12 (chiffres roulants, années) ne sont pas reproduits avec des valeurs : aucune statistique réelle n'est disponible. Les visuels de projets restent les schémas existants tant qu'aucune capture n'est saisie dans l'administration ; les effets d'images (ImageTrail, LiquidImage) sont démontrés dans le laboratoire avec les seules images du dépôt.

## D-19 — Captures des sites de référence non versionnées
Elles contiennent des contenus personnels de tiers : produites localement pour l'analyse (`docs/motion/captures/references/`, ignoré par Git), jamais publiées.
