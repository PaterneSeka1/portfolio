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
