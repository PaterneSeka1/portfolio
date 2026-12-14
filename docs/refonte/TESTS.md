# Tests et validations

| Commande | Contenu | Base de données |
|---|---|---|
| `npm run lint` | ESLint (dont les règles React Hooks) | — |
| `npm run typecheck` | `tsc --noEmit` | — |
| `npm test` | Tests unitaires `node --test` : règles éditoriales, révisions et captures, sécurité (SSRF, JSON-LD, sessions, URL GitHub), import, traduction, propositions IA, calendrier et résolveur des thèmes, contraste des palettes, motion, frontières d’architecture (`tests/architecture.test.mjs`). L’alias `@/` est résolu par `tests/support/register-alias.mjs` | aucune |
| `npm run test:integration` | Révisions concurrentes, captures en attente, restauration, limitation de débit, bail des webhooks, exécutions IA avec fournisseurs simulés, apparence, moteur de synchronisation GitHub (faux GitHub) | **`TEST_DATABASE_URL` uniquement** |
| `npm run build` | Build de production | lecture seule au rendu |
| `npm run test:e2e` | Playwright + axe sur le site construit | base locale |

## Base de test jetable

Les tests d’intégration écrivent dans la base. Ils ne s’exécutent que si `TEST_DATABASE_URL` vise une base **locale** (`127.0.0.1` ou `localhost`) et **différente** de la `DATABASE_URL` de `.env` ; sinon ils sont ignorés avec un message. Exemple :

```bash
docker run -d --name portfolio_test_db -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test \
  -e POSTGRES_DB=portfolio_test -p 127.0.0.1:5439:5432 postgres:16-alpine
export TEST_DATABASE_URL="postgresql://test:test@127.0.0.1:5439/portfolio_test"
DATABASE_URL="$TEST_DATABASE_URL" npx prisma migrate deploy
npm run test:integration
docker rm -f portfolio_test_db
```

Les fixtures sont fictives (préfixes `zz-fiab-`, `zz-app-`, identifiants `990…`) et supprimées en fin de test.

## Sans Docker : base PGlite

Quand Docker n’est pas disponible, une base PostgreSQL embarquée (paquets `@electric-sql/pglite` et `@electric-sql/pglite-socket`, installés **hors du dépôt**) peut servir de base jetable locale : serveur sur `127.0.0.1`, puis `prisma migrate deploy` et le seed avec des identifiants de test. Elle est mono-processus : lancer la suite E2E avec `--workers=1` ou `2`, sinon des délais dépassés apparaissent sans lien avec le code.

## Intégration continue

`.github/workflows/ci.yml` exécute lint, types, tests unitaires, migrations et tests d’intégration sur un service PostgreSQL éphémère, puis le build, sans aucun secret réel.
