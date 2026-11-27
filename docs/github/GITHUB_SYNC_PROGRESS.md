# Suivi — Synchronisation GitHub des réalisations

Document de reprise : un autre agent (Claude Code, Codex) doit pouvoir continuer à partir d'ici.
Cahier des charges : [`GITHUB_SYNC_IMPLEMENTATION.md`](../../GITHUB_SYNC_IMPLEMENTATION.md).

## Contexte d'exécution

| Élément | Valeur |
|---|---|
| Branche | `feature/github-project-sync` (créée depuis `main` local `afb1628`) |
| Worktree | `../portfolio-github-sync` (isolé du worktree principal et de `../portfolio-showcase-v2`) |
| Base de dev dédiée | conteneur Docker `portfolio_ghsync_db`, `127.0.0.1:5448` (copie de la base de dev locale, jamais la prod) |
| `.env` du worktree | copie du `.env` principal, `DATABASE_URL` pointant sur 5448, `GITHUB_TOKEN_ENCRYPTION_KEYS` et `CRON_SECRET` générés localement (non versionné) |
| Travail parallèle | `feature/creative-showcase-v2` (animations V2) dans `../portfolio-showcase-v2` — **ne pas toucher** |

### Fichiers volontairement non modifiés (conflits avec les animations)

`app/[locale]/page.jsx`, `app/[locale]/work/page.jsx`, `app/_components/HeroShowcase.jsx`,
`app/_components/ProjectCards.jsx` sont modifiés par la branche animations. Le hero dynamique et
la confidentialité publique passent donc par `lib/projects.js` et `lib/db/projects.js`.

### État Git constaté au démarrage

- `main` local : 2 commits d'avance (`0e1eea3`, `afb1628`) et 1 de retard (`d777e8b`, storage-server
  écoute sur 127.0.0.1) sur `origin/main`. Aucun push/merge effectué. Le commit `d777e8b` ne touche
  que `storage-server/docker-compose.yml` : à récupérer lors de l'intégration.
- `refactor/portfolio-v2` est déjà fusionnée dans `main` ; `second` est une branche ancienne non utilisée.

## Lots

| Lot | Objet | État |
|---|---|---|
| 0 | Audit, isolation Git, base dédiée | ✅ |
| 1 | Modélisation Prisma + migration additive + backfill | ✅ |
| 2 | Connexion GitHub (OAuth GitHub App + PKCE, jeton personnel, chiffrement) | 🟡 modules faits, routes/UI à faire |
| 3 | Découverte (dépôts, organisations, contributions, qualification, forks, déduplication) | ✅ moteur |
| 4 | Synchronisation (initiale, manuelle, cron, webhooks, quotas, reprise) | 🟡 moteur fait, routes à faire |
| 5 | Préparation des fiches (métadonnées, stack, descriptions, rapprochement) | 🟡 fonctions pures faites |
| 6 | Administration (tableau de bord, centre de découverte, filtres, éditeur, autosave) | ⏳ |
| 7 | Médias et confidentialité | ⏳ |
| 8 | Publication, brouillons de fiches publiées, FR/EN | ⏳ |
| 9 | Hero dynamique | ⏳ |
| 10 | Sécurité et optimisation | ⏳ |
| 11 | Recette et documentation | ⏳ |

## Tests

| Commande | Résultat |
|---|---|
| `npm test` (référence avant travaux) | 29/29 ✅ |
| `node --test tests/github/*.test.mjs` | 35/35 ✅ |
| `npm run test:integration` (base 5448, faux GitHub) | 6/6 ✅ (2 exécutions consécutives) |
| `npm run lint`, `npm run typecheck` | ✅ |

## Prochaine action

Routes API GitHub (OAuth start/callback, cron, webhook), actions serveur et panneau « Intégration
GitHub » dans Paramètres.
