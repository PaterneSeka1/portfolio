# Paterne Motion Kit — catalogue des composants

Inventaire de l'API publique du kit (`app/_components/motion/`), établi à partir du code de la branche `feature/immersive-motion-design`. Chemins relatifs à `app/_components/motion/` sauf mention contraire.

- Direction artistique, signature S1–S7, tokens et profils : [MOTION_SYSTEM.md](MOTION_SYSTEM.md).
- Où chaque composant est utilisé, page par page : [ANIMATION_MAP.md](ANIMATION_MAP.md).
- Installation, profils, règles d'intégration, extraction : [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md).
- Historique : [CHANGELOG.md](CHANGELOG.md).

Conventions communes (D-07, D-09) :

- Toutes les durées, délais et décalages de l'API sont en **millisecondes**. Seule exception : `InfiniteMarquee.speed`, en secondes (voir la fiche).
- Aucun composant ne contient de texte : libellés, logos et contenus arrivent par props.
- Tout état masqué ou animé est conditionné par `html[data-motion-active]`, posé avant la première peinture par [`motionBootScript()`](#motionbootscript). Sans JavaScript, en mouvement réduit ou avec le choix « Réduit », rien n'est masqué.
- **Licence** : tout le kit est du code original du projet, sans code tiers copié. Aucun fichier de licence n'est encore associé au kit ; la licence de distribution est à décider avant l'extraction (voir [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md#préparation-de-lextraction)).
- **Tests** : « unitaire » renvoie à `tests/motion/motion-core.test.mjs`, « indépendance » à `tests/motion/motion-independence.test.mjs`, « E2E » à `tests/e2e/public.spec.ts`. Les tests unitaires portent sur les fonctions pures ; aucun composant React n'a de test de rendu.

## Récapitulatif

Légende du type :

- **Serveur** : fichier sans directive `"use client"` ni hook. Rendu depuis un Server Component, il n'envoie **aucun JS** au navigateur ; certains dépendent de l'îlot `MotionObserver` pour leur déclenchement.
- **Îlot client** : fichier `"use client"` ; son JS est envoyé au navigateur.
- **Adaptateur Next** : îlot client qui importe `next/*`.
- **Pur** : fonctions et constantes TypeScript sans React, utilisables côté serveur, client ou en Node.

| Nom | Fichier | Type | Déclencheur | Utilisé dans le portfolio | Test |
| --- | --- | --- | --- | --- | --- |
| [MotionProvider](#motionprovider) | `core/MotionProvider.tsx` | Îlot client | montage, `matchMedia`, `storage` | oui | à couvrir |
| [MotionPreferences](#motionpreferences) | `core/MotionPreferences.tsx` | Îlot client | clic | oui | à couvrir |
| [MotionObserver](#motionobserver) | `core/MotionObserver.jsx` | Adaptateur Next | IntersectionObserver, MutationObserver, scroll | oui | E2E (indirect) |
| [motionBootScript](#motionbootscript) | `core/motion.utils.ts` | Pur | avant peinture | oui | unitaire |
| [Tokens](#tokens) | `core/motion.tokens.ts` | Pur | — | oui (CSS) | unitaire |
| [Profils](#profils) | `core/motion.config.ts` | Pur | — | oui | unitaire |
| [Presets](#presets) | `core/motion.presets.ts` | Pur | — | non | unitaire |
| [Utilitaires](#utilitaires) | `core/motion.utils.ts` | Pur | — | partiel | unitaire |
| [Boucle partagée](#boucle-partagée) | `core/motion.loop.ts` | Pur (navigateur) | scroll, resize, rAF | oui | à couvrir |
| [Hooks](#hooks) | `hooks/*.ts` | Îlot client | — | partiel | à couvrir |
| [SplitText](#splittext) | `text/SplitText.tsx` | Serveur | chargement ou IntersectionObserver | oui | E2E (indirect) |
| [MaskedText](#maskedtext) | `text/MaskedText.tsx` | Serveur | IntersectionObserver | non | à couvrir |
| [RollingText](#rollingtext) | `text/RollingText.tsx` | Serveur | survol, focus | oui | à couvrir |
| [RotatingText](#rotatingtext) | `text/RotatingText.tsx` | Îlot client | minuterie | oui | à couvrir |
| [TextScramble](#textscramble) | `text/TextScramble.tsx` | Îlot client | changement de `text` | laboratoire | à couvrir |
| [ScrollReveal](#scrollreveal) | `scroll/ScrollReveal.tsx` | Serveur | IntersectionObserver | laboratoire | E2E (indirect) |
| [ScrollScene](#scrollscene) | `scroll/ScrollScene.tsx` | Îlot client | scroll (`--progress`) | oui | unitaire (`elementProgress`) |
| [Parallax](#parallax) | `scroll/Parallax.tsx` | Serveur (rend un îlot) | scroll (`--progress`) | oui | à couvrir |
| [ScrollProgress](#scrollprogress) | `scroll/ScrollProgress.tsx` | Îlot client | scroll | oui | à couvrir |
| [StickyStory](#stickystory) | `scroll/StickyStory.tsx` | Îlot client | IntersectionObserver, focus | oui | à couvrir |
| [ScrollSpy](#scrollspy) | `scroll/ScrollSpy.tsx` | Îlot client | IntersectionObserver | oui | à couvrir |
| [PointerTilt](#pointertilt) | `interactions/PointerTilt.jsx` | Îlot client | pointeur | oui | à couvrir |
| [MagneticButton](#magneticbutton) | `interactions/MagneticButton.tsx` | Îlot client | pointeur | oui | unitaire (`magneticOffset`) |
| [SpotlightCard](#spotlightcard) | `interactions/SpotlightCard.tsx` | Îlot client | pointeur | oui | à couvrir |
| [CustomCursor](#customcursor) | `interactions/CustomCursor.tsx` | Îlot client | pointeur | oui | à couvrir |
| [HoverImagePreview](#hoverimagepreview) | `interactions/HoverImagePreview.tsx` | Îlot client | pointeur | oui | à couvrir |
| [IntroSequence](#introsequence) | `transitions/IntroSequence.tsx` | Serveur | chargement (1re visite) | oui | unitaire (`motionBootScript`) |
| [PageTransition](#pagetransition) | `transitions/PageTransition.jsx` | Îlot client (React canary) | View Transition | oui | E2E (navigation, indirect) |
| [SharedElement](#sharedelement) | `transitions/PageTransition.jsx` | Îlot client | View Transition | oui | à couvrir |
| [InfiniteMarquee](#infinitemarquee) | `visuals/InfiniteMarquee.tsx` | Serveur | boucle CSS | oui | à couvrir |
| [AnimatedSVG](#animatedsvg) | `visuals/AnimatedSVG.tsx` | Serveur | IntersectionObserver | oui | à couvrir |
| [AnimatedCounter](#animatedcounter) | `visuals/AnimatedCounter.tsx` | Îlot client | IntersectionObserver | laboratoire | à couvrir |
| [SuccessCheck](#successcheck) | `feedback/SuccessCheck.tsx` | Serveur | montage | oui | à couvrir |
| [Motifs CSS](#motifs-css-sans-composant) | `styles/*.css` | CSS seul | attributs | oui | E2E partiel |

Points d'entrée :

- `index.ts` : barrel de toute l'API ci-dessus, **sauf** `MotionObserver`, `PageTransition` et `SharedElement` (à importer depuis leur fichier, D-10).
- `styles/index.css` : importe `motion.css`, `text.css`, `interactions.css`, `scroll.css`, `transitions.css` (CSS pur, sans Tailwind).
- `MotionObserver.jsx` et `PointerTilt.jsx` à la racine du kit : réexportations conservées pour les anciens imports.

---

## Cœur

### MotionProvider

- **Fichier** : `core/MotionProvider.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : configuration centrale. Fournit le profil, le choix de l'utilisateur et l'autorisation d'animer ; garde `html[data-motion]` et `html[data-motion-active]` synchronisés en direct (changement du réglage système, autre onglet).
- **API**

| Prop | Type | Défaut | Unité / note |
| --- | --- | --- | --- |
| `profile` | `"cinematic" \| "immersive" \| "playful" \| "professional" \| "minimal" \| "reduced"` | `"cinematic"` | posé sur un `<div data-motion-profile style="display: contents">` |
| `children` | `ReactNode` | requis | restent des Server Components |

  Contexte exporté par le fichier (pas par le barrel) : `MotionContext`, de valeur `{ profile, mode, allowed, setMode }`.
- **Dépendances** : React seul. Doit être précédé de `motionBootScript()`.
- **Exemple**

```jsx
<MotionProvider profile="cinematic">
  <Navbar />
  <main id="main">{children}</main>
  <MotionObserver />
</MotionProvider>
```

- **Portfolio** : `app/[locale]/layout.jsx` (profil `cinematic`).
- **Ailleurs** : toute application React 19 ; un seul fournisseur à la racine.
- **Tests** : la logique de décision (`isMotionAllowed`, `isMotionMode`, `getProfile`) est couverte en unitaire ; le composant lui-même est à couvrir.
- **Contraintes** : le profil n'agit que par CSS (`data-motion-profile`) et par la règle « le profil `reduced` n'anime jamais ». Les champs `intro`, `ambient` et `ease` du profil ne sont lus par aucun composant (voir [CHANGELOG.md](CHANGELOG.md)).
- **Accessibilité** : `prefers-reduced-motion` suivi en direct en mode « Auto ».
- **Performance** : un écouteur `matchMedia` et un écouteur `storage` ; le wrapper `display: contents` n'ajoute pas de boîte.
- **Mobile** : identique.
- **Reduced motion** : `allowed = false` si le système demande moins de mouvement (mode « Auto »), si l'utilisateur a choisi « Réduit » ou si le profil vaut `reduced`.

### MotionPreferences

- **Fichier** : `core/MotionPreferences.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : contrôle discret Auto / Complet / Réduit (groupe radio), mémorisé dans `localStorage` (`pm-motion`), appliqué sans rechargement.
- **API**

| Prop | Type | Défaut | Note |
| --- | --- | --- | --- |
| `labels` | `{ legend: string; auto: string; full: string; reduced: string }` | requis | textes fournis par l'application |
| `className` | `string` | `""` | ajouté à `.pm-prefs` |

- **Dépendances** : React seul ; lit `useMotionProfile()` (fonctionne sans fournisseur, mais n'a alors aucun effet).
- **Exemple**

```jsx
<MotionPreferences
  labels={{ legend: "Animations", auto: "Auto", full: "Complètes", reduced: "Réduites" }}
/>
```

- **Portfolio** : `app/_components/Footer.jsx` ; laboratoire.
- **Ailleurs** : pied de page, page de paramètres d'une application.
- **Tests** : à couvrir.
- **Contraintes** : le nom du groupe radio est fixe (`pm-motion-mode`) ; deux instances sur une même page forment un seul groupe pour le navigateur.
- **Accessibilité** : `fieldset` + `legend`, vrais boutons radio (clavier natif), anneau de focus via `:has(input:focus-visible)`, cible de 2,25 rem de haut.
- **Performance** : négligeable.
- **Mobile** : identique.
- **Reduced motion** : c'est le contrôle lui-même ; « Complet » est le seul moyen de forcer les animations malgré le réglage système (D-06).

### MotionObserver

- **Fichier** : `core/MotionObserver.jsx` · **Type** : adaptateur Next (importe `usePathname` de `next/navigation`) · **Licence** : code original du projet.
- **Objectif** : unique îlot derrière toutes les révélations au défilement. Les balises restent rendues par le serveur et ne portent que des attributs.
- **API** : aucune prop. Contrat d'attributs :

| Attribut lu | Effet |
| --- | --- |
| `data-reveal="<variante>"` | révélé une fois à l'entrée dans le viewport (`data-revealed`) |
| `data-reveal-repeat` | rejoué à chaque entrée (réinitialisé quand l'élément ressort par le bas) |
| `data-reveal-threshold="<0…1>"` | seuil de l'IntersectionObserver, défaut `0.01` |
| `data-reveal-children` | enfants directs révélés en cascade |
| `data-split` + `data-split-trigger="view"` | textes de `SplitText` |
| `data-ambient` | reçoit `data-in-view` (marge `120px 0px`) : boucles suspendues hors écran |

  Écrit aussi : `html.motion-ready` (désactive le filet CSS de 2,5 s), `html[data-intro="short"]` après la première navigation cliente. Marge d'observation des révélations : `0px 0px -8% 0px`.
- **Dépendances** : React + `next/navigation`. Version React sans routeur : **à écrire** (voir [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md#motionobserver)).
- **Exemple** : `<MotionObserver />`, une seule fois, à la fin du layout racine.
- **Portfolio** : `app/[locale]/layout.jsx`.
- **Ailleurs** : toute application Next.js App Router.
- **Tests** : E2E « nothing stays hidden after a fast jump to the bottom » et « reduced motion › every reveal is visible immediately » (indirects).
- **Contraintes** : attend l'hydratation de chaque élément avant d'y écrire (détection par la clé interne React `__reactFiber$`, réessai par frame pendant 180 frames au plus) ; rescanne le DOM à chaque ajout de nœuds (MutationObserver) ; balayage 160 ms après la fin d'un défilement rapide ; balayage au retour du bfcache.
- **Accessibilité** : révèle tout dès que `data-motion-active` disparaît ; les éléments déjà dépassés (ancre, scroll restauré) sont révélés sans attendre.
- **Performance** : un IntersectionObserver par seuil, un pour les boucles, deux MutationObserver, un écouteur `scroll` passif ; aucune écriture par frame.
- **Mobile** : identique.
- **Reduced motion** : sans `data-motion-active`, tout est révélé immédiatement au premier scan.

### motionBootScript

- **Fichier** : `core/motion.utils.ts` · **Type** : pur (renvoie une chaîne de script) · **Licence** : code original du projet.
- **Objectif** : script inline exécuté avant la première peinture, pour qu'aucun contenu ne clignote à l'hydratation.
- **API** : `motionBootScript({ intro?: boolean = true }): string`. Pose sur `<html>` : `data-motion` (`auto|full|reduced`, valeur stockée invalide → `auto`), `data-motion-active` (si les animations sont permises), `data-intro` (`full` à la première page de l'onglet, `short` ensuite ou si `sessionStorage` est bloqué ; omis avec `intro: false`).
- **Dépendances** : aucune.
- **Exemple**

```jsx
<html lang="fr" suppressHydrationWarning>
  <body>
    <script dangerouslySetInnerHTML={{ __html: motionBootScript() }} />
    {/* … */}
  </body>
</html>
```

- **Portfolio** : `app/[locale]/layout.jsx`.
- **Ailleurs** : tout rendu serveur (Next, Remix, HTML statique).
- **Tests** : unitaire « boot script sets attributes and survives blocked storage ».
- **Contraintes** : `suppressHydrationWarning` obligatoire sur `<html>` ; clés `pm-motion` (`localStorage`) et `pm-intro` (`sessionStorage`).
- **Accessibilité / reduced motion** : n'active rien si le système demande moins de mouvement, sauf choix explicite « Complet ».
- **Performance** : script synchrone de quelques centaines d'octets.
- **Mobile** : identique.

### Tokens

- **Fichier** : `core/motion.tokens.ts`, miroir CSS dans `styles/motion.css` · **Type** : pur · **Licence** : code original du projet.
- **Objectif** : vocabulaire chiffré du mouvement. Valeurs et origines : [MOTION_SYSTEM.md § 5](MOTION_SYSTEM.md#5-tokens).
- **API** : `durations` (ms), `staggers` (ms), `distances` (px), `depths` (px, non utilisé), `easings` (`CubicBezier`), `springs` (facteurs de suivi par frame ; seul `springs.cursor` est utilisé), `magnetic` (`radius` 160 px, `strength` 0,3), `toCssEasing(name)`.
- **Variables CSS** : `--pm-duration-*`, `--pm-ease-*`, `--pm-distance-*`, `--pm-stagger-*`, facteurs `--pm-scale-duration|distance|stagger`, `--pm-parallax`, `--pm-pointer`, couleurs `--pm-accent`, `--pm-accent-strong`, `--pm-surface`, `--pm-on-surface`, `--pm-line`.
- **Exemple** : `transition: opacity var(--pm-duration-micro) var(--pm-ease-standard);`
- **Portfolio** : `app/globals.css` (sections Hero, Navigation, Paper tone, Infra, About, Footer, Expertise illustrations) ; laboratoire.
- **Tests** : unitaire « tokens follow the documented duration ranges », « CSS tokens mirror the TypeScript tokens » (durées et courbes ; distances et décalages non vérifiés).
- **Contraintes** : toute modification se fait dans les deux fichiers.
- **Accessibilité, performance, mobile, reduced motion** : sans objet (valeurs).

### Profils

- **Fichier** : `core/motion.config.ts`, miroir CSS `[data-motion-profile]` dans `styles/motion.css` · **Type** : pur · **Licence** : code original du projet.
- **API** : `motionProfiles: Record<MotionProfileName, MotionProfile>`, `DEFAULT_PROFILE = "cinematic"`, `MOTION_STORAGE_KEY = "pm-motion"`, `INTRO_STORAGE_KEY = "pm-intro"` (ces deux clés ne sont pas dans le barrel). Valeurs : [MOTION_SYSTEM.md § 6](MOTION_SYSTEM.md#6-profils).
- **Effet réel** : en CSS, un profil change `--pm-scale-*`, `--pm-parallax`, `--pm-pointer` et, pour `playful`, `professional`, `minimal`, la courbe `--pm-ease-enter`. Seuls les styles qui lisent ces variables sont affectés (voir [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md#ce-quun-profil-change-réellement)).
- **Tests** : unitaire « profiles: every profile is complete and ordered by intensity », « getProfile falls back to cinematic for unknown names ».

### Presets

- **Fichier** : `core/motion.presets.ts` · **Type** : pur · **Licence** : code original du projet.
- **API** : `revealPresets` (`section`, `card`, `image`, `panel`, `aside`, `chip`, `quiet`) et `resolveReveal(preset?, options = {})` ; les options explicites l'emportent.

| Preset | Variante | Intensité | Durée | Courbe |
| --- | --- | --- | --- | --- |
| `section` | `fade-up` | normale | défaut (720 ms) | défaut |
| `card` | `fade-up` | `subtle` | défaut | défaut |
| `image` | `image` | normale | 1100 ms | `mask` |
| `panel` | `clip` | normale | 950 ms | `mask` |
| `aside` | `fade-left` | `subtle` | défaut | défaut |
| `chip` | `scale` | `subtle` | 500 ms | défaut |
| `quiet` | `fade` | normale | 600 ms | défaut |

- **Exemple** : `<ScrollReveal preset="card" index={i}>…</ScrollReveal>`.
- **Portfolio** : non utilisé directement (le portfolio passe par `Reveal` de `shared/ui/primitives.jsx`).
- **Tests** : unitaire « presets resolve and explicit options win ».

### Utilitaires

- **Fichier** : `core/motion.utils.ts` · **Type** : pur · **Licence** : code original du projet.

| Fonction | Signature | Rôle | Test unitaire |
| --- | --- | --- | --- |
| `clamp` | `(value, min = 0, max = 1)` | borne | oui |
| `lerp` | `(from, to, factor)` | interpolation | non |
| `mapRange` | `(value, inMin, inMax, outMin = 0, outMax = 1)` | changement d'échelle borné | oui |
| `elementProgress` | `(top, height, viewport, mode = "through")` | progression 0…1 (`through`, `pin`, `exit`) | oui |
| `magneticOffset` | `(dx, dy, radius, strength)` | attraction nulle hors du rayon | oui |
| `toRoman` | `(value)` | chiffres romains (1…3999, sinon la valeur telle quelle) | oui |
| `isProfileName`, `getProfile`, `isMotionMode` | — | validation, repli sur `cinematic` | oui |
| `isMotionAllowed` | `(mode, systemPrefersReduced, profile = "cinematic")` | décision d'animer | oui |
| `profileCssVars` | `(profile)` | variables `--pm-*` d'un profil | oui (non utilisé par le kit) |
| `revealProps` | `(options: RevealOptions)` | attributs `data-reveal` + variables | oui |
| `revealDefaults` | objet | 720 ms, 90 ms, 24 px | non |
| `splitText`, `splitGraphemes` | `(text)` | découpe en mots / graphèmes (espaces insécables conservés, `Intl.Segmenter`) | oui |

- **Portfolio** : `toRoman` dans `app/[locale]/about/page.jsx` ; les autres via les composants.

### Boucle partagée

- **Fichier** : `core/motion.loop.ts` · **Type** : pur (API navigateur) · **Licence** : code original du projet.
- **API** : `onScrollFrame(listener): () => void` (un seul écouteur `scroll`/`resize` passif et un seul rAF pour tous les abonnés ; désinscription automatique du dernier) ; `createFollowLoop(step): { start(), stop() }` (rAF tant que `step()` renvoie `true`). `requestScrollFrame()` existe dans le fichier mais n'est pas exporté par le barrel.
- **Exemple**

```js
useEffect(() => onScrollFrame(() => {
  header.toggleAttribute("data-scrolled", window.scrollY > 0)
}), [])
```

- **Portfolio** : `app/_components/Navbar.jsx` ; `ScrollScene`, `ScrollProgress`, `PointerTilt`, `CustomCursor`, `HoverImagePreview`.
- **Tests** : à couvrir.
- **Performance** : au plus un passage par frame, aucun rendu React.

### Hooks

Fichiers `hooks/useMotion.ts`, `hooks/usePageVisibility.ts`, `hooks/useInViewport.ts` · îlots client · code original du projet · tests à couvrir.

| Hook | Signature | Valeur côté serveur | Rôle |
| --- | --- | --- | --- |
| `useReducedMotion` | `() => boolean` | `true` | vrai si l'animation est interdite ; sans fournisseur, suit seulement le réglage système |
| `useMotionProfile` | `() => { profile, mode, allowed, setMode }` | — | sans fournisseur : `cinematic`, `auto`, `allowed: true`, `setMode` inopérant |
| `useFinePointer` | `() => boolean` | `false` | `(hover: hover) and (pointer: fine)` |
| `useMediaQuery` | `(query: string) => boolean` | `false` | requête média en direct |
| `usePageVisibility` | `() => boolean` | `true` | faux en onglet masqué |
| `useInViewport` | `(ref, { rootMargin = "0px", once = false }) => boolean` | `false` | proximité du viewport ; sans IntersectionObserver, reste `false` |

- **Exemple** : `const running = !useReducedMotion() && usePageVisibility() && useInViewport(ref)`.
- **Portfolio** : `useReducedMotion`, `useInViewport`, `usePageVisibility` dans `app/_components/InfraFlow.jsx` ; `useFinePointer` et `useMediaQuery` ne sont utilisés nulle part.
- **Contraintes** : les deux replis sans fournisseur divergent (`useReducedMotion` lit le système, `useMotionProfile().allowed` vaut toujours `true`).

---

## Texte

### SplitText

- **Fichier** : `text/SplitText.tsx` · **Type** : serveur · **Licence** : code original du projet.
- **Objectif** : révélation typographique par mot ou par lettre (signature S1), rendue côté serveur.
- **API**

| Prop | Type | Défaut | Unité / note |
| --- | --- | --- | --- |
| `text` / `children` | `string` | `""` | texte à découper |
| `lines` | `string[]` | — | lignes explicites, prioritaires sur `text` |
| `as` | `ElementType` | `"span"` | |
| `by` | `"words" \| "chars"` | `"words"` | |
| `mask` | `boolean` | `true` | chaque mot (ou ligne) est découpé par un masque |
| `effect` | `"rise" \| "blur" \| "fade" \| "scrub"` | `"rise"` | `scrub` : opacité pilotée par `--progress` d'un parent |
| `trigger` | `"load" \| "view"` | `"view"` | `load` : keyframes dès la peinture ; `view` : via `MotionObserver` |
| `delay` | `number` | CSS `0ms` | ms, **non** multiplié par le profil |
| `stagger` | `number` | CSS `--pm-stagger-words` (60 ms) | ms, × `--pm-scale-stagger`, y compris avec `by="chars"` |
| `duration` | `number` | CSS `--pm-duration-editorial` (950 ms) | ms par mot ou lettre, × `--pm-scale-duration` |
| `easing` | `EasingName` | CSS `--pm-ease-enter` | |
| `from` | `string` | `"110%"` | longueur CSS de départ de la montée |
| `className`, `lineClassName`, `wordClassName` | `string` | `""` | |
| `style` | `CSSProperties` | — | permet de passer `--split-delay` calculé (ex. `calc(var(--intro-offset) + 40ms)`) |
| `id` | `string` | — | |

- **Dépendances** : React seul ; `trigger="view"` exige `MotionObserver`.
- **Exemple**

```jsx
<SplitText as="h2" id="method" text="Une méthode, quatre étapes." />
<SplitText lines={["Prénom", "Nom"]} by="chars" trigger="load" duration={1200} stagger={34} />
```

- **Portfolio** : `Hero.jsx`, `Footer.jsx`, `ui.jsx` (`SectionHeader`), `ProjectCards.jsx`, `about/page.jsx`, `work/[slug]/page.jsx`.
- **Ailleurs** : titres de sections, citations, nom d'un produit.
- **Tests** : unitaire `splitText` ; E2E indirect (aucun `[data-split]` invisible en mouvement réduit).
- **Contraintes** : texte brut uniquement (pas de balises internes) ; ne pas combiner avec un `data-reveal="mask"` sur le même élément (règle 3 de MOTION_SYSTEM).
- **Accessibilité** : phrase complète dans `.pm-sr-only`, copie animée `aria-hidden` : lecture unique, jamais lettre par lettre. Les espaces insécables du français restent dans le mot.
- **Performance** : aucun JS ; un `<span>` par mot (et par lettre avec `chars`) : à réserver aux textes courts.
- **Mobile** : identique ; les mots sont des `inline-block`, le retour à la ligne reste naturel.
- **Reduced motion** : texte affiché tel quel ; à l'impression, tout est visible.

### MaskedText

- **Fichier** : `text/MaskedText.tsx` · **Type** : serveur · **Licence** : code original du projet.
- **Objectif** : raccourci de `SplitText` avec `mask`, `effect="rise"`, `trigger="view"`.
- **API** : identique à `SplitText` ; les props passées l'emportent sur ces trois valeurs.
- **Exemple** : `<MaskedText as="h2" text="Construire des solutions utiles." />`
- **Portfolio** : non utilisé (le laboratoire montre l'effet avec `SplitText`).
- **Tests** : à couvrir. Accessibilité, performance, mobile, reduced motion : comme `SplitText`.

### RollingText

- **Fichier** : `text/RollingText.tsx` · **Type** : serveur (CSS pur) · **Licence** : code original du projet.
- **Objectif** : le libellé « roule » vers une copie de lui-même au survol ou au focus clavier de l'hôte.
- **API** : `children: string` (requis), `className = ""`.
- **Dépendances** : aucune. L'hôte doit être un `<a>`, un `<button>` ou un élément `.pm-roll-host`.
- **Exemple** : `<a href="/projets"><RollingText>Projets</RollingText></a>`
- **Portfolio** : `Navbar.jsx`, `Footer.jsx`, `Hero.jsx`, `ProjectCards.jsx`.
- **Ailleurs** : liens de navigation, boutons secondaires.
- **Tests** : à couvrir.
- **Contraintes** : durée fixe de 450 ms (non mise à l'échelle par le profil) ; texte sur une ligne.
- **Accessibilité** : la copie est du contenu généré avec texte alternatif vide (`content: attr(data-text) / ""`) : le libellé est lu une fois.
- **Performance** : CSS seul (`translate`).
- **Mobile** : l'effet de survol n'existe que sous `@media (hover: hover)` ; le focus visible reste actif.
- **Reduced motion** : aucun mouvement.

### RotatingText

- **Fichier** : `text/RotatingText.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : fait défiler de courtes expressions avec un échange vertical masqué.
- **API**

| Prop | Type | Défaut | Unité |
| --- | --- | --- | --- |
| `items` | `string[]` | requis | valeurs uniques (servent de clés) |
| `interval` | `number` | `2600` | ms |
| `className` | `string` | `""` | |
| `srLabel` | `string` | — | préfixe lu avant la liste |

- **Dépendances** : React, `useReducedMotion`, `usePageVisibility`, `useInViewport`.
- **Exemple** : `<RotatingText items={["API", "tableaux de bord", "applications mobiles"]} />`
- **Portfolio** : `Hero.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : en pause hors écran, en onglet masqué et au survol du pointeur ; le commentaire annonce aussi une pause au focus, qui n'est pas implémentée.
- **Accessibilité** : liste complète lue une fois (`.pm-sr-only`), copie animée `aria-hidden`, aucune annonce en direct.
- **Performance** : une minuterie, seulement quand le texte est visible ; transitions CSS de 950 ms (`--pm-ease-mask`).
- **Mobile** : identique (pas de pause au toucher).
- **Reduced motion** : figé sur le premier élément.

### TextScramble

- **Fichier** : `text/TextScramble.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : décode un texte à travers des glyphes techniques, de gauche à droite, au montage et à chaque changement de `text`.
- **API** : `text: string` (requis), `duration = 700` (ms), `className = ""`.
- **Exemple** : `<TextScramble text={status} />`
- **Portfolio** : laboratoire uniquement.
- **Tests** : à couvrir.
- **Accessibilité** : texte final toujours exposé (`.pm-sr-only`), copie brouillée `aria-hidden`.
- **Performance** : un rendu React par frame pendant `duration` : à réserver aux textes courts.
- **Mobile** : identique.
- **Reduced motion** : texte final affiché, aucune frame.

---

## Défilement

### ScrollReveal

- **Fichier** : `scroll/ScrollReveal.tsx` · **Type** : serveur · **Licence** : code original du projet.
- **Objectif** : révéler un bloc à son entrée dans le viewport.
- **API**

| Prop | Type | Défaut | Unité / note |
| --- | --- | --- | --- |
| `as` | `ElementType` | `"div"` | |
| `preset` | `keyof revealPresets` | — | options explicites prioritaires |
| `variant` | `fade \| fade-up \| fade-down \| fade-left \| fade-right \| scale \| blur \| mask \| clip \| image` | `"fade-up"` | |
| `intensity` | `"subtle" \| "normal" \| "strong"` | `"normal"` | facteur 0,5 / 1 / 1,8 sur la distance |
| `duration` | `number` | CSS 720 ms | ms, × `--pm-scale-duration` |
| `delay` | `number` | `0` | ms |
| `index` | `number` | — | rang dans la cascade (plafonné à 8) |
| `stagger` | `number` | CSS 90 ms | ms entre rangs, × `--pm-scale-stagger` |
| `easing` | `EasingName` | CSS `enter` | |
| `repeat` | `boolean` | `false` | rejoue à chaque entrée |
| `className`, `style` | | | autres props transmises (ex. `data-reveal-threshold`) |

  Variable CSS optionnelle : `--reveal-radius` (variantes `clip` et `image`).
- **Dépendances** : React ; déclenchement par `MotionObserver`.
- **Exemple**

```jsx
<ScrollReveal as="li" preset="card" index={i}>…</ScrollReveal>
<ScrollReveal preset="image" style={{ "--reveal-radius": "1rem" }}><img src={src} alt={alt} /></ScrollReveal>
```

- **Portfolio** : laboratoire. Le site utilise `Reveal` de `shared/ui/primitives.jsx`, qui produit les mêmes attributs (`index`, `variant`, `delay`, et `stagger` booléen pour `data-reveal-children`).
- **Tests** : `revealProps` en unitaire ; E2E indirects sur les attributs `data-reveal`.
- **Contraintes** : les révélations animent `translate`, `scale`, `filter` et `clip-path` : ne jamais mettre sur le même élément un survol qui utilise ces propriétés (D-04).
- **Accessibilité** : contenu présent dans le HTML serveur ; filet CSS : visible après 2,5 s si l'observateur ne démarre pas.
- **Performance** : aucun JS propre.
- **Mobile** : identique.
- **Reduced motion** : visible immédiatement.

### ScrollScene

- **Fichier** : `scroll/ScrollScene.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : écrit la progression de défilement de son élément dans `--progress` (0…1) pour que le CSS l'anime ; pas de détournement du défilement.
- **API**

| Prop | Type | Défaut | Unité / note |
| --- | --- | --- | --- |
| `as` | `ElementType` | `"div"` | |
| `mode` | `"through" \| "pin" \| "exit"` | `"through"` | voir `elementProgress` |
| `rest` | `number` | `0.5` en `through`, `0` en `pin` et `exit` | valeur hors animation |
| `minWidth` | `number` | `0` | px ; en dessous, la scène reste au repos |
| `className`, `style`, `children` | | | autres props transmises |

  Écrit `--progress` (4 décimales), `data-scene-active` et `data-scene="<mode>"`.
- **Dépendances** : React, `onScrollFrame`.
- **Exemple**

```jsx
<ScrollScene mode="exit" className="hero-scene">
  <h1 className="hero-title">…</h1>
</ScrollScene>
/* CSS : :root[data-motion-active] .hero-title { translate: calc(var(--progress) * -16vw) 0; } */
```

- **Portfolio** : `Hero.jsx` (`exit`), `HeroShowcase.jsx` (`through`), via `Parallax` dans `about/page.jsx`.
- **Tests** : `elementProgress` en unitaire ; composant à couvrir.
- **Contraintes** : le commentaire du fichier indique une valeur de repos de 0,5 pour `exit` ; le code utilise 0.
- **Accessibilité** : purement visuel ; le défilement reste natif.
- **Performance** : aucune écriture hors écran (marge de 200 px) ni pour une variation inférieure à 0,0005.
- **Mobile** : `minWidth` permet de garder la scène au repos sur petits écrans.
- **Reduced motion** : `--progress` reste à `rest`.

### Parallax

- **Fichier** : `scroll/Parallax.tsx` · **Type** : serveur qui rend l'îlot `ScrollScene` · **Licence** : code original du projet.
- **Objectif** : dérive verticale d'une couche décorative pendant la traversée du viewport.
- **API** : `range = 80` (px ; positif = plus lent que la page), `as`, `className`, `style`, `children`. Déplacement : `(--progress − 0,5) × range × −1 × --pm-parallax`.
- **Exemple** : `<Parallax range={60}><img src={src} alt="" /></Parallax>`
- **Portfolio** : `app/[locale]/about/page.jsx` (portrait, `range={60}`).
- **Tests** : à couvrir.
- **Contraintes** : couches décoratives uniquement ; nul dans les profils `professional`, `minimal`, `reduced`.
- **Accessibilité, performance, mobile** : comme `ScrollScene` ; actif à toutes les largeurs.
- **Reduced motion** : aucun déplacement.

### ScrollProgress

- **Fichier** : `scroll/ScrollProgress.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : barre de lecture de 2 px en haut du viewport.
- **API** : `className = ""`. Couleurs : `--pm-accent-strong` → `--pm-accent`.
- **Exemple** : `<ScrollProgress />`
- **Portfolio** : `app/[locale]/work/[slug]/page.jsx`.
- **Tests** : à couvrir.
- **Accessibilité** : `aria-hidden` (la barre de défilement indique déjà la position).
- **Performance** : animation pilotée par `animation-timeline: scroll(root)` quand le navigateur la prend en charge, sinon boucle partagée.
- **Mobile** : identique.
- **Reduced motion** : barre masquée (`display: none`).

### StickyStory

- **Fichier** : `scroll/StickyStory.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : récit au défilement sans épinglage forcé : l'étape qui croise le milieu du viewport devient active.
- **API** : `as = "div"`, `className`, `style`, `children`, autres props transmises. Contrat de balisage :

| Côté serveur | Côté client (écrit par le composant) |
| --- | --- |
| étapes `[data-story-step]`, dans l'ordre | `data-active` sur l'étape et le panneau courants |
| panneaux optionnels : enfants de `[data-story-panel]`, le premier marqué `data-active` | `--story-index`, `--story-progress` (0…1), `data-story-index`, `data-story-ready` sur la racine |

  Variable CSS : `--story-dim` (opacité des étapes inactives, défaut 1 : aucune atténuation, pour préserver le contraste).
- **Exemple**

```jsx
<StickyStory className="story">
  <div data-story-panel="">
    <p data-active="">01</p>
    <p>02</p>
  </div>
  <ol>
    <li data-story-step="">Cadrer</li>
    <li data-story-step="">Construire</li>
  </ol>
</StickyStory>
```

- **Portfolio** : `ProjectCards.jsx` (`FeaturedProject`), `MethodTimeline.jsx`.
- **Tests** : à couvrir.
- **Accessibilité** : toutes les étapes restent lisibles et focalisables ; le focus clavier active l'étape (`focusin`).
- **Performance** : un IntersectionObserver (marge `-45% 0px -50% 0px`).
- **Mobile** : le collant relève du CSS de l'hôte ; le composant fonctionne à toutes les largeurs.
- **Reduced motion** : pas d’atténuation des étapes inactives (règle sous `data-motion-active`, inopérante tant que `--story-dim` vaut 1).

### ScrollSpy

- **Fichier** : `scroll/ScrollSpy.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : marquer le lien de sommaire de la section en cours de lecture.
- **API** : `children` (liens `href="#id"`), `className = ""`. Écrit `aria-current="location"` et `data-active`.
- **Exemple** : `<ScrollSpy><nav><a href="#contexte">Contexte</a></nav></ScrollSpy>`
- **Portfolio** : `app/[locale]/work/[slug]/page.jsx` (sommaire de l'étude de cas, ≥ 1024 px).
- **Tests** : à couvrir.
- **Accessibilité** : liens d'ancre ordinaires sans JS ; `aria-current` pour les lecteurs d'écran.
- **Performance** : un IntersectionObserver (marge `-30% 0px -60% 0px`).
- **Mobile, reduced motion** : identique (aucune animation propre).

---

## Interactions

Les cinq composants de cette section ne réagissent qu'à un pointeur précis (`(hover: hover) and (pointer: fine)`, ou `pointerType === "mouse"`) et, sauf `SpotlightCard`, seulement si `html[data-motion-active]` est présent.

### PointerTilt

- **Fichier** : `interactions/PointerTilt.jsx` (JavaScript, sans types) · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : scène en perspective inclinée par le pointeur, avec inertie, sans rendu React.
- **API**

| Prop | Type | Défaut | Unité |
| --- | --- | --- | --- |
| `intensity` | `number` | `1` | 0…1, × `--pm-pointer` |
| `maxRotateX` / `maxRotateY` | `number` | `3` / `4` | degrés |
| `perspective` | `number` | `1600` | px |
| `inertia` | `number` | `0.12` | facteur de suivi par frame |
| `minWidth` | `number` | `1024` | px ; `0` = toujours |
| `resetOnLeave` | `boolean` | `true` | |
| `as` | `ElementType` | `"div"` | |
| `className`, `children` | | | |

  Couches enfants : `.tilt-layer` avec `--depth` (px).
- **Exemple**

```jsx
<PointerTilt maxRotateX={4} maxRotateY={6}>
  <div className="tilt-layer" style={{ "--depth": 16 }}>…</div>
</PointerTilt>
```

- **Portfolio** : `HeroShowcase.jsx`.
- **Tests** : à couvrir.
- **Accessibilité** : décoratif, ne modifie ni le focus ni l'ordre.
- **Performance** : boucle rAF arrêtée dès que la scène est stable.
- **Mobile** : inactif sous `minWidth` et sur pointeur tactile.
- **Reduced motion** : inactif.

### MagneticButton

- **Fichier** : `interactions/MagneticButton.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : attire son enfant vers le pointeur à proximité (signature S6).
- **API**

| Prop | Type | Défaut | Unité |
| --- | --- | --- | --- |
| `strength` | `number` | `0.3` | 0…1 |
| `radius` | `number` | `160` | px |
| `as` | `ElementType` | `"span"` | |
| `className`, `children` | | | |

  `data-magnetic-inner` sur un élément interne : il suit à 35 % pour un effet de profondeur. Retour : 400 ms `--pm-ease-emphasized`.
- **Exemple**

```jsx
<MagneticButton strength={0.22}>
  <a href="/contact" className="btn"><span data-magnetic-inner="">Me contacter</span></a>
</MagneticButton>
```

- **Portfolio** : `Hero.jsx`, `Footer.jsx`.
- **Tests** : `magneticOffset` en unitaire ; composant à couvrir.
- **Contraintes** : n'applique pas `--pm-pointer` (actif même en profil `minimal`) ; chaque instance écoute `pointermove` sur `window`.
- **Accessibilité** : l'enfant garde sa sémantique, son focus et sa zone de clic ; seul un `transform` est ajouté.
- **Performance** : un rAF par mouvement, rectangle mesuré à l'entrée dans la zone.
- **Mobile** : inactif.
- **Reduced motion** : inactif.

### SpotlightCard

- **Fichier** : `interactions/SpotlightCard.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : halo et liseré lumineux qui suivent le pointeur dans une carte.
- **API**

| Prop | Type | Défaut | Unité |
| --- | --- | --- | --- |
| `as` | `ElementType` | `"div"` | |
| `size` | `number` | CSS 420 | px |
| `color` | `string` | CSS `rgb(124 178 255 / 0.1)` | couleur du halo |
| `borderColor` | `string` | CSS `rgb(124 178 255 / 0.55)` | couleur du liseré |
| `className`, `style`, `children` | | | autres props transmises (après les gestionnaires) |

- **Exemple** : `<SpotlightCard as="article" className="card">…</SpotlightCard>`
- **Portfolio** : `Hero.jsx`, `ProjectCards.jsx`, `app/[locale]/page.jsx`, `app/[locale]/expertise/page.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : n'utilise ni `data-motion-active` ni `--pm-pointer` ; pseudo-éléments `::before` et `::after` réservés.
- **Accessibilité** : décoratif.
- **Performance** : écriture de trois variables CSS par frame au plus, sans rendu React.
- **Mobile** : aucun effet au toucher.
- **Reduced motion** : le halo suit toujours le pointeur (fondu de 380 ms neutralisé par la règle globale).

### CustomCursor

- **Fichier** : `interactions/CustomCursor.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : point de 6 px collé au pointeur et anneau de 44 px qui suit avec inertie, agrandi sur les éléments interactifs. Le curseur système est conservé.
- **API** : `follow = 0.18` (facteur par frame, `springs.cursor`), `className = ""`. Cibles : `a, button, [role='button'], label, summary, select, [data-cursor]` ; ignorés : champs de saisie et `[data-cursor='native']`.
- **Exemple** : `<CustomCursor />`, une fois, dans le layout.
- **Portfolio** : `app/[locale]/layout.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : toujours monté (le commentaire du fichier dit l'inverse) ; masqué tant qu'aucun mouvement de souris n'est reçu.
- **Accessibilité** : `aria-hidden`, curseur natif inchangé.
- **Performance** : écouteurs `pointermove`/`pointerdown`/`pointerup` passifs sur `window`, boucle arrêtée à l'arrêt.
- **Mobile** : invisible.
- **Reduced motion** : invisible.

### HoverImagePreview

- **Fichier** : `interactions/HoverImagePreview.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : aperçu d'image flottant qui suit le pointeur au survol des lignes d'une liste.
- **API** : `children` (la liste), `width = 320` (px, ratio 16/10), `follow = 0.16`, `className`. Les lignes déclarent `data-preview="<url>"`.
- **Exemple**

```jsx
<HoverImagePreview>
  <ul>
    <li data-preview="/captures/projet.png">Projet</li>
  </ul>
</HoverImagePreview>
```

- **Portfolio** : `app/[locale]/work/page.jsx` (archives).
- **Tests** : à couvrir.
- **Accessibilité** : `aria-hidden`, `alt=""` : toute l'information reste dans la ligne.
- **Performance** : image chargée au premier survol ; masqué au défilement.
- **Mobile** : inactif.
- **Reduced motion** : inactif.

---

## Transitions

### IntroSequence

- **Fichier** : `transitions/IntroSequence.tsx` · **Type** : serveur (CSS pur) · **Licence** : code original du projet.
- **Objectif** : intro de première visite : la marque se trace, puis le rideau se lève (environ 1,95 s, sans faux pourcentage).
- **API** : `mark: ReactNode` (requis ; un `<svg>` portant la classe `pm-intro-mark` pour obtenir le tracé), `label?: string`. Variables : `--intro-bg`, `--intro-fg`, `--path-length`. Expose `--intro-offset` (1050 ms quand l'intro joue, sinon 0) pour décaler la chorégraphie du hero.
- **Exemple** : `<IntroSequence mark={<Logo className="pm-intro-mark" />} />`
- **Portfolio** : `Hero.jsx`.
- **Tests** : `motionBootScript` (`data-intro`) en unitaire ; rendu à couvrir.
- **Contraintes** : ne joue que sous `html[data-motion-active][data-intro="full"]` ; le profil n'a aucune influence (le champ `intro` n'est pas lu).
- **Accessibilité** : `aria-hidden`, `pointer-events: none`, se masque seule même si le JS échoue.
- **Performance** : animations CSS uniquement.
- **Mobile** : identique, marque plus petite (`clamp`).
- **Reduced motion** : jamais affichée.

### PageTransition

- **Fichier** : `transitions/PageTransition.jsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : transitions de pages par l'API View Transitions (amélioration progressive, sans délai de navigation).
- **API** : `children`. Utilise `React.ViewTransition` (ou `unstable_ViewTransition`) avec la classe `pm-page` : ancienne page 520 ms, nouvelle 760 ms, courbe `--pm-ease-mask`.
- **Dépendances** : React canary (fourni par Next.js 16 App Router). N'importe pas `next/*` ; avec React stable, rend ses enfants tels quels.
- **Exemple** : `<main><PageTransition>{children}</PageTransition></main>`
- **Portfolio** : `app/[locale]/layout.jsx`.
- **Tests** : E2E « client navigation, back and forward keep the right page » (navigation, pas l'animation).
- **Accessibilité** : précédent / suivant, ancres et restauration du défilement restent natifs.
- **Performance** : instantanés gérés par le navigateur.
- **Mobile** : identique.
- **Reduced motion** : animations `::view-transition-*` supprimées.

### SharedElement

- **Fichier** : `transitions/PageTransition.jsx` (export nommé) · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : élément partagé entre deux pages (vignette → visuel d'étude de cas) via `view-transition-name`.
- **API** : `name: string` (sans nom : rend les enfants seuls), `children`, `className = ""`. Classe de transition `pm-morph` (720 ms, `--pm-ease-mask`).
- **Exemple**

```jsx
<SharedElement name={`project-${slug}`}>
  <img src={cover} alt={title} />
</SharedElement>
```

- **Portfolio** : `ProjectCards.jsx` (`ProjectVisual`, nom `project-<slug>`).
- **Tests** : à couvrir.
- **Contraintes** : `name` unique par page ; un doublon annule l'animation, jamais la navigation.
- **Accessibilité, mobile** : simple `<div>` sans support de l'API.
- **Reduced motion** : aucune animation.

---

## Visuels et retours

### InfiniteMarquee

- **Fichier** : `visuals/InfiniteMarquee.tsx` · **Type** : serveur (CSS pur) · **Licence** : code original du projet.
- **Objectif** : bandeau horizontal infini.
- **API**

| Prop | Type | Défaut | Unité |
| --- | --- | --- | --- |
| `children` | `ReactNode` | requis | éléments `<li>` |
| `speed` | `number` | `40` | **secondes** par boucle (exception à D-07) |
| `reverse` | `boolean` | `false` | |
| `pauseOnHover` | `boolean` | `true` | |
| `gap` | `string` | `"2rem"` | longueur CSS |
| `fade` | `number` | `12` | % de fondu sur chaque bord |
| `label` | `string` | — | nom accessible de la liste |
| `decorative` | `boolean` | `false` | masque tout le bandeau aux technologies d'assistance |
| `className`, `trackClassName` | `string` | `""` | |

- **Dépendances** : `MotionObserver` pour la pause hors écran (`data-ambient`).
- **Exemple**

```jsx
<InfiniteMarquee label="Technologies" speed={30}>
  {skills.map((name) => <li key={name}>{name}</li>)}
</InfiniteMarquee>
```

- **Portfolio** : `app/[locale]/page.jsx`, `app/[locale]/expertise/page.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : contenu rendu deux fois ; tourne dans tous les profils (le champ `ambient` n'est pas lu).
- **Accessibilité** : copie `aria-hidden` ; pause au survol (option) et au focus.
- **Performance** : animation `translate` ; suspendue hors écran.
- **Mobile** : identique (pas de pause au toucher).
- **Reduced motion** : statique, la première piste passe à la ligne, la copie est masquée.

### AnimatedSVG

- **Fichier** : `visuals/AnimatedSVG.tsx` · **Type** : serveur · **Licence** : code original du projet.
- **Objectif** : SVG dont chaque `<polygon>`/`<path>` se trace puis se remplit à l'entrée dans le viewport (signature S2).
- **API** : `children` (formes), `viewBox` (requis), `className`, `title` (sinon `aria-hidden`), `pathLength = 2400` (écrit dans `--path-length`, à choisir supérieur au périmètre réel), `stroke = 4` (épaisseur, unités du `viewBox`). Décalage par forme : `style={{ "--pi": i }}` (160 ms par rang ; tracé 1400 ms, remplissage 700 ms après 900 ms).
- **Exemple**

```jsx
<AnimatedSVG viewBox="0 0 100 100" title="Logo">
  <path d="…" style={{ "--pi": 0 }} />
  <path d="…" style={{ "--pi": 1 }} />
</AnimatedSVG>
```

- **Portfolio** : `Footer.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : fixe `data-reveal="fade"` ; nécessite `MotionObserver`.
- **Accessibilité** : `role="img"` + `aria-label` si `title`, sinon `aria-hidden`.
- **Performance** : transitions CSS.
- **Mobile, reduced motion** : forme pleine, sans tracé, sans mouvement.

### AnimatedCounter

- **Fichier** : `visuals/AnimatedCounter.tsx` · **Type** : îlot client · **Licence** : code original du projet.
- **Objectif** : compte jusqu'à une valeur **réelle** à l'entrée dans le viewport (easeOutQuart).
- **API** : `value: number` (requis), `duration = 1100` (ms), `locale = "fr-FR"` (format `Intl.NumberFormat`), `className`.
- **Exemple** : `<AnimatedCounter value={projects.length} />`
- **Portfolio** : laboratoire uniquement.
- **Tests** : à couvrir.
- **Contraintes** : ne jamais l'utiliser avec un chiffre inventé ; le commentaire du fichier nomme la prop `format` au lieu de `locale`.
- **Accessibilité** : valeur finale rendue par le serveur et exposée ; copie animée `aria-hidden` en chiffres tabulaires.
- **Performance** : un rendu React par frame pendant 1100 ms, une seule fois.
- **Mobile** : identique.
- **Reduced motion** : valeur finale immédiate.

### SuccessCheck

- **Fichier** : `feedback/SuccessCheck.tsx` · **Type** : serveur (CSS pur) · **Licence** : code original du projet.
- **Objectif** : cercle et coche tracés (cercle 600 ms, coche 420 ms après 380 ms).
- **API** : `size = 28` (px), `className = ""`.
- **Exemple**

```jsx
<p role="status" data-presence="pop"><SuccessCheck size={22} /> Message envoyé.</p>
```

- **Portfolio** : `app/[locale]/contact/ContactForm.jsx`.
- **Tests** : à couvrir.
- **Contraintes** : à n'afficher qu'après une réponse serveur réelle.
- **Accessibilité** : `aria-hidden` ; à associer à un message texte dans une région `role="status"`.
- **Performance, mobile** : CSS seul, identique.
- **Reduced motion** : icône statique.

---

## Motifs CSS sans composant

Fournis par `styles/*.css`, à appliquer par attributs ou classes. Code original du projet ; aucun test dédié.

| Motif | Balisage | Effet | Utilisation dans le portfolio |
| --- | --- | --- | --- |
| Cascade d'enfants | `data-reveal-children` + `--i` sur chaque enfant | enfants révélés avec `min(i, 10) × 90 ms × 0,7 + 80 ms` | `Reveal stagger` (`ui.jsx`), `ArchitectureDiagram.jsx` |
| Boucle d'ambiance | `data-ambient` | animations suspendues sans `data-in-view` | `Hero.jsx`, `ExpertiseIllustration.jsx`, marquees |
| Présence | `data-presence=""`, `"pop"`, `"shake"` | entrée 380 ms, apparition à rebond, secousse 420 ms | `ContactForm.jsx` |
| Menu plein écran | `.pm-menu` + `data-open`, `--menu-x`, `--menu-y`, `[data-menu-item]` + `--i` | cercle `clip-path` 800 ms, liens 600 ms à `220 + i × 60` ms | `Navbar.jsx` |
| Hamburger | `.pm-burger` (3 `<span>`) dans un `[aria-expanded]` | morphose en croix, 380 ms | `Navbar.jsx` |
| Cartes empilées | `.pm-stack` + `--stack-top`, `--stack-offset`, `--i` | `position: sticky` décalée | non utilisé |
| Pression | `.pm-press` | `scale: 0.97` à l'appui | non utilisé |
| Masquage visuel | `.pm-sr-only` | texte réservé aux lecteurs d'écran | composants du kit |
| Pause du bandeau | `.pm-marquee[data-paused]` | met le bandeau en pause | non utilisé |
