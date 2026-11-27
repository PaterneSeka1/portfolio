# Rapport de performance

**Nature des mesures** : il s'agit uniquement de mesures de **laboratoire**, sans données d'utilisateurs réels.
- **Outil** : `scripts/motion-capture.cjs` (Playwright, Chromium).
- **Serveur** : `next start` en local, avec la même base de données locale avant et après.
- **Métriques relevées** : LCP et CLS (PerformanceObserver), JS transféré compressé (octets encodés), long tasks, erreurs console.
- **Limite** : ces valeurs ne garantissent pas les performances réelles sur réseau mobile.

## 1. Avant / après

| Page | LCP desktop avant → après | LCP mobile avant → après | CLS | JS gzip avant → après | Erreurs console |
| --- | --- | --- | --- | --- | --- |
| Accueil FR | 200 → 228 ms | 256 → 168 ms | 0 → 0 | 143 → 154 Ko | 0 |
| Accueil EN | 156 → 224 ms | 192 → 184 ms | 0 → 0 | 143 → 154 Ko | 0 |
| Réalisations | 180 → 100 ms | 84 → 88 ms | 0 → 0 | 142 → 149 Ko | 0 |
| Étude de cas | 128 → 524 ms | 440 → 484 ms | 0 → 0 | 142 → 148 Ko | 0 |
| Expertise | 152 → 196 ms | 172 → 104 ms | 0 → 0 | 137 → 143 Ko | 0 |
| À propos | 128 → 108 ms | 112 → 128 ms | 0 → 0 | 142 → 148 Ko | 0 |
| Contact | 100 → 96 ms | 172 → 116 ms | 0 → 0 | 165 → 170 Ko | 0 |

Long tasks : 0 ou 1 par page (≤ 70 ms) avant comme après.

Sources : `captures/before/metrics.json`, `captures/after/metrics.json`.

## 2. Régression détectée puis corrigée

La première mesure « après » donnait un LCP mobile de **2,9 s** sur l'accueil et d'environ 1,3 s sur les pages internes. Analyse avec `largest-contentful-paint.element` :
- **Le titre lui-même était peint dès le FCP.**
- **Un plus grand bloc prenait le relais plus tard** : le chapô sur les pages internes, le texte du hero sur mobile. Ces blocs partaient d'une opacité nulle et attendaient l'hydratation ou l'intro.

Correction :
- les blocs de texte visibles au chargement démarrent partiellement visibles (opacité 0,35 ou 45 % sous le masque, comme R2) ;
- leur animation est en CSS pur.

Après correction, le LCP revient au niveau initial.

**Limite** : lors de la **première visite** de l'accueil, le rideau d'intro couvre la page pendant environ 1 s. Le LCP mesuré ne tient pas compte de cette occultation : le temps perçu jusqu'au contenu est d'environ 1,1 s de plus, et seulement à la première visite de l'onglet.

## 3. Budget de performance retenu

| Poste | Budget | État |
| --- | --- | --- |
| JS ajouté par la refonte | ≤ 20 Ko gzip par page | +5 à +11 Ko |
| Bibliothèques d'animation | 0 | 0 |
| CLS | ≤ 0,1 | 0 (mesuré) |
| LCP (labo local) | ≤ 2,5 s | ≤ 0,53 s |
| Boucles hors écran | 0 | suspendues (`data-ambient`) |
| Écouteurs de scroll | 1 partagé | `core/motion.loop.ts` |

## 4. Principes appliqués

Les animations utilisent uniquement `transform`, `translate`, `scale`, `opacity` et `clip-path`, et un seul `filter` (le flou, limité à un chapô).

| Mécanisme | Effet |
| --- | --- |
| `requestAnimationFrame` à la demande | Les boucles s'arrêtent quand elles sont stabilisées. |
| Aucun rendu React par mouvement de pointeur | Les effets pointeur passent par des variables CSS. |
| `will-change` | Non utilisé en permanence. |
| Écriture de `--progress` | Ignorée pour les scènes hors écran. |
| Sections | Restent des Server Components ; les îlots client sont ciblés. |

## 5. Lighthouse

Voir `BLOCKERS.md` (B-02) : exécution impossible ou non concluante dans cet environnement WSL. Aucun score n'est donc présenté.
