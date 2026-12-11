# Paterne Motion Kit — cartographie des animations

Objectif : retrouver l'origine de chaque animation du portfolio (composant, fichier, règle CSS, valeurs) et la reproduire ailleurs. Les API sont dans [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md), les règles de composition dans [MOTION_SYSTEM.md](MOTION_SYSTEM.md), les identifiants R1-xx / R2-xx dans [REFERENCE_ANIMATIONS.md](REFERENCE_ANIMATIONS.md) (l'effet s'en inspire ; les valeurs ont été adaptées).

## Lecture

- **Profil** : tout le site public est en `cinematic` (`app/[locale]/layout.jsx`) ; les facteurs valent 1. Le laboratoire peut prévisualiser les autres profils.
- **Déclencheurs** : *chargement* (keyframes CSS dès la peinture), *IO* (IntersectionObserver de `MotionObserver`, révélation une fois), *progress* (variable `--progress` écrite par `ScrollScene`), *scroll-driven* (`animation-timeline` CSS), *survol*, *focus*, *clic*, *VT* (View Transition), *minuterie*.
- **Délais** : en ms, tels qu'écrits dans le code. `O` désigne `var(--intro-offset)` : 1050 ms quand l'intro joue (`html[data-intro="full"]` et présence de `.pm-intro` sur la page), 0 sinon (`globals.css`, section Hero).
- **Mouvement réduit** : sauf mention contraire, toutes les règles sont sous `:root[data-motion-active]` ; sans cet attribut, l'état final est affiché sans mouvement, et la règle globale de `styles/motion.css` ramène toute transition ou animation restante à 0,01 ms.
- **Mobile** : « pointeur précis » = `(hover: hover) and (pointer: fine)` ; les effets qui en dépendent n'existent pas au toucher.
- **Sources CSS** : `kit/…` = `app/_components/motion/styles/…` ; `globals` = `app/globals.css` (section indiquée).

## Global : layout, navigation, pied de page

| Section | Composants / fichiers | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Démarrage | `motionBootScript`, `MotionProvider`, `MotionObserver` (`layout.jsx`) | pose `data-motion`, `data-motion-active`, `data-intro` | avant peinture | filet de sécurité : tout visible 2,5 s après si `MotionObserver` ne démarre pas (`kit/motion.css`) | identique | rien n'est masqué | R1-01 (contre-exemple), R2-22 |
| Transition de page | `PageTransition` (`layout.jsx`), `kit/transitions.css` | ancienne page : fondu, −48 px, échelle 0,98 ; nouvelle : rideau `clip-path` depuis le bas + 64 px | VT (navigation cliente) | sortie 520 ms, entrée 760 ms, `--pm-ease-mask`, sans délai de navigation | identique | instantané | R2-17 (adapté, D-05) |
| Élément partagé | `SharedElement` dans `ProjectVisual` (`ProjectCards.jsx`) | morphose vignette → visuel d'étude de cas (`project-<slug>`) | VT | 720 ms `--pm-ease-mask` | identique | instantané | — (initiative) |
| En-tête : condensation | `Navbar.jsx`, globals « Site header » | fond et bordure qui se densifient | scroll-driven `scroll(root)`, plage 0–96 px | linéaire | identique | sous `@media (prefers-reduced-motion: no-preference)` uniquement | R2-07 |
| En-tête : masquage | `Navbar.jsx` (`onScrollFrame`), globals « Navigation » | `translate: 0 -100%` | défilement vers le bas au-delà de 320 px (écart ≥ 6 px) ; réapparaît à la remontée ; jamais si le focus est dans l'en-tête | 500 ms `--pm-ease-mask` | identique | état appliqué sans transition | R2-07, R1-05 |
| Indicateur de navigation | `Navbar.jsx`, `.nav-indicator` | pastille qui glisse vers le lien survolé ou focalisé, revient sur la page courante | survol, focus | 450 ms `--pm-ease-enter` (position, largeur), opacité 200 ms | menu desktop seulement (≥ md) | déplacement instantané | — |
| Logo | `.nav-logo` | rotation −8°, échelle 1,06 | survol | 500 ms `--pm-ease-emphasized` | absent (survol) | aucun | R2-20 (esprit) |
| Liens qui roulent | `RollingText` (`Navbar.jsx`, `Footer.jsx`, `Hero.jsx`, `ProjectCards.jsx`) | copie du libellé qui monte | survol, focus clavier | 450 ms `--pm-ease-enter` | focus seulement | aucun | R2-16 |
| Menu mobile | `Navbar.jsx`, `.pm-menu`, `.pm-burger` (`kit/transitions.css`) | cercle `clip-path` depuis le centre du bouton ; liens qui montent ; burger → croix | clic | cercle 800 ms `--pm-ease-mask` ; liens 600 ms à `220 + i × 60` ms ; fermeture des liens 250 ms ; burger 380 ms | c'est l'alternative mobile du menu | ouverture et fermeture instantanées ; `inert`, Échap, verrouillage du défilement conservés | R2-18 |
| Curseur | `CustomCursor` (`layout.jsx`) | point exact + anneau en retard, agrandi ×2 sur les cibles, 0,8 à l'appui | pointeur | suivi 0,18 par frame ; échelle 380 ms | absent | absent | R2-14 |
| Pied de page : monogramme | `AnimatedSVG` + `MonogramShapes` (`Footer.jsx`) | tracé puis remplissage des deux lettres | IO | tracé 1400 ms à `pi × 160` ms ; remplissage 700 ms à `900 + pi × 160` ms | masqué sous `lg` | forme pleine | R2-04 (appliqué au monogramme, S2) |
| Pied de page : phrase finale | `SplitText as="p"` (`Footer.jsx`) | mots qui montent d'un masque | IO | 950 ms par mot, 60 ms entre mots | identique | texte visible | R2-10 (S1) |
| Pied de page : CTA rond | `MagneticButton strength={0.35} radius={200}`, `.footer-cta` | attraction ; anneau qui apparaît autour | pointeur ; survol, focus | retour 400 ms ; anneau échelle 600 ms, opacité 400 ms | pas d'attraction ; anneau au focus | pas d'attraction | R2-15 (S6) |
| Retour en haut | `.footer-top-arrow` | la flèche sort par le haut, revient par le bas | survol du groupe | 500 ms `--pm-ease-enter` | absent | aucun | — |
| Préférence de mouvement | `MotionPreferences` (`Footer.jsx`) | choix Auto / Complet / Réduit appliqué en direct | clic | fond de l'option 200 ms | identique | — | D-06 |

## Accueil (`app/[locale]/page.jsx`)

| Section | Composants / fichiers | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Intro (1re page de l'onglet) | `IntroSequence` + `Monogram` (`Hero.jsx`), `kit/transitions.css` | P puis S tracés, remplis, marque qui sort, rideau qui se lève | chargement, si `data-intro="full"` | tracé 800 ms (S à +120 ms) ; remplissage 400 ms à 600 ms (S à 700 ms) ; sortie de la marque 700 ms à 1000 ms ; rideau 900 ms à 1000 ms ; masquage à 1950 ms ; `--intro-offset` = 1050 ms | identique, marque plus petite | absente | R2-01 (sans compteur), R2-04, R2-17 |
| Hero : nom | `SplitText lines by="chars" trigger="load"` (`Hero.jsx`) | lettres qui montent d'un masque | chargement | 1200 ms par lettre, 34 ms entre lettres, départ `O + 40` ms, `--pm-ease-enter` | identique, taille fluide | texte visible | R2-02 (S1) |
| Hero : portrait | `.hero-portrait-frame`, `.hero-portrait-img` (globals « Hero ») | cadre ouvert par le bas, image qui se dézoome de 1,25 | chargement | cadre 1100 ms `--pm-ease-mask` à `O + 280` ms ; zoom 1800 ms `--pm-ease-enter` à `O + 280` ms | masqué sous `md` | visible, net | R2-03 |
| Hero : textes et liens | `.hero-in` + `--d` (`Hero.jsx`) | fondu + montée de 24 px | chargement | 900 ms `--pm-ease-enter` à `O + --d` : rôle 520, phrase « je construis » 640, disponibilité 700, promesse 720, lieu 760, CTA 820, GitHub 900, LinkedIn 960, CV 1020, lieu mobile 1080, indice de défilement 1200 | identique (lieu mobile à 1080) | visible | R2-05 |
| Hero : rotation des domaines | `RotatingText` (`Hero.jsx`) | expression suivante qui monte, la précédente sort | minuterie 2600 ms (visible, onglet actif, pas de survol) | échange 950 ms `--pm-ease-mask` | identique | premier élément figé | — (initiative) |
| Hero : CTA | `MagneticButton` (défaut, puis `strength={0.22}`) | attraction du bouton et du libellé (`data-magnetic-inner`) | pointeur | rayon 160 px ; retour 400 ms | absent | absent | R2-15 (S6) |
| Hero : halo | `SpotlightCard size={720}` | halo bleu qui suit le pointeur | pointeur (souris) | fondu 380 ms | absent | halo sans fondu | R1-03 |
| Hero : pastille disponible | Tailwind `motion-safe:animate-ping` | onde 3 fois | chargement | durée Tailwind | identique | suit seulement le réglage système | R1-11 |
| Hero : indice de défilement | `.hero-scroll-line` + `data-ambient` | lumière qui descend la ligne | chargement, boucle | 2,2 s `--pm-ease-mask` à `O + 1,4 s`, infini, en pause hors écran | masqué sous `lg` | absente | — |
| Hero : sortie | `ScrollScene mode="exit"` (`Hero.jsx`), globals « Hero » | lignes du nom qui s'écartent (±16 vw), portrait qui part (24 vw, −8 vh, 3° → 9°), filigrane (18 vh, 6°) | progress | `--progress` 0 au repos → 1 hors écran ; lissage des lignes 80 ms | actif (pas de `minWidth`) | `--progress` reste à 0 | R2-06 (adapté, sans épinglage) |
| Scène produit | `ScrollScene` + `PointerTilt` (`HeroShowcase.jsx`), globals « Hero » | plan incliné qui se redresse, couches à profondeurs distinctes, chips qui apparaissent | progress ; pointeur | `--_e = clamp(0, progress × 2,3 − 0,05, 1)` ; inclinaison 16° (26° ≥ 64 rem) ; échelle 0,86 → 1 ; couches `(1 − e) × (40 + 56 × layer)` px ; chips à partir de `e = 0,7`, décalées par `--ci` ; inclinaison pointeur 4° / 6° × 0,9, profondeurs 6, 16, 26, 30–38 px | redressement actif ; inclinaison pointeur seulement ≥ 1024 px et pointeur précis | composition plate et statique | R1-08 (adouci, S4) |
| Projet principal | `StickyStory`, `ProjectVisual reveal`, `SplitText`, `Reveal` (`ProjectCards.jsx` › `FeaturedProject`) | visuel ouvert par rideau, titre S1, étapes qui s'allument, libellé et barre de progression qui suivent | IO ; étape au milieu du viewport ; focus | rideau 1100 ms `--pm-ease-mask` (contenu ×1,15 → 1 en 1760 ms) ; titre 950/60 ms ; accroche `Reveal delay={200}` ; étapes inactives non atténuées (`--story-dim` vaut 1 par défaut ; opacité 380 ms si on l’abaisse) ; barre et filets 950 ms | visuel au-dessus, non collant (`lg:sticky`) | étapes toutes à pleine opacité | R2-08, R2-11 |
| Réalisations choisies | `SectionHeader`, `Reveal as="li" index={i % 2}`, `ProjectCard` | eyebrow + trait qui se dessine, titre S1, intro, cartes en cascade, visuel en rideau ; survol : élévation de 4 px, halo, flèche qui boucle | IO ; survol | eyebrow fondu ; trait 900 ms à 200 ms ; titre départ 60 ms ; intro 260 ms ; cartes 720 ms, rang × 90 ms ; flèche 500 ms | une colonne ; pas de survol | statique | R2-09, R2-10, R2-11 |
| Bandeau des domaines | `InfiniteMarquee decorative speed={38} gap="3rem"` | texte géant en contour qui défile | boucle CSS, en pause hors écran | 38 s par boucle, sans pause au survol | identique | statique, passé à la ligne | R1-07 (S7) |
| Capacités (bento) | `Reveal index={i % 3}`, `SpotlightCard`, `ExpertiseIllustration` | tuiles en cascade ; halo ; illustrations en boucle | IO ; pointeur ; boucles `data-ambient` | voir « Expertise » pour les boucles | une colonne ; boucles actives | illustrations figées dans un état lisible | R1-03, S5 |
| Méthode (ton *paper*) | `.tone-paper-bg` (globals « Paper tone »), `MethodTimeline` (`StickyStory`) | la feuille s'élargit de 90 % à pleine largeur ; grand numéro qui monte ; barre de progression | scroll-driven `view()` (entrée 0–55 %) ; étape au milieu du viewport | `clip-path: inset(0 5% round 3rem)` → `inset(0)` ; numéro 900 ms ; barre 950 ms | panneau collant masqué sous `lg`, liste le long d'une ligne | feuille pleine largeur, étapes égales | R2-08, R2-12 (S7) |
| De l'idée à la production | `InfraFlow.jsx` (hooks du kit) | nœuds qui s'allument, paquet qui descend puis remonte | IO (marge −20 %) : lecture automatique une fois ; clic (lecture, pause, étape) | une étape toutes les 1150 ms ; paquet 620 ms `--pm-ease-enter`, retour décalé de `i × 140` ms ; nœuds 380 ms | identique (vertical) | pas de lecture automatique ni de paquet ; étapes au clic | S5 (initiative) |
| Collaboration | `Reveal as="ul" stagger` | pastilles en cascade | IO | `min(i, 10) × 63 + 80` ms | identique | statique | MOTION_SYSTEM règle 5 |
| Parcours / CTA | `PathCards.jsx` (`Reveal index={0}` puis `{1}`) | deux cartes qui montent | IO | 720 ms, décalage 90 ms | identique | statique | R2-09 |

## Réalisations (`app/[locale]/work/page.jsx`)

| Section | Composants | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| En-tête | `SectionHeader as="h1" size="display" trigger="load"` | titre S1 au chargement, intro qui monte | chargement ; IO pour l'intro | titre départ 80 ms ; intro `Reveal delay={420}` | identique | visible | R2-10 |
| Projets principaux | `Reveal as="li" index={i % 2}`, `ProjectCard` | comme « Réalisations choisies » ; vignette partagée vers l'étude de cas | IO ; survol ; VT | 720 ms, rang × 90 ms ; rideau 1100 ms | une colonne | statique | R2-09, R2-11 |
| Autres projets | `Reveal`, `HoverImagePreview`, `Reveal as="ul" stagger`, `ArchiveProjectItem` | lignes en cascade ; filet qui se dessine ; titre qui glisse de 0,5 rem ; aperçu d'image flottant | IO ; survol | filet 600 ms ; titre 500 ms ; aperçu 380 ms (rotation −3° → 0 en 950 ms), suivi 0,16, décalé de 24 px | pas d'aperçu ni de survol | lignes visibles, pas d'aperçu | R2-20 (esprit) |

## Étude de cas (`app/[locale]/work/[slug]/page.jsx`)

| Section | Composants | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Progression de lecture | `ScrollProgress` | barre de 2 px | scroll-driven `scroll(root)` ou boucle partagée | linéaire | identique | masquée | R2-19 (esprit, sans anneau) |
| En-tête | `.enter` (globals « Motion system »), `SplitText as="h1" trigger="load" delay={120}` | badges et résumé qui montent ; titre S1 | chargement | `.enter` : 720 ms à `O + i × 90 + 40` ms (badges `i = 0`, résumé `i = 4`) ; titre départ 120 ms | identique | visible | R2-10 |
| Visuel | `ProjectVisual` (partagé, sans rideau) | cible de la morphose depuis la carte | VT | 720 ms | identique | instantané | — |
| Points clés | `Reveal as="ul" stagger` | cartes en cascade | IO | `min(i, 10) × 63 + 80` ms | identique | statique | R2-09 |
| Sommaire | `ScrollSpy` | lien de la section lue mis en évidence | IO (marge −30 % / −60 %) | couleur 240 ms (`transition-surface`) | masqué sous `lg` | sans transition | — |
| Chapitres | `Section` locale : `SplitText as="h2"` + `Reveal delay={180}` | titre S1 puis contenu | IO | 950/60 ms ; contenu à 180 ms | identique | visible | R2-10 |
| Architecture | `ArchitectureDiagram.jsx` (`data-reveal-children`) | étapes en cascade, paquet qui parcourt chaque connecteur deux fois | IO | étapes `min(i, 10) × 63 + 80` ms ; paquet 1,2 s à `i × 260 + 400` ms, 2 itérations | identique | statique | S5 |
| Galerie | `<li data-reveal="image">` + `--i: i % 2` | rideau depuis le bas, image ×1,15 → 1 ; survol : zoom 1,03 | IO ; survol | rideau 720 ms `--pm-ease-mask` (durée par défaut), décalage 90 ms | identique | statique | R2-11 |
| Projet suivant | `Reveal`, `NextProjectCard` (`SplitText`, `ProjectVisual reveal`, `RollingText`) | bloc qui monte, titre S1, visuel en rideau, libellé qui roule au survol de la carte | IO ; survol | 720 ms ; 950/60 ms ; 1100 ms | identique | statique | R2-10, R2-11, R2-16 |

## Expertise (`app/[locale]/expertise/page.jsx`)

| Section | Composants | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| En-tête | `SectionHeader trigger="load"` | comme Réalisations | chargement | idem | identique | visible | R2-10 |
| Bento | `Reveal as="li" index={i % 3}`, `SpotlightCard` | tuiles en cascade, halo | IO ; pointeur | 720 ms, rang × 90 ms | une colonne | statique | R1-03 |
| Illustrations | `ExpertiseIllustration.jsx` + `data-ambient`, globals « Expertise illustrations » | séquences, flux en pointillés, paquets aller-retour, étapes de pipeline, ondes | boucles CSS en pause hors écran | `ill-seq` 2,6 s ; `ill-flow` 1,2 s ; `ill-go` / `ill-back` 2,6 s ; `ill-path-a` / `-b` 2,4 s (b à 1,2 s) ; `ill-progress`, `ill-stage`, `ill-box` 3,6 s ; `ill-wave` 2,4 s ; décalages `--d` en secondes | identique | figées dans un état lisible | S5, R1-10 (esprit) |
| Technologies | `InfiniteMarquee decorative speed={max(30, n × 3)} gap="2.5rem"`, `.tech-marquee-item` | bandeau de noms en contour, rempli au survol | boucle CSS ; survol (pause et remplissage) | vitesse en secondes ; remplissage 380 ms | pas de pause au toucher | statique, passé à la ligne | R1-07 |
| Groupes de compétences | `Reveal stagger` | blocs en cascade | IO | `min(i, 10) × 63 + 80` ms | identique | statique | R2-09 |

## À propos (`app/[locale]/about/page.jsx`)

| Section | Composants | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Titre | `SectionHeader as="h1" trigger="load"` | titre S1 | chargement | départ 80 ms | identique | visible | R2-10 |
| Chapeau | `SplitText trigger="load" effect="blur" mask={false}` | mots qui sortent du flou | chargement | 700 ms par mot, 28 ms entre mots, départ 380 ms | identique | visible | R1-02 |
| Récit | `Reveal as="p" index={i}`, `Reveal` (CV) | paragraphes en cascade | IO | 720 ms, rang × 90 ms (plafond 8) | identique | visible | R2-09 |
| Portrait | `Parallax range={60}`, `.about-portrait`, `.about-portrait-img` | cadre ouvert par le bas, dézoom, dérive au défilement | chargement ; progress | cadre 1200 ms `--pm-ease-mask` à 200 ms ; zoom 1800 ms à 200 ms ; dérive ±30 px | parallaxe active | statique | R2-03, R2-11 |
| Parcours | `Reveal as="ol" stagger`, `.about-path` | étapes en cascade, ligne qui se trace derrière | IO | ligne 1600 ms à 200 ms (≥ 64 rem) | pas de ligne horizontale | statique | R2-12 (esprit) |
| Expériences | chiffres romains `toRoman`, `lg:sticky`, `SplitText as="h3"`, `Reveal delay={150}` / `{260}` | numéro collant (CSS) ; entreprise S1 ; rôle puis contenu | défilement natif ; IO | 950/60 ms ; 150 ms ; 260 ms | numéro non collant | statique | R2-12 |
| Partenaires | `Reveal as="ul" stagger` | pastilles en cascade | IO | `min(i, 10) × 63 + 80` ms | identique | statique | MOTION_SYSTEM règle 5 |

## Contact (`app/[locale]/contact/page.jsx`, `ContactForm.jsx`)

| Section | Composants | Animation active | Déclencheur | Séquence et valeurs | Mobile | Mouvement réduit | Référence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| En-tête | `SectionHeader trigger="load"` | titre S1, intro | chargement ; IO | départ 80 ms ; intro 420 ms | identique | visible | R2-10 |
| Erreur de champ | `<p role="alert" data-presence="">` | apparition + 8 px | montage | 380 ms `--pm-ease-enter` | identique | visible | — |
| Envoi en cours | `LoaderCircle className="animate-spin"` | rotation | état d'envoi | durée Tailwind | identique | figé (règle globale : 1 itération de 0,01 ms) | — |
| Succès | `data-presence="pop"` + `SuccessCheck` dans `role="status"` | apparition à rebond ; cercle puis coche tracés | réponse serveur réussie | apparition 380 ms `--pm-ease-emphasized` ; cercle 600 ms ; coche 420 ms à 380 ms | identique | message et icône statiques | — (initiative) |
| Échec | `data-presence="shake"` | secousse ±6 px | réponse en erreur | 420 ms | identique | visible sans secousse | — |

## Motion Lab (`app/[locale]/motion-lab/`)

Outil interne, non lié depuis le site, `noindex`. Accès : toujours en développement ; en production seulement avec `MOTION_LAB=1` et une session d'administration (`shared/motion/lab-access.js`, testé par « Motion Lab is closed in production unless flagged and signed in » dans `tests/layout.test.mjs`).

| Élément | Rôle |
| --- | --- |
| Catalogue (`CATALOG` dans `MotionLab.jsx`) | 14 entrées : `split-chars`, `masked-words`, `blur-words`, `rolling`, `rotating`, `scramble`, `reveal`, `spotlight`, `magnetic`, `tilt`, `marquee`, `counter`, `svg`, `feedback` ; chacune avec sa source R1/R2, ses dépendances, ses usages et ses variantes mobile et mouvement réduit |
| Recherche | filtre par nom, description, catégorie |
| Profil | applique `data-motion-profile` à l'aperçu (facteurs CSS uniquement, pas le profil JS) |
| Comparateur | « Portfolio initial » (520 ms, 14 px, reconstitué par variables), `cinematic`, `professional`, `minimal` côte à côte ; valeurs calculées, pas mesurées |
| Rejouer / Pause / Réinitialiser | remonte l'aperçu (clé `replay`) ; `data-paused` suspend les keyframes (globals « Motion Lab ») |
| Largeurs | 320, 390, 768 px ou pleine largeur |
| Code | extrait JSX généré, copiable |
| Mouvement réduit | via `MotionPreferences` intégré au laboratoire |

## Reproduire une animation ailleurs

1. Repérer la ligne ci-dessus et la fiche du composant dans [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md).
2. Si l'effet est un motif de `globals.css` (hero, ton *paper*, illustrations, en-tête), copier la règle **avec** son préfixe `:root[data-motion-active]` et ses variables `--pm-*` ; ces règles ne font pas partie du kit.
3. Remplacer `O` par `var(--intro-offset)` seulement si la page rend `IntroSequence`.
4. Vérifier les règles de [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md#règles-dintégration).
