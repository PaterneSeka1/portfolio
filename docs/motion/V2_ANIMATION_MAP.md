# V2 — Cartographie des animations (par page)

Complète `ANIMATION_MAP.md` (V1, toujours valable pour ce qui n'est pas listé ici). Chorégraphies détaillées : `V2_SCENE_CATALOG.md`.
Colonnes : Moteur (CSS, IO, rAF, GSAP, WebGL, VT), Déclencheur, Mobile (< 1024 px), Reduced.

## Global (layout)

| Élément | Fichier | Moteur | Déclencheur | Mobile | Reduced |
| --- | --- | --- | --- | --- | --- |
| Profil `showcase`, niveaux de qualité | `[locale]/layout.jsx`, `core/MotionProvider.tsx` | — | Chargement, redimensionnement | balanced | reduced |
| Défilement inertiel | `engines/smooth-scroll.tsx` | Lenis | Molette | Natif (tactile) | Natif |
| Tonalité de page | `scroll/ToneShift.tsx`, `globals.css` (V2 — page tonality) | IO + CSS | Section au centre | Oui | Changement instantané |
| Navigation pilule | `Navbar.jsx`, `globals.css` (floating pill) | rAF + CSS | Scroll > 90 vh | Barre classique | Sans transition |
| Transition de page `circle` | `transitions/PageTransition.jsx`, `styles/transitions.css` | VT | Navigation | Oui | Aucune |
| Curseur contextuel | `interactions/CustomCursor.tsx` | rAF | Survol `[data-cursor]`, liens externes | Absent | Absent |
| Retour en haut + anneau | `BackToTop.jsx` | rAF | Scroll > 400 px | Oui | Sans glissement |
| Pied de page révélé, nom monumental | `Footer.jsx` | rAF (`ScrollScene`) + CSS | Scroll | Oui | Statique, rempli |

## Accueil

| Section | Fichiers | Moteur | Déclencheur | Mobile | Reduced |
| --- | --- | --- | --- | --- | --- |
| Intro en couches | `transitions/IntroSequence.tsx`, `styles/transitions.css` | CSS | 1re visite | Oui | Absente |
| Hero épinglé (5 phases) | `Hero.jsx`, `HeroShowcase.jsx`, `scenes/ScrollSequence.tsx` | GSAP | Scroll scrubbé | Dérive V1 + redressement | Statique |
| Fond shader du Hero | `backgrounds/ShaderBackground.tsx` (`blueprint`) | WebGL | Idle, pointeur, scroll | DPR 1,25 | Calque CSS |
| Projet à la une recomposé | `ProjectCards.jsx` (FeaturedProject), `globals.css` | IO + CSS | Étape active | Sans recomposition | Statique |
| Faisceau du visuel | `interactions/BorderBeam.tsx` | CSS | Visible | Oui | Bordure fixe |
| Réalisations empilées | `scenes/StackedCards.tsx`, `ProjectStackCard` | CSS sticky + GSAP | Scroll | Oui | Liste |
| Visuel holographique | `interactions/HolographicCard.tsx` | rAF | Pointeur | Pression (scale) | Plat |
| Bandeaux de vélocité | `text/VelocityMarquee.tsx` | rAF + vélocité | Scroll | Oui | Ligne statique |
| Énoncé rempli au scroll | `text/ScrollTextFill.tsx` | rAF (`ScrollScene`) | Scroll | Oui | Plein |
| Figure de méthode | `MethodTimeline.jsx`, `globals.css` (method figure) | IO + CSS | Étape active | Masquée (liste) | États fixes |

## Réalisations (`/work`)

| Section | Fichiers | Moteur | Déclencheur | Mobile | Reduced |
| --- | --- | --- | --- | --- | --- |
| Galerie horizontale épinglée | `scenes/HorizontalGallery.tsx`, `ProjectGallerySlide` | GSAP (pin, containerAnimation) | Scroll | Scroll-snap natif | Scroll natif |
| Visuels 3D Pin | `interactions/Pin3D.tsx` | CSS | Survol / focus | Libellé visible, plat | Plat |

## À propos

| Section | Fichiers | Moteur | Déclencheur | Mobile | Reduced |
| --- | --- | --- | --- | --- | --- |
| Parcours qui s'allume | `about/page.jsx`, `globals.css` | rAF (`ScrollScene`) | Scroll | Étapes en grille | Tout allumé |
| Chiffres romains remplis | idem | rAF (`ScrollScene`) | Scroll | Oui | Contour |

## Expertise

| Section | Fichiers | Moteur | Déclencheur | Mobile | Reduced |
| --- | --- | --- | --- | --- | --- |
| Bento en perspective | `expertise/page.jsx`, `globals.css` (bento-3d) | CSS scroll-driven | Entrée dans la vue | ≥ 768 px | Statique |
| Faisceau au survol | `BorderBeam active="hover"` | CSS | Survol / focus | — | Aucun |
| Technologies × 2 bandeaux | `VelocityMarquee` | rAF + vélocité | Scroll | Oui | Statique |
