# V2 — Registre des animations (Paterne Motion Kit)

Généré par `node scripts/registry-doc.mjs` à partir de `shared/motion/registry/motion.registry.ts` (source unique : ne pas éditer ce fichier à la main).
Chaque entrée est démontrée dans le Motion Lab (`/motion-lab#<id>`, développement ou administrateur avec `MOTION_LAB=1`).

Total : **47 entrées** (20 nouvelles en V2).

| Id | Nom | Rendu | Dépendances optionnelles | Mobile | Mouvement réduit | Profils | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Text** | | | | | | | |
| `split-text` | SplitText | server | — | Identique, taille fluide. | Texte affiché immédiatement. | showcase, cinematic, immersive, playful, professional, minimal | R2-02, R1-02 |
| `masked-text` | MaskedText | server | — | Identique. | Texte affiché immédiatement. | showcase, cinematic, immersive, playful, professional, minimal | R2-10 |
| `rolling-text` | RollingText | server | — | Sans effet (pas de survol). | Aucun mouvement. | showcase, cinematic, immersive, playful, professional, minimal | R2-16 |
| `rotating-text` | RotatingText | client | — | Identique. | Premier élément figé. | showcase, cinematic, immersive, playful | initiative |
| `text-scramble` | TextScramble | client | — | Identique. | Texte final immédiat. | showcase, cinematic, immersive, playful | initiative |
| `animated-counter` | AnimatedCounter | client | — | Identique. | Valeur finale affichée. | showcase, cinematic, immersive, playful, professional, minimal | R2-08 |
| `velocity-marquee` | VelocityMarquee (V2) | client | — | Identique (scroll tactile natif). | Rangée statique. | showcase, cinematic, immersive, playful | R1-07 |
| `scroll-text-fill` | ScrollTextFill (V2) | server | — | Identique. | Texte entièrement rempli. | showcase, cinematic, immersive, playful | initiative |
| `text-wave` | TextWave (V2) | server | — | Boucle identique ; mode survol sans effet. | Texte statique. | showcase, cinematic, playful | initiative |
| `character-displacement` | CharacterDisplacement (V2) | client | — | Désactivé (texte statique). | Texte statique. | showcase, cinematic, playful | initiative |
| **Scroll** | | | | | | | |
| `scroll-reveal` | ScrollReveal | server | — | Distances réduites par profil. | Contenu visible immédiatement. | showcase, cinematic, immersive, playful, professional, minimal | R2-09, R2-11 |
| `scroll-scene` | ScrollScene | client | — | Identique. | Valeur de repos. | showcase, cinematic, immersive, playful | R2-06 |
| `parallax` | Parallax | server | — | Identique, multiplié par le profil. | Aucun déplacement. | showcase, cinematic, immersive | R2-06 |
| `sticky-story` | StickyStory | client | — | Identique (activation seulement). | Panneaux sans transition. | showcase, cinematic, immersive, playful, professional, minimal | R2-08, R2-12 |
| `tone-shift` | ToneShift (V2) | client | — | Identique. | Changement de ton instantané (transition CSS retirée). | showcase, cinematic, immersive | R2-07 |
| `velocity-skew` | Velocity skew / stretch (V2) | css | — | Identique. | Aucune déformation. | showcase, cinematic, immersive, playful | initiative |
| `smooth-scroll` | SmoothScroll (Lenis) (V2) | client | gsap | Désactivé (scroll tactile natif). | Désactivé. | showcase | R1-06 |
| **Scenes** | | | | | | | |
| `scroll-sequence` | ScrollSequence (V2) | client | — | Section statique (pas d'épinglage sous 1024 px). | Section statique. | showcase | R2-06, R2-08 |
| `stacked-cards` | StackedCards (V2) | client | — | Empilement sticky conservé (cartes compactes). | Liste simple. | showcase, cinematic, immersive | R2-13 |
| `horizontal-gallery` | HorizontalGallery (V2) | client | — | Défileur natif avec scroll-snap. | Défileur natif. | showcase | initiative |
| **Images** | | | | | | | |
| `hover-image-preview` | HoverImagePreview | client | — | Désactivé. | Désactivé. | showcase, cinematic, immersive, playful | initiative |
| `image-trail` | ImageTrail (V2) | client | — | Désactivé (tactile). | Désactivé. | showcase, cinematic, playful | initiative |
| `image-slice-reveal` | ImageSliceReveal (V2) | server | — | Identique. | Image complète immédiate. | showcase, cinematic, immersive, playful | R2-11 |
| **Interactions** | | | | | | | |
| `magnetic-button` | MagneticButton | client | — | Désactivé. | Désactivé. | showcase, cinematic, immersive, playful | R2-15 |
| `spotlight-card` | SpotlightCard | client | — | Sans effet (pas de survol). | Conservé (éclairage, aucun mouvement). | showcase, cinematic, immersive, playful, professional, minimal | R1-03 |
| `custom-cursor` | CustomCursor | client | — | Non monté (pointeur grossier). | Non monté. | showcase, cinematic, playful | R2-14 |
| `border-beam` | BorderBeam (V2) | server | — | Identique (variantes continues). | Bordure statique. | showcase, cinematic, immersive, playful | R1-04, R1-09 |
| `press-feedback` | Press feedback | css | — | Identique (tactile). | Aucun mouvement. | showcase, cinematic, immersive, playful, professional, minimal | R2-20 |
| **Transitions** | | | | | | | |
| `intro-sequence` | IntroSequence | server | — | Identique. | Jamais affichée. | showcase, cinematic | R2-01, R2-04 |
| `page-transition` | PageTransition + SharedElement | client | — | Identique (navigateurs compatibles). | Changement instantané. | showcase, cinematic, immersive, playful, professional, minimal | R2-17 |
| **Backgrounds** | | | | | | | |
| `aurora-background` | AuroraBackground (V2) | server | — | Identique (flou coûteux : réduire blur). | Dégradé statique. | showcase, cinematic, immersive, playful | R1-03, R1-14 |
| **3D** | | | | | | | |
| `pointer-tilt` | PointerTilt | client | — | Désactivé. | Désactivé. | showcase, cinematic, immersive, playful | R1-08 |
| `holographic-card` | HolographicCard (V2) | client | — | Pression courte (scale) au lieu de l'inclinaison. | Carte plate, sans reflet. | showcase, cinematic, immersive | R1-08, R1-09 |
| `pin-3d` | Pin3D (V2) | server | — | Étiquette toujours visible, carte plate. | Carte plate, étiquette visible. | showcase, cinematic, immersive | R1-08 |
| **WebGL** | | | | | | | |
| `shader-background` | ShaderBackground (V2) | client | — | Résolution et DPR réduits (palier balanced). | Couche CSS de repli. | showcase | R1-03, R1-14 |
| `liquid-image` | LiquidImage (V2) | client | — | Fusion conservée, pas d'ondulation (pas de survol). | <img> statique, fondu CSS instantané. | showcase | initiative |
| **Canvas** | | | | | | | |
| `particle-field` | ParticleField (V2) | client | — | Budget réduit (palier balanced : × 0,5). | Image fixe (un quart des particules). | showcase, cinematic, immersive | R1-14 |
| **SVG** | | | | | | | |
| `animated-svg` | AnimatedSVG | server | — | Identique. | Forme pleine immédiate. | showcase, cinematic, immersive, playful, professional, minimal | R2-04 |
| **Feedback** | | | | | | | |
| `success-check` | SuccessCheck | server | — | Identique. | Coche pleine immédiate. | showcase, cinematic, immersive, playful, professional, minimal | initiative |
| `presence` | Presence (pop / shake) | css | — | Identique. | Affiché sans mouvement. | showcase, cinematic, immersive, playful, professional, minimal | initiative |
| **Layout** | | | | | | | |
| `infinite-marquee` | InfiniteMarquee | server | — | Identique. | Liste statique qui passe à la ligne. | showcase, cinematic, immersive, playful | R1-07 |
| `reveal-children` | Reveal children (grille en cascade) | css | — | Identique. | Enfants visibles immédiatement. | showcase, cinematic, immersive, playful, professional, minimal | R2-09 |
| **Navigation** | | | | | | | |
| `scroll-progress` | ScrollProgress | client | — | Identique. | Masquée. | showcase, cinematic, immersive, playful, professional, minimal | R2-12, R2-19 |
| `scroll-spy` | ScrollSpy | client | — | Identique. | Identique (aucun mouvement). | showcase, cinematic, immersive, playful, professional, minimal | initiative |
| `circle-menu` | Menu en cercle | css | — | Conçu pour le mobile. | Ouverture instantanée. | showcase, cinematic, immersive, playful, professional, minimal | R2-18 |
| `burger-morph` | Hamburger morph | css | — | Identique. | Bascule instantanée (règle globale reduced). | showcase, cinematic, immersive, playful, professional, minimal | R2-18 |
| **Creative Coding** | | | | | | | |
| `flow-field` | FlowField (V2) | client | — | Budget réduit par palier. | Image fixe. | showcase, cinematic | initiative |

## Fichiers et licences par entrée

### `split-text` — SplitText

Révélation par mots ou par lettres (montée sous masque, flou ou fondu), rendue côté serveur.

- Fichiers : `text/SplitText.tsx`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `text`, `lines`, `as` = span, `by` = words, `mask` = true, `effect` = rise, `trigger` = view, `duration` = , `stagger` = , `delay` = , `easing` = 
- Contraintes : Titres et accroches courtes uniquement. ; Texte complet lu une fois (copie sr-only).

### `masked-text` — MaskedText

Préréglage de SplitText : mots qui montent d'un masque à l'entrée dans le viewport (titres de sections).

- Fichiers : `text/MaskedText.tsx`, `text/SplitText.tsx`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `...SplitTextProps`
- Contraintes : Pas sur les boutons ni les libellés d'interface.

### `rolling-text` — RollingText

Le libellé roule vers une copie de lui-même au survol ou au focus du lien parent.

- Fichiers : `text/RollingText.tsx` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `children`, `className` = 
- Contraintes : À placer dans <a>, <button> ou .pm-roll-host. ; Une seule ligne.

### `rotating-text` — RotatingText

Alternance d'expressions courtes avec un masque vertical ; pause hors écran, onglet masqué, survol.

- Fichiers : `text/RotatingText.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts`, `hooks/usePageVisibility.ts`, `hooks/useInViewport.ts` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `items`, `interval` = 2600, `srLabel`, `className` = 
- Contraintes : Jamais pour une information essentielle (liste complète lue une fois).

### `text-scramble` — TextScramble

Décodage du texte à travers des glyphes techniques à chaque changement.

- Fichiers : `text/TextScramble.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `text`, `duration` = 700, `className` = 
- Contraintes : Lignes d'état courtes, jamais de titres à lire.

### `animated-counter` — AnimatedCounter

Compte jusqu'à une valeur réelle à l'entrée dans le viewport (easeOutQuart).

- Fichiers : `visuals/AnimatedCounter.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts`, `hooks/useInViewport.ts` ; styles : `styles/motion.css`, `styles/text.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `value`, `duration` = 1100, `locale` = fr-FR, `className` = 
- Contraintes : Uniquement des chiffres vérifiables (aucune statistique inventée).

### `velocity-marquee` — VelocityMarquee

Bandeau accéléré et incliné par la vitesse du scroll, sens inversé en remontant.

- Fichiers : `text/VelocityMarquee.tsx`, `core/motion.velocity.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/motion.css`, `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `speed` = 60, `boost` = 900, `direction` = 1, `followDirection` = true, `skew` = 6, `gap` = 3rem, `pauseOnHover` = true, `decorative` = false
- Contraintes : Contenu dupliqué pour la boucle (copies aria-hidden).

### `scroll-text-fill` — ScrollTextFill

Le texte se remplit mot à mot pendant qu'il traverse le viewport (mots, contour ou surlignage).

- Fichiers : `text/ScrollTextFill.tsx`, `scroll/ScrollScene.tsx`, `core/motion.loop.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `text`, `variant` = words, `start` = 0.15, `end` = 0.6, `as` = p
- Contraintes : Une ou deux phrases, jamais de paragraphe.

### `text-wave` — TextWave

Lettres qui ondulent en vague sinusoïdale, en boucle ou au survol.

- Fichiers : `text/TextWave.tsx`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/text.css`, `styles/lab-v2.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `text`, `amplitude` = 0.25, `duration` = 1600, `stagger` = 60, `trigger` = loop, `as` = span
- Contraintes : Texte d'affichage court ; boucle mise en pause hors écran (data-ambient).

### `character-displacement` — CharacterDisplacement

Lettres repoussées par le pointeur avec retour élastique.

- Fichiers : `text/CharacterDisplacement.tsx`, `core/motion.loop.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.quality.ts` ; styles : `styles/motion.css`, `styles/text.css`, `styles/lab-v2.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `text`, `radius` = 120, `strength` = 28, `rotate` = 12, `follow` = 0.15, `as` = p
- Contraintes : Titres d'affichage uniquement ; pointeur fin requis.

### `scroll-reveal` — ScrollReveal

Dix variantes d'apparition au scroll (fondus, échelle, flou, masques, rideau d'image).

- Fichiers : `scroll/ScrollReveal.tsx`, `core/motion.presets.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `variant` = fade-up, `preset`, `intensity` = normal, `duration` = , `delay` = , `index` = , `easing` = , `repeat` = false
- Contraintes : Pas de translate au survol sur le même élément (utiliser un wrapper).

### `scroll-scene` — ScrollScene

Écrit la progression de scroll (--progress 0…1) d'un élément pour des scènes 100 % CSS.

- Fichiers : `scroll/ScrollScene.tsx`, `core/motion.loop.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `mode` = through, `rest` = , `minWidth` = 0, `as` = div
- Contraintes : Le CSS consommateur décide de l'effet (aucun style imposé).

### `parallax` — Parallax

Le contenu dérive verticalement de `range` px en traversant le viewport.

- Fichiers : `scroll/Parallax.tsx`, `scroll/ScrollScene.tsx`, `core/motion.loop.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/scroll.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `range` = 80, `as`
- Contraintes : Couches décoratives uniquement ; nul en profils professional / minimal.

### `sticky-story` — StickyStory

Récit au scroll sans détournement : l'étape au centre du viewport devient active, panneaux synchronisés.

- Fichiers : `scroll/StickyStory.tsx` ; styles : `styles/motion.css`, `styles/scroll.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `as` = div, `children`
- Contraintes : Chaque étape reste lisible et focusable.

### `tone-shift` — ToneShift

La tonalité de la page suit la section au centre du viewport (<html data-tone>).

- Fichiers : `scroll/ToneShift.tsx`
- Dépendances : obligatoires react, next ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `fallback` = ink
- Contraintes : Adaptateur Next.js (usePathname). ; Les couleurs des tons sont définies par l'application (html[data-tone]).

### `velocity-skew` — Velocity skew / stretch

Éléments inclinés ou étirés par la vitesse du scroll (data-velocity), retour au repos progressif.

- Fichiers : `core/motion.velocity.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `data-velocity`, `trackVelocity()`
- Contraintes : Effet discret (±3°) ; jamais sur du texte long.

### `smooth-scroll` — SmoothScroll (Lenis)

Défilement inertiel à la molette (Lenis), synchronisé avec ScrollTrigger ; scroll natif conservé.

- Fichiers : `engines/smooth-scroll.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts`, `engines/gsap-adapter.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react, lenis ; optionnelles gsap
- Licences : Paterne Motion Kit (MIT), Lenis (MIT)
- Props : `lerp` = 0.11, `wheelMultiplier` = 1
- Contraintes : Une seule instance par page (moteur global). ; Profil avec capacité smoothScroll et pointeur fin.

### `scroll-progress` — ScrollProgress

Barre de progression de lecture (animation CSS scroll-driven ou boucle partagée).

- Fichiers : `scroll/ScrollProgress.tsx`, `core/motion.loop.ts`, `core/motion.utils.ts`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.tokens.ts` ; styles : `styles/motion.css`, `styles/scroll.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `className` = 
- Contraintes : Décorative (aria-hidden) ; une par page.

### `scroll-spy` — ScrollSpy

Marque le lien de sommaire de la section lue (aria-current="location").

- Fichiers : `scroll/ScrollSpy.tsx`
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `children`, `className` = 
- Contraintes : Liens en #id vers des sections existantes.

### `circle-menu` — Menu en cercle

Menu plein écran révélé par un cercle clip-path depuis le bouton, liens en cascade.

- Fichiers :  ; styles : `styles/motion.css`, `styles/transitions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `data-open`, `--menu-x / --menu-y` = calc(100% - 2.5rem) / 2rem, `data-menu-item + --i`
- Contraintes : L'application gère inert, Échap et le verrouillage du scroll.

### `burger-morph` — Hamburger morph

Trois traits qui se transforment en croix selon aria-expanded.

- Fichiers :  ; styles : `styles/motion.css`, `styles/transitions.css`
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `aria-expanded`
- Contraintes : Le bouton porte le nom accessible.

### `scroll-sequence` — ScrollSequence

Scène épinglée dont une timeline GSAP déclarative (seq()) suit le scroll dans les deux sens.

- Fichiers : `scenes/ScrollSequence.tsx`, `engines/gsap-adapter.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts`, `scenes/sequence.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/MotionProvider.tsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react, gsap ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT), GSAP + ScrollTrigger (Standard no-charge license)
- Props : `length` = 120, `scrub` = 0.6, `focusReset` = true, `onTimeline`, `as` = div
- Contraintes : Épinglage CSS (sticky) : aucun ancêtre en overflow hidden. ; Longueur courte (80–180 vh).

### `stacked-cards` — StackedCards

Cartes empilées en sticky ; la carte recouverte recule (échelle, inclinaison, assombrissement).

- Fichiers : `scenes/StackedCards.tsx`, `engines/gsap-adapter.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/MotionProvider.tsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react, gsap ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT), GSAP + ScrollTrigger (Standard no-charge license)
- Props : `depth` = 0.06, `tilt` = 6, `as` = ol
- Contraintes : Cartes plus petites que le viewport ; détails dans la page liée.

### `horizontal-gallery` — HorizontalGallery

Galerie horizontale pilotée par le scroll vertical (épinglée), défilement natif ailleurs.

- Fichiers : `scenes/HorizontalGallery.tsx`, `engines/gsap-adapter.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/MotionProvider.tsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react, gsap ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT), GSAP + ScrollTrigger (Standard no-charge license)
- Props : `label`, `header / footer`, `trackClassName` = 
- Contraintes : Desktop large uniquement pour l'épinglage. ; Aucun ancêtre en overflow hidden.

### `hover-image-preview` — HoverImagePreview

Aperçu d'image flottant qui suit le pointeur au survol des lignes d'une liste.

- Fichiers : `interactions/HoverImagePreview.tsx`, `core/motion.loop.ts` ; styles : `styles/interactions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `width` = 320, `follow` = 0.16, `children`
- Contraintes : Décoratif : toute l'information reste dans la ligne.

### `image-trail` — ImageTrail

Miniatures qui apparaissent sous le pointeur dans une zone puis s'estompent.

- Fichiers : `images/ImageTrail.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/lab-v2.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `images`, `max` = 8, `lifetime` = 900, `distance` = 80, `size` = 160, `rotate` = 8
- Contraintes : Images décoratives (alt vide) ; zone avec contenu propre.

### `image-slice-reveal` — ImageSliceReveal

Image découpée en bandes qui glissent en place l'une après l'autre (CSS seul).

- Fichiers : `images/ImageSliceReveal.tsx` ; styles : `styles/motion.css`, `styles/lab-v2.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `src`, `alt`, `slices` = 5, `direction` = up, `duration` = 900, `stagger` = 80, `trigger` = view
- Contraintes : Donner une taille ou un ratio au conteneur. ; N copies décoratives de la même image (cache navigateur).

### `shader-background` — ShaderBackground

Fond WebGL vivant (blueprint, aurora, ripple-grid) réagissant au pointeur, au scroll et à la scène.

- Fichiers : `backgrounds/ShaderBackground.tsx`, `engines/webgl-adapter.ts`, `core/motion.velocity.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts`, `backgrounds/shaders.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `preset` = blueprint, `colors` = #09131e, #133a7c, #7cb2ff, `intensity` = 1, `resolution` = 0.6, `fallbackClassName` = 
- Contraintes : Décoratif ; démarre après l'inactivité (jamais avant le LCP). ; Profil avec capacité webgl.

### `liquid-image` — LiquidImage

Image liquide : ondulation et décalage RGB au survol, fusion bruitée vers une seconde image.

- Fichiers : `images/LiquidImage.tsx`, `engines/webgl-adapter.ts`, `backgrounds/shaders.ts`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/lab-v2.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `src`, `alt`, `nextSrc`, `showNext`, `intensity` = 1, `duration` = 900
- Contraintes : Images de même origine (ou CORS). ; Même ratio pour les deux images.

### `magnetic-button` — MagneticButton

Le bouton est attiré par le pointeur à proximité, retour élastique.

- Fichiers : `interactions/MagneticButton.tsx`, `core/motion.tokens.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.config.ts` ; styles : `styles/interactions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `strength` = 0.3, `radius` = 160, `as` = span
- Contraintes : CTA principaux uniquement, jamais d'éléments rapprochés.

### `spotlight-card` — SpotlightCard

Lumière et bordure lumineuse qui suivent le pointeur dans une carte.

- Fichiers : `interactions/SpotlightCard.tsx` ; styles : `styles/interactions.css`
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `size` = , `color` = , `borderColor` = , `as` = div
- Contraintes : Pas sur les listes denses ni les formulaires.

### `custom-cursor` — CustomCursor

Point + anneau suiveur ; états contextuels (view, drag, next, prev, close, external) via data-cursor.

- Fichiers : `interactions/CustomCursor.tsx`, `core/motion.tokens.ts`, `core/motion.types.ts`, `core/motion.loop.ts` ; styles : `styles/interactions.css`, `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `follow` = 0.18, `labels` = external ↗, next →, prev ←, close ×, drag ↔, `data-cursor / data-cursor-label`
- Contraintes : Une instance par application ; curseur système conservé.

### `border-beam` — BorderBeam

Bordure lumineuse : faisceau qui parcourt le bord, dégradé conique rotatif ou balayage au survol.

- Fichiers : `interactions/BorderBeam.tsx` ; styles : `styles/motion.css`, `styles/scenes.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `variant` = beam, `duration` = 6000, `color` = var(--color-accent-light, #7cb2ff), `active` = always
- Contraintes : Navigateurs avec @property pour l'angle animé.

### `press-feedback` — Press feedback

Léger enfoncement au clic / toucher (.pm-press).

- Fichiers :  ; styles : `styles/motion.css`, `styles/interactions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `className`
- Contraintes : Ne remplace pas l'état focus visible.

### `pointer-tilt` — PointerTilt

Scène en perspective pilotée par le pointeur, couches de profondeur et inertie.

- Fichiers : `interactions/PointerTilt.jsx`, `core/motion.loop.ts` ; styles : `styles/interactions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `intensity` = 1, `maxRotateX` = 3, `maxRotateY` = 4, `perspective` = 1600, `inertia` = 0.12, `minWidth` = 1024, `resetOnLeave` = true
- Contraintes : Compositions visuelles, pas de texte à lire.

### `holographic-card` — HolographicCard

Carte holographique : inclinaison 3D expressive, reflet qui suit le pointeur, film irisé.

- Fichiers : `interactions/HolographicCard.tsx`, `core/motion.loop.ts` ; styles : `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `maxTilt` = 14, `glare` = 0.35, `foil` = true, `follow` = 0.12
- Contraintes : Grands angles réservés aux visuels.

### `pin-3d` — Pin3D

Carte qui bascule dans un plan au survol / focus, étiquette flottante sur un faisceau, anneaux.

- Fichiers : `interactions/Pin3D.tsx` ; styles : `styles/motion.css`, `styles/scenes.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `label`, `tilt` = 40, `as` = div
- Contraintes : CSS seul : survol et :focus-within.

### `intro-sequence` — IntroSequence

Intro de première visite : la marque se trace puis le rideau se lève (~2 s, sans faux pourcentage), variante en couches.

- Fichiers : `transitions/IntroSequence.tsx` ; styles : `styles/motion.css`, `styles/transitions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript, core/MotionObserver.jsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `mark`, `label`, `variant` = classic, `layers` = 2
- Contraintes : Une fois par onglet (<html data-intro="full">), jamais bloquante.

### `page-transition` — PageTransition + SharedElement

Transitions de page View Transitions (masque ou cercle depuis le clic) et élément partagé qui se transforme.

- Fichiers : `transitions/PageTransition.jsx` ; styles : `styles/transitions.css`
- Dépendances : obligatoires react, next ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `children`, `variant` = fade, `name`
- Contraintes : Amélioration progressive (View Transitions API). ; React canary (ViewTransition) fourni par Next.js 16.

### `success-check` — SuccessCheck

Cercle et coche tracés au trait pour un succès réel.

- Fichiers : `feedback/SuccessCheck.tsx` ; styles : `styles/motion.css`, `styles/transitions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `size` = 28, `className` = 
- Contraintes : Après une réponse serveur réelle uniquement.

### `presence` — Presence (pop / shake)

Entrée d'un bloc affiché conditionnellement : montée, « pop » ou secousse d'erreur.

- Fichiers :  ; styles : `styles/motion.css`, `styles/transitions.css`
- À monter aussi : core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `data-presence`
- Contraintes : Ne retarde jamais l'affichage du message.

### `aurora-background` — AuroraBackground

Trois halos colorés flous qui dérivent lentement (CSS seul, alternative légère au shader).

- Fichiers : `backgrounds/AuroraBackground.tsx` ; styles : `styles/motion.css`, `styles/lab-v2.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `colors` = #133a7c, #7cb2ff, #2dd4bf, `speed` = 18, `blur` = 60, `opacity` = 0.6
- Contraintes : Décoratif ; parent positionné.

### `particle-field` — ParticleField

Particules reliées par des lignes, repoussées par le pointeur (Canvas 2D, budget par palier).

- Fichiers : `backgrounds/ParticleField.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/lab-v2.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `count` = 70, `linkDistance` = 120, `speed` = 0.35, `repulsion` = 100, `color` = #7cb2ff, `dotSize` = 1.6
- Contraintes : Décoratif ; O(n²) liaisons : rester sous ~150 particules.

### `flow-field` — FlowField

Agents qui suivent un champ d'angles évolutif et laissent des traînées (encre générative).

- Fichiers : `creative/FlowField.tsx`, `hooks/useMotion.ts`, `core/MotionProvider.tsx`, `core/motion.config.ts`, `core/motion.types.ts`, `core/motion.utils.ts`, `core/motion.tokens.ts`, `core/motion.quality.ts` ; styles : `styles/lab-v2.css`
- À monter aussi : core/MotionProvider.tsx
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `agents` = 260, `speed` = 1.2, `scale` = 0.004, `fade` = 0.05, `color` = #7cb2ff, `background` = #09131e, `lineWidth` = 1
- Contraintes : Décoratif ; fond opaque requis (effacement des traînées).

### `animated-svg` — AnimatedSVG

Formes SVG tracées au trait puis remplies à l'entrée dans le viewport.

- Fichiers : `visuals/AnimatedSVG.tsx` ; styles : `styles/motion.css`, `styles/transitions.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `viewBox`, `pathLength` = 2400, `stroke` = 4, `title`
- Contraintes : Formes fermées simples (polygon, path).

### `infinite-marquee` — InfiniteMarquee

Bandeau infini en CSS, bords en fondu, pause au survol, au focus et hors écran.

- Fichiers : `visuals/InfiniteMarquee.tsx` ; styles : `styles/motion.css`, `styles/scroll.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires react ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `speed` = 40, `reverse` = false, `pauseOnHover` = true, `gap` = 2rem, `fade` = 12, `label`, `decorative` = false
- Contraintes : Information unique dupliquée ailleurs ou decorative.

### `reveal-children` — Reveal children (grille en cascade)

Les enfants directs d'une grille apparaissent en cascade une fois le parent révélé.

- Fichiers :  ; styles : `styles/motion.css`
- À monter aussi : core/MotionObserver.jsx, core/motion.utils.ts#motionBootScript
- Dépendances : obligatoires aucune (React) ; optionnelles aucune
- Licences : Paterne Motion Kit (MIT)
- Props : `data-reveal-children`, `--i`
- Contraintes : Décalage plafonné (8 rangs) pour les longues listes.
