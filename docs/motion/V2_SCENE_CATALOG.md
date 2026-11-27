# V2 — Catalogue des scènes (chorégraphies de référence)

Chaque scène : départ, arrivée, états intermédiaires, déclencheur, alternative mobile, alternative accessible. Positions en fraction de la scène (0 → 1). Toutes les scènes scrubbées sont **réversibles** (scroll inverse = timeline inverse).
La cartographie page par page est dans `V2_ANIMATION_MAP.md`.

## 1. Introduction (première visite) — `IntroSequence variant="layers"`

| t (ms) | État |
| --- | --- |
| 0–1000 | Le monogramme PS se trace (contour) puis se remplit |
| 900–1850 | Le monogramme traverse l'écran (échelle 16, fondu) : il devient l'ouverture |
| 1000–1900 | Rideau principal (surface) qui se lève |
| 1110–2010 / 1220–2120 | Deux couches colorées (accent, institutionnel) se lèvent à la suite |
| ≥ 1050 | Le Hero démarre (`--intro-offset`) |

Pas de pourcentage, auto-terminée sans JS, `pointer-events: none`, absente aux visites suivantes et en mouvement réduit.

## 2. Hero épinglé — `Hero.jsx` + `HeroShowcase.jsx` (`ScrollSequence`, longueur 150 vh)

| Phase | Position | Éléments | Transformations |
| --- | --- | --- | --- |
| Identité | 0 | Nom, portrait, rôle, promesse, CTA, fond shader | Fond : gradient maillé + grille blueprint déformée, halo au pointeur |
| Décomposition | 0–0,45 | Lignes du nom ; lettres ; portrait ; textes | Ligne 1 → −34 %, ligne 2 → +26 % ; lettres dispersées (y ±170 %, rotation ±40°, depuis les bords) ; portrait s'envole (x +60 %, y −70 %, 24°, ×0,55) ; textes reculent (y −90 px) |
| Perspective | 0,14–0,56 | Scène produit | Monte depuis un plan incliné (y 62 vh, rotateX 58°, ×0,62) jusqu'à rotateX 14°, ×0,9 ; couches séparées en profondeur (z, rotateY) ; téléphone en `back.out` ; pastilles qui éclosent |
| Immersion | 0,56–0,86 | Fenêtre principale ; autres éléments | Le plan se redresse ; la fenêtre principale grandit (×1,32) vers le centre ; la seconde s'écarte (x +70 %, opacité 0,25) ; le téléphone sort ; les pastilles se dispersent |
| Transition | 0,86–1 | Scène | Zoom avant (×1,22) puis le défilement normal reprend sur le projet à la une |

Fond : `--seq-progress` décale le gradient et la grille, la vélocité déforme les lignes.
Mobile / tablette / lightweight : pas d'épinglage — dérive des lignes du nom (V1), scène produit sous l'identité qui se redresse au scroll, fond shader conservé (balanced).
Accessibilité : contenu dans l'ordre du DOM ; un CTA focalisé alors qu'il est estompé ramène au début de la scène ; mouvement réduit = composition statique.

## 3. Projet à la une — `FeaturedProject` (StickyStory)

| Étape active | Composition du visuel (desktop) |
| --- | --- |
| 01 Problème | Plan désaturé, en perspective (rotateX 18°, rotateY −16°, ×0,86) + calque blueprint qui se trace |
| 02 Solution | Droit, en couleur, blueprint effacé |
| 03 Points clés | Caméra rapprochée (×1,12, rotateY 8°) |
| 04 Résultat | Soulevé (−3 %), ombre portée bleue |

Faisceau lumineux qui fait le tour du visuel (`BorderBeam`, suspendu hors écran). Mobile : étapes empilées, visuel au-dessus, sans transformation.

## 4. Réalisations empilées — `StackedCards`

Chaque carte colle sous la précédente (`top: 6rem + i × 1,25rem`). Quand la suivante arrive (de « bas de l'écran » à « 20 % du haut »), la carte couverte recule : échelle 1 − 0,06 × niveaux, rotateX −6°, luminosité 0,55. Visuel en `HolographicCard` (10° max, reflet). Mobile : identique (cartes compactes). Reduced : liste simple.

## 5. Bandeaux de vélocité — `VelocityMarquee` × 2

Vitesse de base 55–70 px/s ; + 900 px/s à pleine vitesse de scroll ; sens inversé quand on remonte ; inclinaison ≤ 6° ; inertie (lerp 0,08) ; retour au repos. Ligne 1 pleine/contour, ligne 2 contour, sens opposés. Pause hors écran. Reduced : ligne statique.

## 6. Capacités — `ScrollTextFill`

L'intro devient un énoncé dont les mots s'allument dans l'ordre de lecture (0,16 → 1) entre 15 % et 60 % de la traversée. Texte réel dans le DOM, lu une fois.

## 7. Méthode — figure qui se recompose

Six états d'une même figure (4 blocs, un anneau, une ligne de balayage, une flèche) : idées éparses → filaire → construit → balayage de test → serveur empilé et expédié → boucle en orbite. Transitions de 900 ms, déclenchées par l'étape active (`data-story-index`). Reduced : états sans transition ni boucle.

## 8. `/work` — galerie horizontale — `HorizontalGallery`

Desktop (≥ 1024 px, `data-pin`) : la section s'épingle ; la piste glisse de la largeur du contenu ; chaque visuel dérive à sa propre vitesse (`data-gallery-parallax`) ; le numéro de la diapositive centrée s'allume ; barre de progression. Visuels en `Pin3D` (32° au survol, libellé sur faisceau, anneaux). Mobile : défilement horizontal natif avec scroll-snap, piste focalisable.

## 9. À propos

- Parcours : la ligne se trace avec le scroll ; chaque étape s'allume quand la ligne l'atteint (opacité, translation, bordure).
- Chapitres : le chiffre romain collant passe du contour au plein pendant la lecture du chapitre et dérive légèrement.

## 10. Expertise

Bento : chaque carte se redresse depuis un plan incliné (28°) en entrant (scroll-driven, réversible) ; faisceau de bordure au survol ; technologies sur deux bandeaux de vélocité opposés.

## 11. Pied de page

Le contenu monte de derrière le bord de page (−14 vh → 0), le monogramme pivote, le nom monumental en contour se remplit lettre à lettre en fin de page.

## 12. Navigation et transitions

- Header : masqué à la descente, rappelé à la remontée ; au-delà du premier écran il devient une pilule flottante (desktop).
- Transitions de pages : la nouvelle page s'ouvre en cercle depuis le point de clic (ou le lien focalisé au clavier) pendant que l'ancienne recule (×0,92, assombrie). Aucun délai avant navigation.
- Tonalités : le fond de page suit la section au centre de l'écran (`ToneShift` : deep, ink, surface, paper).
- Curseur contextuel : « Voir » sur les visuels de projets, flèche ↗ sur les liens externes.
