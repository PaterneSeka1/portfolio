# V2 — Audit de la V1 (Lot 0)

Date : 2026-11-27. Branche de travail : `feature/creative-showcase-v2`, worktree `../portfolio-showcase-v2`.

## 1. Git

| Constat | Détail |
| --- | --- |
| Branches locales | `main`, `feature/immersive-motion-design` |
| Branches distantes | `origin/main`, `origin/feature/immersive-motion-design`, `origin/refactor/portfolio-v2`, `origin/second` |
| État de `main` | `dcc0dd9` (merge de `feature/immersive-motion-design`) : la V1 est intégrée. Le commit `d777e8b` cité dans le cahier n'existe plus dans l'historique local (historique réécrit ou fusionné depuis). |
| Travaux en cours | `main` avait 7 fichiers modifiés et 2 non suivis : bouton flottant de retour en haut avec anneau de progression (`BackToTop.jsx`), suppression du sélecteur de mouvement du pied de page, teinte *paper* adoucie, test E2E adapté. |
| Décision | Worktree dédié (§6 : « utiliser un worktree si des travaux sont en cours »). Le répertoire `main` n'a pas été touché ; ces travaux ont été repris tels quels comme premier commit de la branche (`0e1eea3`), car ils couvrent déjà R2-19 (anneau de progression). |

## 2. Préférences d'animation (vérifiées dans le navigateur)

- Script de démarrage : `data-motion` (`auto`), `data-motion-active` présent sans `prefers-reduced-motion`, `data-intro=full` à la première visite.
- Le sélecteur Auto / Complet / Réduit a été retiré du pied de page par les travaux en cours de `main` : le système d'exploitation fait foi. La clé `pm-motion` reste lue (compatibilité).
- Profil appliqué en V1 : `cinematic` (facteurs à 1). Aucune erreur JavaScript ni d'hydratation sur la baseline de production (vidéos `captures/v1`, `errors: []`).

## 3. Animations réellement utilisées en V1 (baseline vidéo)

Planches : `docs/motion/captures/v1/*.png` (vidéos `.webm` locales, non versionnées).

| Catégorie | Constat V1 |
| --- | --- |
| Ponctuel vs continu | Quasi exclusivement des révélations ponctuelles (IO, une fois). Transformations continues limitées à la dérive du nom, au redressement de la scène produit et à la feuille *paper*. |
| Hero | Non épinglé ; la scène produit est **sous** le Hero ; aucune décomposition. |
| Projets | Grilles de cartes, récit sticky du projet à la une (seul le libellé de l'étape change). `.pm-stack` existe mais **inutilisé** (R2-13 écarté). |
| Effets écartés | Bordure conique (R1-04), WebGL / canvas reveal (R1-10), pile d'images (R1-12), Hero épinglé (R2-06), section chiffres épinglée (R2-08), cartes empilées (R2-13), anneau de retour (R2-19, réintroduit par les travaux de `main`). |
| Sections statiques | Collaboration, liste d'archives, technologies (un seul marquee à vitesse fixe), pied de page en dehors du titre. |
| Transitions entre sections | Aucune continuité graphique : sections juxtaposées, une seule bascule de tonalité (méthode). |
| Mobile | Les effets au pointeur disparaissent sans remplacement ; animations limitées aux révélations. |
| Motion Lab | 14 démonstrations. |

## 4. Causes des écarts de fidélité (R1-04, R1-08, R1-09, R1-10, R1-12, R2-06, R2-08, R2-09, R2-12, R2-13, R2-19)

| Réf. | Pourquoi non reproduit en V1 | Solution V2 |
| --- | --- | --- |
| R1-04 / R1-09 | Boucle décorative jugée superflue (D-01, sobriété) | `BorderBeam` (beam / conic / sweep), suspendu hors écran |
| R1-08 | Inclinaison réduite à 16–26° au scroll | `Pin3D` (32–40° au survol), `HolographicCard`, perspective du Hero |
| R1-10 | Pas de WebGL (coût supposé) | Moteur WebGL minimal + `ShaderBackground` (fond du Hero), chargé après l'idle |
| R1-12 | Pas de contenu équivalent | `ImageTrail` (laboratoire ; pas de captures de projets en base) |
| R2-06 | Refus de l'épinglage (scroll-jacking) | Épinglage CSS `sticky` + timeline GSAP scrubée : le défilement reste natif |
| R2-08 / R2-12 | Chiffres non disponibles | Non reproduit avec des chiffres (aucune donnée inventée) ; transposé en chapitres et figures qui évoluent |
| R2-09 | Distances raccourcies (24 px) | Profil `showcase` : distances × 1,4 |
| R2-13 | Cartes plus hautes que l'écran | Cartes compactes (détail dans l'étude de cas), hauteur plafonnée |
| R2-19 | Anneau non retenu | Repris des travaux de `main` (`BackToTop`) |

## 5. Mesures de référence

Voir `V2_PERFORMANCE_REPORT.md` (baseline V1 et V2 mesurées sur le même build de production local, mêmes scripts).
