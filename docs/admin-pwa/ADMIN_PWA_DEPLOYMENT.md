# Déploiement — PS Admin

> **Aucun déploiement n'a été effectué.** La branche `feature/admin-pwa` n'est ni fusionnée ni
> poussée. Les étapes ci-dessous sont à exécuter après accord explicite.

## 1. Pré-requis

- Vercel (HTTPS fourni) ; base Neon (`sslmode=require`) ; serveur de stockage inchangé.
- Fusion préparée : supprimer d'abord la copie non suivie de `ADMIN_PWA.md` dans le dépôt principal
  (contenu identique à la version versionnée de la branche), sinon Git refusera la fusion.

## 2. Variables d'environnement (Vercel › Settings › Environment Variables)

| Variable | Environnements | Remarque |
|---|---|---|
| `VAPID_PUBLIC_KEY` | Production (+ Preview si souhaité) | `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Production (+ Preview) | Type « Sensitive ». Jamais `NEXT_PUBLIC_`. |
| `VAPID_SUBJECT` | Production (+ Preview) | `mailto:contact@votre-domaine` |

Aucune autre variable nouvelle. `SESSION_SECRET` existante inchangée.

## 3. Migration

`prisma/migrations/20261128090000_admin_pwa` — **additive** : une colonne nullable
(`User.sessionsRevokedAt`) et une table (`PushSubscription`). Aucune donnée modifiée.

```bash
# Avec DATABASE_URL de production (connexion directe / non poolée), après sauvegarde Neon (branche ou PITR) :
npx prisma migrate deploy
```

À appliquer **avant** (ou au même moment que) le déploiement du code : le nouveau code lit
`sessionsRevokedAt` à chaque requête admin. Ne jamais lancer `prisma migrate dev`, `db push --force`
ni le seed en production.

## 4. Effets à connaître

- Les sessions existantes (JWT de 7 jours) restent valides jusqu'à leur expiration. Les nouvelles
  connexions durent 12 h, ou 30 jours avec « Rester connecté ».
- Les pages publiques ne changent pas (manifest public, métadonnées, sitemap, robots identiques).
- En-têtes ajoutés : `X-Robots-Tag: noindex, nofollow` sur `/admin/*` ; `Service-Worker-Allowed: /admin`
  et `Cache-Control: no-cache` sur `/admin/sw.js`.

## 5. Vérifications post-déploiement

```bash
curl -sI https://<domaine>/admin/sw.js | grep -i "service-worker-allowed\|cache-control\|content-type"
curl -s  https://<domaine>/admin/manifest.webmanifest | head -c 300
curl -s  https://<domaine>/ | grep -c 'admin/manifest'          # doit afficher 0
curl -sI https://<domaine>/admin | grep -i "x-robots-tag"
```

Puis, sur appareil :

1. Chrome ordinateur : DevTools › Application › Manifest (aucune erreur, installable), Service
   Workers (scope `https://<domaine>/admin`), Cache Storage (seulement `ps-admin-static-*` : icônes,
   manifest).
2. Android : installation, ouverture depuis l'icône, connexion, navigation inférieure, ajout d'une
   capture avec l'appareil photo, notification de test, mode avion → écran hors ligne.
3. iPhone : ajout à l'écran d'accueil, connexion, notification de test (iOS 16.4+).
4. Portfolio public : aucune proposition d'installation, aucun Service Worker enregistré
   (DevTools › Application sur `/`).
5. Envoyer un message depuis `/contact` → notification « Un nouveau message est disponible. »

## 6. Retour arrière

1. **Code** : Vercel › Deployments › redéployer le déploiement précédent (« Instant Rollback »).
2. **Migration** : la laisser en place (additive, ignorée par l'ancien code). Ne pas supprimer la
   table sans sauvegarde.
3. **Service Worker déjà installé chez l'administrateur** : l'ancien code ne référence plus
   `/admin/sw.js` mais un worker installé reste actif. Si le fichier doit disparaître, publier à la
   place, pendant quelques jours, un worker de désinstallation :

   ```js
   // public/admin/sw.js — désinstallation
   self.addEventListener("install", () => self.skipWaiting())
   self.addEventListener("activate", (event) => {
     event.waitUntil((async () => {
       for (const key of await caches.keys()) if (key.startsWith("ps-admin-")) await caches.delete(key)
       await self.registration.unregister()
       for (const client of await self.clients.matchAll()) client.navigate(client.url)
     })())
   })
   ```

   Comme le worker actuel n'intercepte que les navigations admin (réseau seul), un retour arrière
   du code sans ce fichier ne bloque pas l'accès : au pire l'écran hors ligne s'affiche en cas de
   réseau absent.
4. **Notifications** : retirer les variables VAPID suffit à les désactiver (aucun envoi).
