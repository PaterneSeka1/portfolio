# Déploiement — synchronisation GitHub

> Rien n'a été déployé. Ce document décrit la procédure à exécuter **avec votre accord**,
> dans l'ordre. Ne jamais lancer `npm run db:seed` ni `prisma migrate reset` sur la production.

## 1. Sauvegardes préalables (obligatoires)

```bash
# Base complète (depuis une machine autorisée)
pg_dump "$DATABASE_URL_PROD" --format=custom --file=portfolio-$(date +%F).dump
# Médias du VPS
docker run --rm -v storage-server_storage_uploads:/data -v "$PWD":/backup alpine \
  tar czf /backup/uploads-$(date +%F).tgz -C /data .
```

Puis Admin › Paramètres › « Télécharger l'export (JSON) » (sauvegarde éditoriale).

| Sauvegarde | Contenu | Restauration |
|---|---|---|
| Éditoriale (JSON, admin) | Profil, réalisations, traductions, références des médias, associations GitHub, exclusions, réglages de synchronisation | Admin › Importer (remplace le contenu éditorial) |
| Base complète (`pg_dump`) | Tout, y compris jetons chiffrés et historique de synchronisation | `pg_restore` |
| Médias (volumes VPS) | Fichiers publics `uploads/` et privés `private/` | copie des volumes |
| Intégration GitHub | Variables d'environnement (App, clés) | gestionnaire de secrets ; les jetons se recréent en reconnectant le compte |

L'export JSON ne contient **aucun** jeton ni compte GitHub.

## 2. Variables d'environnement (Vercel)

| Variable | Obligatoire | Rôle |
|---|---|---|
| `GITHUB_TOKEN_ENCRYPTION_KEYS` | oui | trousseau `id:clé32octets[,…]` |
| `CRON_SECRET` | oui (cron) | ≥ 16 caractères |
| `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET` | pour la GitHub App | OAuth |
| `GITHUB_APP_SLUG` | conseillé | lien « Choisir les dépôts autorisés » |
| `GITHUB_WEBHOOK_SECRET` | pour les webhooks | sinon l'endpoint répond 503 |
| `GITHUB_OAUTH_REDIRECT_URI` | non | par défaut `NEXT_PUBLIC_SITE_URL/api/github/oauth/callback` |
| `STORAGE_API_URL`, `STORAGE_API_TOKEN` | déjà présentes | stockage (zone privée incluse) |

## 3. Migration (non destructive)

La migration `20261127120000_github_sync` **ajoute** colonnes, types et tables ; elle ne supprime
ni ne modifie aucune donnée existante, sauf le backfill :
- `heroRank` 1–3 sur `intranet`, `scout-ascci`, `vedem-ticket` (si mis en avant) : le hero reste identique ;
- `publishedAt` et `disclosureConfirmedAt` = `updatedAt` pour les fiches déjà publiées ;
- ligne de réglages `GitHubSyncState`.

```bash
DATABASE_URL="<url de prod>" npx prisma migrate status   # vérifier
DATABASE_URL="<url de prod>" npx prisma migrate deploy   # appliquer (jamais migrate dev / reset)
```

Contrôles après migration :

```sql
SELECT count(*) FROM "Project";                                   -- inchangé
SELECT slug, "heroRank" FROM "Project" WHERE "heroRank" IS NOT NULL ORDER BY 2;
SELECT count(*) FROM "ProjectImage";                              -- inchangé
```

L'application déjà en ligne reste compatible avec le nouveau schéma (colonnes additionnelles,
valeurs par défaut) : migrer avant de déployer le code est sans risque.

## 4. Serveur de stockage (VPS)

Mettre à jour `storage-server/` (zone privée `GET /private/:file` avec jeton, `?visibility=private`,
inventaire `GET /files` avec jeton pour le nettoyage des fichiers inutilisés,
comparaison du jeton en temps constant, CSP sandbox sur `/uploads`) **et** son `docker-compose.yml`
(nouveau volume `storage_private`), puis :

```bash
cd storage-server && docker compose up -d --build storage
curl -fsS http://127.0.0.1:8787/health
```

Tant que le VPS n'est pas mis à jour, l'envoi de captures reste fonctionnel mais les fichiers sont
stockés publiquement : l'administration l'indique (« stockée publiquement : mettez à jour le serveur
de stockage »). Les captures existantes gardent leurs URL publiques (compatibilité).

Après dépublication, une capture privée répond 404 immédiatement sur `/api/media/...` ; les copies
en cache CDN expirent sous 5 minutes (`s-maxage=300`) et celles de l'optimiseur d'images Next.js
selon sa durée de cache. Une URL déjà connue d'un tiers peut donc rester servie quelques heures par
l'optimiseur : ne publiez pas une capture sensible, même brièvement.

## 5. Sécurité PostgreSQL — à corriger avant de stocker des jetons

Le `storage-server/README.md` documente une connexion `sslmode=disable` vers un port PostgreSQL
ouvert sur Internet. **Ce n'est pas une configuration cible acceptable**, d'autant que la base
contiendra désormais des jetons GitHub (chiffrés, mais la clé et la base ne doivent pas être
exposées ensemble). Recommandations (non appliquées : elles touchent le VPS, à faire avec vous) :

1. **TLS** : activer `ssl=on` dans PostgreSQL (certificat Let's Encrypt ou auto-signé épinglé) et
   utiliser `sslmode=verify-full` (ou au minimum `require`) dans `DATABASE_URL`.
2. **Réseau** : ne pas exposer 5432 publiquement si possible — base managée avec réseau privé,
   tunnel (WireGuard/Tailscale), ou restriction par IP (les IP sortantes Vercel ne sont fixes
   qu'avec une option payante ; à défaut, TLS + mot de passe fort + `pg_hba.conf` en `scram-sha-256`).
3. **Identifiants** : mot de passe long et aléatoire, rôle applicatif sans `SUPERUSER` ni `CREATEDB`,
   propriétaire du schéma distinct pour les migrations.
4. **Pooling** : PgBouncer ou un pooler managé pour les connexions serverless.
5. **Sauvegardes** : `pg_dump` quotidien chiffré, conservé hors du VPS, restauration testée.
6. **Rotation** : rotation du mot de passe de la base, du `STORAGE_TOKEN`, de `CRON_SECRET` et de la
   clé de chiffrement des jetons (procédure dans GITHUB_SETUP.md).

## 6. Planification et webhooks

- `vercel.json` : cron quotidien `17 4 * * *` sur `/api/github/cron` (compatible plan Hobby,
  une exécution par jour). Durée maximale déclarée 60 s ; une synchronisation plus longue reprend
  au passage suivant (ou via le bouton).
- Webhooks : URL `https://<domaine>/api/github/webhook`, même secret que `GITHUB_WEBHOOK_SECRET`.

## 7. Vérifications après déploiement

- [ ] `/`, `/work`, `/work/<slug>`, `/en/work/<slug>`, `/sitemap.xml` répondent 200 ; hero identique.
- [ ] `/work/<brouillon>` et `/work/<brouillon>?preview=1` sans session → 404.
- [ ] `/api/github/cron` sans en-tête → 401.
- [ ] Paramètres : configuration complète (aucun avertissement), compte connecté.
- [ ] Synchronisation manuelle réussie ; candidats visibles dans « Détectés sur GitHub ».
- [ ] Une capture ajoutée à un brouillon renvoie 404 hors session, 200 une fois le projet publié.
- [ ] GitHub App › Recent deliveries : `200`.

## 8. Retour arrière

1. **Code** : redéployer la version précédente sur Vercel (Instant Rollback). Le schéma étendu est
   compatible avec l'ancien code (colonnes et tables ignorées). Seule différence : l'ancien code
   affiche le hero selon `HERO_SHOWCASE` (mêmes projets qu'avant).
2. **Captures privées** : l'ancien code ne sait pas lire `private:` — les captures ajoutées après le
   déploiement n'apparaîtraient plus. Avant un retour arrière durable, republier ces images depuis
   la médiathèque ou garder la nouvelle version.
3. **Base** : en dernier recours seulement, `pg_restore` de la sauvegarde de l'étape 1. Ne pas
   annuler la migration à la main ; si nécessaire, les nouvelles tables peuvent rester.
4. **Intégration** : Paramètres › Révoquer, ou supprimer l'App côté GitHub.
