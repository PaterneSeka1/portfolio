# Architecture après la refonte

Le dépôt reste un **monolithe modulaire Next.js + Prisma** : pas de backend supplémentaire, pas de Redis. Le dossier `lib/` a disparu ; chaque module appartient à l’une des quatre zones suivantes.

| Zone | Contenu | Peut importer |
|---|---|---|
| `app/` | Routage Next.js : pages, layouts, routes API, composants propres à une page ou au site public (`app/_components`), interface d’administration (`app/admin`). | tout |
| `features/<domaine>/` | Une fonctionnalité : règles, accès aux données, actions, composants. | `shared/`, `server/`, `domain/` et `server/` d’une autre fonctionnalité |
| `shared/` | Briques sans métier : Motion Kit (`motion/`), primitives d’interface et bento (`ui/`), i18n, SEO et JSON-LD, formats de date, champs de formulaire, configuration PWA, suivi analytique, types. | `shared/` |
| `server/` | Socle serveur : Prisma et client généré (`db/`), authentification et sessions (`auth/`), limitation de débit et chiffrement (`security/`), fetch sortant protégé et adresse cliente (`http/`). | `server/`, `shared/` |

Une fonctionnalité suit toujours le même découpage, sans dossier vide :

```
features/<domaine>/
  domain/      règles pures, sans I/O ni React/Next/Prisma ; testées par node --test
  server/      services serveur : Prisma, fournisseurs externes, stockage
  actions.js   Server Actions ("use server") ; actions/ quand il y en a plusieurs
  components/  composants React propres au domaine
  client/      utilitaires navigateur (par exemple préparation des photos)
  data/        contenu de départ utilisé par le seed
```

| Domaine | Rôle |
|---|---|
| `projects` | Présentation et règles éditoriales, validation, formulaire, révisions et captures (`domain/`) ; écritures atomiques, lecture publique, requêtes (`server/`) ; actions fiche et captures (`actions/`) ; contrôleur de sauvegarde (`components/useProjectSave`). |
| `github` | Normalisation, qualification, README, détection de pile, préremplissage (`domain/`) ; client API, OAuth, comptes, découverte, synchronisation, webhooks, requêtes (`server/`) ; actions d’administration. |
| `ai` | Propositions champ par champ (`domain/proposals`) ; brouillon de fiche depuis un dépôt (`server/project-draft`), fournisseur Groq, exécutions persistées (`server/project-ai`), traduction bornée ; actions d’exécution et de traduction ; panneau de revue. |
| `media` | URL publiques sûres côté client (`domain/media-url`) ; jetons d’aperçu, stockage, requêtes, inventaire des références (`server/`) ; préparation des photos (`client/`). |
| `appearance` | Calendrier, Pâques, fuseaux, résolveur, registre des thèmes, script de démarrage (`domain/`) ; configuration et vue d’administration (`server/`) ; calque public, décors et styles (`components/`, `appearance.css`). |
| `notifications` | Validation des abonnements, textes génériques, compteur de badge (`domain/`) ; envoi Web Push, compteurs d’attention, évènements GitHub, appareils (`server/`). |
| `profile`, `content` | Profil d’une part ; expériences, expertises et compétences d’autre part : validation, requêtes, actions, contenu de départ. |
| `messages` | Validation du formulaire de contact, enregistrement et lecture des messages. |
| `settings` | Plan d’import vérifié avant application, réglages, export et import. |
| `dashboard` | Agrégats du tableau de bord d’administration. |

Les **actions serveur** sont des adaptateurs fins : authentification (`requireAdmin`), validation, appel du service, revalidation, messages en français. Les pages de `app/` ne contiennent pas de règles métier.

### Imports

- Entre zones ou entre fonctionnalités : alias `@/` (par exemple `@/server/db/prisma.js`). À l’intérieur d’une même fonctionnalité ou d’un même dossier de `shared/` ou `server/` : chemins relatifs.
- `node --test` résout l’alias grâce à `tests/support/register-alias.mjs` (chargé par `npm test`) ; tsx, Next et Playwright lisent les `paths` de `tsconfig.json`. Les scripts lancés directement par `node` (`scripts/`) gardent des chemins relatifs.
- Les modules importés par les tests unitaires gardent l’extension explicite (`.js`, `.ts`), exigée par Node.

### Garde-fous automatiques

`tests/architecture.test.mjs` échoue si :

- un module `"use client"` atteint, même indirectement, `server/`, un dossier `features/*/server/`, Prisma ou un module Node (une Server Action importée par un client n’est pas suivie : elle devient une référence) ;
- un module `domain/` importe React, Next, Prisma, un module Node, un service serveur ou un composant ;
- une fonctionnalité importe les `components/` ou `client/` d’une autre ;
- `shared/` ou `server/` importent `features/` ou `app/` ;
- le dossier `lib/` réapparaît.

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

La migration progressive vers TypeScript strict des contrats critiques, demandée par le cahier des charges, **n’est pas faite** : les nouveaux modules sont en JavaScript documenté par JSDoc et vérifié par `tsc` (`checkJs` n’est pas activé globalement). Les composants des pages publiques (`app/_components`) et de l’administration (`app/admin`) restent dans `app/` : ils ne servent qu’à une route et les déplacer n’apporterait rien d’autre qu’un changement de chemin.
