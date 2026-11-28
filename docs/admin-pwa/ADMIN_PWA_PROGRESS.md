# Suivi — Administration PWA (PS Admin)

Document de reprise : un autre agent (Claude Code, Codex) doit pouvoir continuer à partir d'ici.
Cahier des charges : [`ADMIN_PWA.md`](../../ADMIN_PWA.md) · Rapport : [`ADMIN_PWA_REPORT.md`](ADMIN_PWA_REPORT.md).

## Contexte d'exécution

| Élément | Valeur |
|---|---|
| Branche | `feature/admin-pwa`, créée depuis `main` local `e76048d` (GitHub sync + animations V2 déjà fusionnées). Non poussée. |
| Worktree | `~/worktrees/portfolio-admin-pwa` (`/var/www` n'est pas accessible en écriture pour l'utilisateur `ubuntu`). |
| Base de dev dédiée | Conteneur Docker `portfolio_pwa_db`, `127.0.0.1:5449` (migrations + seed locaux, **jamais la prod**). |
| `.env` du worktree | Local uniquement (non versionné) : `DATABASE_URL` → 5449, secrets générés localement. **Ne pas copier `.env.local` du dépôt principal** : il pointe vers la base Neon de production et Next le chargerait en priorité. |
| Serveur de test | `npm run build && npx next start -p 3220 -H 127.0.0.1` |
| Travail parallèle | `ANIMATIONS.md` / `GITHUB_SYNC_IMPLEMENTATION.md` : missions indépendantes, éventuellement en cours ailleurs. Ne pas toucher à leurs fichiers sans nécessité. |

Reprendre localement :

```bash
cd ~/worktrees/portfolio-admin-pwa
docker start portfolio_pwa_db                 # si arrêté
npm test
npm run build && npx next start -p 3220 -H 127.0.0.1 &
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3220 npm run test:e2e
```

## Lots

| Lot | Objet | État |
|---|---|---|
| 0 | Audit, isolation Git, base dédiée, captures « avant » | ✅ |
| 1 | Manifest, icônes, métadonnées, installation | ⏳ |
| 2 | Service Worker, cache, hors ligne, mises à jour | ⏳ |
| 3 | Authentification, sessions, déconnexion | ⏳ |
| 4 | Navigation mobile (Bottom Navigation, menu Plus, safe areas) | ⏳ |
| 5 | Interfaces administratives (tableau de bord, captures, aperçu, formulaires) | ⏳ |
| 6 | Notifications push (Web Push / VAPID, préférences, badges) | ⏳ |
| 7 | Animations et expérience | ⏳ |
| 8 | Sécurité, performances, non-régression | ⏳ |
| 9 | Tests et documentation | ⏳ |

## Décisions

Voir la section « Décisions » du rapport ; les principales sont reprises ici au fil des lots.

## Prochaine action

Lot 1 — fondations PWA.
