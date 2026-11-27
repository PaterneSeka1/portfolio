# V2 — Rapport final « Creative Showcase »

Branche `feature/creative-showcase-v2` (worktree `../portfolio-showcase-v2`), depuis `main` `dcc0dd9`. 15 commits, 129 fichiers, aucun push, aucune fusion, aucun déploiement.

## 1. Améliorations visibles

| Zone | V1 | V2 |
| --- | --- | --- |
| Introduction | Monogramme tracé + rideau | Monogramme qui traverse l'écran, rideau en trois couches colorées |
| Hero | Statique, scène produit en dessous | Scène **épinglée** en 5 phases scrubbées dans les deux sens : nom qui se sépare, lettres dispersées, portrait qui s'envole, scène produit qui monte en perspective, fenêtre principale au centre, passage aux projets ; fond **WebGL** réactif |
| Projet à la une | Libellé d'étape qui change | La composition du visuel change à chaque étape (plan désaturé en perspective, solution, zoom, résultat) + faisceau lumineux |
| Réalisations (accueil) | Grille | **Cartes empilées** qui reculent en perspective |
| Bandeau éditorial | Un marquee à vitesse fixe | Deux bandeaux pilotés par la **vitesse et la direction** du scroll |
| Capacités | Intro en paragraphe | Énoncé qui se remplit au scroll |
| Méthode | Grand numéro | Figure géométrique qui se recompose en 6 états |
| Infrastructure | Simulation | Le diagramme se reconstruit en perspective à chaque scénario |
| `/work` | Grille | **Galerie horizontale épinglée**, visuels en **3D Pin**, numéros qui s'allument |
| À propos | Révélations | Parcours qui se trace et s'allume au scroll, chiffres romains qui se remplissent |
| Expertise | Bento | Bento qui se redresse depuis un plan incliné, faisceaux, deux bandeaux de vélocité |
| Navigation | Barre masquée / rappelée | + pilule flottante après le premier écran, tonalité de page par section, curseur contextuel |
| Transitions de pages | Masque + profondeur | Ouverture **circulaire** depuis le point de clic |
| Pied de page | Grand titre | Révélé par en dessous, monogramme qui pivote, nom monumental qui se remplit |

## 2. Animations, scènes et laboratoire

- Scènes créées : Hero épinglé, cartes empilées, galerie horizontale, projet recomposé, méthode recomposée, parcours scrubbé (détail : `V2_SCENE_CATALOG.md`, carte : `V2_ANIMATION_MAP.md`).
- Motion Lab : 47 entrées générées depuis le registre (46 démos + 1 fiche), 15 catégories, paramètres réels, code copiable, aperçu reduced, comparateur 6 variantes, Timeline Inspector (`V2_REGISTRY.md`).
- **Uniquement dans le laboratoire** : `ImageTrail`, `LiquidImage`, `ImageSliceReveal`, `ParticleField`, `AuroraBackground`, `FlowField`, `CharacterDisplacement`, `TextWave`, `BorderBeam conic`, shaders aurora / ripple-grid. Raison principale : aucune capture de projet en base (les effets d'images n'ont rien d'authentique à montrer) et règle « une animation continue d'arrière-plan par écran ».

## 3. Effets non retenus

| Effet | Raison |
| --- | --- |
| Three.js / React Three Fiber | Aucun besoin de vraie 3D ; shaders plein écran suffisants (D-15) |
| Chiffres roulants (R2-08/R2-12) | Aucune donnée chiffrée réelle (D-18) |
| Cartes empilées pour les expériences | Contenus longs : un chapitre couvert masquerait du texte (D-17) |
| Épinglage mobile | Hauteurs instables (barre d'adresse), risque de piège ; remplacé par scroll-snap et scènes non épinglées |
| Fluid simulation | Coût GPU élevé pour un gain d'identité faible ; non implémenté |
| Liquid transition entre pages | View Transitions ne permet pas un shader sur l'instantané ; transition circulaire retenue |

## 4. Bibliothèques et dépendances ajoutées

| Paquet | Version | Licence | Usage | Chargement |
| --- | --- | --- | --- | --- |
| `gsap` (+ ScrollTrigger) | 3.15.1 | Standard no-charge license | Scènes scrubbées | Import dynamique (≈ 55 Ko gzip) |
| `lenis` | 1.3.29 | MIT | Défilement inertiel (pointeur fin) | Import dynamique (≈ 6 Ko gzip) |

## 5. Mesures (laboratoire, détail : `V2_PERFORMANCE_REPORT.md`)

LCP ≤ 0,5 s et CLS = 0 sur toutes les pages ; JS +59 Ko gzip sur l'accueil et `/work` desktop (moteurs différés), +3 à +9 Ko ailleurs. Défilement de l'accueil : médiane 60 images/s mais 35 % d'images > 20 ms en rendu logiciel (V1 : 11 %) après correction d'une forte régression (layout thrashing) détectée par profil CPU.

## 6. Tests (détail : `V2_VISUAL_TEST_REPORT.md`)

lint ✓ · typecheck ✓ · unitaires 44/44 · build ✓ · E2E 117 réussis / 0 échec / 11 ignorés (2 workers) · axe-core sans violation sérieuse · captures temporelles avec diff · vidéos V1/V2 sur 8 scénarios.

## 7. Revue critique finale (§95)

| Question | Réponse |
| --- | --- |
| La V2 est-elle beaucoup plus animée que la V1 ? | **Oui.** Comparer `captures/v1/home-desktop.png` et `captures/v2/home-desktop.png` : chaque écran de l'accueil change maintenant de composition pendant le scroll. |
| Le scroll transforme-t-il réellement les compositions ? | **Oui**, mesuré : Δ 0,15 entre états du Hero, 0,03–0,05 pour les cartes et la galerie. |
| Visible sur mobile ? | **Oui, en partie** : shader, cartes empilées, bandeaux, texte rempli, galerie au doigt, parcours. Pas d'épinglage du Hero (choix assumé) : le Hero mobile reste le moins spectaculaire. |
| Hero suffisamment immersif ? | Sur desktop, oui (5 phases, WebGL). Limite : les visuels de projets sont des schémas — des captures réelles saisies dans l'admin renforceraient fortement la scène. |
| Projets mémorables ? | Cartes empilées, 3D Pin et galerie donnent une identité par page ; même limite des schémas. |
| Sections liées visuellement ? | Mieux qu'en V1 (tonalités, Hero → projet à la une, footer révélé) ; les transitions entre sections restent surtout des enchaînements, pas des morphings d'éléments. |
| Animations variées ? | Oui : 13 familles distinctes (S1–S13), chaque grande scène a son effet propre. Les titres de section partagent volontairement la même révélation par masque (S1) : c'est la voix éditoriale commune. |
| Interactions cohérentes ? | Oui : une interaction principale par élément, curseur contextuel limité aux visuels et liens externes. |
| Références représentées ? | R2-06, R2-13, R2-19, R1-04, R1-08, R1-09 intégrées ; R1-10 réinterprétée ; R2-08/12 sans chiffres (`V2_REFERENCE_COMPARISON.md`). |
| Le kit permet-il réellement de réutiliser les effets ? | Oui : registre, frontières testées, moteurs optionnels différés, guide § V2. Pas encore extrait en paquet. |
| Résultat professionnel ? | Oui : contenus, SEO, bilinguisme, administration et accessibilité automatisée préservés ; lisibilité vérifiée (contraste). |

## 8. Limites et risques restants

1. Performance de défilement de l'accueil à confirmer sur GPU réel (p95 67 ms en rendu logiciel).
2. Non testé : Safari, Firefox, appareils physiques, lecteurs d'écran, INP.
3. Administration non rejouée en CRUD (aucun fichier d'administration modifié).
4. Les travaux non commités de `main` ont été repris dans le premier commit de la branche : à la fusion, ces fichiers seront identiques ; le répertoire `main` garde ses modifications locales (à nettoyer après fusion).
5. Captures de projets absentes : les effets d'images restent au laboratoire.

## 9. Réutilisation

`INTEGRATION_GUIDE.md` § V2 (profils, coût de chaque niveau, `seq()`, exemples par type de projet) ; `V2_REGISTRY.md` (fichiers et dépendances par effet, base d'un futur `npx paterne-motion add <id>`).
