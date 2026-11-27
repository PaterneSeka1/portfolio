# V2 — Rapport de tests visuels et techniques

Build de production local (`next start -p 3100`), Chromium Playwright, 2026-11-27. Aucune donnée de production.

## 1. Commandes exécutées (résultats réels)

| Commande | Résultat |
| --- | --- |
| `npm run lint` (`eslint`) | 0 erreur, 0 avertissement |
| `npm run typecheck` | OK |
| `npm test` | **44/44** (cœur V1, moteur V2 : profils, capacités, qualité, vélocité, `seq()`, script de démarrage ; registre ; indépendance du kit et chargement différé des moteurs optionnels) |
| `npm run build` | OK |
| `npx playwright test --workers=2` | **117 réussis, 0 échec, 11 ignorés** (tests propres à un format : desktop / mobile) |

Instabilité observée : avec 4 workers, 3 tests ont échoué de façon intermittente (scène du Hero prête après 10 s, intro, navigations rapides) — tous réussis 3 fois sur 3 en isolation. Cause : 4 navigateurs WebGL en rendu logiciel sur WSL saturent le CPU. Délai d'attente de la scène porté à 15 s ; exécution de recette avec 2 workers.

## 2. Nouveaux tests E2E V2 (`tests/e2e/showcase-v2.spec.ts`)

Ils vérifient des comportements mesurés (positions, opacités, matrices de transformation, progression), pas la présence de classes :
- profil `showcase` et niveau graphique appliqués ; `data-pin` sur desktop, jamais sur mobile ;
- mouvement réduit : ni épinglage ni canvas, scène visible, cartes non collantes, texte plein ;
- Hero : à 50 % la scène produit est visible et la 1re ligne du nom est sortie à gauche ; retour à 0 % → état initial (réversible) ;
- focus clavier sur un CTA estompé → retour au début de la scène ;
- fin du Hero → le projet à la une est dans la vue (le défilement normal reprend) ;
- cartes empilées collantes, la carte couverte recule (échelle < 0,99) ;
- `/work` : piste déplacée de > 100 px par le scroll vertical (desktop), défilement horizontal natif (mobile) ;
- bandeaux : inclinaison mesurée pendant le défilement puis retour au repos ;
- transition de page `circle` active, navigation sans délai, retour arrière ;
- bascule du réglage système en cours de session dans les deux sens.

## 3. Captures temporelles (scènes scrubbées)

`scripts/motion-scrub.cjs` positionne le scroll à 0 / 25 / 50 / 75 / 100 % d'une scène et calcule la différence moyenne entre états consécutifs (0 = identiques).

| Scène | Planche | Δ entre états | Lecture |
| --- | --- | --- | --- |
| Hero épinglé | `captures/v2/hero-scrub.png` | 0,156 · 0,153 · 0,036 · 0,038 | Forte transformation (décomposition, perspective), puis évolution de la composition (immersion) |
| Cartes empilées | `captures/v2/stack-scrub.png` | 0,030 · 0,033 · 0,028 · 0,023 | Chaque état diffère (empilement, recul) |
| Galerie `/work` | `captures/v2/gallery-scrub.png` | 0,052 · 0,055 · 0,047 · 0,047 | Défilement horizontal régulier, numéro actif qui change |
| Hero, mouvement réduit | `captures/v2/hero-scrub-reduced.png` | — | Page défilée normalement, composition statique (aucun épinglage) |

## 4. Vidéos avant / après

Mêmes scénarios (`scripts/motion-video.cjs`) sur la V1 et la V2. Vidéos WebM locales (non versionnées, B-08), planches PNG versionnées :

| Scénario | V1 | V2 |
| --- | --- | --- |
| Accueil, défilement desktop | `captures/v1/home-desktop.png` | `captures/v2/home-desktop.png` |
| Hero : aller, retour, défilement rapide | `captures/v1/hero-reverse.png` | `captures/v2/hero-reverse.png` |
| Accueil mobile | `captures/v1/home-mobile.png` | `captures/v2/home-mobile.png` |
| Réalisations | `captures/v1/work-desktop.png` | `captures/v2/work-desktop.png` |
| À propos | `captures/v1/about-desktop.png` | `captures/v2/about-desktop.png` |
| Expertise | `captures/v1/expertise-desktop.png` | `captures/v2/expertise-desktop.png` |
| Navigation entre pages | `captures/v1/nav-desktop.png` | `captures/v2/nav-desktop.png` |
| Mouvement réduit | — | `captures/v2/home-reduced.png` |

Aucune erreur console ou de page dans les 8 scénarios V2. Motion Lab : 25 captures `captures/v2/lab-*.png` (catalogue, inspecteur, comparateur, mobile, reduced).

## 5. Non couvert

Safari, Firefox, appareils réels, lecteurs d'écran, données terrain, INP. Transition circulaire vérifiée par l'attribut, la navigation et le retour, mais pas image par image en production (screencast CDP prêt : `scripts/motion-screencast.cjs`).
