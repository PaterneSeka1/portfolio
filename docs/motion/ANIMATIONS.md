# ANIMATIONS — Référentiel du Motion Design System (Paterne Motion Kit)

Document de référence officiel des animations du portfolio. État au 2026-12-04, après la V3 (« Immersive Motion System », branche `feat/immersive-motion-system`).

- **Partie A** (ce référentiel) : ce qui existe, comment l'utiliser, les règles à respecter.
- **Partie B** (annexe, plus bas) : le cahier des charges V1 d'origine, conservé intégralement. Ses décisions restent valables sauf mention contraire en partie A. Le cahier V2 est dans `ANIMATIONS_V2.md`.
- Détails et historique : `docs/motion/` (catalogues, carte des animations, rapports V1, V2, V3).

---

# PARTIE A — RÉFÉRENTIEL

## A1. Références

| Réf. | Site | Statut de l'analyse | Ce qui en est retenu |
| --- | --- | --- | --- |
| R1 | `elmachhoune.me` | Mesuré (V1, revérifié le 2026-12-04) | Halos, bordures lumineuses, cartes 3D au survol, marquees. **Aucune transition de page** (vérifié). |
| R2 | `nenefofana.up.railway.app` | Mesuré (V1, revérifié le 2026-12-04) | Courbes `cubic-bezier(.22,.8,.2,1)` et `(.77,0,.18,1)`, Hero épinglé, cartes empilées, curseur, magnétisme. **Transition de page à rideau** : ~650 ms de recouvrement, route changée une fois l'écran couvert, ~640 ms de révélation. Modèle des transitions V3. |
| R3 | `dominium-civ.com` | **Non analysable** (challenge anti-robots Anubis, non contourné) | Rien n'est revendiqué. Les intentions du cahier (présentation professionnelle, fluidité de navigation) sont traitées comme des objectifs. |

Détail : `docs/motion/REFERENCE_ANIMATIONS.md` (V1) et `docs/motion/V3_AUDIT.md` § 2 (V3).

## A2. Architecture

Le kit vit dans `app/_components/motion/`. Il n'importe jamais de code applicatif (règle vérifiée par `tests/motion/motion-independence.test.mjs`) : il est prêt à être extrait en paquet (`@paterneseka/motion-kit`, non publié).

```text
app/_components/motion/
├── core/            jetons, profils, qualité, politique des transitions, boucle rAF, observer
├── engines/         moteurs optionnels chargés à la demande (GSAP, Lenis, WebGL)
├── transitions/     intro, TransitionProvider, élément partagé, TransitionLink
├── text/ scroll/ scenes/ images/ interactions/ backgrounds/ creative/ visuals/ feedback/
├── hooks/           useMotion, usePageTransition, useInViewport, usePageVisibility
├── registry/        registre de toutes les entrées (alimente le Motion Lab)
└── styles/          CSS du kit (motion, text, interactions, scroll, transitions, route, scenes)
```

| Moteur | Responsabilité | Chargement |
| --- | --- | --- |
| CSS | Micro-interactions, entrées, scroll-driven simple | Toujours |
| IntersectionObserver (`MotionObserver`) | Révélations, pause hors écran, entrées différées sous l'overlay | Toujours |
| Web Animations API | Transitions de route (overlay, élément partagé) | Toujours (natif) |
| Boucle rAF du kit | Progression des scènes, effets au pointeur | Toujours |
| GSAP + ScrollTrigger | Scènes scrubbées et épinglées | `import()` dynamique |
| Lenis | Défilement inertiel (pointeur fin) | `import()` dynamique |
| WebGL | Fonds shader | Après l'idle, niveaux high / balanced |

**Règle** : un seul moteur par propriété et par élément. Motion / Framer Motion n'est pas utilisé (aucun besoin non couvert ; pas de doublon).

## A3. Profils

Neuf profils, un seul jeu de composants. Les quatre familles du cahier V3 correspondent aux profils suivants (`motionFamilies` dans `core/motion.config.ts`) :

| Famille | Profil | Durées | Distances | Capacités | Usage |
| --- | --- | ---: | ---: | --- | --- |
| **Cinematic** | `showcase` | × 1,1 | × 1,4 | épinglage, scrub, vélocité, WebGL, smooth scroll, profondeur | Pages publiques de ce portfolio |
| **Immersive** | `immersive` | × 0,85 | × 0,8 | scrub, vélocité, profondeur | Expériences pédagogiques, interactives |
| **Premium** | `premium` | × 0,8 | × 0,7 | scrub | Sites vitrines, plateformes publiques |
| **Functional** | `functional` | × 0,45 | × 0,3 | aucune, rien de continu | Dashboards, applications métier |

Autres profils conservés : `cinematic` (V1), `playful`, `professional`, `minimal`, `reduced`. L'administration du portfolio n'utilise pas le moteur public : son CSS court (`app/admin/admin.css`) applique de fait le comportement Functional.

Niveaux de qualité graphique (`core/motion.quality.ts`) : `high`, `balanced` (téléphones capables : mêmes scènes, canvas allégés), `lightweight` (CSS/SVG seulement, transitions en fondu), `reduced`. Signaux lus localement, jamais stockés ni transmis.

## A4. Jetons

Source unique : `core/motion.tokens.ts`, miroir CSS dans `styles/motion.css` (cohérence vérifiée par un test).

| Jeton | Valeur | Usage |
| --- | ---: | --- |
| `feedback` | 120 ms | Pression, bascule |
| `micro` | 200 ms | Survol, focus |
| `component` | 380 ms | Menus, accordéons, palette |
| `section` | 720 ms | Révélation de section |
| `editorial` | 950 ms | Titres, masques d'images |
| `cinematic` | 1 200 ms | Intro, Hero |
| Stagger | 32 / 60 / 90 / 140 ms | Lettres / mots / éléments / sections |

Courbes : `enter` `(.22,.8,.2,1)` (entrées, R2), `mask` `(.77,0,.18,1)` (rideaux, masques, R2), `expo` `(.16,1,.3,1)` (entrées courtes, morphing), `standard`, `exit`, `emphasized`, `linear`.

Transitions de route (`core/motion.transitions.ts` → `routeTimings`) : recouvrement 620 ms, révélation 680 ms, décalage des panneaux 80 ms, maintien 120 ms, variantes rapides 360 ms ; **budget plafonné à 1 400 ms** quel que soit le profil ; attente du contenu plafonnée à 2,5 s ; route non validée après 8 s → rechargement complet.

## A5. Transitions de pages (V3)

### Cycle

1. **Sortie** : clic sur un lien interne ; les animations CSS de l'ancienne page se figent.
2. **Recouvrement** : l'overlay (`.pm-route`, z-index 95) couvre l'écran ; le titre de destination ou le monogramme apparaît.
3. **Navigation** : `router.push()` seulement une fois l'écran couvert (préchargement lancé dès le clic).
4. **Préparation** : attente du chemin validé, du remplacement du squelette `loading.jsx` (`aria-busy`), de deux images peintes ; scroll remis en haut (ou sur l'ancre) sous l'overlay, Lenis et ScrollTrigger resynchronisés.
5. **Révélation** : l'overlay se retire ; l'événement `pm:route-reveal` libère les révélations de la nouvelle page, qui jouent à ce moment-là.
6. **Stabilisation** : focus sur `<main>` après une activation clavier ; navigation en attente rejouée.

L'état est exposé sur `<html data-transition-phase="cover|navigating|reveal" data-transition-variant="…">`.

### Variantes et politique

| Variante | Mouvement | Choisie quand |
| --- | --- | --- |
| `curtain` | Deux couches (bleu institutionnel puis couleur de page), titre de destination | Entre sections principales (montée en avançant dans le menu, descente en reculant) |
| `logo` | Panneau + monogramme | Retour à l'accueil |
| `circle` | Cercle depuis le point de clic, halo institutionnel | Vers Contact |
| `shared` | Le visuel cliqué grandit au centre puis atterrit sur le hero de destination | Carte projet → étude de cas, et retour à la liste |
| `expand` | La carte cliquée s'étend à tout l'écran (`clip-path: inset`) | Vers une étude de cas sans visuel cliqué |
| `horizontal` | Glissement latéral, sens selon précédent / suivant | Étude de cas → étude de cas |
| `reverse` | Panneau venant du haut | Étude de cas → autre section ; retour / suivant du navigateur |
| `crossfade` | Fondu | Changement de langue, pages légales, niveau `lightweight` |
| `vertical`, `mask`, `stagger`, `split` | Volet vertical, lame diagonale, cinq colonnes, deux moitiés | Disponibles via `data-transition` ou `TransitionLink` |

La politique (`chooseTransition`) est **déterministe** : une même paire de pages produit toujours la même transition. Elle est testée dans `tests/motion/motion-transitions.test.mjs`.

### Gardes

- Jamais interceptés : clics avec Ctrl / ⌘ / Maj / Alt, bouton du milieu, `target`, `download`, liens externes, `mailto:` / `tel:`, ancres et changements de requête sur la même page, `/admin`, `/api`, fichiers, `data-transition="none"`, préférence de mouvement réduit.
- Clics multiples : l'overlay absorbe les clics pendant le recouvrement ; les activations clavier ou programmatiques sont mises en file (la dernière destination l'emporte).
- Retour / suivant : navigation native (restauration du scroll comprise), page découverte par `reverse` avant la première peinture.
- Échecs : chaque attente est plafonnée ; chien de garde ; rechargement complet si la route ne se valide pas ; une page restaurée depuis le cache arrière n'est jamais couverte.

## A6. Utilisation

```jsx
// Layout (reste monté pendant la navigation)
<MotionProvider profile="showcase">
  <TransitionProvider labels={{ "/": "Accueil", "/work": "Réalisations" }} mark={<Monogram />}>
    <Navbar />
    <main id="main" tabIndex={-1}>{children}</main>
    <MotionObserver />
  </TransitionProvider>
</MotionProvider>

// Élément partagé : le même nom sur la carte et sur le hero de destination
<SharedElement name={`project-${slug}`}><ProjectVisual … /></SharedElement>

// Lien « retour » qui emporte le visuel du hero
<Link href="/work" data-transition-source={`project-${slug}`}>Toutes les réalisations</Link>

// Variante imposée, direction explicite
<TransitionLink href={`/work/${prev}`} transition="horizontal" direction={-1}>Projet précédent</TransitionLink>

// Navigation programmatique (palette de commandes, formulaires…)
const { navigate, isTransitioning } = usePageTransition()
navigate("/contact", { variant: "circle" })

// Révélation au scroll, sans JavaScript côté page
<h2 {...revealProps({ variant: "mask" })}>Titre</h2>
```

Les autres composants (typographie, scroll, scènes, images, interactions, fonds) et leurs paramètres réels sont décrits dans le registre (`registry/motion.registry.ts`, 48 entrées), consultable dans le Motion Lab et dans `docs/motion/V2_REGISTRY.md` et `COMPONENT_CATALOG.md`.

## A7. Navigation et menu

- Barre masquée à la descente, rappelée à la montée, pilule flottante après le premier écran, indicateurs glissants (survol, page active), libellés roulants.
- Menu mobile plein écran ouvert en cercle depuis le bouton, liens en cascade, arrière-plan inerte, Échap.
- **Palette `Ctrl / ⌘ + K`** (V3) : pages, projets publiés, langue, CV ; dialogue natif (piège de focus, Échap), recherche insensible aux accents, motif combobox ; chargée au premier usage ; ses navigations jouent les transitions de route.

## A8. Motion Lab

`/motion-lab` : réservé au développement ; en production, accessible seulement avec une session administrateur (sinon 404, `lib/motion-lab.js`). Hors du bundle des pages publiques. Rejouer chaque entrée, modifier les paramètres, copier le code, comparer les variantes, inspecter les timelines. V3 : entrée **route-transition**, qui rejoue les 12 variantes avec les plans réels et affiche la variante choisie par la politique pour plusieurs paires de pages.

## A9. Accessibilité

- `prefers-reduced-motion` (y compris changé en cours de visite) : aucun overlay, aucune interception de lien, contenu immédiatement visible, aucune boucle, aucune parallaxe.
- Aucune information transmise uniquement par une animation ; textes découpés lisibles d'un bloc par les lecteurs d'écran (`aria-label` + fragments `aria-hidden`).
- Overlay, clones et curseur `aria-hidden` et inertes ; l'annonce de changement de page reste celle de Next.js (titre).
- Focus : `<main>` reçoit le focus après une navigation au clavier ; le lien d'évitement pointe vers la même cible.
- Pas de lettre par lettre sur les paragraphes longs ; un seul élément en mouvement continu par écran.

## A10. Performances

Règles : n'animer que `transform`, `opacity`, `clip-path` ; moteurs lourds chargés à la demande ; boucles suspendues hors écran et onglet inactif ; nettoyage des timelines et ScrollTriggers (`gsap.context().revert()`) ; pas de `will-change` permanent hors éléments en mouvement.

Mesures (laboratoire local, Chromium headless sous WSL, rendu logiciel ; comparables entre elles uniquement) : voir § A11.

## A11. Mesures avant / après V3

Mesures prises avec `scripts/motion-vitals.cjs` (Playwright Chromium, build de production `next start`, WSL2, base locale). La référence « avant » est le commit `e872aca` servi depuis un worktree. Ces chiffres sont **relatifs à cette machine** : ce ne sont pas des mesures de terrain, et ni Lighthouse ni un appareil réel n'ont été utilisés.

### Web Vitals de laboratoire (avant → après)

| Page | LCP (ms) | JS transféré (Ko) |
| --- | --- | --- |
| `/` desktop | 472 → 364 | 214 → 220 |
| `/` mobile | 232 → 196 | 208 → 214 |
| `/work` desktop | 192 → 132 | 203 → 210 |
| `/work` mobile | 176 → 164 | 153 → 160 |
| `/about` | 192 → 136 | 157 → 163 |
| `/expertise` | 168 → 132 | 153 → 160 |
| `/contact` | 104 → 144 | 179 → 186 |
| `/work/rh-vedem` desktop | 720 → 192 | 158 → 165 |
| `/work/rh-vedem` mobile | 276 → 176 | 152 → 159 |

- Le CLS vaut 0 sur toutes les pages, avant comme après.
- La V3 ajoute environ 6 à 7 Ko de JS par page.
- Les écarts de LCP restent dans le bruit d'une machine chargée. Ils ne doivent pas être présentés comme un gain.

### Défilement de l’accueil (A/B entrelacé, 3 passes chacune)

| | Frames > 20 ms | p95 (ms) | Long tasks |
| --- | --- | --- | --- |
| Avant, desktop | 189/678, 196/675, 195/667 | 66,7 / 66,6 / 50,1 | 51 / 14 / 15 |
| Après, desktop | 173/669, 191/690, 210/681 | 50 / 50 / 50 | 12 / 10 / 14 |
| Avant, mobile | 238/3182, 242/3202, 194/3220 | 33,3 (×3) | — |
| Après, mobile | 190/3229, 250/3189, 147/3262 | 33,3 / 33,3 / 16,8 | — |

Conclusion : aucune régression de défilement mesurable. Un écart apparent avec une mesure isolée plus ancienne venait de la charge machine (load average de 4 à 5), d'où le protocole entrelacé.

### Durée de navigation `/` → `/about`

- Avant : l'URL change en 409–553 ms, avec View Transitions et sans overlay.
- Après : l'URL change en 1 219–1 470 ms et la page est stabilisée en 2 120–2 363 ms.

L'allongement est **voulu** : la route n'est validée qu'une fois la page couverte (modèle R2). Ces durées incluent le surcoût de Playwright. Le budget de chorégraphie reste plafonné à 1 400 ms (`routeTimings.budget`), et le profil `lightweight` ou une requête explicite le raccourcit (fondu enchaîné).

## A12. Problèmes rencontrés et solutions (V3)

| Problème | Solution |
| --- | --- |
| Transition V2 dépendante de `<ViewTransition>` (React canary), sans repli | Overlay orchestré en Web Animations API, multi-navigateurs |
| `usePathname` change dès le squelette `loading.jsx` | Attente de la disparition de `aria-busy`, plafonnée à 2,5 s |
| Révélations jouées invisiblement sous l'overlay | Mises en attente dans `MotionObserver`, libérées par `pm:route-reveal` |
| Lenis ramenait la page vers son ancienne cible après le scroll à zéro | `lenis.scrollTo(0, { immediate, force })` sous l'overlay |
| Curseur contextuel figé sur la nouvelle page (« Voir ») | État du curseur oublié à `pm:route-reveal` |
| Bord du rideau invisible (même couleur que la page) | Liseré d'accent sur les bords des panneaux |
| Élément cible masqué si l'atterrissage est interrompu | Visibilité restaurée dans un `finally` |

## A13. Restant à développer

- Mesures sur appareils réels (GPU, iOS Safari, Firefox) et Lighthouse hors WSL.
- Retour navigateur vers `/work` : l'élément partagé inverse n'est joué que via le lien « Toutes les réalisations », pas via le bouton retour (la page a déjà changé quand l'événement arrive).
- Galerie horizontale : si la carte de destination est hors écran, le visuel en vol s'efface au lieu d'atterrir.
- Effets d'images (`LiquidImage`, `ImageTrail`) toujours limités au laboratoire tant qu'aucune capture réelle de projet n'est en base.
- Extraction en paquet `@paterneseka/motion-kit` (non réalisée, non autorisée à ce stade).

## A14. Réutiliser le kit dans un autre projet

1. Copier `app/_components/motion/` (ou, à terme, installer le paquet) ; importer `styles/index.css`.
2. Placer `motionBootScript()` en tête de `<body>` et `<MotionProvider profile="…">` autour de l'application (famille : `motionFamilies`).
3. Ajouter `<MotionObserver />` (révélations) et, pour une application Next.js App Router, `<TransitionProvider>` (transitions de route) ; ailleurs, utiliser `core/motion.transitions.ts` (plans et politique purs) avec son propre routeur.
4. Choisir les entrées utiles dans le registre : la liste `files` de chaque entrée est sa fermeture d'imports exacte, `dependencies` indique ce qu'il faut installer (GSAP et Lenis restent optionnels).
5. Thème : surcharger `--pm-accent`, `--pm-surface`, `--route-bg`, `--route-layer`, `--route-fg`.
6. Dashboards : profil `functional`, pas de `TransitionProvider` (ou `data-transition="none"`), feedback uniquement.

---

# PARTIE B — ANNEXE : CAHIER DES CHARGES V1 (HISTORIQUE, CONSERVÉ INTÉGRALEMENT)

# MISSION — REFONTE IMMERSIVE DU PORTFOLIO ET CRÉATION DU PATERNE MOTION KIT

## 1. Rôle

Agis comme une équipe senior composée des expertises suivantes :

- Creative Frontend Engineer.
- Senior Full Stack Engineer.
- UI/UX Designer.
- Motion Designer.
- Directeur artistique digital.
- Expert React et Next.js.
- Expert GSAP et animations web.
- Expert en accessibilité.
- Expert en optimisation des performances.
- QA Engineer.
- Software Architect.

Adopte une approche professionnelle, critique, méthodique et orientée résultats.

Tu dois être capable de prendre des initiatives pertinentes, de remettre en question les choix techniques existants et de proposer de meilleures solutions lorsque cela est justifié.

Ne te limite pas à produire un audit ou des recommandations : réalise effectivement les modifications, les tests, les optimisations et la documentation.

---

# PARTIE I — VISION ET OBJECTIFS

## 2. Contexte du projet

Tu interviens sur mon portfolio personnel :

https://github.com/PaterneSeka1/portfolio

Mon portfolio actuel possède déjà une architecture Full Stack, une administration, des contenus dynamiques, un système bilingue et quelques animations.

Cependant, je trouve son expérience visuelle trop statique, trop institutionnelle et insuffisamment immersive.

Les animations actuelles sont principalement des apparitions progressives, des transitions CSS, quelques effets de parallaxe et des micro-interactions relativement simples.

Je souhaite transformer ce portfolio en une expérience digitale créative, premium et mémorable.

Je souhaite également capitaliser sur ce travail pour réutiliser les animations dans tous mes futurs projets.

## 3. Références principales

Les deux sites suivants constituent mes références prioritaires :

### Référence 1

https://www.elmachhoune.me/

### Référence 2

https://nenefofana.up.railway.app/

Je souhaite réellement reproduire leurs techniques d'animation, leurs interactions, leurs transitions, leur fluidité, leur rythme et leur capacité à rendre une expérience web immersive.

Je veux retrouver le niveau de qualité de leurs animations dans mon propre portfolio.

Je ne souhaite pas copier leur identité graphique, leurs contenus personnels, leurs photographies, leurs logos ou leurs ressources propriétaires.

Je souhaite reproduire fidèlement les comportements visuels et interactifs observés, à travers des implémentations originales ou des composants dont la licence autorise la réutilisation.

## 4. Objectifs principaux

La mission comprend quatre objectifs complémentaires :

1. Transformer profondément l'expérience visuelle de mon portfolio.
2. Reproduire les animations pertinentes des deux sites de référence.
3. Créer une identité Motion Design personnelle et reconnaissable.
4. Construire une bibliothèque d'animations indépendante et réutilisable.

Cette bibliothèque portera provisoirement le nom de :

**Paterne Motion Kit**

Le portfolio doit devenir le premier projet utilisant cette bibliothèque et constituer son terrain d'expérimentation.

À terme, le Motion Kit devra pouvoir être intégré dans :

- Mes sites vitrines.
- Mes projets clients.
- Mes applications React.
- Mes applications Next.js.
- Mes applications pédagogiques.
- Tesla Académie.
- Mes plateformes scouts.
- Mes applications métiers.
- Mes dashboards.
- Mes futures applications SaaS.

## 5. Niveau de qualité attendu

Je souhaite obtenir un résultat comparable aux expériences créatives présentées sur :

- Awwwards.
- Codrops.
- CSS Design Awards.
- Les portfolios modernes de Creative Developers.

Le résultat doit être :

- Moderne.
- Premium.
- Immersif.
- Interactif.
- Créatif.
- Professionnel.
- Fluide.
- Cohérent.
- Mémorable.
- Responsive.
- Accessible.
- Performant.
- Maintenable.

Je ne veux pas d'une accumulation désordonnée d'animations.

Je veux une véritable direction artistique et une chorégraphie maîtrisée.

---

# PARTIE II — AUDIT PRÉALABLE OBLIGATOIRE

## 6. Audit Git et environnement de travail

Avant toute modification, examiner l'état réel du dépôt.

Analyser notamment :

- `main`
- `refactor/portfolio-v2`
- `second`
- Toutes les autres branches existantes.
- Les commits récents.
- Les différences entre les branches.
- Les fonctionnalités non fusionnées.
- Les modifications non commitées.
- Les éventuels travaux en cours.
- Les dépendances.
- Les scripts disponibles.
- Les tests existants.
- Les configurations de développement et de production.

Identifier la branche de référence la plus adaptée en fonction de son état réel.

Créer une branche dédiée :

`feature/immersive-motion-design`

Utiliser un worktree Git indépendant si nécessaire.

Ne jamais écraser les modifications d'une autre tâche en cours.

Ne jamais effectuer de reset destructif.

Ne jamais supprimer des fonctionnalités provenant d'une autre branche sans justification.

Ne pas fusionner automatiquement dans main.

## 7. Audit complet de l'application

Analyser :

- L'architecture frontend.
- L'architecture backend.
- Le design system.
- Les routes.
- Les composants.
- Les layouts.
- Les Server Components.
- Les Client Components.
- Les animations.
- Les interactions.
- Les performances.
- L'expérience mobile.
- La navigation.
- L'accessibilité.
- Les formulaires.
- Les contenus dynamiques.
- Les études de cas.
- L'administration.
- Le système bilingue.
- Le SEO.
- La gestion des médias.
- La confidentialité des projets.

Identifier les problèmes par niveau de priorité :

- P0 : critique.
- P1 : important.
- P2 : amélioration.
- P3 : facultatif.

Ne pas supposer que les fonctionnalités décrites dans le README fonctionnent correctement sans vérification.

Créer un état initial documenté et des captures des principales pages avant modification.

## 8. Audit des sites de référence

Cette étape est fondamentale.

Utiliser un véritable navigateur avec Playwright, DevTools ou un outil équivalent.

Ne pas se contenter d'une analyse du HTML statique.

Observer les deux sites dans les situations suivantes :

- Premier chargement.
- Visite répétée.
- Rechargement.
- Navigation interne.
- Retour arrière.
- Retour avant.
- Défilement lent.
- Défilement rapide.
- Défilement vers le haut.
- Survol des éléments.
- Déplacement du curseur.
- Clics.
- Ouverture et fermeture des menus.
- Interaction avec les cartes.
- Navigation entre projets.
- Affichage mobile.
- Affichage tablette.
- Affichage desktop.
- Navigation clavier.
- Mode reduced motion.

Analyser les animations image par image lorsque possible.

Enregistrer des vidéos ou effectuer des captures successives pour comprendre :

- Les séquences.
- Les déclencheurs.
- Les délais.
- Les transformations.
- Les courbes.
- Les masques.
- Les transitions.
- Les effets de profondeur.
- Les synchronisations entre éléments.

Inspecter les styles calculés et les bibliothèques publiquement identifiables.

### Catalogue des animations de référence

Pour chaque animation observée, documenter :

- Identifiant.
- Site source.
- Page.
- Section.
- Nom de l'effet.
- Objectif visuel.
- Déclencheur.
- État initial.
- État intermédiaire.
- État final.
- Durée observée.
- Délai.
- Stagger.
- Easing.
- Transformations.
- Opacité.
- Masques.
- Comportement au scroll.
- Comportement au survol.
- Comportement mobile.
- Comportement reduced motion.
- Technologie identifiée ou supposée.
- Méthode de reproduction.
- Priorité.
- Niveau de fidélité.
- Coût potentiel en performance.
- Intégration possible dans le portfolio.
- Intégration possible dans le Motion Kit.

Analyser également les animations qui ne figurent pas dans ce prompt.

Si une animation intéressante est découverte, l'ajouter au catalogue.

Distinguer clairement les observations confirmées des hypothèses.

Si un site est inaccessible, documenter le blocage et poursuivre avec les éléments vérifiables.

Ne jamais prétendre avoir analysé visuellement une animation qui n'a pas pu être observée.

---

# PARTIE III — ARCHITECTURE EXISTANTE

## 9. Architecture technique à préserver

Le précédent audit du dépôt a identifié :

- Next.js 16.
- React 19.
- App Router.
- Tailwind CSS 4.
- JavaScript.
- TypeScript.
- Prisma.
- PostgreSQL.
- Lucide React.
- React Icons.
- React Hot Toast.
- Inter.
- Sora.
- Un système bilingue FR/EN.
- Une administration complète.

Vérifier les versions réellement installées avant toute décision.

L'architecture actuelle possède notamment les fichiers suivants :

```text
app/
├── [locale]/
│   ├── layout.jsx
│   ├── page.jsx
│   ├── work/
│   ├── expertise/
│   ├── about/
│   └── contact/
│
├── _components/
│   ├── Hero.jsx
│   ├── HeroShowcase.jsx
│   ├── Navbar.jsx
│   ├── Footer.jsx
│   ├── ProjectCards.jsx
│   ├── ProductFrames.jsx
│   ├── MethodTimeline.jsx
│   ├── InfraFlow.jsx
│   ├── PathCards.jsx
│   ├── ui.jsx
│   └── motion/
│       ├── MotionObserver.jsx
│       └── PointerTilt.jsx
│
├── admin/
└── globals.css

lib/
├── i18n/
├── db/
├── projects.js
├── seo.js
└── analytics.js
```

Cette architecture constitue la base du travail.

Ne pas créer une deuxième application concurrente.

Ne pas introduire inutilement un dossier src.

Ne pas convertir massivement les fichiers JSX en TSX uniquement pour respecter une préférence technique.

Les nouveaux composants peuvent être développés en TypeScript.

## 10. Fonctionnalités à préserver impérativement

Conserver :

- L'administration.
- L'authentification.
- La gestion dynamique des contenus.
- Les projets.
- Les études de cas.
- Les expertises.
- Les expériences.
- Les technologies.
- Le profil.
- Les photos.
- Le CV.
- Les médias.
- Les messages.
- Les paramètres SEO.
- Les traductions.
- Les contenus français et anglais.
- Les statuts Brouillon, Publié et Archivé.
- Les URL existantes.
- Les redirections.
- Le sitemap.
- Le robots.txt.
- Les métadonnées.
- Les données structurées.
- Les événements analytics.
- Les mécanismes de confidentialité.
- Les fonctionnalités de stockage.

Ne pas réinitialiser la base de données.

Ne jamais exécuter le seed contre la base de production pour cette mission.

Ne pas modifier inutilement Prisma ou PostgreSQL pour ajouter des animations.

Préserver la compatibilité avec les données administrables existantes.

---

# PARTIE IV — CORRECTION DU SYSTÈME D'ANIMATION ACTUEL

## 11. MotionObserver

Le système existant repose sur IntersectionObserver et des attributs data-reveal.

Conserver ses qualités :

- Rendu serveur.
- Mutualisation.
- Faible coût JavaScript.
- Dégradation progressive.
- Respect de reduced motion.

Améliorer :

- La gestion des navigations rapides.
- La gestion des éléments ajoutés dynamiquement.
- La réactivation après un changement de préférence reduced motion.
- La restauration de position de scroll.
- Le comportement des ancres.
- La gestion des sections sautées par un scroll rapide.
- Le déclenchement conditionnel.
- Les animations répétables lorsque nécessaire.
- Les variantes de révélation.
- Le nettoyage des observateurs.
- Les interactions avec les contenus chargés progressivement.

Aucun élément ne doit rester définitivement invisible à cause d'une animation.

## 12. PointerTilt

Le composant utilise actuellement des variables CSS et requestAnimationFrame.

Conserver cette approche performante lorsque pertinente.

Le rendre configurable :

- Intensité.
- Rotation horizontale.
- Rotation verticale.
- Perspective.
- Profondeur.
- Inertie.
- Retour à la position initiale.
- Activation selon le type de pointeur.
- Désactivation sur mobile.
- Désactivation selon reduced motion.

Éviter les rerenders React à chaque déplacement du curseur.

## 13. Reveal

Étendre le système existant pour prendre en charge plusieurs variantes.

Variantes minimales :

- fade.
- fade-up.
- fade-down.
- fade-left.
- fade-right.
- scale.
- blur.
- mask.
- clip.
- stagger.
- image-reveal.
- text-reveal.

Permettre :

- La personnalisation de la durée.
- Le délai.
- L'intensité.
- La répétition.
- Le déclenchement.
- Le seuil de visibilité.
- L'easing.
- Le stagger.

Éviter les conflits entre les transformations d'apparition et les transformations au survol.

Utiliser des wrappers distincts lorsque plusieurs transformations doivent coexister.

## 14. Motion Tokens

Les paramètres observés précédemment dans globals.css étaient :

- Instant : 80 ms.
- Fast : 160 ms.
- Normal : 240 ms.
- Slow : 520 ms.
- Stagger : 70 ms.
- Distance XS : 2 px.
- Distance SM : 6 px.
- Distance MD : 14 px.

Ces paramètres conviennent principalement aux interfaces professionnelles.

Créer un système plus complet avec des catégories séparées.

| Catégorie | Durée indicative |
| --- | --- |
| Feedback immédiat | 80–150 ms |
| Micro-interaction | 150–250 ms |
| Interaction de composant | 250–450 ms |
| Révélation de section | 450–800 ms |
| Animation éditoriale | 600–1000 ms |
| Animation cinématique | 800–1400 ms |

Ces valeurs sont des points de départ, et non des obligations rigides.

Ajuster les valeurs selon les observations des références.

Définir également :

- Les distances.
- Les courbes d'accélération.
- Les springs.
- Les amplitudes.
- Les profondeurs.
- Les délais.
- Les staggers.
- Les intensités.

Ne pas augmenter indistinctement tous les paramètres globaux existants.

---

# PARTIE V — DIRECTION ARTISTIQUE

## 15. Identité visuelle

Conserver mon identité personnelle :

- Monogramme PS.
- Identité bleu marine.
- Positionnement Full Stack Engineer.
- Orientation vers les applications métiers.
- Compétences techniques.
- Expérience réelle.
- Évolution vers le DevOps.

Tu peux enrichir ou ajuster :

- La palette.
- Les contrastes.
- Les espacements.
- Les compositions.
- La typographie.
- Les proportions.
- Les formes.
- Les surfaces.
- Les ombres.
- Les profondeurs.
- Les illustrations.

Ne pas remplacer arbitrairement toute mon identité visuelle.

La direction artistique doit combiner :

- La créativité technique du premier site de référence.
- Le storytelling éditorial du second.
- Ma propre identité professionnelle.

## 16. Signature Motion Design

Je souhaite développer une signature d'animation reconnaissable sur l'ensemble du portfolio.

Créer une signature composée de quelques effets distinctifs récurrents :

- Révélation typographique par masque.
- Monogramme animé.
- Transitions de profondeur.
- Lignes ou flux techniques.
- Révélations d'images.
- Interactions magnétiques.
- Transitions éditoriales entre sections.

Cette signature doit être cohérente sans rendre toutes les sections identiques.

Définir dans la documentation :

- Les effets signatures.
- Leur rôle.
- Les situations où ils sont utilisés.
- Les situations où ils ne doivent pas être utilisés.
- Les règles de combinaison.
- Les durées.
- Les easings.

## 17. Chorégraphie des animations

Ne pas considérer les animations comme des effets indépendants ajoutés au hasard.

Construire de véritables séquences.

Pour chaque section importante, définir :

1. L'élément qui attire l'attention.
2. L'élément qui apparaît en premier.
3. L'ordre d'apparition des autres éléments.
4. Le rythme de la séquence.
5. Le comportement pendant le scroll.
6. La transition vers la section suivante.
7. Le comportement sur mobile.
8. L'alternative reduced motion.

Prévoir trois niveaux de mouvement :

### Premier plan

L'élément principal que le visiteur doit regarder.

### Second plan

Les éléments qui accompagnent et renforcent le contenu.

### Arrière-plan

Les animations ambiantes discrètes.

Éviter que les trois niveaux rivalisent simultanément pour attirer l'attention.

## 18. Prévention de la surcharge visuelle

Éviter :

- Les gradients génériques partout.
- Les halos lumineux excessifs.
- Les particules omniprésentes.
- Les cartes toutes identiques.
- Les bordures animées systématiques.
- Les animations infinies sans utilité.
- Les animations lentes sur chaque action.
- Les effets 3D gratuits.
- Les textes marketing inutiles.
- Les badges décoratifs.
- Les faux terminaux.
- Les statistiques inventées.
- Les fausses captures de projets.
- Les éléments qui distraient de la lecture.
- Les animations qui empêchent une navigation rapide.

Chaque section doit avoir un rythme propre.

Alterner les moments spectaculaires avec des zones plus calmes.

Le site doit pouvoir être apprécié aussi bien par un recruteur pressé que par un visiteur souhaitant explorer les animations.

---

# PARTIE VI — STACK MOTION DESIGN

## 19. Technologies à étudier

### CSS natif

À privilégier pour :

- Transitions simples.
- Micro-interactions.
- Hover.
- Focus.
- Effets visuels légers.
- Animations SVG.
- Animations décoratives.

### Motion pour React

À privilégier pour :

- Transitions de composants.
- Animations d'entrée et de sortie.
- Menus.
- Layout animations.
- Springs.
- Modales.
- Interactions React.
- Transitions de présence.

Documentation :

https://motion.dev/

### GSAP

À privilégier pour :

- Timelines complexes.
- Chorégraphies cinématiques.
- Séquences synchronisées.
- Text Reveal avancé.
- Masques.
- Storytelling.
- Animations éditoriales.

Documentation :

https://gsap.com/

### ScrollTrigger

À utiliser pour :

- Animations liées au scroll.
- Sticky storytelling.
- Progression synchronisée.
- Parallaxe.
- Séquences longues.
- Horizontal Scroll pertinent.

### Lenis

Étudier son intérêt pour le Smooth Scroll.

Ne l'intégrer que si son apport est réel.

Préserver le fonctionnement natif :

- Du clavier.
- Du tactile.
- Des ancres.
- Du retour arrière.
- De la restauration de scroll.
- Des liens internes.

Documentation :

https://lenis.darkroom.engineering/

### Bibliothèques d'inspiration

Étudier les composants disponibles sur :

- https://reactbits.dev/
- https://ui.aceternity.com/
- https://magicui.design/
- https://tympanus.net/codrops/
- https://www.awwwards.com/

Sélectionner les composants adaptés.

Vérifier leurs licences.

Documenter les sources et les éventuelles obligations d'attribution.

Ne pas installer toutes les bibliothèques systématiquement.

### Three.js et React Three Fiber

Ne pas les intégrer par défaut.

Les utiliser uniquement si un effet réellement pertinent nécessite WebGL ou une scène 3D.

Évaluer leur coût en poids JavaScript, rendu et consommation de ressources.

## 20. Règles de combinaison

Attribuer une responsabilité claire à chaque technologie.

Ne jamais faire contrôler simultanément la même propriété d'un même élément par plusieurs systèmes d'animation.

Utiliser :

- CSS pour les interactions simples.
- Motion pour le cycle de vie des composants.
- GSAP pour les timelines complexes.
- ScrollTrigger pour les séquences synchronisées au scroll.
- IntersectionObserver pour les révélations légères.

Éviter les moteurs de scroll concurrents.

Ne pas utiliser une bibliothèque supplémentaire si les outils existants répondent déjà correctement au besoin.

---

# PARTIE VII — PATERNE MOTION KIT

## 21. Architecture cible

S'appuyer sur le dossier motion existant.

```text
app/
├── _components/
│   ├── motion/
│   │   ├── core/
│   │   │   ├── MotionProvider.tsx
│   │   │   ├── MotionObserver.jsx
│   │   │   ├── MotionPreferences.tsx
│   │   │   ├── motion.config.ts
│   │   │   ├── motion.presets.ts
│   │   │   ├── motion.tokens.ts
│   │   │   ├── motion.types.ts
│   │   │   └── motion.utils.ts
│   │   │
│   │   ├── text/
│   │   │   ├── SplitText.tsx
│   │   │   ├── MaskedText.tsx
│   │   │   ├── BlurReveal.tsx
│   │   │   ├── RotatingText.tsx
│   │   │   ├── TextHover.tsx
│   │   │   ├── WordReveal.tsx
│   │   │   └── TextScramble.tsx
│   │   │
│   │   ├── scroll/
│   │   │   ├── ScrollReveal.tsx
│   │   │   ├── SmoothScroll.tsx
│   │   │   ├── ScrollProgress.tsx
│   │   │   ├── StickyStory.tsx
│   │   │   ├── HorizontalScroll.tsx
│   │   │   ├── Parallax.tsx
│   │   │   ├── ScrollSequence.tsx
│   │   │   └── SectionTransition.tsx
│   │   │
│   │   ├── interactions/
│   │   │   ├── PointerTilt.jsx
│   │   │   ├── MagneticButton.tsx
│   │   │   ├── SpotlightCard.tsx
│   │   │   ├── GlowingBorder.tsx
│   │   │   ├── HoverImagePreview.tsx
│   │   │   ├── CustomCursor.tsx
│   │   │   ├── AnimatedLink.tsx
│   │   │   ├── PressFeedback.tsx
│   │   │   └── HoverLift.tsx
│   │   │
│   │   ├── transitions/
│   │   │   ├── PageTransition.tsx
│   │   │   ├── AnimatedMenu.tsx
│   │   │   ├── IntroSequence.tsx
│   │   │   ├── AnimatedPresence.tsx
│   │   │   ├── AnimatedModal.tsx
│   │   │   ├── MaskTransition.tsx
│   │   │   └── SharedElementTransition.tsx
│   │   │
│   │   ├── visuals/
│   │   │   ├── AnimatedBento.tsx
│   │   │   ├── AnimatedCounter.tsx
│   │   │   ├── InfiniteMarquee.tsx
│   │   │   ├── AnimatedBeam.tsx
│   │   │   ├── AnimatedTimeline.tsx
│   │   │   ├── ImageReveal.tsx
│   │   │   ├── AnimatedGrid.tsx
│   │   │   ├── AmbientGlow.tsx
│   │   │   ├── AnimatedMonogram.tsx
│   │   │   ├── OrbitAnimation.tsx
│   │   │   ├── FloatingLayers.tsx
│   │   │   └── AnimatedSVG.tsx
│   │   │
│   │   ├── feedback/
│   │   │   ├── AnimatedToast.tsx
│   │   │   ├── LoadingIndicator.tsx
│   │   │   ├── SuccessAnimation.tsx
│   │   │   ├── ErrorAnimation.tsx
│   │   │   └── SkeletonReveal.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── useReducedMotion.ts
│   │   │   ├── useFinePointer.ts
│   │   │   ├── useMotionProfile.ts
│   │   │   ├── useScrollDirection.ts
│   │   │   ├── useViewport.ts
│   │   │   ├── useAnimationVisibility.ts
│   │   │   └── usePageVisibility.ts
│   │   │
│   │   ├── styles/
│   │   │   ├── motion.css
│   │   │   ├── text.css
│   │   │   ├── interactions.css
│   │   │   ├── scroll.css
│   │   │   └── transitions.css
│   │   │
│   │   └── index.ts
│   │
│   └── composants-existants/
│
├── [locale]/
├── admin/
└── globals.css

docs/
└── motion/
    ├── AUDIT_MOTION.md
    ├── REFERENCE_ANIMATIONS.md
    ├── MOTION_SYSTEM.md
    ├── COMPONENT_CATALOG.md
    ├── ANIMATION_MAP.md
    ├── INTEGRATION_GUIDE.md
    ├── ACCESSIBILITY_REPORT.md
    ├── PERFORMANCE_REPORT.md
    └── IMPLEMENTATION_REPORT.md
```

L'arborescence est une cible à adapter intelligemment après audit.

Le dossier composants-existants représente les composants actuels, et ne signifie pas qu'ils doivent être déplacés.

Ne pas créer de fichiers vides ou de composants fictifs uniquement pour respecter cette structure.

Chaque composant créé doit avoir une utilité réelle, un exemple, une documentation et des tests adaptés.

## 22. Indépendance de la bibliothèque

Les composants Motion Kit ne doivent pas dépendre directement :

- De Prisma.
- De PostgreSQL.
- De l'administration.
- Des données du portfolio.
- Des traductions spécifiques.
- Des projets professionnels.
- De mon identité graphique.
- De mes informations personnelles.
- De routes propres à l'application.

Ils doivent recevoir les données via des props, des slots ou des mécanismes d'adaptation documentés.

Utiliser des API simples et cohérentes.

Prévoir une personnalisation du thème via :

- Variables CSS.
- Props.
- Tokens.
- ClassName.
- Presets.

Éviter les dépendances circulaires.

Préserver la compatibilité des imports existants lorsqu'un composant est déplacé.

Éviter un fichier barrel global qui provoquerait le chargement systématique de toutes les bibliothèques d'animation.

## 23. Motion Provider

Créer un système central de configuration.

Profils obligatoires :

| Profil | Utilisation |
| --- | --- |
| cinematic | Portfolio créatif |
| immersive | Site vitrine |
| playful | Application pédagogique |
| professional | Application métier |
| minimal | Dashboard et productivité |
| reduced | Expérience allégée |

Exemple :

```tsx
<MotionProvider profile="cinematic">
  {children}
</MotionProvider>
```

Le profil doit adapter :

- Durées.
- Distances.
- Délais.
- Staggers.
- Intensités.
- Courbes.
- Springs.
- Parallaxes.
- Transitions.
- Animations continues.
- Effets liés au pointeur.

Le profil cinematic sera utilisé sur le site public.

L'administration doit conserver des interactions discrètes et professionnelles.

## 24. Préférences utilisateur

Prévoir une gestion cohérente des préférences de mouvement.

Modes envisagés :

- Automatique.
- Complet.
- Réduit.

Le mode automatique respecte les préférences du système.

Le mode réduit doit rester accessible à tout moment.

Le mode complet ne doit pas outrepasser une préférence système reduced motion sans choix explicite et accessible de l'utilisateur ; privilégier le respect de cette préférence.

Ne pas surcharger la navigation avec des paramètres inutiles.

Si un contrôle manuel est ajouté, le placer discrètement dans un emplacement logique.

La préférence peut être mémorisée localement sans nécessiter de compte.

## 25. Contrôle central des animations

Mettre en place, lorsque nécessaire, une gestion de :

- Pause.
- Relecture.
- Annulation.
- Nettoyage.
- Changement de route.
- Perte de visibilité de l'onglet.
- Sortie du viewport.
- Changement de résolution.
- Changement de préférence utilisateur.

Les animations infinies doivent pouvoir être suspendues.

Les timelines doivent être détruites proprement lors du démontage des composants.

Éviter un singleton global complexe si des mécanismes simples suffisent.

## 26. API des composants

Prévoir des API cohérentes.

Exemples :

```tsx
<MaskedText
  duration={0.9}
  stagger={0.08}
  reveal="words"
>
  Construire des solutions utiles.
</MaskedText>
```

```tsx
<ScrollReveal
  variant="fade-up"
  intensity="strong"
  once
>
  {children}
</ScrollReveal>
```

```tsx
<PointerTilt intensity={0.6}>
  {children}
</PointerTilt>
```

```tsx
<MagneticButton strength={0.25}>
  Découvrir mes projets
</MagneticButton>
```

```tsx
<AnimatedMarquee speed={35} pauseOnHover>
  {technologies}
</AnimatedMarquee>
```

Les noms et unités doivent être explicites.

Documenter si les durées sont exprimées en millisecondes ou en secondes.

Éviter des conventions incohérentes entre composants.

---

# PARTIE VIII — REFONTE DU PORTFOLIO

## 27. Introduction et chargement

Analyser précisément les introductions des sites de référence.

Créer une séquence d'entrée mémorable adaptée à mon identité.

Proposition :

1. Révélation du monogramme PS.
2. Animation typographique.
3. Transition par masque.
4. Apparition du Hero.
5. Apparition de la navigation.
6. Entrée synchronisée des fenêtres de projets.
7. Transition vers la navigation normale.

Un compteur peut être utilisé si une progression réelle est disponible.

Ne pas inventer un pourcentage de chargement.

Ne pas imposer un délai artificiel.

Le contenu doit être rapidement accessible.

Prévoir :

- Une introduction courte.
- Une version allégée.
- Une version désactivée en reduced motion.
- Une gestion des visites répétées.
- Un fallback si JavaScript échoue.
- Une protection contre les écrans de chargement bloqués.

Ne pas retarder inutilement le LCP.

Si le preloader complet dégrade les performances, préférer une introduction directement intégrée au Hero.

## 28. Hero

Fichier principal :

`app/_components/Hero.jsx`

Repenser profondément la mise en scène.

Conserver les informations dynamiques administrables.

### Composition

Le Hero doit :

- Présenter immédiatement mon identité.
- Expliquer clairement mon positionnement.
- Attirer visuellement.
- Mettre en valeur mes réalisations.
- Donner envie de poursuivre la visite.

Utiliser une typographie expressive.

Améliorer la hiérarchie entre :

- Nom.
- Intitulé professionnel.
- Proposition de valeur.
- CTA.
- Projets.
- Liens sociaux.

### Animations

Prévoir :

- Masked Text Reveal.
- Split Text.
- Word Reveal.
- Animation par ligne.
- Blur Reveal lorsque pertinent.
- Révélation du portrait.
- Animation du monogramme.
- Stagger des contenus.
- Boutons magnétiques.
- Apparition progressive des liens.
- Animation de disponibilité.
- Spotlight discret.
- Parallaxe au pointeur.
- Parallaxe au scroll.
- Indicateur de défilement.
- Transition vers la section suivante.

Ne pas animer simultanément chaque élément sans hiérarchie.

Créer une véritable timeline.

### HeroShowcase

Conserver les fenêtres de projets existantes.

Améliorer :

- La profondeur.
- La perspective.
- Les couches.
- Les ombres.
- Les compositions.
- Le chevauchement.
- La révélation.
- La parallaxe.
- Les interactions au pointeur.

Les fenêtres doivent valoriser mes réalisations réelles.

Utiliser les captures administrables lorsqu'elles sont disponibles.

Conserver des schémas abstraits clairement identifiables comme tels lorsque les captures ne sont pas disponibles.

Ne pas présenter un schéma comme une capture réelle.

## 29. Navigation

### Desktop

Améliorer :

- Le logo.
- L'indicateur de page active.
- Le survol des liens.
- Les transitions.
- L'adaptation au scroll.
- La cohérence du header.
- La fluidité de navigation.

Étudier une navigation flottante si elle améliore réellement le rendu.

Conserver un accès rapide aux sections essentielles.

### Mobile

Créer une navigation immersive.

Prévoir :

- Morphing du hamburger.
- Animation d'ouverture.
- Animation de fermeture.
- Révélation successive des liens.
- Transition par masque.
- Arrière-plan.
- Indicateur actif.
- Fermeture avec Échap.
- Fermeture au clic extérieur.
- Restauration du focus.
- Gestion de la navigation clavier.
- Gestion correcte du défilement.

Ne pas bloquer inutilement le visiteur.

Respecter le fonctionnement des langues et du CV.

## 30. Transitions de pages

Créer un système cohérent de transitions entre :

- Accueil.
- Projets.
- Études de cas.
- Expertises.
- Parcours.
- Contact.

Étudier les possibilités compatibles avec les versions réelles de Next.js et React.

Effets possibles :

- Transition par masque.
- Fade contrôlé.
- Révélation typographique.
- Transition de profondeur.
- Shared Element Transition.
- Transition entre miniature et Hero d'étude de cas.

Les Shared Element Transitions sont particulièrement intéressantes pour les projets.

Lorsqu'un utilisateur clique sur une réalisation, étudier la possibilité de transformer visuellement sa miniature en visuel principal de l'étude de cas.

Prévoir une alternative stable si les API nécessaires ne sont pas suffisamment fiables.

Préserver impérativement :

- Next Link.
- Prefetch.
- URL.
- Ancres.
- Navigation directe.
- Retour arrière.
- Retour avant.
- Changement de langue.
- Restauration du scroll.
- Accessibilité.
- SEO.

Ne jamais introduire des délais artificiels importants avant une navigation.

## 31. Projet principal

Transformer FeaturedProject en section immersive.

Prévoir :

- Une grande capture.
- Une révélation par masque.
- Une composition sticky lorsque adaptée.
- Un déroulement narratif.
- Des annotations éventuelles.
- La mise en évidence du problème.
- La présentation de la solution.
- La mise en valeur des points forts.
- Les résultats réels.
- Les technologies utilisées.
- Une transition vers l'étude de cas.

Éviter les blocs de texte trop longs sur l'accueil.

Ne conserver que les informations utiles à la compréhension.

## 32. Projets sélectionnés

Créer des compositions variées.

Ne pas présenter tous les projets dans des cartes identiques.

Étudier :

- Grandes cartes éditoriales.
- Cartes asymétriques.
- Présentations alternées.
- Cartes avec profondeur.
- Galeries.
- Aperçus animés.
- Cartes empilées.
- Défilement horizontal lorsque pertinent.

Animations possibles :

- PointerTilt.
- Image Reveal.
- Hover Zoom.
- Glowing Border.
- Spotlight.
- Stagger.
- Text Hover.
- Magnetic CTA.
- Animated Arrow.
- Transition vers les détails.

Ne pas combiner systématiquement tous ces effets.

Chaque projet doit conserver une présentation claire.

## 33. Projets secondaires

Créer une présentation éditoriale plus légère.

Prévoir :

- Liste animée.
- Aperçu d'image au survol.
- Révélation du titre.
- Animation des lignes.
- Transition des miniatures.
- Liens visibles et accessibles.

Sur mobile, proposer une alternative tactile.

Ne pas rendre une information essentielle dépendante du hover.

## 34. Études de cas

Transformer les pages de détails en expériences narratives.

Structure recommandée :

- Hero du projet.
- Présentation.
- Contexte.
- Problème.
- Objectifs.
- Mon rôle.
- Solution.
- Architecture.
- Fonctionnalités.
- Captures.
- Résultats.
- Technologies.
- Enseignements.
- Projet suivant.

Adapter cette structure aux informations réellement disponibles.

Prévoir :

- Progression de lecture.
- Chapitres.
- Sticky navigation lorsque pertinente.
- Masques d'images.
- Galeries interactives.
- Transitions de sections.
- Diagrammes animés.
- Animation du passage au projet suivant.

Ne pas inventer de résultats, de témoignages ou de chiffres.

Préserver la confidentialité des projets professionnels.

Ne jamais exposer :

- Données clients.
- Informations personnelles.
- Identifiants.
- IP privées.
- Secrets.
- Captures non autorisées.
- Informations internes sensibles.

## 35. Expertises

Transformer la grille uniforme en une composition Bento animée.

Chaque carte doit exprimer une expertise réelle.

### Développement Full Stack

Illustration d'une interface qui communique avec son backend.

### Backend et API

Illustration de requêtes entre services.

### Bases de données

Illustration de relations ou d'échanges de données.

### Architecture

Illustration de composants logiciels connectés.

### DevOps

Illustration de pipeline, déploiement, conteneurs et infrastructure.

Les illustrations doivent être pédagogiques, légères et pertinentes.

Privilégier CSS et SVG.

Utiliser des animations plus complexes uniquement si cela apporte une réelle valeur.

## 36. Technologies

Créer une présentation vivante des technologies renseignées dans l'administration.

Possibilités :

- Infinite Marquee.
- Animated Grid.
- Orbit Animation.
- Catégories interactives.
- Apparitions successives.
- Effets de survol.
- Visualisation des relations entre technologies.

Ne pas afficher de technologie non réellement maîtrisée pour remplir une animation.

Éviter les pourcentages arbitraires de maîtrise.

Prévoir une pause pour les animations continues.

## 37. Méthode de travail

Améliorer `MethodTimeline.jsx`.

Transformer la timeline en parcours narratif.

Prévoir :

- Ligne de progression.
- Activation des étapes.
- Mise en évidence de l'étape actuelle.
- Transition du contenu.
- Illustrations.
- Interactions manuelles.
- Possibilité de parcourir rapidement toutes les étapes.

La timeline peut suivre le scroll sur desktop et adopter une présentation verticale adaptée sur mobile.

Ne pas rendre le contenu dépendant de la position du scroll.

## 38. Parcours professionnel

Repenser la page À propos.

S'inspirer particulièrement du storytelling éditorial de Nènè Fofana.

Prévoir :

- Chapitres.
- Dates typographiques.
- Timeline.
- Révélations progressives.
- Images lorsque disponibles.
- Transitions éditoriales.
- Présentation de mon évolution.
- Mise en valeur des expériences.
- Mise en valeur des projets.

Conserver les données réelles de l'administration.

Ne pas inventer de diplômes, certifications, expériences ou postes.

Ne pas transformer la page en une biographie inutilement longue.

## 39. Infrastructure interactive

Améliorer `InfraFlow.jsx`.

Créer une démonstration technique interactive.

Exemple de parcours :

Navigateur → HTTPS → Reverse Proxy → Application/API → PostgreSQL → Réponse.

Adapter le scénario aux technologies effectivement présentées dans le portfolio.

Prévoir :

- Animation des connecteurs.
- Circulation de paquets.
- Activation successive des nœuds.
- Indication de l'étape courante.
- Animation de la réponse.
- Possibilité de rejouer.
- Version statique.
- Version mobile.
- Reduced motion.

Indiquer qu'il s'agit d'une simulation pédagogique.

Ne pas envoyer de requête vers une infrastructure privée.

Ne pas exposer de détails techniques sensibles.

Étudier aussi la possibilité de proposer plusieurs scénarios simples si cela améliore la démonstration, sans rendre la section inutilement complexe.

## 40. Contact

Créer une expérience simple et élégante.

Prévoir :

- Titre animé.
- Transitions de champs.
- Focus.
- Feedback.
- États de chargement.
- Toasts animés.
- États de succès.
- États d'erreur.

Les confirmations doivent correspondre à un résultat réel du serveur.

Préserver les protections et validations existantes.

Ne pas ralentir la saisie avec des animations.

## 41. Footer

Créer une véritable conclusion visuelle.

Prévoir :

- Grande typographie.
- CTA de collaboration.
- Animation du monogramme.
- Liens sociaux interactifs.
- Retour en haut.
- Transition depuis la dernière section.
- Marquee éventuel.

Éviter un footer excessivement volumineux ou rempli d'informations répétitives.

---

# PARTIE IX — CATALOGUE COMPLET DES ANIMATIONS

## 42. Catalogue minimal

Étudier et implémenter les effets pertinents parmi les suivants.

### Textes

- Split Text.
- Word Reveal.
- Letter Reveal.
- Masked Text.
- Blur Reveal.
- Text Scramble.
- Rotating Text.
- Text Hover.
- Line Reveal.
- Staggered Typography.
- Scroll Text Reveal.
- Typographic Marquee.

### Images

- Image Reveal.
- Clip Path Reveal.
- Image Mask.
- Zoom Reveal.
- Image Parallax.
- Hover Image Preview.
- Floating Image.
- Depth Layers.
- Image Curtain.
- Gallery Transition.

### Scroll

- Scroll Reveal.
- Stagger.
- Sticky Storytelling.
- Horizontal Scroll.
- Scroll Progress.
- Parallax.
- Scroll Sequence.
- Section Transition.
- Pinned Section.
- Stacked Cards.
- Scroll-linked Timeline.

### Interactions

- Magnetic Button.
- PointerTilt.
- Spotlight.
- Glowing Border.
- Custom Cursor.
- Cursor Follower.
- Press Feedback.
- Animated Link.
- Hover Lift.
- Morphing Button.
- Animated Icons.
- Cursor Reactive Background.

### Navigation

- Animated Menu.
- Hamburger Morph.
- Mask Transition.
- Page Transition.
- Shared Element Transition.
- Animated Presence.
- Animated Modal.
- Navigation Indicator.

### Visuels techniques

- Animated Bento.
- Animated Beam.
- Animated Counter.
- Animated Timeline.
- Animated SVG.
- Animated Grid.
- Orbit Animation.
- Floating Layers.
- Request Flow.
- Pipeline Animation.

### Arrière-plans

- Ambient Glow.
- Subtle Gradient Motion.
- Grid Motion.
- Spotlight Background.
- Pointer Reactive Light.
- Animated Shapes.

### Feedback

- Animated Toast.
- Loading Indicator.
- Skeleton Reveal.
- Success Animation.
- Error Animation.
- Progress Animation.

Ce catalogue n'est pas une obligation d'activer tous les effets sur le site.

Les effets non adaptés au portfolio peuvent être conservés dans le Motion Playground.

Les animations effectivement observées sur les deux références doivent être prioritaires.

---

# PARTIE X — MOTION PLAYGROUND

## 43. Création du laboratoire

Créer un laboratoire interactif permettant de visualiser, tester et réutiliser les animations.

Route proposée :

`/motion-lab`

Adapter à l'architecture réelle.

Cette route ne doit pas apparaître dans la navigation publique par défaut.

Elle doit être inaccessible en production publique, sauf activation explicite avec protection appropriée.

## 44. Interface du laboratoire

Prévoir :

- Navigation par catégorie.
- Recherche.
- Liste des animations.
- Aperçu.
- Paramètres.
- Code d'utilisation.
- Documentation.
- Indicateurs techniques.

Organisation suggérée :

```text
┌────────────────────────────────────────────┐
│ Motion Lab          Recherche     Profil  │
├───────────────┬────────────────────────────┤
│ Text          │                            │
│ Scroll        │     Aperçu interactif      │
│ Interactions  │                            │
│ Transitions   │                            │
│ Backgrounds   ├────────────────────────────┤
│ Feedback      │ Durée / Délai / Easing     │
│               │ Intensity / Replay / Pause │
└───────────────┴────────────────────────────┘
```

Adapter cette interface sur mobile.

## 45. Paramètres interactifs

Pour chaque animation, permettre lorsque pertinent :

- Rejouer.
- Pause.
- Reprendre.
- Réinitialiser.
- Modifier la durée.
- Modifier le délai.
- Modifier le stagger.
- Modifier l'easing.
- Modifier l'amplitude.
- Modifier l'intensité.
- Modifier la direction.
- Modifier la rotation.
- Modifier la perspective.
- Modifier les couleurs.
- Modifier le profil.
- Tester reduced motion.
- Tester les comportements tactiles.
- Tester différentes tailles de viewport.

## 46. Comparateur d'animations

Créer un mode de comparaison.

Permettre de comparer :

- Animation actuelle du portfolio.
- Animation proposée.
- Variante légère.
- Variante cinématique.
- Variante mobile.
- Variante reduced motion.

Afficher lorsque disponible :

- Durée.
- Distance.
- Type de déclencheur.
- Dépendances.
- Coût approximatif ou mesuré.

Ne pas afficher de mesures de performance fictives.

## 47. Documentation des composants

Chaque animation doit comporter :

- Nom.
- Description.
- Objectif.
- Démonstration.
- Props.
- Valeurs par défaut.
- Variantes.
- Exemple d'utilisation.
- Dépendances.
- Licence.
- Source d'inspiration.
- Contraintes.
- Comportement mobile.
- Comportement reduced motion.
- Situations recommandées.
- Situations déconseillées.

Ajouter un bouton de copie du code.

L'exemple copié doit correspondre réellement au composant et aux paramètres sélectionnés.

## 48. Animation Map

Créer une cartographie des animations utilisées dans le portfolio.

Pour chaque page :

- Sections.
- Composants.
- Animations actives.
- Profils.
- Déclencheurs.
- Séquences.
- Dépendances.
- Alternatives mobiles.
- Alternatives accessibles.

Cette cartographie doit permettre de retrouver facilement l'origine d'une animation et de la reproduire dans un autre projet.

---

# PARTIE XI — PRÉPARATION DE LA BIBLIOTHÈQUE INDÉPENDANTE

## 49. Architecture future

Préparer l'extraction future du Motion Kit vers une bibliothèque indépendante.

Architecture envisagée :

```text
paterne-motion-kit/
├── packages/
│   ├── core/
│   ├── react/
│   ├── next/
│   └── styles/
│
├── apps/
│   ├── playground/
│   └── documentation/
│
├── examples/
│   ├── creative-portfolio/
│   ├── landing-page/
│   ├── educational-app/
│   └── business-dashboard/
│
├── tests/
├── docs/
├── package.json
└── README.md
```

Ne pas transformer immédiatement tout mon portfolio en monorepo.

Préparer des frontières techniques permettant une extraction progressive.

## 50. Réutilisation

Le Motion Kit doit être compatible avec :

- React.
- Next.js.
- Des projets avec Tailwind CSS.
- Des projets sans Tailwind CSS lorsque raisonnablement possible.

Prévoir :

- Des exports documentés.
- Des composants indépendants.
- Des dépendances clairement identifiées.
- Une distinction entre dépendances obligatoires et optionnelles.
- Un mécanisme de personnalisation.
- Une compatibilité SSR lorsque pertinente.
- Une documentation d'installation.

Étudier les peerDependencies pour une future distribution npm.

Ne pas publier automatiquement le package.

## 51. Exemples d'intégration

Fournir des exemples pour :

### Portfolio

Profil cinematic.

### Site vitrine

Profil immersive.

### Application pédagogique

Profil playful.

### Application métier

Profil professional.

### Dashboard

Profil minimal.

Les exemples doivent démontrer comment utiliser les mêmes composants avec des intensités différentes.

Ne pas dupliquer inutilement toutes les implémentations pour chaque profil.

## 52. Versionnement futur

Préparer :

- Une convention de versionnement.
- Une API stable.
- Un changelog.
- Une stratégie de dépréciation.
- Une documentation des breaking changes.
- Un guide de migration.

Ne pas introduire une complexité de publication prématurée.

L'objectif immédiat reste l'amélioration du portfolio et la préparation d'une bibliothèque réellement réutilisable.

---

# PARTIE XII — RESPONSIVE ET EXPÉRIENCE UTILISATEUR

## 53. Mobile First

Concevoir une véritable expérience mobile.

Ne pas simplement réduire la version desktop.

Tester :

- 320 px.
- 375 px.
- 390 px.
- 430 px.
- 768 px.
- 1024 px.
- 1280 px.
- 1440 px.
- 1920 px.

Tester différentes orientations.

Vérifier :

- Les espacements.
- Les textes.
- Les boutons.
- Les menus.
- Les images.
- Les cartes.
- Les galeries.
- Les transitions.
- Le scroll.
- Les zones tactiles.
- Les sticky sections.
- Les débordements.

## 54. Adaptation des animations

Sur mobile :

- Désactiver les effets dépendants du pointeur.
- Adapter les parallaxes.
- Réduire les amplitudes.
- Éviter les sections pinned excessives.
- Adapter les scrolls horizontaux.
- Préserver le scroll natif.
- Éviter les interactions nécessitant uniquement le hover.
- Adapter les timelines.
- Conserver une expérience visuellement riche.

Prévoir une version tactile spécifique lorsque nécessaire.

## 55. Fluidité de navigation

Le visiteur doit pouvoir :

- Trouver rapidement mes projets.
- Comprendre mes compétences.
- Consulter mon parcours.
- Télécharger mon CV.
- Me contacter.
- Changer de langue.
- Accéder directement à une étude de cas.

Les animations ne doivent pas ralentir ces actions.

Ne pas imposer un parcours linéaire obligatoire.

Éviter le scroll-jacking.

Ne pas masquer les fonctionnalités derrière des interactions difficiles à découvrir.

## 56. Hiérarchie des informations

Supprimer ou simplifier les contenus répétitifs et les informations inutiles.

Ne pas supprimer une information métier importante sans analyser son rôle.

Chaque section doit répondre à une question claire :

- Qui suis-je ?
- Que sais-je construire ?
- Qu'ai-je réalisé ?
- Comment est-ce que je travaille ?
- Quelles technologies est-ce que j'utilise ?
- Comment me contacter ?

Le site doit privilégier les preuves et les réalisations plutôt que des affirmations marketing génériques.

---

# PARTIE XIII — ACCESSIBILITÉ

## 57. Reduced Motion

Respecter `prefers-reduced-motion`.

Le système doit fonctionner si cette préférence change pendant une visite.

Prévoir :

- Désactivation des parallaxes fortes.
- Suppression des rotations excessives.
- Réduction des animations continues.
- Suppression des transitions bloquantes.
- Affichage direct des contenus.
- Alternatives statiques.

Le contenu doit rester identique et accessible.

Ne jamais masquer une information essentielle en reduced motion.

## 58. Accessibilité clavier

Vérifier :

- Tab.
- Shift + Tab.
- Enter.
- Espace.
- Échap.
- Navigation dans les menus.
- Focus visible.
- Restauration du focus.
- Navigation des galeries.
- Contrôles interactifs.
- Modales.

Les animations ne doivent pas provoquer de déplacement imprévisible du focus.

## 59. Lecteurs d'écran

Préserver la sémantique HTML.

Pour les animations de texte :

- Éviter la lecture lettre par lettre.
- Préserver le texte accessible complet.
- Masquer uniquement les doublons décoratifs.

Pour les animations visuelles :

- Utiliser aria-hidden lorsque pertinent.
- Fournir des alternatives textuelles.
- Préserver les labels.
- Éviter les annonces répétitives inutiles.

## 60. Accessibilité générale

Viser WCAG 2.2 AA.

Vérifier notamment :

- Contrastes.
- Focus.
- Zones interactives.
- Navigation.
- Alternatives.
- Contrôles de mouvement.
- Informations indépendantes de la couleur.
- Absence de clignotements dangereux.

Ne pas prétendre à une conformité complète sans audit approprié.

Documenter les critères effectivement vérifiés.

---

# PARTIE XIV — PERFORMANCE ET INGÉNIERIE

## 61. Performance Budget

Définir un budget de performances après avoir mesuré l'état initial.

Surveiller :

- JavaScript initial.
- CSS.
- Images.
- Polices.
- Nombre de requêtes.
- Temps d'exécution JavaScript.
- Long tasks.
- Temps de rendu.
- Layout shifts.
- Consommation mémoire.

Objectifs Core Web Vitals :

- LCP inférieur ou égal à 2,5 secondes.
- INP inférieur ou égal à 200 ms.
- CLS inférieur ou égal à 0,1.

Viser une fluidité proche de 60 FPS lorsque l'appareil le permet.

Ces objectifs doivent être mesurés ou explicitement documentés comme non vérifiés.

Distinguer les mesures Lighthouse, les tests de laboratoire et les données utilisateurs réelles.

## 62. Optimisation des animations

Privilégier :

- Transform.
- Opacity.
- CSS.
- SVG.
- Imports dynamiques.
- Chargement différé.
- Client islands.
- IntersectionObserver.
- RequestAnimationFrame.
- Nettoyage des animations.
- Mutualisation des listeners.

Éviter :

- Recalculs fréquents de layout.
- Rerenders à chaque mouvement de souris.
- Animations de dimensions coûteuses.
- Flous excessifs.
- Will-change permanent.
- Timelines non détruites.
- Animations hors écran.
- Listeners redondants.
- SetInterval inutiles.
- Dépendances lourdes non utilisées.

## 63. Gestion des ressources

Suspendre les animations décoratives lorsque :

- Le composant n'est plus visible.
- L'onglet est en arrière-plan.
- La page change.
- L'utilisateur active reduced motion.

Éviter les animations WebGL et canvas continues si elles n'apportent pas une valeur réelle.

Prévoir des fallbacks légers.

Ne pas collecter inutilement des informations sur l'appareil.

## 64. Images et médias

Optimiser :

- Les captures de projets.
- Les portraits.
- Les images de galeries.
- Les miniatures.
- Les illustrations.

Utiliser les capacités de Next Image lorsque adaptées.

Vérifier :

- Dimensions.
- Formats.
- Compression.
- Lazy loading.
- Priorité de l'image LCP.
- Stabilité du layout.
- Qualité visuelle.

Préserver le système de stockage existant.

Ne pas exposer les médias privés.

## 65. Polices et typographie

Préserver ou améliorer les polices existantes.

Analyser :

- Lisibilité.
- Hiérarchie.
- Graisses.
- Interlignage.
- Espacement.
- Tailles fluides.
- Chargement.
- Layout shift.

S'assurer que les animations Split Text restent correctes lorsque les polices sont chargées, que les textes changent de langue ou que la largeur d'écran évolue.

## 66. Robustesse

Prévoir des comportements stables lorsque :

- JavaScript échoue.
- Une image ne charge pas.
- Une animation est interrompue.
- Une navigation est déclenchée rapidement.
- Le viewport change.
- Le visiteur change de langue.
- Le navigateur ne supporte pas une API.
- L'utilisateur revient sur une page.
- Une requête serveur échoue.

Ne pas afficher un écran vide en cas d'échec d'une animation.

Le Motion Kit ne doit pas introduire de dépendance critique empêchant l'utilisation normale du portfolio.

---

# PARTIE XV — SEO ET RENDU SERVEUR

## 67. Préservation du SEO

Conserver :

- Métadonnées.
- Titres.
- Descriptions.
- Open Graph.
- URL canoniques.
- Hreflang.
- Sitemap.
- Robots.
- JSON-LD.
- Liens internes.
- Redirections.
- Contenus bilingues.

Ne pas rendre les pages publiques entièrement clientes uniquement pour les animer.

## 68. Server Components

Préserver les Server Components pour les contenus qui n'ont pas besoin d'interactivité.

Utiliser des Client Components ciblés.

Le MotionProvider ne doit pas entraîner une conversion inutile de toute l'application en rendu client.

Éviter les erreurs d'hydratation.

Le contenu principal doit être présent dans le HTML serveur.

## 69. Bilinguisme

Conserver le fonctionnement du français et de l'anglais.

Vérifier particulièrement :

- Split Text.
- Text Reveal.
- Retours à la ligne.
- Typographie française.
- Accents.
- Apostrophes.
- Mots longs.
- Longueur variable des titres.
- Changement de langue.
- Navigation.

Ne pas coder en dur des textes qui doivent être traduits.

---

# PARTIE XVI — ADMINISTRATION

## 70. Préservation du back-office

Le back-office n'est pas la cible principale de cette refonte.

Ne pas le transformer en expérience cinématique.

Conserver une interface :

- Rapide.
- Simple.
- Fonctionnelle.
- Professionnelle.
- Accessible.

Les améliorations éventuelles doivent se limiter aux micro-interactions utiles.

Préserver toutes les opérations CRUD et les fonctionnalités de publication.

## 71. Gestion du contenu

Toutes les informations déjà administrables doivent le rester.

Les nouveaux composants doivent fonctionner avec :

- Des textes courts ou longs.
- Des images présentes ou absentes.
- Des listes variables.
- Des projets ajoutés ou supprimés.
- Des contenus français et anglais.

Ne pas construire une mise en page qui ne fonctionne qu'avec les données actuelles.

Ne pas transformer les contenus dynamiques en tableaux codés en dur.

Ne pas introduire des paramètres d'animation complexes dans l'administration sans besoin réel.

---

# PARTIE XVII — STRATÉGIE DE TESTS

## 72. Baseline avant modification

Avant la refonte :

- Exécuter les tests existants.
- Mesurer les performances.
- Réaliser des captures.
- Identifier les régressions déjà présentes.
- Noter les erreurs console.
- Vérifier les principales routes.
- Vérifier l'administration.

Ne pas attribuer à la refonte un défaut qui existait déjà.

## 73. Tests unitaires

Ajouter des tests pour les comportements pertinents :

- Motion Profiles.
- Motion Presets.
- Tokens.
- Variantes.
- Calcul des paramètres.
- Gestion reduced motion.
- Activation selon le pointeur.
- Utilitaires.
- Nettoyage.
- Gestion des préférences.

Éviter les tests qui vérifient uniquement les détails internes sans valeur fonctionnelle.

## 74. Tests de composants

Vérifier :

- Montage.
- Démontage.
- Props.
- Valeurs par défaut.
- Variantes.
- Relecture.
- Pause.
- Réinitialisation.
- Accessibilité.
- Interactions rapides.
- Nettoyage des listeners.
- Nettoyage des timelines.

## 75. Tests Playwright

Créer ou enrichir une suite E2E.

Tester :

- Toutes les pages publiques.
- Les routes françaises.
- Les routes anglaises.
- Les navigations.
- Les études de cas.
- Les liens.
- Les formulaires.
- Les téléchargements.
- Les menus.
- Les animations.
- Les transitions.
- Les ancres.
- Le retour arrière.
- Le retour avant.
- Le changement de langue.
- Reduced motion.
- Mobile.
- Desktop.
- Clavier.

Tester les interactions rapides et les interruptions d'animation.

## 76. Tests visuels automatisés

Créer une stratégie de captures comparatives.

Effectuer des captures :

- Avant animation.
- Pendant animation lorsque pertinent.
- Après animation.
- En mode reduced motion.
- Sur mobile.
- Sur desktop.
- Sur plusieurs langues.

Pour les snapshots statiques, stabiliser ou désactiver les animations afin d'éviter les faux positifs.

Tester les animations elles-mêmes avec des scénarios dédiés.

Conserver des preuves visuelles des améliorations.

Examiner réellement les captures.

Corriger les défauts avant de déclarer la tâche terminée.

## 77. Tests de performance

Mesurer avant et après :

- Lighthouse.
- Poids JavaScript.
- LCP.
- CLS.
- TBT comme indicateur de laboratoire.
- Long tasks.
- Temps de chargement.
- Comportement au scroll.
- Mémoire lorsque mesurable.

Tester sur un environnement mobile simulé.

Ne pas présenter un score Lighthouse comme la preuve d'une performance réelle universelle.

## 78. Tests de non-régression

Vérifier particulièrement :

- Administration.
- Authentification.
- Publication des projets.
- Traductions.
- Upload de médias.
- CV.
- Formulaire de contact.
- SEO.
- Liens.
- Données dynamiques.
- Statuts des projets.
- Confidentialité.

Ne pas tester avec des données sensibles de production.

Utiliser un environnement local ou de test.

## 79. Commandes finales

Exécuter les commandes disponibles :

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Adapter aux scripts réellement présents.

Ajouter les commandes E2E et de vérification visuelle nécessaires.

Ne pas supprimer ou désactiver des tests simplement pour obtenir un résultat vert.

Documenter les blocages et les tests non exécutés.

---

# PARTIE XVIII — ORGANISATION DES TRAVAUX

## 80. Exécution par lots

### Lot 0 — Audit

- Git.
- Branches.
- État initial.
- Architecture.
- Références.
- Captures.
- Performances.
- Risques.

### Lot 1 — Direction artistique

- Signature visuelle.
- Motion Signature.
- Chorégraphie.
- Rythme.
- Typographie.
- Design tokens.
- Animation Map initiale.

### Lot 2 — Fondations Motion Kit

- Architecture.
- Motion Provider.
- Profils.
- Préférences.
- Tokens.
- Presets.
- Hooks.
- MotionObserver.
- PointerTilt.

### Lot 3 — Composants fondamentaux

- Reveal.
- Text animations.
- Image animations.
- Parallax.
- Stagger.
- Magnetic Button.
- Spotlight.
- Animated Links.

### Lot 4 — Introduction et Hero

- Intro Sequence.
- Monogramme.
- Hero.
- HeroShowcase.
- Navigation.
- Première impression.

### Lot 5 — Projets

- FeaturedProject.
- Cartes.
- Listes.
- Captures.
- Études de cas.
- Transitions entre projets.

### Lot 6 — Expertises et technologies

- Bento Grid.
- Illustrations.
- Marquee.
- Technologies.
- Interactions.

### Lot 7 — Parcours et méthode

- Storytelling.
- Timeline.
- Chapitres.
- Expériences.

### Lot 8 — Infrastructure

- Animated Beam.
- Simulation de requête.
- Diagrammes.
- Visualisations techniques.

### Lot 9 — Navigation et transitions globales

- Transitions de pages.
- Menus.
- Footer.
- Contact.
- Feedback.
- Toasts.

### Lot 10 — Animations complémentaires

- Comparaison avec les références.
- Reproduction des effets manquants.
- Adaptations.
- Catalogue.

### Lot 11 — Motion Playground

- Catalogue.
- Paramètres.
- Prévisualisation.
- Comparateur.
- Exemples.
- Documentation.

### Lot 12 — Réutilisabilité

- API des composants.
- Exemples externes.
- Frontières de packages.
- Guide d'intégration.

### Lot 13 — Responsive et accessibilité

- Mobile.
- Tablette.
- Desktop.
- Reduced motion.
- Clavier.
- Lecteurs d'écran.
- Fallbacks.

### Lot 14 — Performance

- Bundle.
- Images.
- Polices.
- Nettoyage.
- Animations hors écran.
- Optimisations.

### Lot 15 — Recette finale

- Tests.
- Captures.
- Comparaisons.
- Corrections.
- Documentation.
- Rapport.

## 81. Autonomie

Travaille lot par lot.

Ne t'arrête pas après chaque lot pour me demander une validation technique ordinaire.

Prends des initiatives pertinentes.

Ne te limite pas strictement aux exemples fournis lorsqu'une meilleure solution est identifiée.

Documente les décisions importantes.

Lorsqu'un blocage survient :

1. Identifier sa cause.
2. Examiner les alternatives.
3. Documenter la limitation.
4. Continuer les tâches indépendantes.

Demander une validation uniquement pour :

- Une opération destructive.
- Une exposition de données privées.
- Un coût externe.
- Une modification majeure hors périmètre.
- Une modification de production.
- Une publication externe.

## 82. Gestion Git

- Branche dédiée.
- Commits cohérents.
- Messages explicites.
- Préservation des travaux existants.
- Aucun secret commité.
- Aucun déploiement automatique.
- Aucun push non autorisé.
- Aucune fusion automatique sur main.

Chaque commit doit correspondre à une étape identifiable.

## 83. Revue critique

Après chaque lot important, effectuer une revue du travail.

Examiner :

- Qualité visuelle.
- Maintenabilité.
- Performance.
- Accessibilité.
- Responsive.
- Réutilisabilité.
- Cohérence.
- Régressions.

Ne pas considérer une implémentation comme correcte simplement parce qu'elle compile.

Lorsque plusieurs solutions existent, choisir la plus adaptée et documenter les compromis.

---

# PARTIE XIX — DOCUMENTATION

## 84. Documents obligatoires

Créer et maintenir :

### AUDIT_MOTION.md

État initial, problèmes, risques et opportunités.

### REFERENCE_ANIMATIONS.md

Catalogue des animations réellement observées sur les deux sites.

### MOTION_SYSTEM.md

Architecture, profils, tokens, signatures et règles.

### COMPONENT_CATALOG.md

Documentation des composants.

### ANIMATION_MAP.md

Cartographie des animations par page et section.

### INTEGRATION_GUIDE.md

Installation et réutilisation dans d'autres projets.

### ACCESSIBILITY_REPORT.md

Vérifications, résultats et limitations.

### PERFORMANCE_REPORT.md

Comparaisons avant/après.

### IMPLEMENTATION_REPORT.md

Bilan complet.

### CHANGELOG.md

Historique des modifications du Motion Kit.

Éviter une documentation inutilement répétitive.

Chaque document doit avoir un objectif distinct.

## 85. Matrice de fidélité aux références

Créer un tableau :

| Référence | Animation | Observation réelle | Implémentation | Fidélité | Statut |
| --- | --- | --- | --- | --- | --- |
| Site 1 ou 2 | Nom | Description | Composant | Écarts | État |

Statuts possibles :

- Reproduite.
- Adaptée.
- Réinterprétée.
- Non retenue.
- Bloquée.
- Non vérifiée.

Les différences doivent être expliquées.

Ne pas attribuer un pourcentage arbitraire de fidélité sans méthode.

## 86. Inventaire des composants

Pour chaque composant :

- Nom.
- Fichier.
- Objectif.
- API.
- Dépendances.
- Licence.
- Exemple.
- Utilisation dans le portfolio.
- Utilisation possible ailleurs.
- Tests.
- Contraintes.
- Accessibilité.
- Performance.

## 87. Décisions d'architecture

Documenter les décisions importantes, notamment :

- Pourquoi Motion.
- Pourquoi GSAP.
- Pourquoi Lenis ou pourquoi ne pas l'utiliser.
- Pourquoi conserver IntersectionObserver.
- Comment les systèmes coexistent.
- Pourquoi certaines animations ont été simplifiées.
- Pourquoi certains effets ont été écartés.
- Comment le Motion Kit pourra être extrait.

---

# PARTIE XX — CRITÈRES D'ACCEPTATION

## 88. Critères visuels

Le résultat doit présenter :

- Une amélioration visuelle majeure.
- Une introduction mémorable.
- Un Hero cinématique.
- Une identité graphique cohérente.
- Une véritable signature Motion Design.
- Une navigation animée.
- Des sections visuellement distinctes.
- Des transitions cohérentes.
- Des projets mis en scène.
- Un storytelling au défilement.
- Des expertises vivantes.
- Une infrastructure interactive.
- Un footer travaillé.

Les animations ne doivent pas se résumer à des fade-in.

## 89. Critères techniques

- Architecture existante préservée.
- Données dynamiques préservées.
- Administration fonctionnelle.
- Bilinguisme fonctionnel.
- SEO préservé.
- Pas d'erreur d'hydratation.
- Pas de contenu bloqué.
- Pas de fuite mémoire identifiable.
- Pas de dépendance redondante injustifiée.
- Pas de régression critique.
- Tests disponibles exécutés.
- Build vérifié.
- Blocages documentés.

## 90. Critères de réutilisabilité

- Motion Kit indépendant des données.
- Composants configurables.
- Profils disponibles.
- API documentées.
- Playground fonctionnel.
- Exemples d'intégration.
- Dépendances identifiées.
- Préparation à une extraction future.
- Aucune donnée privée dans la bibliothèque.

## 91. Critères UX

- Navigation rapide.
- Contenu lisible.
- Aucun délai artificiel important.
- Expérience mobile adaptée.
- Interactions compréhensibles.
- Accessibilité préservée.
- Reduced motion fonctionnel.
- CTA facilement accessibles.
- Absence de surcharge visuelle.

## 92. Critères de fidélité aux références

- Les deux sites ont été analysés réellement lorsque accessibles.
- Les animations ont été documentées.
- Les comportements intéressants ont été reproduits ou adaptés.
- Les choix non retenus sont expliqués.
- Les différences avec les références sont identifiées.
- Aucune observation non vérifiée n'est présentée comme certaine.

---

# PARTIE XXI — RAPPORT FINAL

## 93. Rapport de livraison

À la fin, fournir un rapport contenant :

### Résumé exécutif

Présentation concise du résultat.

### Audit

Branches, état initial et problèmes.

### Références

Animations identifiées et méthodes de reproduction.

### Refonte

Pages et composants améliorés.

### Motion Kit

Architecture, composants, profils et possibilités de réutilisation.

### Tests

Résultats réels.

### Performances

Mesures avant/après.

### Accessibilité

Résultats et limitations.

### Git

Branche, commits et état final.

### Décisions

Choix techniques et compromis.

### Limitations

Blocages et éléments non vérifiés.

### Prochaines étapes

Améliorations pertinentes restant à effectuer.

Ne pas utiliser un pourcentage d'avancement arbitraire.

Distinguer clairement :

- Terminé.
- Partiellement terminé.
- Non terminé.
- Bloqué.
- Non vérifié.

## 94. Démonstration finale

Préparer une démonstration permettant d'explorer :

- Le nouveau portfolio.
- Les animations principales.
- Le Motion Playground.
- Les différents profils.
- La version mobile.
- Le reduced motion.
- Les exemples de réutilisation.

Fournir les commandes nécessaires pour lancer le projet localement.

Ne pas déployer automatiquement.

---

# INSTRUCTIONS FINALES

Je ne veux pas d'une simple amélioration cosmétique.

Je veux une transformation réelle de mon portfolio.

Observe attentivement les deux références, comprends leurs animations, leur fluidité, leur rythme, leurs interactions et leur storytelling.

Reproduis leurs principes d'animation avec un niveau de qualité élevé.

Adapte-les ensuite à ma propre identité.

Conserve les fonctionnalités existantes et l'architecture Full Stack.

N'ajoute aucune information inutile.

Ne surcharge pas l'interface.

Privilégie les réalisations concrètes, les preuves de compétences et les expériences réelles.

Je veux un portfolio qui démontre simultanément :

- Mes compétences Full Stack.
- Mes compétences frontend.
- Ma sensibilité UI/UX.
- Ma maîtrise du Motion Design.
- Ma compréhension des architectures logicielles.
- Mon orientation DevOps.
- Ma capacité à construire des solutions maintenables.

Le Paterne Motion Kit doit devenir un véritable actif technique personnel.

Il doit être suffisamment indépendant pour être utilisé dans tous mes futurs projets React et Next.js.

Commence par l'audit et l'analyse réelle des références.

Puis réalise l'ensemble des lots, les tests, les optimisations et les corrections possibles.

Ne te contente pas de me présenter un plan.

Construis effectivement le résultat demandé.