# Changelog — Paterne Motion Kit

Toutes les évolutions notables du kit sont consignées ici.

Format : [Keep a Changelog 1.1.0](https://keepachangelog.com/fr/1.1.0/). Versionnement : [SemVer](https://semver.org/lang/fr/), règles détaillées dans [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md#versionnement).

## [2.0.0] — 2026-11-27 (phase 2 « Creative Showcase », non publié)

### Ajouté
- Profil `showcase` (7e profil) et capacités par profil (`pin`, `scrub`, `velocity`, `webgl`, `smoothScroll`, `depth`).
- Niveaux graphiques `high / balanced / lightweight / reduced` (`core/motion.quality.ts`), estimation avant la première peinture (`motionBootScript({ pin })`).
- Vélocité de scroll partagée (`core/motion.velocity.ts`).
- Moteurs optionnels chargés à la demande : GSAP + ScrollTrigger (`engines/gsap-adapter.ts`), Lenis (`engines/smooth-scroll.tsx`) ; moteur WebGL minimal (`engines/webgl-adapter.ts`).
- Scènes : `ScrollSequence` + timelines déclaratives `seq()`, `StackedCards`, `HorizontalGallery`.
- Texte : `VelocityMarquee`, `ScrollTextFill`, `CharacterDisplacement`, `TextWave`.
- Images : `ImageTrail`, `LiquidImage`, `ImageSliceReveal`. Fonds : `ShaderBackground` (4 shaders), `ParticleField`, `AuroraBackground`, `FlowField`.
- Interactions : `HolographicCard`, `Pin3D`, `BorderBeam`, curseur contextuel (`data-cursor`), `ToneShift`.
- Variantes `IntroSequence variant="layers"` et `PageTransition variant="circle"`.
- Registre `registry/motion.registry.ts` (47 entrées) et Motion Lab généré depuis le registre, Timeline Inspector.

### Modifié
- `onScrollFrame` : phases lecture → écriture (un abonné peut renvoyer une fonction d'écriture) ; compatible avec les abonnés V1.
- Le test d'indépendance vérifie aussi les `import()` dynamiques et limite `gsap` / `lenis` à leurs adaptateurs.

### Rompu (majeur)
- `MotionProfileName` inclut `showcase` et `MotionProfile` exige `capabilities` : les profils personnalisés doivent déclarer leurs capacités.
- `MotionContextValue` expose `quality`.

## [Non publié / à venir]

Manques relevés dans le code ; aucun n'est encore traité.

### À ajouter
- `MotionObserver` pour React sans routeur Next (aujourd'hui seul l'adaptateur Next existe).
- Prise en compte des champs de profil `intro`, `ambient` et `ease` côté JS : aujourd'hui `IntroSequence` et les boucles (`InfiniteMarquee`, `data-ambient`) ignorent le profil, contrairement au tableau de MOTION_SYSTEM.md § 6.
- Application de `--pm-pointer` à `MagneticButton`, `CustomCursor` et `SpotlightCard` (le type `MotionProfile.pointer` annonce le contraire).
- Composant pour le motif `effect="scrub"` de `SplitText` (en partie couvert par `ScrollTextFill` en 2.0.0), et pour `.pm-press`, `.pm-marquee[data-paused]`, aujourd'hui sans usage (`.pm-stack` remplacé par `StackedCards`).
- Pause de `RotatingText` au focus clavier (annoncée dans son commentaire, non implémentée).
- Tests de rendu des composants React et de `motion.loop.ts` ; vérification CSS ↔ TS des distances et décalages ; prise en compte des `import "…"` par le test d'indépendance (les `import()` le sont depuis 2.0.0).
- Types TypeScript pour `PointerTilt.jsx`, `PageTransition.jsx` et `MotionObserver.jsx`.
- Fichier de licence du kit.
- Mesures de performance : voir PERFORMANCE_REPORT.md (rédigé séparément).

### À corriger
- `InfiniteMarquee.speed` est en secondes, contrairement à la règle « tout en millisecondes » (D-07).
- Commentaires en décalage avec le code : `ScrollScene` (repos de `exit` : 0, pas 0,5), `AnimatedCounter` (prop `locale`, pas `format`), `CustomCursor` (toujours monté), `index.ts` et D-09 (`PageTransition` n'importe pas Next.js), noms `AnimatedMonogram` et `ScrollTextReveal` dans le CSS.
- `SplitText by="chars"` utilise le décalage des mots (60 ms) ; le token `staggers.chars` (32 ms) n'est lu nulle part. Les tokens `depths` et `springs.tilt|magnetic|parallax`, ainsi que `profileCssVars`, sont inutilisés.
- `MotionProvider` : au montage, avant la lecture du choix stocké et du réglage système, l'effet de synchronisation peut écrire brièvement `data-motion="auto"` et `data-motion-active`.
- `useMotionProfile()` sans fournisseur renvoie `allowed: true`, alors que `useReducedMotion()` suit le réglage système.
- `useMediaQuery` recrée son abonnement à chaque rendu.
- `MotionPreferences` : nom de groupe radio fixe, partagé entre deux instances d'une même page.
- `MotionObserver` détecte l'hydratation par une clé interne de React (`__reactFiber$`) : fragile lors d'une mise à jour de React.

### Côté portfolio (hors kit)
- Galerie d'étude de cas : `data-reveal="image"` et zoom au survol (`scale`) sur le même enfant direct, contraire à D-04.
- En-tête (`header-condense`) et `.menu-panel` (classe inutilisée) suivent `prefers-reduced-motion` au lieu de `data-motion-active` : le choix « Complet » n'y est pas respecté.
- Deux jeux de variables coexistent (`--motion-*`, `--ease-*` et `--pm-*`) avec des valeurs différentes pour « enter ».
- Le hero décale ses lettres de 34 ms ; MOTION_SYSTEM.md § 4 et le commentaire de `Hero.jsx` indiquent 32 ms.

## [0.1.0] — 2026-11-27 (non publié)

Première version, intégrée au portfolio sur la branche `feature/immersive-motion-design` (commits `2e7a621` à `3e7d75f`).

### Ajouté
- **Cœur** : tokens en millisecondes (durées, décalages, distances, courbes mesurées sur les références R2, facteurs de suivi, valeurs magnétiques) avec miroir CSS `--pm-*` ; six profils (`cinematic`, `immersive`, `playful`, `professional`, `minimal`, `reduced`) ; sept presets de révélation ; utilitaires purs (`clamp`, `lerp`, `mapRange`, `elementProgress`, `magneticOffset`, `toRoman`, `revealProps`, `splitText`…) ; boucle de défilement et rAF partagée (`onScrollFrame`, `createFollowLoop`).
- **Préférences** : `motionBootScript()` avant peinture (`data-motion`, `data-motion-active`, `data-intro`) ; `MotionProvider` synchronisé en direct avec le réglage système et les autres onglets ; `MotionPreferences` Auto / Complet / Réduit (`localStorage`).
- **MotionObserver** (adaptateur Next) : variantes, seuils, répétition, éléments ajoutés après coup, balayage après défilement rapide, bascule en direct, retour du bfcache, boucles suspendues hors écran ; filet de sécurité CSS de 2,5 s.
- **Hooks** : `useReducedMotion`, `useMotionProfile`, `useFinePointer`, `useMediaQuery`, `usePageVisibility`, `useInViewport`.
- **Texte** : `SplitText` (mots ou lettres, masque, `rise` / `blur` / `fade` / `scrub`, déclenchement au chargement ou au défilement, rendu serveur), `MaskedText`, `RollingText`, `RotatingText`, `TextScramble`.
- **Défilement** : `ScrollReveal`, `ScrollScene` (`through`, `pin`, `exit`), `Parallax`, `ScrollProgress` (animation native liée au défilement si disponible), `StickyStory`, `ScrollSpy`.
- **Interactions** : `PointerTilt` configurable, `MagneticButton`, `SpotlightCard`, `CustomCursor`, `HoverImagePreview`.
- **Transitions** : `IntroSequence` (monogramme tracé puis rideau, `--intro-offset`), `PageTransition` et `SharedElement` (View Transitions API).
- **Visuels et retours** : `InfiniteMarquee`, `AnimatedSVG`, `AnimatedCounter`, `SuccessCheck`.
- **Motifs CSS** : `data-reveal-children`, `data-ambient`, `data-presence` (`pop`, `shake`), menu plein écran en cercle, hamburger, cartes empilées, pression.
- **Styles** : CSS pur sans Tailwind, `styles/index.css`.
- **Motion Lab** (`app/[locale]/motion-lab/`) : catalogue de 14 entrées, paramètres, profils, comparateur, largeurs, pause, code copiable ; fermé en production sauf `MOTION_LAB=1` et session d'administration.
- **Tests** : `tests/motion/motion-core.test.mjs` (profils, préférence, tokens et miroir CSS, `revealProps`, presets, `splitText`, utilitaires, `elementProgress`, `magneticOffset`, script de démarrage), `tests/motion/motion-independence.test.mjs` (frontières du kit), accès au laboratoire dans `tests/layout.test.mjs`, scénarios E2E de visibilité et de mouvement réduit dans `tests/e2e/public.spec.ts`.
- **Documentation** : MOTION_SYSTEM.md, DECISIONS.md (D-01 à D-10), REFERENCE_ANIMATIONS.md, puis ce catalogue, la cartographie et le guide d'intégration.

### Modifié
- `MotionObserver` et `PointerTilt` déplacés dans `core/` et `interactions/` ; les anciens chemins `app/_components/motion/MotionObserver.jsx` et `PointerTilt.jsx` restent des réexportations.

### Déprécié
- Les deux réexportations ci-dessus (à retirer avant l'extraction en paquets).
