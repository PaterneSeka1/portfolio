# Suivi — Synchronisation GitHub des réalisations

Document de reprise : un autre agent (Claude Code, Codex) doit pouvoir continuer à partir d'ici.
Cahier des charges : [`GITHUB_SYNC_IMPLEMENTATION.md`](../../GITHUB_SYNC_IMPLEMENTATION.md).
Rapport détaillé : [`GITHUB_SYNC_REPORT.md`](GITHUB_SYNC_REPORT.md).

## Contexte d'exécution

| Élément | Valeur |
|---|---|
| Branche | `feature/github-project-sync` (créée depuis `main` local `afb1628`), non poussée |
| Worktree | `../portfolio-github-sync` (isolé de `../portfolio` et de `../portfolio-showcase-v2`) |
| Base de dev dédiée | conteneur Docker `portfolio_ghsync_db`, `127.0.0.1:5448` (copie de la base de dev locale, jamais la prod) |
| `.env` du worktree | copie du `.env` principal, `DATABASE_URL` → 5448, `GITHUB_TOKEN_ENCRYPTION_KEYS` et `CRON_SECRET` générés localement (non versionné) |
| Travail parallèle | `feature/creative-showcase-v2` (animations V2) dans `../portfolio-showcase-v2` — **ne pas toucher** |

Reprendre localement :

```bash
cd ../portfolio-github-sync
docker start portfolio_ghsync_db            # si arrêté
npm test && npm run test:integration
npm run build && npx next start -p 3210 &
PLAYWRIGHT_BASE_URL=http://localhost:3210 npm run test:e2e
```

### Fichiers volontairement non modifiés (conflits avec les animations)

`app/[locale]/page.jsx`, `app/[locale]/work/page.jsx`, `app/_components/HeroShowcase.jsx`,
`app/_components/ProjectCards.jsx`, `lib/i18n/dictionaries/*`.

### État Git constaté au démarrage

- `main` local : +2 (`0e1eea3`, `afb1628`) / −1 (`d777e8b`, storage-server sur 127.0.0.1) par rapport à `origin/main`.
- `refactor/portfolio-v2` déjà fusionnée dans `main` ; `second` ancienne et inutilisée.

## Lots

| Lot | Objet | État |
|---|---|---|
| 0 | Audit, isolation Git, base dédiée | ✅ |
| 1 | Modélisation + migration additive + backfill | ✅ |
| 2 | Connexion GitHub (App + PKCE, jeton personnel, chiffrement, révocation) | ✅ (non testé avec un vrai compte) |
| 3 | Découverte (dépôts, organisations, contributions, qualification, forks, déduplication) | ✅ |
| 4 | Synchronisation (initiale, manuelle, cron, webhooks, quotas, reprise) | ✅ (simulée) |
| 5 | Préparation des fiches (métadonnées, stack, descriptions, regroupement, rapprochement) | ✅ |
| 6 | Administration (tableau de bord, découverte, liste, éditeur, autosave, toasts) | ✅ |
| 7 | Médias et confidentialité | ✅ (VPS à redéployer) |
| 8 | Publication, révisions, FR/EN, export/import | ✅ |
| 9 | Hero dynamique, étude de cas | ✅ — filtres publics `/work` reportés (conflit animations) |
| 10 | Sécurité, accessibilité, responsive | ✅ (axe admin, contrastes corrigés) |
| 11 | Recette et documentation | ✅ automatisée — recette GitHub réelle à faire |

## Tests (dernière exécution, état final du code)

| Commande | Résultat |
|---|---|
| `npm test` (référence avant travaux) | 29/29 |
| `npm test` | 78/78 ✅ |
| `npm run test:integration` (base 5448, faux GitHub) | 7/7 ✅ |
| `npm run lint` / `npm run typecheck` / `npm run build` | ✅ / ✅ / ✅ |
| `npm run test:e2e` (desktop + mobile, `next start` local) | 110 réussis, 12 ignorés, 0 échec (exécution complète précédente) |
| `tests/e2e/admin-github.spec.ts` (desktop) après ajout des parcours 2 et 4 | 9/9 ✅ |

Non exécuté : connexion OAuth réelle, synchronisation contre l'API GitHub réelle, webhooks réels,
serveur de stockage distant, déploiement.

## Blocages

Aucun blocage technique. Actions externes nécessaires (vous) : GitHub App, secrets, migration de
production, redéploiement du stockage, TLS PostgreSQL.

## Prochaine action

1. Recette avec un vrai compte GitHub (GITHUB_SETUP.md § 6).
2. Après fusion de la branche animations : filtres publics simples sur `/work` (catégories + « Contributions »)
   à partir de `contexts`/`participation`, et libellés de participation dans les dictionnaires.
3. Outil de nettoyage des fichiers orphelins (nécessite une route de listage sur le storage-server).
