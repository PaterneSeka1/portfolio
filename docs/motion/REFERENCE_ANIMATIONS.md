# Catalogue des animations de référence

> Audit comportemental de deux portfolios de référence, mené pour reproduire des **comportements** de motion design.
> Il ne s'agit pas de reprendre leur identité graphique ni leurs contenus : aucun texte, visuel ni capture de ces sites n'est versionné dans ce dépôt.

## 0. En-tête

| Élément | Valeur |
| --- | --- |
| Date | 2026-11-26 |
| Site 1 (R1) | `https://www.elmachhoune.me/` (+ page `/achivements`) |
| Site 2 (R2) | `https://nenefofana.up.railway.app/` (+ page `/bio/`) |
| Outillage | Playwright 1.65.1, Chromium headless shell, scripts CommonJS (hors dépôt) |
| Viewports | Desktop 1440×900 · Mobile 390×844 (`isMobile`, `hasTouch`, DPR 2) · Tablette 768×1024 (tactile) · Desktop avec `reducedMotion: 'reduce'` |
| Méthode | Captures toutes les ~80 à 200 ms pendant l'intro ; `document.getAnimations()` (timing, keyframes, cible) à chaque frame ; styles calculés et inline avant, pendant et après chaque interaction ; défilement à la molette par pas de 150 px avec pause de 220 ms, puis défilement rapide vers le bas et vers le haut ; survols mesurés ; navigation interne, retour arrière ; Tab ; rechargement et nouvel onglet ; vidéos `recordVideo`. En complément : lecture des CSS et JS **servis publiquement** (feuilles inline, chunks) pour confirmer les valeurs exactes. |
| Artefacts | `/tmp/claude-1000/-home-vdm-employee-code-portfolio/6655c97c-6e20-4861-af07-7baaf8c43833/scratchpad/ref/site1|site2/` (captures, planches, vidéos .webm, journaux JSON). Ils sont hors dépôt et temporaires. |

### Convention

- **[Confirmé]** : observé ou mesuré dans le navigateur, ou lu tel quel dans le CSS/JS servi par le site. La source est précisée quand elle est utile : *(mesuré)* ou *(code)*.
- **[Hypothèse]** : déduction non vérifiée directement.

### Limites et blocages

- Navigateur headless : la cadence des captures est irrégulière (environ 80 à 250 ms selon la charge, car `getAnimations()` est coûteux). Les durées fines proviennent donc de `getTiming()` et du code, pas du comptage de frames.
- Le défilement par molette est synthétique (`mouse.wheel`), sans inertie de trackpad. Sur mobile, le défilement a été simulé par `scrollBy`, pas par un vrai geste tactile.
- R1 : les liens projets sont externes et n'ont pas été suivis. Seule la page interne `/achivements` a été visitée. L'autoplay de son carrousel (`setInterval(…, 5000)` présent dans le code) n'a pas été observé dans la durée.
- R2 : seules les pages `/` et `/bio/` ont été parcourues. Les styles des pages `/articles/`, `/medias/` et `/contact/` (lignes `.arow`, filtres, vidéos) ne sont connus que par le CSS **[Confirmé (code)]**, sans observation visuelle. Aucun formulaire n'a été soumis.
- Aucun blocage d'accès : les deux sites ont répondu en HTTP 200.

---

## 1. Stack identifiée

### Site 1 — R1

| Élément | Statut | Preuve |
| --- | --- | --- |
| Next.js (App Router, bundler Turbopack) | [Confirmé] | `meta generator=Next.js`, `self.__next_f`, chunks `/_next/static/immutable/chunks/turbopack-*.js` |
| Tailwind CSS | [Confirmé] | Classes utilitaires, `animate-[spin_2s_linear_infinite]`, keyframes `enter`/`exit` de tailwindcss-animate |
| Motion (framer-motion v11/12, API `useAnimate`, `useScroll`, `AnimatePresence`) | [Confirmé] | Les animations WAAPI (`Animation`, `ease-out`) sont produites par `useAnimate`. Le chunk lib contient `whileInView`, `stiffness`, `layoutId` et `reducedMotion`. |
| Composants « Aceternity UI » : `FloatingNav`, `TextGenerateEffect`, `Spotlight`, `PinContainer`, `InfiniteMovingCards`, `MovingBorder`, `CanvasRevealEffect`, `AnimatedTestimonials` | [Confirmé] | Noms d'export présents dans les chunks applicatifs |
| WebGL (canvas monté au survol pour `CanvasRevealEffect`) | [Confirmé] | Un `<canvas>` de 382×558 apparaît au survol et disparaît à la sortie |
| three.js / React Three Fiber | [Hypothèse] | `window.THREE` est absent. Aucun nouveau script n'est chargé au survol, ce qui laisse penser que le moteur WebGL est déjà inclus dans un chunk. |
| GSAP, ScrollTrigger, Lenis, Locomotive | [Confirmé] absents | Aucune variable globale, aucune chaîne dans les chunks, pas de classe `html.lenis` |
| Défilement des ancres | [Confirmé] | `scroll-behavior: smooth` natif |
| Police | [Confirmé] | Inter variable (100–900) via `next/font` |
| Base | [Hypothèse] | Structure très proche d'un template public « portfolio Next.js + Aceternity » (hero spotlight, bento, projets « pin », témoignages défilants, expériences à bordure mobile, « approach » en canvas reveal) |

### Site 2 — R2

| Élément | Statut | Preuve |
| --- | --- | --- |
| Astro avec `ClientRouter` (View Transitions API et repli) et préchargement des liens | [Confirmé] | `_astro/ClientRouter.astro_*.js`, `prefetch.*.js`, attributs `data-astro-transition-persist/scope` |
| JavaScript vanilla d'environ 7,7 Ko pour tout le motion | [Confirmé] | `Base.astro_*.js` : rAF, `IntersectionObserver`, classes d'état |
| CSS natif (transitions, `clip-path`, `position: sticky`, custom properties) | [Confirmé] | Feuille inline. Tokens `--ease: cubic-bezier(.22,.8,.2,1)` et `--io: cubic-bezier(.77,0,.18,1)` |
| GSAP, Lenis, Motion, three.js | [Confirmé] absents | Aucune variable globale, aucun canvas, `scroll-behavior: auto` |
| Polices | [Confirmé] | Archivo Variable (axe `wdth`, utilisé à `font-stretch: 125%`) et Newsreader Variable (`opsz`, italique) |
| Classes d'état sur `<html>` | [Confirmé] | `js`, `has-cur`, `no-loader`, `ready`, `scrolled` |
| Mémoire de visite | [Confirmé] | `sessionStorage['nf-vu']='1'` |

---

## 2. Catalogue — Site 1 (R1)

> Valeurs par défaut de Motion : `easeOut` = `cubic-bezier(0, 0, .58, 1)` et `easeInOut` = `cubic-bezier(.42, 0, .58, 1)`.
> Valeur par défaut de Tailwind `transition` : `cubic-bezier(.4, 0, .2, 1)`.

### R1-01 · Apparition après hydratation (pas de preloader)
- **Page / section** : `/` · global.
- **Objectif** : afficher la page directement, sans écran d'attente.
- **Déclencheur** : chargement. [Confirmé (mesuré)] La première frame capturée, à environ 1,4 s, est uniforme et sombre. La page complète est visible à environ 1,8 s dans nos conditions réseau.
- **États** : fond sombre → contenu SSR visible d'un coup → animations d'intro (R1-02, R1-03).
- **Durée / délai / easing** : pas d'animation de transition. [Confirmé]
- **Mobile** : à 400 ms, rendu transitoire à une largeur non mobile, puis mise en page mobile. [Confirmé (capture)] Ce point est probablement un artefact.
- **Reduced motion** : identique. [Confirmé]
- **Techno / reproduction** : SSR Next.js. Rien à reproduire.
- **Priorité / perf** : P3 / nul. **Fidélité** : sans objet.

### R1-02 · « Text generate » : apparition des mots du titre en fondu
- **Page / section** : `/` · hero, ligne de titre (environ 18 mots).
- **Objectif** : titre qui « s'écrit » au rythme de la lecture.
- **Déclencheur** : montage du composant après hydratation. Rejoué à chaque remontage, par exemple au retour depuis une autre page. [Confirmé]
- **États** : chaque `<span>` de mot passe de `opacity:0` à `opacity:1`. Les 4 premiers mots sont blancs, la suite est violette. [Confirmé (mesuré)]
- **Durée** : 2000 ms par mot · **Stagger** : 200 ms (`stagger(0.2)`) · **Fin** : environ 5,4 s pour 18 mots · **Easing** : `ease-out` WAAPI, soit `easeOut` de Motion. [Confirmé (mesuré + code)]
- **Transformations / masques** : aucun, opacité seule. [Confirmé]
- **Mobile** : identique. **Reduced motion** : **non respecté**, 39 animations WAAPI toujours actives. [Confirmé]
- **Techno** : Motion `useAnimate` avec `animate("span", {opacity:1}, {duration:2, delay:stagger(0.2)})`. [Confirmé (code)]
- **Reproduction** : découper le titre en mots et appliquer une transition CSS d'opacité avec `transition-delay: calc(var(--i) * 120ms)`, ou utiliser `stagger` de Motion. Je recommande d'accélérer : 600 à 800 ms par mot et un stagger de 60 à 90 ms, car l'original met plus de 5 s à se terminer.
- **Priorité** : P1 · **Perf** : faible (opacité composée). **Fidélité visée** : moyenne, en accélérant le tempo.
- **Portfolio** : sous-titre du hero. **Motion Kit** : primitive `TextReveal` en mode `fade-words`.

### R1-03 · Spotlight (halos lumineux d'arrière-plan)
- **Section** : hero, 3 SVG flous.
- **Déclencheur** : chargement, une seule fois, avec `animation-fill-mode: forwards`. [Confirmé]
- **États** : `translate(-72%,-62%) scale(.5); opacity:0` → `translate(-50%,-40%) scale(1); opacity:1`. [Confirmé (code)]
- **Durée** : 2000 ms · **Délai** : 750 ms · **Easing** : `ease`. [Confirmé]
- **Mobile** : présent. **Reduced motion** : non respecté. [Confirmé]
- **Techno** : keyframes CSS `spotlight`.
- **Reproduction** : CSS pur, avec désactivation sous `prefers-reduced-motion`.
- **Priorité** : P2 · **Perf** : moyenne, car les grands SVG flous sont coûteux à peindre. À rasteriser ou à remplacer par un `radial-gradient`.
- **Motion Kit** : `AmbientLight` (entrée unique).

### R1-04 · Bouton à bordure conique rotative
- **Section** : CTA du hero, plus 2 boutons ailleurs (5 instances).
- **Déclencheur** : animation permanente.
- **États** : un `span` en `inset:-1000%` porte un `conic-gradient`. Il tourne de 0 à 360°, et seul 1 px reste visible grâce au `padding:1px` et à l'`overflow:hidden`. [Confirmé (code + mesuré)]
- **Durée** : 2000 ms en boucle, `linear`. **Survol** : aucun changement mesuré. [Confirmé]
- **Reduced motion** : non respecté. [Confirmé]
- **Reproduction** : CSS. Une variante moins coûteuse utilise `@property --angle` et `conic-gradient(from var(--angle))`.
- **Priorité** : P2 · **Perf** : moyenne, car les très grands calques en rotation sont repeints en continu. **Motion Kit** : `BorderBeam`.

### R1-05 · Navigation flottante masquée au défilement (FloatingNav)
- **Section** : barre de navigation fixe en pilule centrée (`top: 40px`).
- **Déclencheur** : `useScroll().scrollY`. La barre est visible si `scrollY < 50` ou si l'utilisateur remonte. Elle est masquée quand il descend. [Confirmé (code + mesuré)]
- **États** : visible `y:0; opacity:1` ↔ masquée `y:-100px; opacity:0`. État intermédiaire mesuré à y=150 : `translateY(-50px)`, opacité 0,6. [Confirmé]
- **Durée** : 200 ms · **Easing** : défaut de Motion (tween). [Confirmé (code)]
- **Mobile / tablette** : même comportement, mêmes 4 liens en ligne, **pas de menu burger**. [Confirmé]
- **Reduced motion** : identique. [Confirmé]
- **Survol des liens** : la couleur passe de `#fafafa` à `#d4d4d4`, sans soulignement animé. [Confirmé]
- **Reproduction** : écouter le scroll en rAF, calculer la direction et basculer une classe. Transition CSS `transform .2s, opacity .2s`.
- **Priorité** : P1 · **Perf** : faible. **Motion Kit** : `useScrollDirection` + `HideOnScroll`.

### R1-06 · Défilement doux vers les ancres
- **Déclencheur** : clic sur un lien de navigation `/#about`.
- **Mesure** : `scrollY` de 0 à 955 px en environ 560 ms (relevés : 0, 0, 100, 603, 811, 888, 936, 953, 955), courbe à décélération forte. [Confirmé]
- **Techno** : `scroll-behavior: smooth` natif. [Confirmé]
- **Reproduction** : CSS natif, à désactiver sous reduced motion. Le site ne le fait pas.
- **Priorité** : P2 · **Perf** : nulle.

### R1-07 · Bandeaux défilants (marquees)
- **Sections** : pile technique (30 s) et témoignages (80 s, sens inversé).
- **États** : `translateX(0)` → `translateX(calc(-50% - .5rem))` en boucle, contenu dupliqué par clonage DOM. [Confirmé (code + mesuré)]
- **Easing** : `linear` · **Survol** : `animation-play-state: paused` sur la liste des témoignages. [Confirmé (mesuré)]
- **Masque** : `mask-image: linear-gradient(to right, transparent, white 20%, white 80%, transparent)`. [Confirmé]
- **Reduced motion** : non respecté. [Confirmé]
- **Reproduction** : CSS avec durée exposée en variable CSS (vitesses 20, 40 et 80 s), pause au survol et au focus.
- **Priorité** : P2 · **Perf** : faible (transform). **Motion Kit** : `Marquee` (props `speed`, `direction`, `pauseOnHover`).

### R1-08 · Carte projet « pin » 3D au survol
- **Section** : `#projects`, grille de 7 cartes.
- **Déclencheur** : `mouseenter` / `mouseleave`. Aucun effet au toucher. [Confirmé]
- **États** : repos `translate(-50%,-50%) rotateX(0deg)` → survol `rotateX(40deg) scale(0.8)` dans un parent en `perspective:1000px`. En parallèle, une pastille « Visit » apparaît avec un faisceau vertical et 3 anneaux concentriques animés. [Confirmé (mesuré + captures)]
- **Durée** : 700 ms · **Easing** : `cubic-bezier(.4,0,.2,1)`. La bordure passe aussi de `white/10` à `white/20`. [Confirmé (mesuré)]
- **Anneaux** : `scale 0→1`, `opacity [0, 1, .5, 0]`, 6000 ms en boucle infinie, délais 0, 2000 et 4000 ms, easing `ease-out`. **Ils tournent en permanence, même hors survol** (21 animations WAAPI pour 7 cartes). [Confirmé (mesuré)]
- **Mobile** : pas d'effet, le toucher ne déclenche rien. [Confirmé]
- **Reduced motion** : non respecté. [Confirmé]
- **Reproduction** : transition CSS sur `transform`, plus `:hover` et `:focus-within`. Les anneaux sont à lancer seulement au survol.
- **Priorité** : P2 · **Perf** : moyenne (calques 3D et boucles permanentes). **Fidélité** : la bascule vers l'arrière est spectaculaire mais réduit la lisibilité. Je conseille une version adoucie : `rotateX(12–18deg) scale(.96)`.
- **Motion Kit** : `PointerTilt` en mode `pin`.

### R1-09 · Bordure lumineuse qui parcourt les cartes d'expérience (MovingBorder)
- **Section** : `#experience`, 12 cartes en `<button>`.
- **États** : un point en `radial-gradient` de 80×80 px suit le périmètre d'un rectangle SVG arrondi (`rx 30%`) via `getPointAtLength`. Il est positionné par `translateX/Y` inline à chaque frame. [Confirmé (mesuré)]
- **Durée** : une boucle complète par carte, **aléatoire entre 10 et 19 s** (valeurs sérialisées comprises entre 10 007 et 18 869 ms). Une boucle mesurée dure environ 17,5 s. Vitesse constante (`linear`). [Confirmé]
- **Survol** : aucun changement mesuré. [Confirmé]
- **Reduced motion** : non respecté. [Hypothèse] (même moteur que les autres effets)
- **Techno** : Motion `useAnimationFrame` avec une MotionValue. [Confirmé (code)]
- **Reproduction** : CSS `offset-path: rect()` ou `@property --angle` avec un `conic-gradient` masqué, ce qui évite un rAF par carte.
- **Priorité** : P3 · **Perf** : moyenne à élevée (12 rAF en continu). **Motion Kit** : `BorderBeam` en mode `path`.

### R1-10 · Canvas reveal (cartes « expertise »)
- **Section** : bas de page, 3 cartes encadrées de croix aux coins.
- **Déclencheur** : `mouseenter` monte un `<canvas>` WebGL (matrice de points animée, couleurs fixes, `animationSpeed` de 3 et 5,1). `mouseleave` le démonte. [Confirmé (mesuré + code)]
- **États** : l'icône centrale part vers le haut (`-translate-y-4`) en disparaissant. Le titre et le texte passent de `opacity 0` à `1` avec `-translate-y-2`. Le fond se remplit de points qui apparaissent progressivement (captures à 150, 600 et 1500 ms). [Confirmé (captures)]
- **Durée** : texte et icône en 200 ms (`transition duration-200`). Le shader se remplit en environ 600 à 1000 ms. [Confirmé (captures)]
- **Mobile** : pas de survol, donc pas d'effet. [Hypothèse]
- **Perf** : élevée (contexte WebGL par carte). **Priorité** : P3.
- **Reproduction** : canvas 2D léger ou CSS (`radial-gradient` en grille plus `mask` animé), chargé paresseusement. **Motion Kit** : optionnel (`DotFieldReveal`).

### R1-11 · Pastilles « pulse »
- **États** : `opacity 1 → .5 → 1`, 2000 ms, `cubic-bezier(.4,0,.6,1)`, en boucle. Utilisées sur des squelettes de chargement et sur les indicateurs de la page `/achivements`. [Confirmé]
- **Priorité** : P3. Tailwind `animate-pulse`.

### R1-12 · Pile d'images et texte flouté (page `/achivements`)
- **Déclencheur** : montage de la page et navigation précédent / suivant. Autoplay de 5 s prévu dans le code, non observé. [Confirmé (code)] / [Hypothèse] (autoplay)
- **Images** : `initial {opacity:0, scale:.9, z:-100, rotate:random(-10…10)}`. L'image active passe à `{opacity:1, scale:1, z:0, rotate:0, y:[0,-80,0]}` (petit saut), les autres restent à `opacity .7`, `scale .95`. Sortie `{opacity:0, scale:.9, z:100}`. 400 ms, `easeInOut`. [Confirmé (code)] La pile inclinée est visible sur les captures. [Confirmé]
- **Texte** : bloc `y:20→0` avec fondu en 200 ms. Puis chaque mot passe de `filter: blur(10px); opacity:0; y:5` à net, en 200 ms `easeInOut` avec un **stagger de 20 ms**. [Confirmé (code + capture)]
- **Priorité** : P2 (le flou par mot est intéressant) · **Perf** : moyenne (`filter: blur` par mot).
- **Motion Kit** : `TextReveal` en mode `blur-words`.

### R1-13 · Navigation entre pages
- **Déclencheur** : clic sur `/achivements`, puis retour arrière.
- **Observation** : **aucune transition de page**. Next.js remplace la route instantanément et la nouvelle page est visible à la frame suivante (environ 120 ms). Au retour, le hero est remonté, `TextGenerateEffect` se rejoue (mots partiellement transparents sur la capture) et la position revient à `/#about`. [Confirmé (captures)]
- **Priorité** : référence négative. Le portfolio cible peut faire mieux (voir R2-15).

### R1-14 · Fonds animés non observés
- Les keyframes `moveVertical`, `moveInCircle` et `moveHorizontal` (20 à 40 s, `ease`) existent dans le CSS (blobs en dégradé). **Aucune instance n'a été observée en cours d'exécution** sur la page d'accueil. [Confirmé (code)] / non observé.

### R1-15 · Clavier et focus
- Outline natif `auto 1px`, sans style dédié. Un lien d'évitement `#main-content` est présent. Les cartes « pin » n'ont pas d'équivalent au focus. [Confirmé]

---

## 3. Catalogue — Site 2 (R2)

> Tokens confirmés dans le code : `--ease: cubic-bezier(.22,.8,.2,1)`, de type expo-out très doux, utilisé pour les entrées, les survols et les reveals ; `--io: cubic-bezier(.77,0,.18,1)`, de type quart-in-out, utilisé pour les masques, les rideaux, le menu et les anneaux.

### R2-01 · Preloader avec compteur en pourcentage et barre
- **Page / section** : `/` · overlay plein écran, fond très sombre.
- **Objectif** : installer la marque et le rythme, et masquer le chargement des polices et des images.
- **Déclencheur** : première visite dans l'onglet. Le script inline met `no-loader` si `sessionStorage.nf-vu` existe ou si reduced motion est actif. [Confirmé (code + mesuré)]
- **États** : compteur de 0 à 100 %, avec une ligne de 2 px qui passe de `scaleX(0)` à `scaleX(1)` (`transform-origin: left`). Les labels en haut à gauche et à droite sont en capitales espacées (`letter-spacing .18em`). Le chiffre est en Archivo 800, `font-stretch: 125%`, avec `tabular-nums`. [Confirmé (captures + code)]
- **Durée** : 1500 ms en rAF avec `easeOutCubic` (`1-(1-t)^3`). Relevés : 0, 3, 21, 37, 49, 59, 67, 74, 81, 86, 90, 95, 97, 99, 100. [Confirmé (mesuré)]
- **Sortie** : classe `.done`, puis `clip-path: inset(0)` → `inset(0 0 100% 0)` (le rideau remonte et découvre la page par le bas) en **1000 ms avec `--io`**. `ready` est ajouté **250 ms** après `.done`, et l'overlay est retiré du DOM à 1300 ms. [Confirmé (mesuré)]
- **Mobile / tablette** : identique. **Reduced motion** : supprimé (`display:none`). [Confirmé]
- **Reproduction** : composant client, compteur en rAF, puis transition CSS `clip-path`. Mémorisation dans `sessionStorage`.
- **Priorité** : P1 · **Perf** : faible. **Fidélité** : haute.
- **Portfolio** : intro de première visite, d'une durée totale inférieure ou égale à 2,5 s. **Motion Kit** : `Preloader` (props `duration`, `onDone`, `storageKey`).

### R2-02 · Hero : lettres géantes qui montent en décalé
- **Déclencheur** : ajout de la classe `ready` sur `<html>`.
- **États** : chaque lettre du nom (4 spans) passe de `translateY(40%); opacity:0` à `translate(0,0); opacity:1`. [Confirmé (mesuré)]
- **Durée** : transform 1200 ms, opacité 900 ms · **Stagger** : 60 ms (0, 60, 120, 180) · **Easing** : `--ease`. [Confirmé (mesuré)]
- **Masque** : aucun. Les lettres sortent du bas sans clip, ce qui donne un effet de « poussée ». [Confirmé]
- **Reduced motion** : `transform:none !important`, transitions à 0,01 ms. [Confirmé]
- **Reproduction** : CSS piloté par une classe d'état, avec `transition-delay: calc(var(--i)*60ms)`.
- **Priorité** : P0 · **Perf** : faible. **Motion Kit** : `SplitReveal` en mode `rise` (lettres ou mots).

### R2-03 · Hero : portrait qui monte en se « dézoomant »
- **États** : `translateY(80px) scale(1.04); opacity:0` → `translateY(0) scale(1); opacity:1`, avec `transform-origin: 50% 100%`. [Confirmé]
- **Durée** : transform 1400 ms, opacité 1200 ms · **Délai** : 350 ms · **Easing** : `--ease`. [Confirmé (mesuré)]
- **Priorité** : P0 · **Motion Kit** : `MediaReveal` en mode `rise-zoom`.

### R2-04 · Hero : cercle tracé au trait
- **États** : un `circle` SVG avec `stroke-dasharray: 1000` passe de `stroke-dashoffset: 1000` à `0`. [Confirmé]
- **Durée** : 2400 ms · **Délai** : 900 ms · **Easing** : `--io`. [Confirmé (mesuré)]
- **Priorité** : P2 · **Perf** : faible. **Motion Kit** : `DrawStroke`.

### R2-05 · Hero : méta-texte final
- `translateY(20px); opacity:0` → `none; 1`, 1000 ms, **délai 1100 ms**, `--ease`. [Confirmé]
- **Chronologie de l'intro, en partant de `ready`** : lettres à 0–180 ms, portrait à 350 ms, cercle à 900 ms, méta à 1100 ms. Tout est terminé vers 3,3 s (fin du cercle). [Confirmé]

### R2-06 · Hero épinglé : les lettres s'écartent et le portrait recule au défilement
- **Section** : `.hero` de `170vh`, avec un enfant `.hero-pin` en `position: sticky; height: 100svh`.
- **Déclencheur** : défilement. Actif seulement après la classe `scrolled`, ajoutée 2300 ms après `ready`, ce qui évite de casser l'intro. La progression vaut `p = clamp(-rect.top / (h - innerHeight))`. [Confirmé (code + mesuré)]
- **États** : lettre `i` (0 à 3) → `--gx = (i-1.5)·p·16vw` et `--gy = -p·14vh`. À p=1, les décalages valent -24, -8, +8 et +24 vw, et -14 vh. Le portrait a `--fy = p·6vh` et `--fs = 1 - p·0,12` (scale 0,88). [Confirmé (mesuré à y = 150, 300, 450, 600 et 750)]
- **Easing** : linéaire, lié au scroll (aucune transition une fois `scrolled` actif). [Confirmé]
- **Mobile** : actif. **Reduced motion** : désactivé (pas de valeur calculée). [Confirmé]
- **Reproduction** : sticky CSS et un seul écouteur de scroll en rAF qui écrit des custom properties. Avec Motion : `useScroll({target, offset:['start start','end end']})` puis `useTransform`. Avec CSS moderne : `animation-timeline: view()`, en amélioration progressive.
- **Priorité** : P0 · **Perf** : faible (transform seul). **Motion Kit** : `ScrollScene` + `useScrollProgress`.

### R2-07 · Header masqué au défilement et couleur adaptée au fond
- **Masquage** : `.hdr.hide { transform: translateY(-100%) }` si l'utilisateur descend et que `scrollY > 300`. Le header revient dès qu'il remonte. Transition de 500 ms avec `--ease`. [Confirmé (mesuré : masqué à y=450, de retour à la première remontée)]
- **Ton** : sous la ligne y=38 px, la section `[data-tone=light]` ajoute `.light` au header, dont la couleur passe de crème à brun en 400 ms. [Confirmé (mesuré aux bascules y=1500 et y=3300)]
- **Persistance** : le header est `data-astro-transition-persist`, il ne bouge donc pas pendant les transitions de page. [Confirmé]
- **Priorité** : P0 · **Motion Kit** : `HideOnScroll` + `useSectionTone`.

### R2-08 · Section « chiffres » épinglée : diaporama piloté par le scroll
- **Section** : `#figs` de `420vh`, avec un enfant sticky de `100vh` et 5 diapositives absolues.
- **Déclencheur** : `index = floor(progress × 5)`. La diapositive active reçoit `.on`. [Confirmé (mesuré : bascules à y ≈ 2550, 3150, 3900 et 4500)]
- **Transitions par diapositive** :
  - fond du conteneur sur 4 couleurs (`data-i = index % 4`) : `background .7s --ease` ;
  - diapositive : `opacity .6s --ease` ;
  - grand chiffre : `translateY(40px) → 0` en 900 ms `--ease` ;
  - paragraphe : `translateY(30px) → 0`, opacité 0 → 1, 900 ms, délai 150 ms ;
  - photo : `clip-path: inset(100% 0 0 round 20px) → inset(0 round 20px)` (le volet monte), 1100 ms `--io`, délai 100 ms, et l'image interne passe de `scale(1.15)` à `1` en 1800 ms `--ease`. [Confirmé (code + mesuré)]
- **Compteur** : `0 → valeur` en 1100 ms rAF `easeOutQuart`, au format `fr-FR` avec espaces fines. [Confirmé (code + captures)]
- **Navigation à points** : clic sur un point, puis `scrollTo` vers le centre de la tranche correspondante (`(i+.5)/n`). Le point actif a `scale(1.2)`. [Confirmé (code)]
- **Reduced motion** : compteur instantané (200 affiché immédiatement), transitions neutralisées. [Confirmé]
- **Reproduction** : sticky et progression en rAF qui écrit l'index, transitions CSS par classe. Pas besoin de ScrollTrigger.
- **Priorité** : P0 · **Perf** : faible. **Motion Kit** : `PinnedSteps` (props `steps`, `onStep`) + `CountUp`.

### R2-09 · Reveal générique au scroll (`.rv`)
- **États** : `opacity:0; translateY(40px)` → `opacity:1; none`. [Confirmé (code)]
- **Durée** : 1000 ms `--ease` · **Délais utilitaires** : `.d1` 100 ms, `.d2` 200 ms, `.d3` 300 ms. [Confirmé]
- **Déclencheur** : `IntersectionObserver` avec `rootMargin: 0 0 -10% 0` et `threshold: .05`, une seule fois (unobserve). [Confirmé (code + mesuré : 0/12 → 12/12 en descendant, jamais rejoué)]
- **Reduced motion** : visible d'emblée. [Confirmé]
- **Défaut observé** : sur les cartes `.pitem`, la règle `.js .rv.in { transform:none }` écrase le `translateY(-8px)` du survol, si bien que la carte ne se soulève pas (seule l'ombre change). [Confirmé (mesuré)]
- **Priorité** : P0 · **Motion Kit** : `Reveal` (à corriger : séparer le transform du reveal et celui du survol, par exemple avec la propriété `translate` d'un côté et `transform` de l'autre).

### R2-10 · Titre ligne par ligne sous masque (`.mask > span`)
- **États** : `span { display:block; transform: translateY(110%) }` dans un parent masquant → `none`. [Confirmé (code)] Effet visible au chargement de `/bio/` : lignes en train de monter, coupées par le masque. [Confirmé (capture pt-06)]
- **Durée** : 1100 ms `--ease`. Le stagger s'obtient avec les classes `d1` à `d3` (100 ms). [Confirmé (code)]
- **Reduced motion** : `transform:none`. [Confirmé]
- **Priorité** : P0 · **Motion Kit** : `SplitReveal` en mode `mask-lines`.

### R2-11 · Image révélée par volet `clip-path` (bio)
- `clip-path: inset(100% 0 0 round 20px)` → `inset(0 round 20px)` en 1400 ms `--io`, délai 200 ms. L'image interne passe de `scale: 1.12` à `1` en 2000 ms `--ease`, délai 200 ms. [Confirmé (code + capture)]
- **Priorité** : P1 · **Motion Kit** : `MediaReveal` en mode `wipe-up`.

### R2-12 · Année sticky avec chiffres qui roulent et barre de progression (bio)
- **Section** : chapitres de la bio, avec à gauche une année sticky (`top: calc(50vh - 9vw)`).
- **Déclencheur** : le chapitre actif est le dernier dont le haut passe sous 55 % du viewport. [Confirmé (code)]
- **États** : chaque chiffre est une colonne de 0 à 9 décalée de `translateY(-d×10%)`, en 800 ms `--io`. Le libellé du chapitre change. La barre a `scaleX(--yp)`, `--yp` étant la progression du conteneur. [Confirmé (mesuré : 2001 → 2009 → 2023, `--yp` de 0 à 1)]
- **Mobile ≤ 900 px** : l'année devient un bandeau sticky sous le header (3,6 rem), et le libellé et la barre sont masqués. [Confirmé (code)]
- **Priorité** : P1 · **Motion Kit** : `RollingNumber` + `ScrollProgressBar`.

### R2-13 · Cartes empilées en sticky (« stack cards »)
- **Section** : `.stack-sec` (parcours).
- **États** : `.scard { position: sticky; top: calc(90px + var(--k)*22px) }`, avec une ombre `0 -20px 50px -30px #000`. Chaque carte se pose sur la précédente avec un décalage de 22 px. [Confirmé (code + captures y = 6000 à 6900)]
- **Perf** : nulle, pas de JavaScript. **Priorité** : P1. **Motion Kit** : `StackCards` (CSS seul).

### R2-14 · Curseur personnalisé : anneau qui suit avec retard, point exact
- **Déclencheur** : seulement si `(pointer:fine)` et sans reduced motion. Ajoute `has-cur`. [Confirmé]
- **États** : le point de 6 px suit la souris exactement. L'anneau de 44 px, bordure 1,5 px, suit avec un lerp **0,18 par frame** (relevés vers la cible x=900 : 407, 496, 628, 750, 799, 832, 862, 874, 883, 888, soit environ 90 % atteint en 300 ms). [Confirmé (mesuré)]
- **Survol** de `a`, `button` ou `[data-hover]` : `.big`, avec une taille de 90 px et un fond orange à 13 %, transition de 350 ms `--ease`. Sur `[data-view]`, l'anneau passe à 110 px plein avec un label (non présent sur les pages visitées). [Confirmé]
- **Mobile / tactile** : `display:none`. **Reduced motion** : désactivé. [Confirmé]
- **Perf** : faible, un seul rAF. **Priorité** : P1 · **Motion Kit** : `CursorFollower` (props `lerp`, `states`).

### R2-15 · Boutons magnétiques
- **Règle** : si la distance au centre est inférieure à 160 px, `translate(dx·0,3, dy·0,3)`. Sinon, le transform est réinitialisé. Transition `transform .4s --ease`, ce qui lisse le mouvement. [Confirmé (code + mesuré : à 150 px, cible 45 px et valeur calculée 34 px en cours de transition)]
- **Priorité** : P1 · **Perf** : un défaut à éviter, car tous les `[data-magnet]` sont mesurés par `getBoundingClientRect` à chaque `mousemove`. Il vaut mieux mettre les rectangles en cache. **Motion Kit** : `Magnetic` (props `radius: 160`, `strength: .3`).

### R2-16 · Liens de navigation à texte roulant
- **États** : dans le lien (`height:14px; overflow:hidden`), le `span` monte de 0 à `-100%` et révèle un pseudo-élément `::after { content: attr(data-t) }` placé à `top:100%`, en orange. Le lien de la page courante reste dans l'état survolé. [Confirmé (code + mesuré à mi-parcours : -12,9 px sur 14)]
- **Durée** : 450 ms `--ease`. **Priorité** : P0 · **Perf** : nulle. **Motion Kit** : `RollLink`.

### R2-17 · Transition de page en rideau à deux couches
- **Déclencheur** : navigation interne (Astro `ClientRouter`), aussi en retour arrière et avant. [Confirmé]
- **Entrée** (`astro:before-preparation`) : deux couches plein écran (orange, puis brun **80 ms plus tard**) passent de `translateY(100%)` à `0` en **550 ms `--io`**. Le chargement attend `max(fetch, 650 ms)`. [Confirmé (mesuré)]
- **Sortie** (`astro:after-swap`) : `translateY(0)` → `-100%` en **600 ms `--io`**. La couche brune part en premier, l'orange 80 ms après, ce qui laisse apparaître une bande orange. Classes réinitialisées à 700 ms. [Confirmé (mesuré : changement d'URL à environ 810 ms, fin à environ 1430 ms)]
- **Persistants** : header, curseur, rideau, menu mobile, bouton de retour en haut et toast. [Confirmé]
- **Après la transition** : la nouvelle page joue ses reveals (`.mask`, `.rv`). Le retour arrière remet `scrollY` à 0 **pendant** le rideau. [Confirmé]
- **Reduced motion** : aucun rideau, changement direct (environ 350 ms). [Confirmé]
- **Reproduction Next.js** : `useRouter` intercepté (lien custom), overlay en CSS, `await Promise.all([router.push, wait(650)])`, puis sortie. Autre option : l'API View Transitions native avec `::view-transition-*`, en amélioration progressive.
- **Priorité** : P0 · **Perf** : faible. **Motion Kit** : `PageCurtain` (couches configurables, `minDuration`).

### R2-18 · Menu mobile en cercle `clip-path`
- **Déclencheur** : bouton « MENU » (visible à 390 et 768 px). [Confirmé]
- **États** : `clip-path: circle(0 at calc(100% - 50px) 38px)` → `circle(160% at …)`, centré sur le bouton, en **800 ms `--io`**. Les liens géants passent de `translateY(30px); opacity:0` à `none` en 500 ms `--ease`, avec un **stagger de 60 ms** (0 à 240 ms). [Confirmé (mesuré + captures à 150, 400 et 900 ms)]
- **Accessibilité** : `aria-expanded`, `inert`, `aria-hidden`, `body{overflow:hidden}`, fermeture par Échap. [Confirmé (code)]
- **Priorité** : P0 (mobile) · **Motion Kit** : `CircleMenu`.

### R2-19 · Bouton « retour en haut » avec anneau de progression
- Apparaît quand `scrollY > innerHeight` : `translateY(20px); opacity:0` → `none`, 400 ms `--ease`. L'anneau SVG a `stroke-dashoffset = 182 × (1 - progress)`. [Confirmé (mesuré)]
- **Priorité** : P2 · **Motion Kit** : `ScrollProgressRing`.

### R2-20 · Micro-interactions de survol (lues dans le CSS)
- `.btn .ico` : `translateX(4px)` en 350 ms `--ease`. [Confirmé (code)]
- `.arow` (listes d'articles) : `padding-left 0 → 20px` en 500 ms, titre orange, pastille flèche qui passe à un fond orange avec `rotate(-45deg)` en 400 ms. [Confirmé (code)], non observé visuellement : il n'y a pas de `.arow` sur l'accueil.
- `.aw` (distinctions) : fond orange en `scaleY(0→1)` depuis le bas, 500 ms `--io`. [Confirmé (code)]
- `.eng` (accordéon) : `grid-template-rows: 0fr → 1fr` en 600 ms `--ease`, icône `+` à `rotate(45deg)`. [Confirmé (code)]
- `.vid` (vignettes vidéo) : défilement horizontal `scroll-snap`, `scrollBy(±80 %)` en mode smooth. [Confirmé (code)]
- **Priorité** : P1 (accordéon `grid-rows`, remplissage `scaleY`) · **Motion Kit** : `FillHover`, `Accordion`.

### R2-21 · Clavier
- `:focus-visible { outline: 2px solid orange; outline-offset: 3px }`. L'ordre de tabulation suit logo → Bio → Articles → Médias → Contact. [Confirmé (mesuré)]

### R2-22 · Visite répétée
- Rechargement dans le même onglet : **pas de loader**, l'intro du hero est rejouée seule (lettres et portrait, capture à 150 ms). Nouvel onglet : loader de nouveau, car `sessionStorage` est propre à chaque onglet. [Confirmé (mesuré)]

---

## 4. Rythme et signature

### Site 1 — « tech showcase » à effets juxtaposés
- **Tempo** : lent et continu. Beaucoup de boucles infinies (spin 2 s, marquees de 30 à 80 s, anneaux 6 s, bordures de 10 à 19 s), avec environ 30 à 50 animations actives en permanence. [Confirmé (mesuré)]
- **Courbes dominantes** : `ease-out` de Motion, `linear` pour les boucles, `cubic-bezier(.4,0,.2,1)` de Tailwind pour les survols.
- **Durées typiques** : 200 ms (nav, micro-interactions), 700 ms (cartes), 2000 ms (texte, spotlight).
- **Staggers** : 200 ms par mot (lent), 20 ms par mot pour le flou.
- **Immersion** : vient de la profondeur (3D pin, WebGL, halos) et de la densité d'effets. Le défilement n'est pas chorégraphié : aucun reveal au scroll, aucun pin, aucune parallaxe. La navigation se fait sans transition, et reduced motion n'est pas respecté.

### Site 2 — « éditorial chorégraphié »
- **Tempo** : séquencé et intentionnel. Intro d'environ 1,5 s (compteur), puis 1 s de rideau, puis 3,3 s de cascade. Ensuite, chaque section a **une** idée de scroll (pin, sticky, stack). Il n'y a presque aucune boucle infinie. [Confirmé]
- **Courbes dominantes** : `cubic-bezier(.22,.8,.2,1)` pour les entrées et survols, `cubic-bezier(.77,0,.18,1)` pour les masques, rideaux et menus.
- **Durées typiques** : 350 à 500 ms (survols), 900 à 1200 ms (reveals), 1400 à 2400 ms (médias et traits).
- **Staggers** : 60 ms (lettres, menu), 80 ms (couches du rideau), 100 ms (utilitaires `d1` à `d3`).
- **Distances** : 20, 30, 40 et 80 px, plus 40 % ou 110 % pour les éléments masqués.
- **Immersion** : vient de la continuité. Le loader devient rideau puis hero, les éléments persistent entre les pages, le header s'adapte à la teinte des sections, les sections changent de couleur pendant le pin, les chiffres comptent, et le curseur suit avec inertie. Le tout tient en environ 8 Ko de JavaScript, sans bibliothèque, et respecte reduced motion.

---

## 5. Effets à reproduire en priorité

| # | Effet (réf.) | Paramètres recommandés | Techno conseillée | Prio |
| --- | --- | --- | --- | --- |
| 1 | Tokens d'easing (R2) | `--ease-out: cubic-bezier(.22,.8,.2,1)` · `--ease-io: cubic-bezier(.77,0,.18,1)` · durées `--d-xs 200`, `--d-s 450`, `--d-m 900`, `--d-l 1200`, `--d-xl 1400` ms | CSS custom properties et constantes TS partagées | P0 |
| 2 | Reveal au scroll (R2-09) | `translateY(40px)` et opacité 0 → 1, 1000 ms `--ease-out`, IO `rootMargin 0 0 -10% 0`, `threshold .05`, une fois, stagger 100 ms. Utiliser `translate` pour ne pas écraser les survols. | IntersectionObserver et CSS | P0 |
| 3 | Titre sous masque (R2-10 / R2-02) | lignes `translateY(110%) → 0`, 1100 ms `--ease-out`, stagger de 80 à 100 ms. Lettres du hero : `translateY(40%)`, 1200 ms, stagger 60 ms. | CSS + split côté serveur | P0 |
| 4 | Transition de page en rideau (R2-17) | 2 couches, entrée `translateY(100%→0)` en 550 ms `--ease-io`, décalage 80 ms, attente minimale 650 ms ; sortie `0→-100%` en 600 ms. Header persistant. Rien sous reduced motion. | Composant client Next (router) ou View Transitions | P0 |
| 5 | Header masqué au scroll et ton adapté (R2-07 / R1-05) | masqué si descente et `y > 300` : `translateY(-100%)` en 500 ms `--ease-out` ; ton changé via `data-tone` sous y=38 px, en 400 ms | rAF, scroll passif | P0 |
| 6 | Hero épinglé avec parallaxe (R2-06) | conteneur `170vh`, sticky `100svh` ; éléments `x = (i-1.5)·p·16vw`, `y = -p·14vh` ; média `scale 1 → .88`, `y + 6vh` ; activé après la fin de l'intro | sticky + `useScroll` (Motion) ou rAF avec variables CSS | P0 |
| 7 | Étapes épinglées (R2-08) | conteneur de `n × 84vh`, `index = floor(p·n)` ; fond 700 ms ; chiffre `40px → 0` en 900 ms ; texte délai 150 ms ; média `inset(100% 0 0 round 20px)` → `inset(0)` en 1100 ms `--ease-io` avec `scale 1.15 → 1` en 1800 ms ; compteur 1100 ms easeOutQuart | sticky et rAF (ou ScrollTrigger si GSAP est déjà adopté) | P0 |
| 8 | Liens à texte roulant (R2-16) | hauteur = line-height, `overflow:hidden`, `translateY(-100%)` en 450 ms `--ease-out`, doublon via `attr(data-t)` | CSS | P0 |
| 9 | Menu mobile en cercle (R2-18) | `circle(0 → 160% at <bouton>)` en 800 ms `--ease-io` ; liens `30px` en 500 ms, stagger 60 ms ; `inert`, Échap, verrouillage du scroll | CSS et état React | P0 |
| 10 | Preloader en première visite (R2-01) | compteur 1500 ms easeOutCubic, barre `scaleX`, sortie `inset(0 0 100% 0)` en 1000 ms `--ease-io`, `ready` à +250 ms, `sessionStorage`, rien sous reduced motion. Durée totale inférieure ou égale à 2,5 s. | Composant client | P1 |
| 11 | Curseur suiveur (R2-14) | point exact de 6 px, anneau de 44 px avec lerp 0,18 ; survol 90 px ; `(pointer:fine)` uniquement | 1 rAF et transform | P1 |
| 12 | Boutons magnétiques (R2-15) | rayon 160 px, force 0,3, retour en 400 ms `--ease-out` ; rectangles en cache | pointermove et rAF | P1 |
| 13 | Mots en fondu ou flou (R1-02 / R1-12) | opacité 0 → 1 en 700 ms, stagger 70 ms (plus rapide que l'original) ; variante flou `blur(10px) → 0` + `y 5px`, 300 ms, stagger 25 ms | Motion `stagger` ou CSS `--i` | P1 |
| 14 | Cartes empilées sticky (R2-13) | `top: calc(90px + k·22px)`, `margin-bottom: 4vh`, ombre supérieure | CSS seul | P1 |
| 15 | Survol 3D de carte (R1-08, adouci) | `perspective 1000px`, `rotateX(12–18deg) scale(.96)` en 700 ms `cubic-bezier(.4,0,.2,1)` ; aussi au `:focus-within` ; décor en boucle uniquement au survol | CSS (et PointerTilt) | P2 |
| 16 | Marquee (R1-07) | `translateX(0 → -50%)`, 40 s linéaire, `mask-image` sur 20 % des bords, pause au survol et au focus, arrêt sous reduced motion | CSS | P2 |

### Règles transverses déduites
- **Reduced motion** : suivre R2. Pas de loader, transitions à environ 0 ms, contenu visible d'emblée, ni parallaxe, ni curseur, ni rideau, défilement `auto`. R1 est le contre-exemple : il garde toutes ses boucles. [Confirmé]
- **Tactile** : pas de curseur, pas d'aimant, pas d'effet basé uniquement sur le survol. Les effets de scroll restent actifs, R2 garde sa parallaxe sur mobile. [Confirmé]
- **Perf** : préférer le pilotage par classes et transitions CSS avec **un seul** rAF de scroll (modèle R2), plutôt que des dizaines d'animations infinies (R1 : 30 à 50 animations actives en permanence et 12 rAF pour les bordures).

---

## 6. Captures de référence (hors dépôt)

Racine : `/tmp/claude-1000/-home-vdm-employee-code-portfolio/6655c97c-6e20-4861-af07-7baaf8c43833/scratchpad/ref/`

- `site2/sheet-intro.png` : preloader de 0 à 100 %, rideau, hero.
- `site2/sheet-scroll.png` : défilement complet (hero pin, chiffres pin, stack cards).
- `site2/sheet-pt.png` : rideau à deux couches entre `/` et `/bio/`, puis bio (masques, année sticky).
- `site2/sheet-hover.png` : curseur, lien roulant, aimant, rechargement sans loader.
- `sheet-mobile.png` : mobile R1 et R2, menu en cercle R2.
- `site1/sheet-intro.png` : text generate mot à mot.
- `site1/sheet-hover.png` : carte pin 3D, canvas reveal.
- `site1/sheet-nav.png` : navigation sans transition, marquee, cartes d'expérience.
- Vidéos : `site1/video-intro/*.webm`, `site2/video-intro/*.webm`, `site2/inter/video/*.webm`, `site*/scroll/video/*.webm`.
