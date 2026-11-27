# V2 — Rapport de performance

**Nature** : mesures de **laboratoire** uniquement (aucune donnée terrain). Une seule machine : WSL2, Chromium headless Playwright, **rendu GPU logiciel** (SwiftShader) — les coûts de rendu (WebGL, couches 3D, filtres) y sont nettement plus élevés que sur un vrai GPU. Les chiffres servent à comparer V1 et V2 entre eux, pas à prédire l'expérience réelle.
V1 = build de production de l'état initial de la branche (`0e1eea3`) ; V2 = build de production final. Même base locale, mêmes scripts, serveur de développement arrêté.

Scripts : `scripts/motion-capture.cjs` (LCP, CLS, JS, long tasks au chargement), `scripts/motion-perf.cjs` (défilement complet à la molette : images, long tasks, mémoire, rafale de navigations), `scripts/motion-profile.cjs` (profil CPU CDP).
Données : `captures/v1/metrics.json`, `captures/v2/metrics.json`, `captures/v1/perf/*.json`, `captures/v2/perf/*.json`.

## 1. Chargement (Core Web Vitals de laboratoire)

| Page | LCP desktop V1 → V2 | LCP mobile V1 → V2 | CLS | JS gzip transféré V1 → V2 |
| --- | --- | --- | --- | --- |
| Accueil FR | 232 → 384 ms | 212 → 436 ms | 0 → 0 | 155 → 214 Ko |
| Accueil EN | 372 → 268 ms | 416 → 240 ms | 0 → 0 | 155 → 214 Ko |
| Réalisations | 160 → 152 ms | 196 → 200 ms | 0 → 0 | 149 → 203 Ko (desktop) / 153 Ko (mobile) |
| Étude de cas | 664 → 472 ms | 540 → 248 ms | 0 → 0 | 149 → 158 Ko |
| Expertise | 172 → 196 ms | 108 → 132 ms | 0 → 0 | 144 → 153 Ko |
| À propos | 196 → 132 ms | 620 → 180 ms | 0 → 0 | 148 → 157 Ko |
| Contact | 180 → 192 ms | 244 → 184 ms | 0 → 0 | 170 → 179 Ko |

- LCP ≤ 0,5 s partout (objectif 2,5 s), CLS = 0 partout (objectif 0,1). Les écarts de LCP d'une exécution à l'autre atteignent ±200 ms sur cette machine : seules les tendances sont significatives.
- **+59 Ko gzip** sur l'accueil et `/work` desktop : GSAP (37 Ko) + ScrollTrigger (18 Ko), chargés à la demande par la scène (chunk séparé) ; `/work` mobile ne les charge pas (pas d'épinglage). **+3 à +9 Ko** sur les autres pages (kit V2). Lenis : 6 Ko gzip, chunk différé, pointeur fin uniquement.
- La réservation de hauteur des scènes épinglées dès la première peinture (`html[data-pin]`) maintient le CLS à 0 ; une première version de la galerie (pin ScrollTrigger) allongeait la page après chargement — corrigée (§3).

## 2. Défilement (molette, page entière, desktop 1440×900)

| Page | Images > 20 ms V1 → V2 | Médiane / p95 par image V1 → V2 | Long tasks V1 → V2 | Tas JS après défilement | Tas après 5 navigations |
| --- | --- | --- | --- | --- | --- |
| Accueil (médiane de 3 exécutions) | 49/443 (11 %) → 237/675 (35 %) | 16,7 / 33 → 16,7 / 67 ms | 0 → 18–50 (1,1–3,5 s) | 5,2 → 6,6 Mo | 7,2 → 8,3 Mo |
| Réalisations | 3/181 → 84/341 | 16,7 / 16,7 → 16,7 / 33 ms | 0 → 4 (0,2 s) | 5,6 → 5,8 Mo | 6,6 → 6,6 Mo |
| À propos | 3/186 → 43/231 | 16,7 / 16,8 → 16,7 / 50 ms | 0 → 3 (0,16 s) | 4,7 → 4,2 Mo | 6,1 → 7,4 Mo |
| Accueil mobile (Pixel 7 émulé) | 17/3204 → 329/3147 | 16,7 / 16,8 → 16,7 / 33 ms | 3 → 24 (1,5 s) | 5,8 → 6,7 Mo | — |

Lecture : la médiane reste à 60 images/s ; la V2 coûte plus cher pendant les scènes (p95 et images lentes), ce qui est attendu pour des transformations continues sur toute la page — mais l'écart reste notable sur l'accueil. Pas de croissance anormale de la mémoire après navigations rapides (+1,1 Mo, comparable à la V1 : +2 Mo).

## 3. Régressions détectées puis corrigées

| Problème mesuré | Cause (profil CPU) | Correction | Effet |
| --- | --- | --- | --- |
| Accueil : 452/512 images lentes, 191 long tasks (13,6 s) | `window.innerHeight` lu à chaque image dans le Navbar après les écritures des autres abonnés → mise en page complète forcée à chaque image ; variables CSS de vélocité écrites sur `<html>` à chaque image (restyle de tout le document) ; `scrollWidth` / `scrollHeight` relus à chaque image | Boucle partagée en phases lecture → écriture ; `innerHeight` en cache ; vélocité écrite seulement sur `[data-velocity]` ; mesures en cache (`ResizeObserver`) | 191 → ~21 long tasks, médiane 33 → 16,7 ms |
| `/work` : page allongée de ~4 000 px après chargement | Espaceur du pin ScrollTrigger inséré au chargement de GSAP | Galerie en `sticky` avec hauteur réservée en CSS | Hauteur finale dès la première peinture |
| Texte rempli au scroll sous le contraste minimal | Opacité de départ 0,16 | Opacité minimale 0,4 | axe sans violation |

Diagnostic du reste (accueil) : sans WebGL 204/677 images lentes, sans filtres ni flous 179/688 — aucun effet ne domine ; le coût restant est le rendu natif (« program » 58 % du profil) des couches 3D, grands textes en contour et cartes collantes en raster logiciel.

## 4. Budget retenu et suivi

| Indicateur | Budget | V2 (labo) |
| --- | --- | --- |
| LCP | ≤ 2,5 s | ≤ 0,5 s |
| CLS | ≤ 0,1 | 0 |
| INP | ≤ 200 ms | **Non mesuré** (pas d'interactions réelles ; Lighthouse indisponible, B-02) |
| JS initial hors moteurs optionnels | ≤ +15 Ko gzip par page | +3 à +9 Ko |
| Moteurs optionnels | chargés à la demande seulement | GSAP / ScrollTrigger / Lenis en chunks différés (vérifié par test) |
| Défilement accueil desktop | médiane 60 img/s | médiane 16,7 ms ✓ ; p95 67 ms ✗ (labo logiciel) |

**À vérifier sur matériel réel** (non fait) : défilement de l'accueil sur un portable avec GPU et sur un téléphone milieu de gamme, avec l'onglet Performance de Chrome. Si le p95 reste > 33 ms sur GPU réel, leviers par ordre de gain attendu : abaisser `resolution` du shader (0,6 → 0,4), passer `StackedCards` à `filter: none` (garder l'échelle), réduire la taille des bandeaux en contour.
