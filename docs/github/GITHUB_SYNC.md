# Synchronisation GitHub — architecture et fonctionnement

GitHub sert de **source de découverte** des réalisations. Il n'est jamais une source de
publication : aucune fiche n'est publiée sans validation dans l'administration, et le
portfolio ne fait **que lire** GitHub (aucune écriture, aucune exécution de code distant).

## Vue d'ensemble

```text
GitHub (REST + GraphQL, lecture seule)
   │  OAuth GitHub App (PKCE) ou jeton personnel   ──► GitHubAccount (jetons chiffrés AES-256-GCM)
   │  cron quotidien / bouton / webhooks
   ▼
features/github/sync.js (tranches reprenables, verrou, checkpoints) ──► SyncRun
   ├─ dépôts accessibles (/user/repos)            ──► GitHubRepository (id GitHub stable)
   ├─ contributions année par année (GraphQL)     ──► GitHubContribution (fenêtres par année)
   ├─ analyse : README, manifestes autorisés      ──► stack détectée, extrait, fonctionnalités
   └─ rapprochement + qualification               ──► ProjectDiscovery (candidats, exclusions)
                                                      ProjectRepository (dépôts ↔ fiche)
Administration : centre de découverte ─► « Créer la fiche » ─► Project (brouillon, origin=github)
Publication explicite ─► pages publiques (données en base uniquement, jamais d'appel GitHub)
```

Séparation stricte des données :

| Données | Où | Qui écrit |
|---|---|---|
| Métadonnées synchronisées | `GitHubRepository`, `GitHubContribution` | la synchronisation |
| Candidats, exclusions, changements à examiner | `ProjectDiscovery` | synchronisation + admin |
| Contenu éditorial | `Project` (colonnes) | l'admin uniquement |
| Modifications non publiées d'une fiche en ligne | `Project.pendingRevision` | l'admin (enregistrement, autosave) |
| Version précédente publiée | `Project.previousRevision` | publication |

La synchronisation ne modifie **jamais** le contenu d'une fiche, à une exception protectrice :
si un dépôt lié devient privé, le lien `githubUrl` qui pointe vers lui est retiré et la fiche
est signalée (`reviewReason`).

## Fichiers

| Fichier | Rôle |
|---|---|
| `features/github/client.js` | Client HTTP : retries + backoff, quotas primaires/secondaires, ETag, pagination, garde anti-SSRF |
| `server/security/crypto.js` | Chiffrement des jetons (trousseau rotatif), PKCE, HMAC webhook, URL signées |
| `features/github/oauth.js`, `oauth-state.js` | Flux GitHub App (state signé lié à la session admin + PKCE S256), rafraîchissement, révocation |
| `features/github/accounts.js` | Stockage chiffré, renouvellement automatique, révocation, rechiffrement |
| `features/github/discovery.js` | Appels GitHub en lecture (identité, dépôts, contributions, détails) |
| `features/github/domain/normalize.js` | Normalisation REST/GraphQL, détection des changements utiles |
| `features/github/domain/readme.js` | README réduit à du texte (donnée non fiable, jamais interprétée) |
| `features/github/domain/stack.js` | Stack principale à partir d'une liste blanche de manifestes |
| `features/github/domain/qualify.js` | Qualification explicable, classement des forks |
| `features/github/domain/prefill.js` | Préremplissage sans invention, rapprochement, suggestions de regroupement |
| `features/github/sync.js` | Moteur de synchronisation |
| `features/github/webhooks.js` | Traitement des webhooks (déduplication) |
| `features/projects/domain/editorial.js` | Révisions, conditions de publication, états éditoriaux calculés |
| `features/projects/server/public.js`, `features/media/server/access.js` | Projection publique, URL des captures privées |
| `app/api/github/*` | OAuth, cron, webhook |
| `app/api/media/project/[id]/[access]` | Lecture contrôlée des captures privées |

## Découverte

1. **Identité** : `viewer` GraphQL (`databaseId` stable, login, organisations visibles, années de contribution).
2. **Dépôts accessibles** : `GET /user/repos?affiliation=owner,collaborator,organization_member`, page par page.
   Chaque dépôt reçoit une contribution `owner` (propriétaire) ou `access` (simple accès).
3. **Contributions historiques** : `contributionsCollection(from, to)` **pour chaque année** de
   `contributionYears` (l'API limite une requête à un an) :
   `commitContributionsByRepository`, `pullRequestContributionsByRepository` (fusionnée / ouverte / fermée),
   `pullRequestReviewContributionsByRepository`, `issueContributionsByRepository`.
   Les dépôts tiers auxquels vous avez contribué apparaissent ici, même sans accès en écriture.
4. **Analyse** (dépôts avec preuve d'abord, 150 par exécution) : README (requête conditionnelle ETag),
   liste des fichiers racine puis uniquement les manifestes autorisés, langages, nombre de contributeurs,
   avance d'un fork sur son dépôt d'origine.
5. **Rapprochement** : qualification, création des candidats, association certaine par URL,
   vérification par identifiant des dépôts absents d'une synchronisation **complète**.

Déduplication : tout repose sur l'identifiant numérique GitHub (`githubId`), qui survit aux
renommages et transferts (`previousNames` conserve les anciens noms). Un dépôt ne peut être
associé qu'à une seule fiche (`ProjectRepository.repositoryId` unique).

## Qualification

| Preuve | Qualification | État proposé |
|---|---|---|
| Propriétaire (hors fork) | Projet personnel potentiel | Nouveau |
| PR fusionnée | Contribution intégrée | Nouveau |
| Commits attribués | Contribution au code | Nouveau |
| PR ouverte ou fermée sans fusion | Contribution proposée | À confirmer |
| Revues de code | Participation collaborative | À confirmer |
| Issues uniquement | Participation limitée | À confirmer |
| Accès (organisation, invitation) | Participation non démontrée | À confirmer (vue « Accès sans contribution ») |

Chaque candidat conserve ses **raisons** (« Pourquoi ce dépôt apparaît-il ? »). Un nom d'exercice
(`tp3`, `tutorial`, `hello-world`…) abaisse le score et suggère l'exclusion. La confirmation manuelle
d'une participation est enregistrée comme **déclaration** (`confirmedAt`), distincte des preuves.

Forks : `fork_only` (simple fork, non proposé sauf réglage), `fork_contribution` (fork servant à une PR :
le dépôt d'origine est proposé à la place), `fork_modified` (commits personnels, à confirmer),
`fork_independent` (≥ 20 commits d'avance : traité comme projet propre).

Regroupement : des dépôts du même propriétaire partageant un nom de base (`app-frontend`,
`app-backend`, `app-api`…) sont **suggérés** ; rien n'est fusionné automatiquement.

## Synchronisation

- **Tranches** : `runSyncSlice` travaille dans un budget de temps puis enregistre son curseur
  (`SyncRun.cursor`). Le bouton enchaîne des tranches de 8 s ; le cron travaille 50 s par appel.
  Une exécution interrompue (timeout, déploiement) reprend exactement où elle s'est arrêtée.
- **Verrou** : `GitHubSyncState.lockedUntil` est pris *avant* de chercher ou créer une exécution :
  deux tranches simultanées ne peuvent pas travailler en même temps.
- **Quotas** : une attente courte (≤ 20 s) est respectée ; au-delà, l'exécution s'arrête avec
  `retryAt` et reprend au prochain appel après cette heure.
- **Idempotence** : chaque contribution garde une fenêtre par année (`evidence.years`) ; rejouer
  une année remplace sa fenêtre au lieu de l'additionner.
- **Jamais de suppression** : un dépôt absent n'est marqué « perdu » qu'après une synchronisation
  complète et une vérification par identifiant (404 avec toutes les connexions).
- **Changements utiles uniquement** : description, lien de démonstration, visibilité, archivage,
  topics, nom, propriétaire, stack détectée. Un push ne crée aucune action éditoriale (il demande
  seulement une nouvelle analyse).

## Webhooks

Événements traités : `repository` (renommage, transfert, archivage, passage public/privé,
suppression), `push` (branche par défaut → nouvelle analyse), `installation(_repositories)`,
`github_app_authorization` (révocation). Signature `X-Hub-Signature-256` vérifiée sur le corps brut
en temps constant ; chaque `X-GitHub-Delivery` n'est traité qu'une fois (un échec peut être rejoué
avec « Redeliver »). Les webhooks ne couvrent que les dépôts où la GitHub App est installée : la
synchronisation périodique reste la référence.

## Limites réelles (à connaître)

- **Commits non attribués** : GitHub attribue un commit par l'adresse e-mail Git. Un commit fait
  avec une adresse non vérifiée sur le compte n'est pas compté.
- **Branche par défaut** : les commits comptés sont ceux de la branche par défaut (ou de
  `gh-pages`) ; les branches non fusionnées n'apparaissent pas.
- **Contributions privées** : sans accès au dépôt, GitHub ne donne qu'un total
  (`restrictedContributionsCount`, affiché dans Paramètres) sans le dépôt concerné.
- **GitHub App** : le jeton utilisateur ne voit que les dépôts accessibles **à la fois** par vous
  et par l'App installée. Elle ne permet pas de lire tous les dépôts privés auxquels vous avez
  contribué par le passé.
- **Restrictions d'organisation** : une organisation peut bloquer les applications tierces ; ses
  dépôts privés restent alors invisibles.
- **Dépôts supprimés** : leurs contributions disparaissent de GitHub ; les données déjà
  synchronisées sont conservées ici.
- **Volumes** : 100 dépôts par type de contribution et par année, 100 jours de contribution par
  dépôt et par année pour les dates (au-delà, les dates sont approximatives et signalées).
- L'historique n'est donc **jamais présenté comme exhaustif**.

## Sécurité

- Jetons chiffrés en base (AES-256-GCM, clé hors base), utilisés côté serveur uniquement, jamais
  envoyés au navigateur, journalisés, exportés ni présents dans une variable `NEXT_PUBLIC_*`.
- OAuth : `state` aléatoire scellé dans un cookie httpOnly signé, lié à la session admin, valable
  10 min ; PKCE S256 ; URL de rappel fixe.
- Permissions minimales en lecture (Metadata, Contents, Pull requests en lecture ; aucune écriture).
- Cron : `Authorization: Bearer CRON_SECRET` comparé en temps constant.
- Contenus distants (README, manifestes) traités comme des données non fiables : texte brut,
  liste blanche de fichiers (jamais `.env`, clés, credentials), aucune exécution, aucune instruction suivie.
- Pages publiques : projection explicite (`PUBLIC_SELECT`), aucune donnée GitHub ni brouillon.
- Captures : stockées en zone privée jusqu'à la publication (voir GITHUB_SYNC_DEPLOYMENT.md).
