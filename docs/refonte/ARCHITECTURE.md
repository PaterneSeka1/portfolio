# Architecture après la refonte

Le dépôt reste un **monolithe modulaire Next.js + Prisma** : pas de backend supplémentaire, pas de Redis. La logique métier nouvelle ou extraite vit dans `features/`, organisée par domaine et par couche.

```
features/<domaine>/
  domain/      fonctions pures, sans I/O, testées par node --test
  server/      services serveur (Prisma, fournisseurs) appelés par les actions et les pages
  components/  composants React du domaine
```

| Domaine | Rôle |
|---|---|
| `projects` | Formulaire (`project-form`), révisions et captures (`revision-images`), écritures atomiques (`project-writes` : brouillon, sauvegarde, publication, abandon, restauration), contrôleur de sauvegarde côté client (`useProjectSave`). |
| `ai` | Propositions champ par champ (`domain/proposals`), exécutions persistées (`server/project-ai`), traduction bornée (`server/translation`), panneau de revue (`components/AiProposalsPanel`). |
| `appearance` | Calendrier, Pâques, fuseaux, résolveur, registre des thèmes (`domain/`), configuration, cache et validation (`server/`), calque public et décors (`components/`). |
| `media` | Inventaire des références de fichiers et suppression conditionnelle (`server/references`). |
| `settings` | Plan d’import vérifié avant application (`domain/import-plan`). |

Les **actions serveur** restent dans `lib/actions/` (`"use server"`), comme adaptateurs fins : authentification (`requireAdmin`), validation, appel du service, revalidation, messages en français. Les pages de `app/` ne contiennent pas de règles métier.

## Invariants principaux

- **Révisions atomiques** : toute écriture d’une réalisation passe par `updateAtRevision` (compare-and-set sur `revision`) ; un conflit est signalé, jamais écrasé.
- **Version publique protégée** : sur une fiche publiée, texte et captures modifiés vont dans `pendingRevision` et `pendingImages` ; les lignes `ProjectImage` préparées ont `isLive = false` et ne sont jamais servies publiquement. La publication applique l’ensemble dans une transaction.
- **Confidentialité** : un lien vers un dépôt devenu privé est retiré à la restauration ; les traductions ne peuvent écraser que des champs autorisés ; le JSON-LD est échappé ; le fetch externe refuse toute adresse non publique.
- **Sessions** : chaque révocation incrémente `User.sessionVersion` ; un jeton doit porter la version courante.
- **Limitation de débit partagée** en base (`RateLimitBucket`, upsert atomique), valable entre instances serverless.
- **Apparence** : décision calculée côté serveur, appliquée avant le premier rendu ; l’admin ne manipule que des données du registre.

## Frontière client / serveur

- Un module marqué `"use client"` ne doit exporter que des composants ou des hooks : une fonction ordinaire exportée d’un tel module ne peut pas être appelée par un composant serveur. Les fonctions partagées vivent dans des modules neutres (par exemple `features/appearance/domain/boot.js`, `features/media/domain/media-url.js`). Un test vérifie que la mise en page publique n’appelle aucune fonction exportée par un module client.
- Les modules `domain/` n’importent ni Prisma ni `next/*`, ce qui permet de les tester avec `node --test` (imports avec extension `.js`).

## Ce qui n’a pas été migré

La migration progressive vers TypeScript strict des contrats critiques, demandée par le cahier des charges, **n’est pas faite** : les nouveaux modules sont en JavaScript documenté par JSDoc et vérifié par `tsc` (`checkJs` n’est pas activé globalement). De même, `lib/` contient encore des services historiques (synchronisation GitHub, authentification, stockage) qui n’ont pas été déplacés dans `features/`.
