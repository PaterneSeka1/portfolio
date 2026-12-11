# Paterne Motion Kit — guide d'intégration

Installer le kit dans un autre projet React ou Next.js, le configurer par profil et préparer son extraction en paquets. Les API détaillées sont dans [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md) ; ce guide ne les répète pas.

Le kit n'est **pas publié** : l'intégration se fait aujourd'hui par copie de fichiers.

## Prérequis

| Élément | Exigence | Pourquoi |
| --- | --- | --- |
| React | 19 (le portfolio utilise 19.2.0) | `useSyncExternalStore`, `ref` passée comme prop aux composants `as` |
| Next.js | 16 App Router, **optionnel** | seulement pour `MotionObserver` (`usePathname`) et pour `PageTransition` (React canary embarqué) |
| TypeScript | `allowImportingTsExtensions` + `noEmit`, ou un bundler qui résout `.ts` / `.tsx` | les imports internes portent l'extension (D-08) |
| CSS | un bundler qui accepte `@import` en CSS | `styles/index.css` |
| Tailwind | **non requis** | les styles du kit sont en CSS pur |
| Bibliothèque d'animation | aucune | D-01 |

## Installation

### 1. Fichiers à copier

Copier tout le dossier `app/_components/motion/` vers le projet cible (par exemple `src/motion/`) :

```text
motion/
  index.ts                  barrel (sans les adaptateurs Next)
  core/                     tokens, profils, presets, utilitaires, boucle, MotionProvider, MotionPreferences, MotionObserver (Next)
  hooks/                    useMotion, usePageVisibility, useInViewport
  text/ scroll/ interactions/ transitions/ visuals/ feedback/
  styles/                   index.css + motion, text, interactions, scroll, transitions
```

Les deux fichiers à la racine (`MotionObserver.jsx`, `PointerTilt.jsx`) ne sont que des réexportations pour d'anciens imports du portfolio : inutiles ailleurs.

Ne pas copier : `app/globals.css` (styles propres au portfolio), `shared/ui/primitives.jsx` (`Reveal`, `SectionHeader` du portfolio) ni le laboratoire.

### 2. Styles

Importer une fois, dans la feuille globale ou le layout racine :

```css
@import "./motion/styles/index.css";
```

Ou fichier par fichier si seule une partie du kit sert (`motion.css` est toujours requis : tokens, profils, préférences, révélations, filet de sécurité).

Adapter ensuite les variables de thème (voir [Personnalisation](#personnalisation)).

### 3. Script de démarrage et `<html>`

`motionBootScript()` doit s'exécuter **avant la première peinture**, en haut de `<body>`. Il écrit des attributs sur `<html>` que React ne connaît pas : d'où `suppressHydrationWarning`.

```jsx
// app/layout.jsx (Next.js App Router)
import "./globals.css"
import MotionProvider from "@/motion/core/MotionProvider"
import MotionObserver from "@/motion/core/MotionObserver"
import PageTransition from "@/motion/transitions/PageTransition"
import { motionBootScript } from "@/motion/core/motion.utils"

export default function RootLayout({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: motionBootScript() }} />
        <MotionProvider profile="immersive">
          <main id="main">
            <PageTransition>{children}</PageTransition>
          </main>
          <MotionObserver />
        </MotionProvider>
      </body>
    </html>
  )
}
```

`motionBootScript({ intro: false })` n'écrit jamais `data-intro` : à utiliser si le projet n'a pas d'`IntroSequence`.

Sans ce script, les attributs n'apparaissent qu'après l'hydratation (`MotionProvider` les synchronise) : aucun contenu n'est perdu, mais les éléments visibles d'emblée peuvent apparaître puis s'animer.

### 4. MotionProvider

Un seul fournisseur, à la racine, avec le profil choisi. Ses enfants restent des Server Components (wrapper `display: contents`). `useMotionProfile()` et `useReducedMotion()` fonctionnent aussi sans fournisseur, avec des replis différents (voir le catalogue).

### MotionObserver

`core/MotionObserver.jsx` est l'**adaptateur Next** : il relance son balayage à chaque changement de `usePathname()` et marque l'intro comme jouée après la première navigation cliente.

- **Next.js App Router** : `<MotionObserver />` une fois, en fin de layout.
- **React sans routeur Next (Vite, Remix, etc.)** : **aucune version n'existe aujourd'hui ; elle est à écrire.** Le fichier n'utilise `next/navigation` que pour `pathname`. La version React devra recevoir ce changement de page autrement (prop `routeKey`, ou écoute de `popstate` et des navigations du routeur utilisé). Tout le reste (IntersectionObserver, MutationObserver, balayage, bfcache) est indépendant du routeur. Avant cette version, une application monopage sans changement d'URL peut tester l'adaptateur en fournissant un faux `next/navigation`, mais ce n'est pas une solution supportée.
- **Sans aucun observateur** : `SplitText trigger="load"`, `RollingText`, `IntroSequence`, `SuccessCheck`, les interactions et `ScrollScene` fonctionnent ; les révélations au défilement (`data-reveal`, `trigger="view"`, `AnimatedSVG`) ne se déclenchent pas et ne deviennent visibles qu'au bout des 2,5 s du filet de sécurité CSS.

### 5. PageTransition et SharedElement

- `PageTransition` enveloppe le contenu qui change entre les pages, **pas** l'en-tête ni le pied de page (ils restent stables pendant la transition).
- Il repose sur `React.ViewTransition`, présent dans le React canary embarqué par Next.js 16. Avec React stable, il rend ses enfants sans transition : aucune erreur, aucun effet.
- `SharedElement name="…"` sur l'élément d'origine **et** sur l'élément d'arrivée, avec le même nom. Le nom doit être unique sur chaque page : construire le nom à partir d'un identifiant stable (`project-${slug}`) et ne rendre qu'une fois le même objet par page.

## Personnalisation

| Levier | Où | Exemple |
| --- | --- | --- |
| Thème | `--pm-accent`, `--pm-accent-strong`, `--pm-surface`, `--pm-on-surface`, `--pm-line` sur `:root` | `:root { --pm-accent: #e85d04; }` |
| Tokens | `--pm-duration-*`, `--pm-ease-*`, `--pm-distance-*`, `--pm-stagger-*` ; garder `core/motion.tokens.ts` synchronisé (test unitaire) | allonger `--pm-duration-section` |
| Profil | `MotionProvider profile`, ou `data-motion-profile` sur un sous-arbre | une zone d'administration en `professional` |
| Facteurs locaux | `--pm-scale-duration`, `--pm-scale-distance`, `--pm-scale-stagger`, `--pm-parallax`, `--pm-pointer` sur un conteneur | `style={{ "--pm-parallax": 0.5 }}` |
| Variables de composant | `--reveal-radius`, `--split-from`, `--story-dim`, `--spot-size`, `--intro-bg`, `--intro-fg`, `--path-length`, `--stack-top`, `--stack-offset`, `--menu-x`, `--menu-y` | `style={{ "--reveal-radius": "1rem" }}` |
| Presets | `preset` de `ScrollReveal` ; options explicites prioritaires | `preset="card" duration={500}` |
| Classes | toutes les props `className` sont ajoutées, jamais remplacées | `className="card"` |

### Ce qu'un profil change réellement

| Effet | Suit le profil | Détail |
| --- | --- | --- |
| Révélations (`data-reveal`, `data-reveal-children`), `SplitText` | oui | durée, distance, décalage × facteurs |
| Courbe d'entrée `--pm-ease-enter` | oui | `playful`, `professional`, `minimal` |
| `Parallax`, `PointerTilt` | oui | `--pm-parallax`, `--pm-pointer` |
| Profil `reduced` | oui | `allowed = false` : aucun mouvement |
| `MagneticButton`, `CustomCursor`, `SpotlightCard` | **non** | ne lisent pas `--pm-pointer` |
| Boucles (`InfiniteMarquee`, `data-ambient`) | **non** | le champ `ambient` n'est lu nulle part |
| `IntroSequence` | **non** | le champ `intro` n'est lu nulle part ; utiliser `motionBootScript({ intro: false })` ou ne pas rendre le composant |
| Durées fixes (`RollingText` 450 ms, menu 800 ms, intro, transitions de pages, `data-presence`, `SuccessCheck`) | **non** | valeurs écrites en dur dans le CSS |

Le tableau de MOTION_SYSTEM.md § 6 décrit l'intention ; ce tableau décrit l'état du code. Les écarts sont listés dans [CHANGELOG.md](CHANGELOG.md#non-publié--à-venir).

## Règles d'intégration

1. **Une révélation et un survol ne touchent jamais la même propriété du même élément** (D-04). Les révélations animent `translate`, `scale`, `filter`, `clip-path`, `opacity`. Les utilitaires Tailwind v4 `translate-*` et `scale-*` utilisent justement `translate` et `scale` : placer le survol sur un enfant ou un parent, ou utiliser `transform`.
2. **`data-reveal="image"` anime aussi l'enfant direct** (`scale` 1,15 → 1) : ne pas mettre de zoom au survol sur cet enfant direct.
3. **`view-transition-name` unique par page** (`SharedElement`) ; un doublon annule l'animation.
4. **Un seul `MotionProvider`, un seul `MotionObserver`, un seul `CustomCursor`, un seul `motionBootScript`** par document.
5. **Toujours préfixer un nouvel état masqué par `:root[data-motion-active]`**, sans quoi le contenu reste caché sans JavaScript ou en mouvement réduit.
6. **Les boucles portent `data-ambient`** pour être suspendues hors écran.
7. **Masque de mots (`SplitText`) ou masque de bloc (`data-reveal="mask"`), jamais les deux** sur le même élément.
8. **Valeurs réelles uniquement** pour `AnimatedCounter` ; `SuccessCheck` seulement après une réponse serveur réussie.
9. **Textes fournis par l'application** : le kit ne contient aucun libellé (D-09).
10. **Pas de détournement du défilement** : pas de bibliothèque de défilement doux (D-02).

## Exemples par profil

Le même bloc sert dans les cinq contextes : seul le profil change, plus une ou deux props quand l'usage l'exige. Aucune implémentation n'est dupliquée.

```jsx
// components/Feature.jsx — Server Component partagé
import MaskedText from "@/motion/text/MaskedText"
import ScrollReveal from "@/motion/scroll/ScrollReveal"
import MagneticButton from "@/motion/interactions/MagneticButton"

export default function Feature({ title, items, cta, magnetic = true }) {
  const button = <a href={cta.href} className="btn">{cta.label}</a>
  return (
    <section>
      <MaskedText as="h2" text={title} />
      <ul>
        {items.map((item, i) => (
          <ScrollReveal as="li" key={item.id} preset="card" index={i}>{item.label}</ScrollReveal>
        ))}
      </ul>
      {magnetic ? <MagneticButton>{button}</MagneticButton> : button}
    </section>
  )
}
```

| Contexte | Profil | Réglage | Différences visibles |
| --- | --- | --- | --- |
| Portfolio | `cinematic` | `motionBootScript()` + `IntroSequence` sur l'accueil | durées de référence (titres 950 ms, sections 720 ms), parallaxe et inclinaison pleines |
| Site vitrine | `immersive` | `IntroSequence` facultatif | durées × 0,85, distances × 0,8, parallaxe 0,7 |
| Application pédagogique | `playful` | — | durées × 0,75, courbe d'entrée à léger rebond, parallaxe 0,5 |
| Application métier | `professional` | `motionBootScript({ intro: false })`, `<Feature magnetic={false} />`, pas de `InfiniteMarquee` | durées × 0,55, distances × 0,4, pas de parallaxe |
| Tableau de bord | `minimal` | idem `professional`, pas de `CustomCursor`, révélations réservées aux zones qui apparaissent | durées × 0,4, distances × 0,2 : retours visuels seulement |

```jsx
// Tableau de bord : même composant, autre profil
<MotionProvider profile="minimal">
  <Feature title="Indicateurs" items={items} cta={cta} magnetic={false} />
</MotionProvider>
```

Pour mélanger les profils dans une même application (site public `cinematic`, espace d'administration `professional`), poser `data-motion-profile="professional"` sur le conteneur de l'espace : les facteurs CSS sont hérités. Le profil JS du fournisseur, lui, reste unique.

## Préparation de l'extraction

Rien n'est publié et aucun paquet n'est créé à ce stade. Cette section fixe la cible.

### Architecture cible

```text
paterne-motion-kit/
  packages/
    core/          tokens, profils, presets, utilitaires purs, boucle, motionBootScript   (aucune dépendance)
    react/         MotionProvider, MotionPreferences, hooks, composants texte, défilement,
                   interactions, visuels, retours, IntroSequence, MotionObserver React (à écrire)
    next/          MotionObserver (usePathname), PageTransition, SharedElement
    styles/        index.css et les cinq feuilles
  apps/
    playground/    version autonome du Motion Lab
    documentation/ ce catalogue, la cartographie et ce guide
  examples/
    cinematic/ immersive/ playful/ professional/ minimal/
```

### Frontières actuelles

`tests/motion/motion-independence.test.mjs` garantit, pour chaque fichier `.ts`, `.tsx`, `.js`, `.jsx` du kit :

- import relatif : uniquement à l'intérieur du kit ;
- import `next/*` : uniquement dans `core/MotionObserver.jsx` et `transitions/PageTransition.jsx` ;
- autres paquets : uniquement `react` ;
- aucune mention de Prisma, `lib/db`, dictionnaires ni de données de l'application.

Limites du test : il ne lit que les formes `from "…"` (ni `import "…"` sans liaison, ni `import()` dynamique) et ne parcourt pas les fichiers CSS. `PageTransition.jsx` est autorisé à importer `next/*` mais ne le fait pas : il dépend en réalité de la version de React, pas de Next.

Correspondance fichier → paquet : `core/*.ts` → `core` ; `core/MotionProvider.tsx`, `core/MotionPreferences.tsx`, `hooks/`, `text/`, `scroll/`, `interactions/`, `visuals/`, `feedback/`, `transitions/IntroSequence.tsx` → `react` ; `core/MotionObserver.jsx`, `transitions/PageTransition.jsx` → `next` ; `styles/` → `styles`.

### Dépendances

| Paquet | Obligatoires | peerDependencies envisagées | Optionnelles |
| --- | --- | --- | --- |
| `core` | aucune | — | — |
| `react` | `core` | `react >= 19` | `styles` (fortement recommandé) |
| `next` | `core`, `react` | `react >= 19`, `next >= 16` | — |
| `styles` | aucune | — | — |

`PageTransition` exige un React qui expose `ViewTransition` (canary aujourd'hui) : à documenter comme condition d'exécution, pas comme dépendance.

### Compatibilité SSR

| Élément | Comportement serveur |
| --- | --- |
| Fonctions de `core` | pures, sans `window` (sauf `motion.loop.ts`, à n'appeler que dans un effet) |
| Composants serveur (`SplitText`, `MaskedText`, `RollingText`, `ScrollReveal`, `InfiniteMarquee`, `AnimatedSVG`, `SuccessCheck`, `IntroSequence`) | HTML complet, aucun JS |
| Îlots client | rendu initial statique : `useReducedMotion` vaut `true`, `useInViewport` et `useFinePointer` `false`, `AnimatedCounter` affiche la valeur finale |
| `<html>` | attributs écrits avant hydratation : `suppressHydrationWarning` obligatoire |

### Versionnement

- **SemVer** : `MAJEUR.MINEUR.CORRECTIF`. Tant que la version est `0.x`, une version mineure peut contenir une rupture, toujours signalée dans le changelog.
- Est une **rupture** : retrait ou renommage d'un export, d'une prop, d'un attribut `data-*`, d'une variable `--pm-*` ou d'une classe `pm-*` ; changement d'unité ; changement de valeur par défaut qui modifie le rendu ; hausse d'une peerDependency.
- Est **mineur** : nouvel export, nouvelle prop optionnelle, nouveau profil ou preset, nouvelle variable CSS.
- Est **correctif** : correction sans changement d'API ni de rendu attendu.
- Les quatre paquets partagent le même numéro de version.

### Dépréciation

1. Version mineure N : l'ancien nom reste disponible, marqué `@deprecated` dans le code et dans le changelog, avec son remplaçant. Exemple existant : les réexportations `MotionObserver.jsx` et `PointerTilt.jsx` à la racine du kit.
2. En développement uniquement, un `console.warn` unique par session peut signaler l'usage.
3. Retrait au plus tôt à la version majeure suivante (ou mineure suivante tant que la version est `0.x`), annoncé dans la section « Supprimé ».

### Ruptures et guide de migration

Chaque rupture est documentée dans `CHANGELOG.md` (section « Modifié » ou « Supprimé », préfixe **RUPTURE**) et dans un fichier `MIGRATION.md`, selon le squelette suivant :

```markdown
## Migrer de X.Y vers X+1.0

### Résumé
- Ce qui change, pour qui, en une phrase par rupture.

### Étapes
1. Mettre à jour les paquets : …
2. Remplacer `ancienNom` par `nouveauNom` : avant / après.
3. Mettre à jour les variables CSS : tableau ancien → nouveau.

### Vérifications
- Tests à relancer (unitaires, indépendance, E2E « reduced motion »).
- Contrôle visuel : pages et effets concernés.

### Retour arrière
- Version précédente à réinstaller, éléments à restaurer.
```

## V2 — Showcase, moteurs optionnels et installation sélective

### Ce que coûte chaque niveau d'usage

| Usage | Fichiers | Dépendances | JS chargé |
| --- | --- | --- | --- |
| Boutons, révélations, texte (V1) | `core/`, `hooks/`, `text/`, `interactions/`, `styles/` | React | Kit seul |
| + vélocité (marquee, skew) | `core/motion.velocity.ts`, `text/VelocityMarquee.tsx` | — | Module sans dépendance, inclus dans le bundle de la page |
| + scènes scrubbées (Hero épinglé, cartes empilées, galerie) | `engines/gsap-adapter.ts`, `scenes/*` | `gsap` (optionnel) | GSAP + ScrollTrigger dans un chunk **différé**, seulement si une scène est montée et autorisée |
| + défilement inertiel | `engines/smooth-scroll.tsx` | `lenis` (optionnel) | Chunk différé, pointeur fin uniquement |
| + WebGL | `engines/webgl-adapter.ts`, `backgrounds/ShaderBackground.tsx`, `backgrounds/shaders.ts` | — | Module sans dépendance, contexte créé après l'idle (poids mesuré : `V2_PERFORMANCE_REPORT.md`) |

Le test `tests/motion/motion-independence.test.mjs` garantit que `gsap` et `lenis` ne sont importés que par leur adaptateur, et uniquement par `import()` dynamique.

### Activer le profil showcase

```jsx
// layout (Server Component)
<script dangerouslySetInnerHTML={{ __html: motionBootScript({ pin: true }) }} />
<MotionProvider profile="showcase">
  {children}
  <SmoothScroll />   {/* optionnel */}
  <ToneShift />      {/* optionnel, adaptateur Next */}
</MotionProvider>
```

`pin: true` pose `html[data-pin]` avant la première peinture (écrans ≥ 1024 px, niveau ≠ lightweight) : les scènes épinglées ont leur mise en page finale dès le premier rendu.

### Décrire une scène épinglée depuis un Server Component

```jsx
import ScrollSequence from "@/motion/scenes/ScrollSequence"
import { seq } from "@/motion/scenes/sequence"

<ScrollSequence length={120}>
  <h2 {...seq({ at: 0, dur: 0.4, to: { xPercent: -30, opacity: 0.2 }, label: "titre" })}>Titre</h2>
  <ul {...seq({ at: 0.3, dur: 0.4, targets: "li", stagger: 0.05, from: { y: "40vh", opacity: 0 } }, { initial: "hidden" })}>
    …
  </ul>
</ScrollSequence>
```

Règles : une scène épinglée par écran ; longueur 80–180 vh ; jamais de texte long dans un élément qui disparaît ; liens et CTA atteignables (le focus ramène au début de la scène).

### Exemples de réutilisation (données fictives)

| Projet type | Profil | Ce qui est utilisé |
| --- | --- | --- |
| Portfolio créatif | showcase | Tout : Hero épinglé, cartes empilées, galerie, shader, Lenis |
| Site vitrine / événementiel | immersive | `StackedCards`, `VelocityMarquee`, `ScrollTextFill`, `BorderBeam` ; pas de pin ni de WebGL |
| Application pédagogique (ex. académie, plateforme scoute) | playful | `ScrollTextFill` pour les consignes courtes, `Pin3D` pour les modules, `VelocityMarquee` ; GSAP non chargé |
| Application chorale / associative | immersive | `HorizontalGallery` (répertoire, événements), `HolographicCard` |
| Application métier | professional | V1 seulement (révélations, feedback) : aucun moteur optionnel |
| Dashboard | minimal | Feedback, compteurs ; aucune scène |

Le registre (`registry/motion.registry.ts`, `V2_REGISTRY.md`) indique pour chaque animation : fichiers, dépendances obligatoires / optionnelles, compatibilité, licence et profil recommandé — c'est la base d'une future commande `npx paterne-motion add <id>`.
