# Suivi — Administration PWA (PS Admin)

Document de reprise : un autre agent (Claude Code, Codex) doit pouvoir continuer à partir d'ici.
Cahier des charges : [`ADMIN_PWA.md`](ADMIN_PWA.md) · Rapport : [`ADMIN_PWA_REPORT.md`](ADMIN_PWA_REPORT.md) ·
Architecture : [`ADMIN_PWA_ARCHITECTURE.md`](ADMIN_PWA_ARCHITECTURE.md).

## Contexte d'exécution

| Élément | Valeur |
|---|---|
| Branche | `feature/admin-pwa`, créée depuis `main` local `e76048d` (GitHub sync + animations V2 déjà fusionnées). **Non poussée, non fusionnée, non déployée.** |
| Worktree | `~/worktrees/portfolio-admin-pwa` (`/var/www` n'est pas accessible en écriture pour l'utilisateur `ubuntu`). |
| Base de dev dédiée | Conteneur Docker `portfolio_pwa_db`, `127.0.0.1:5449` (migrations + seed locaux, **jamais la prod**). |
| `.env` du worktree | Local uniquement (non versionné) : `DATABASE_URL` → 5449, secrets et clés VAPID générés localement, admin `admin@example.com`. **Ne pas copier `.env.local` du dépôt principal** : il pointe vers la base Neon de production et Next le chargerait en priorité. |
| Serveur de test | `npm run build && npx next start -p 3220 -H localhost` (pas `-H 127.0.0.1` : boucle 308 du proxy de locale, artefact local préexistant). |
| Node | 20.20 sur ce serveur : `npm test` (motif glob) et les tests motion `.ts` exigent Node 22+ ; commandes de remplacement dans `ADMIN_PWA_SETUP.md` §5. |
| Travail parallèle | `../motion/ANIMATIONS.md` / `../github/GITHUB_SYNC_IMPLEMENTATION.md` : aucun fichier public ni du Motion Kit modifié ; `features/github/sync.js` touché à un seul endroit (`deps.onFinished`). |

Reprendre localement :

```bash
cd ~/worktrees/portfolio-admin-pwa
docker start portfolio_pwa_db
npm run build && npx next start -p 3220 -H localhost &
PLAYWRIGHT_BASE_URL=http://localhost:3220 npx playwright test tests/e2e/admin-pwa.spec.ts
```

## Lots

| Lot | Objet | État | Commit |
|---|---|---|---|
| 0 | Audit, isolation Git, base dédiée, captures « avant » | ✅ | `5150d8a` |
| 1 | Manifest, icônes, métadonnées, installation | ✅ | `d3d6a11` |
| 2 | Service Worker, cache, hors ligne, mises à jour | ✅ | `4d08513` |
| 3 | Sessions révocables, « Rester connecté », déconnexion | ✅ | `126bf37` |
| 4 | Bottom Navigation, menu Plus, safe areas, sidebar repliable | ✅ | `2c728cf` |
| 5 | Tableau de bord mobile, captures depuis le téléphone, aperçu intégré | ✅ | `7860e13` |
| 6 | Web Push (VAPID), préférences, badges | ✅ | `821f0c9` |
| 7 | Animations, squelettes, confirmation de publication | ✅ | `a918997` |
| 8–9 | Tests E2E PWA, corrections a11y, documentation | ✅ | dernier commit de la branche |

## Tâches restantes (nécessitent l'utilisateur ou un appareil réel)

- [ ] Recette sur appareils réels : Android, iPhone (iOS 16.4+), Windows, macOS — checklist dans `ADMIN_PWA_DEPLOYMENT.md` §5.
- [ ] Vérifier la réception réelle d'une notification (impossible avec le Chromium de Playwright : pas de clés FCM).
- [ ] Générer les clés VAPID de production et les ajouter sur Vercel.
- [ ] Appliquer la migration `20261128090000_admin_pwa` en production, puis déployer (après autorisation).
- [ ] Avant fusion : supprimer la copie non suivie de `ADMIN_PWA.md` dans `/var/www/portfolio`.

## Évolutions possibles (non réalisées, volontairement)

- Passkeys (WebAuthn) en complément du mot de passe (`@simplewebauthn/server`, table `Passkey`).
- Brancher `admin.failure` sur de vrais échecs (ex. stockage distant indisponible lors d'un envoi).
- Brouillons locaux chiffrés hors ligne.
- CSP à nonces (impacte aussi le site public).

## Prochaine action

Recette sur appareils réels, puis décision de fusion / déploiement par l'utilisateur.
