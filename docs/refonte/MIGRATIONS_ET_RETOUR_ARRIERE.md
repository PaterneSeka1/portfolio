# Migrations de la refonte et retour arrière

Les trois migrations ajoutées par la refonte sont **additives** : elles créent des tables et des colonnes nullables ou dotées d’une valeur par défaut. Aucune donnée existante n’est modifiée ni supprimée, et les migrations historiques déjà appliquées restent inchangées.

| Migration | Contenu | Lot |
|---|---|---|
| `20261211102612_fiabilite_lot1` | `User.sessionVersion`, `ProjectImage.isLive` (vrai par défaut), `Project.pendingImages`, `ContactMessage.fingerprint` et son index, table `RateLimitBucket`, `SyncRun.cancelRequestedAt`, `GitHubSyncState.lockGeneration`, `WebhookDelivery.leaseUntil` et `attempts` | Fiabilité |
| `20261211104049_executions_ia` | Table `AiRun` (exécutions IA reprenables, liées au projet, suppression en cascade) | Parcours GitHub + IA |
| `20261211105430_apparence_evenements` | Tables `AppearanceSettings` et `AppearanceEvent` ; ligne de réglages `site` (fuseau Africa/Abidjan, mode automatique) et trois événements **en brouillon** (Noël, Nouvel An, Pâques) | Thèmes événementiels |

## Application

1. **Sauvegarde préalable** de la base de production (export `pg_dump` ou instantané du fournisseur).
2. Déployer le code, puis exécuter `npx prisma migrate deploy` avec la `DATABASE_URL` de production. La commande n’applique que les migrations manquantes, dans l’ordre.
3. Vérifier ensuite :
   - le site public s’affiche à l’identique (aucun événement actif : thème normal) ;
   - l’admin s’ouvre ; **toutes les sessions existantes restent valides** (`sessionVersion` vaut 0 et les jetons sans version sont acceptés tant qu’aucune révocation n’a eu lieu) ;
   - les captures publiées restent visibles (`isLive` vaut vrai pour toutes les lignes existantes).

Ces migrations n’ont été appliquées que sur une base de test jetable pendant la refonte. **Elles n’ont été exécutées sur aucune base de développement ni de production.**

## Retour arrière

### Revenir au code précédent sans toucher à la base (recommandé)

Les colonnes et tables ajoutées sont ignorées par l’ancien code : Prisma ne lit que les champs qu’il connaît. Il suffit donc de redéployer le commit précédent. Points d’attention :

- les modifications d’images en attente (`pendingImages`, lignes `isLive = false`) ne sont pas connues de l’ancien code, qui afficherait **toutes** les lignes d’images, y compris les copies préparées et non publiées. Avant un retour arrière, publiez ou abandonnez les modifications en attente, ou supprimez les lignes cachées :
  ```sql
  DELETE FROM "ProjectImage" WHERE "isLive" = false;
  ```
- les révocations de session postérieures au déploiement redeviennent fondées sur l’horodatage (comportement d’origine).

### Supprimer aussi le schéma ajouté

À faire seulement après le retour au code précédent, sauvegarde faite, dans cet ordre :

```sql
-- 20261211105430_apparence_evenements
DROP TABLE IF EXISTS "AppearanceEvent";
DROP TABLE IF EXISTS "AppearanceSettings";

-- 20261211104049_executions_ia
DROP TABLE IF EXISTS "AiRun";

-- 20261211102612_fiabilite_lot1
DELETE FROM "ProjectImage" WHERE "isLive" = false;
DROP TABLE IF EXISTS "RateLimitBucket";
DROP INDEX IF EXISTS "ContactMessage_fingerprint_createdAt_idx";
ALTER TABLE "ContactMessage" DROP COLUMN IF EXISTS "fingerprint";
ALTER TABLE "WebhookDelivery" DROP COLUMN IF EXISTS "leaseUntil", DROP COLUMN IF EXISTS "attempts";
ALTER TABLE "GitHubSyncState" DROP COLUMN IF EXISTS "lockGeneration";
ALTER TABLE "SyncRun" DROP COLUMN IF EXISTS "cancelRequestedAt";
ALTER TABLE "Project" DROP COLUMN IF EXISTS "pendingImages";
ALTER TABLE "ProjectImage" DROP COLUMN IF EXISTS "isLive";
ALTER TABLE "User" DROP COLUMN IF EXISTS "sessionVersion";

-- Historique Prisma
DELETE FROM "_prisma_migrations"
WHERE migration_name IN ('20261211105430_apparence_evenements', '20261211104049_executions_ia', '20261211102612_fiabilite_lot1');
```

## Stockage distant

Le serveur de stockage doit être déployé **avant** l’application : la refonte vérifie `GET /health` et attend `capabilities.privateUploads = true` (voir [STOCKAGE.md](STOCKAGE.md)). Un ancien serveur de stockage n’annonce pas cette capacité : l’envoi de fichiers privés est alors refusé avec un message explicite, au lieu de publier le fichier par erreur.
