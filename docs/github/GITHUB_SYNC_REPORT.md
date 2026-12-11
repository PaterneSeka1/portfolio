# Rapport — Synchronisation GitHub et gestion des réalisations

Branche `feature/github-project-sync` (worktree `../portfolio-github-sync`), partie de `main` local `afb1628`.
Non fusionnée, non poussée, non déployée.

## 1. Audit initial (résumé)

| Sujet | Constat | Suite donnée |
|---|---|---|
| Git | `main` local : +2/−1 par rapport à `origin/main` (`d777e8b` : storage-server écoute sur 127.0.0.1) ; branche animations active dans `../portfolio-showcase-v2` | Worktree isolé ; aucun push, merge ni rebase |
| Conflits potentiels | La branche animations modifie `app/[locale]/page.jsx`, `work/page.jsx`, `HeroShowcase.jsx`, `ProjectCards.jsx`, dictionnaires | Ces fichiers ne sont **pas** modifiés ici |
| Données | `Project` = contenu publié directement ; aucune révision ; pages publiques recevant l'objet Prisma complet | Révision en attente + projection publique explicite |
| Hero | `HERO_SHOWCASE` codé en dur | `Project.heroRank`, backfill identique |
| Médias | Fichiers publics dès l'envoi, type MIME déclaré par le navigateur, SVG servi sans CSP, suppression d'un fichier même s'il est réutilisé | Zone privée, vérification binaire, CSP sandbox, suppression sûre |
| Import JSON | Recréait les projets avec de nouveaux identifiants | Identifiants conservés, associations restaurées |
| PostgreSQL VPS | `sslmode=disable`, port ouvert | Documenté comme non acceptable, recommandations (non appliquées) |
| `.env.example` | Cité par le README mais absent (ignoré par `.env*`) | Créé, exception ajoutée |
| Cache | Pages publiques déjà `force-dynamic` + `revalidatePath` | Publication visible sans redéploiement, conservé |

## 2. Décisions techniques

1. **GitHub App (jeton utilisateur, OAuth + PKCE)** plutôt qu'OAuth App ou jetons d'installation :
   permissions fines en lecture, jetons expirants renouvelés, accès limité à ce que l'App peut voir.
   Les contributions à des dépôts tiers viennent de `contributionsCollection` (identité de
   l'utilisateur). **Jeton personnel fine-grained** accepté en alternative. Pas de clé privée d'App.
2. **Pas de nouvelle infrastructure** : ni Redis, ni file de tâches. Synchronisation par tranches
   reprenables (curseur persistant en base), verrou en base, cron Vercel quotidien ou cron VPS.
3. **Modèle proportionné** : 8 tables pour 10 responsabilités. `ProjectDiscovery` porte candidats,
   exclusions (état `ignored`) et changements à examiner ; `ProjectDraft`/`ProjectPublication` sont
   des colonnes JSON (`pendingRevision`, `previousRevision`) sur `Project`.
4. **Statuts** : `ProjectStatus` garde ses trois valeurs ; nouveau, à compléter, prêt, modifications
   à valider sont **calculés** (`features/projects/domain/editorial.js`).
5. **Catégorie technique ≠ contexte ≠ participation** : `contexts[]` (personnel, professionnel,
   scout…), `participation` (seul, équipe, contribution), indépendants de `category`.
6. **Confidentialité** : visibilité du dépôt (GitHub), confidentialité du projet (`visibility`),
   publication (`status`) et affichage (lien GitHub, organisation, captures) sont distincts. Confirmation
   explicite obligatoire pour publier un projet privé, professionnel ou d'organisation ; jamais de lien
   vers un dépôt privé.
7. **Pas d'IA** : préremplissage déterministe (description, README nettoyé, manifestes). Aucun contenu
   envoyé à un service externe. La traduction automatique existante (`AutoTranslate`) reste manuelle.
8. **Captures** : servies par `/api/media/project/<id>/<accès>` (publiques seulement si le projet est
   publié) plutôt que déplacées à la publication : pas d'opération de fichiers dans la transaction de
   publication, dépublication effective immédiatement.

## 3. Fonctionnalités réalisées

| Domaine | Réalisé |
|---|---|
| Connexion | GitHub App (state signé lié à la session admin, PKCE S256, rafraîchissement, révocation), jeton personnel, plusieurs comptes, compte principal, organisations visibles, chiffrement AES-256-GCM avec rotation de clé |
| Découverte | Dépôts possédés/accessibles, contributions par année (commits, PR fusionnées/proposées, revues, issues), forks classés, dépôts renommés/transférés/supprimés, déduplication par id |
| Qualification | Explicable (« Pourquoi ? »), candidats à confirmer, déclaration manuelle distincte des preuves, suggestions d'exclusion |
| Synchronisation | Initiale, manuelle (toast de progression), quotidienne (cron), webhooks signés et dédupliqués, quotas, reprise, verrou, idempotence, aucune suppression sur échec partiel |
| Préparation | Titre, slug unique, résumé, solution, fonctionnalités, 2–4 points clés, stack principale, catégorie, contextes, participation, période, organisation, SEO, liens publics seulement si dépôt public, texte anglais conservé en version EN |
| Regroupement | Suggestions par nom de base, création d'une fiche à partir de plusieurs dépôts, rôles, dépôt principal, association/dissociation, ajout par URL |
| Rapprochement | Association automatique seulement si URL identique (actuelle ou ancien nom) ; suggestion à confirmer par slug/nom ; aucune fusion silencieuse |
| Changements GitHub | Description, démo, visibilité, archivage, topics, nom, propriétaire, stack ; « Appliquer », « Garder ma version », « Ne plus proposer » ; dépôt devenu privé → lien retiré + fiche signalée |
| Administration | Tableau de bord, centre de découverte, liste (couverture, techno, participation, état, filtres, tri, pagination, actions groupées sans publication), éditeur (participation, confidentialité, dépôts, révisions, autosave), hero |
| Captures | Envoi multiple, glisser-déposer, collage, progression par fichier, réorganisation (glisser ou boutons), couverture, remplacement, légende, appareil, médiathèque, WebP quasi sans perte, EXIF retiré, type réel vérifié, privées avant publication |
| Publication | Brouillon indépendant d'une fiche publiée, aperçu (composants publics réutilisés), publication atomique, abandon, restauration de la version précédente, dépublication, conditions de publication |
| Public | Hero administrable avec repli, participation/période/organisation sur l'étude de cas (FR/EN), aucune statistique GitHub affichée, aucun appel GitHub au rendu |
| Sauvegarde | Export format 2 (associations, exclusions, réglages ; jamais de jeton), import compatible avec les anciens exports |
| Compétences | Suggestions discrètes de technologies utilisées mais absentes, sans ajout automatique |

## 4. Fonctionnalités partielles ou non réalisées

| Élément | État | Raison / suite |
|---|---|---|
| Filtres publics `/work` (dont « Contributions ») | Non fait | `work/page.jsx` est modifié par la branche animations ; à intégrer après fusion (les données `contexts`/`participation` sont prêtes) |
| Libellés via dictionnaires i18n | Contourné | Dictionnaires modifiés par la branche animations : libellés FR/EN placés dans `features/projects/domain/presentation.js` (`participationFacts`) |
| Capture automatique de sites / images de README (P3) | Non fait | Fonction secondaire ; risques SSRF/confidentialité |
| Génération IA des descriptions (P3) | Non fait | Volontaire (pas d'API payante, pas d'envoi de contenus privés) |
| Nettoyage des fichiers orphelins | Fait | Médiathèque › « Fichiers inutilisés » : fichiers de plus de 24 h référencés nulle part (captures, médiathèque, profil, réglages, textes et révisions), suppression après confirmation et nouvelle vérification ; nécessite la route `/files` du storage-server mis à jour |
| Progression octet par octet des envois | Partiel | Progression par fichier (les Server Actions n'exposent pas la progression réseau) |
| Prévisualisation tablette/mobile dans l'admin | Partiel | L'aperçu ouvre la vraie page (`?preview=1`), à redimensionner dans le navigateur ; FR et EN via `/en/...?preview=1` |
| Aperçu du hero avant enregistrement | Partiel | Enregistrement immédiat + lien « Voir l'accueil » |
| Conflit entre onglets | Fait côté serveur | Détection par numéro de révision ; pas de fusion automatique, rechargement demandé |
| Image Open Graph par projet | Non fait | Le mécanisme OG existant est conservé |

## 5. Migrations

`prisma/migrations/20261127120000_github_sync` — additive uniquement (aucun `DROP`, aucune
modification de type). Backfill : hero identique, dates de publication. Appliquée sur la base de
développement dédiée (copie), **pas** sur la production. Voir GITHUB_SYNC_DEPLOYMENT.md.

## 6. Fichiers impactés

Nouveaux : `features/github/server/*` (12 modules), `features/projects/domain/editorial.js`, `features/projects/server/public.js`,
`features/media/server/access.js`, `features/github/server/db.js`, `features/github/actions.js`, `app/api/github/*` (4 routes),
`app/api/media/project/[id]/[access]/route.js`, `app/admin/_ui/GitHubSyncButton.jsx`,
`app/admin/(dashboard)/GitHubDashboardCard.jsx`, `parametres/GitHubIntegration.jsx`,
`projets/DiscoveryCenter.jsx`, `projets/HeroManager.jsx`, `projets/ProjectRepositories.jsx`,
`vercel.json`, `.env.example`, `docs/github/*`, tests.

Modifiés : `prisma/schema.prisma`, `features/media/server/storage.js`, `features/projects/domain/presentation.js`, `features/projects/server/db.js`,
`features/projects/actions/{projects,images}.js`, `features/{media,settings}/actions.js`, `storage-server/{server.js,docker-compose.yml}`,
`app/admin/_ui/primitives.jsx` (contrastes), pages admin (tableau de bord, paramètres, réalisations,
éditeur, captures), `app/[locale]/work/[slug]/page.jsx`, `tests/projects.test.mjs`, `README.md`,
`.gitignore`, `package.json` (script `test:integration`).

## 7. Tests réellement exécutés

Environnement : base PostgreSQL locale dédiée (copie de la base de dev), build de production,
`next start` local. **Aucun appel à l'API GitHub réelle.**

| Commande | Résultat |
|---|---|
| `npm test` (avant travaux) | 29/29 |
| `npm test` (après) | 79/79 (dont 33 GitHub, 13 règles éditoriales/projection/médias) |
| `npm run test:integration` (faux GitHub, base locale) | 7/7 : synchronisation initiale, idempotence + exclusions, dépôt devenu privé, quota et reprise, dépôt supprimé, verrou concurrent, webhooks |
| `npm run test:e2e` (Playwright desktop + mobile) | 113 réussis, 15 ignorés (10 parcours admin limités au desktop + 5 préexistants), 0 échec |
| `npm run lint`, `npm run typecheck`, `npm run build` | OK |

Parcours E2E couverts : 1 (nouveau projet → captures privées → publication → sitemap → dépublication),
2 (contribution à un dépôt tiers : participation « contribution », rôle exigé avant publication,
présentation honnête sans statistiques), 3 (projet privé : publication bloquée sans confirmation,
organisation masquée), 4 (frontend + backend regroupés en une seule fiche, rôles, technologies
consolidées), 5 (fiche publiée modifiée en brouillon sans impact public, puis publiée),
6 (ignorer/restaurer), 7 (hero et repli), 8 partiel (routes FR/EN ; conservation des traductions
à la synchronisation couverte par conception : la synchronisation n'écrit jamais dans `Project.en`),
sauvegarde JSON aller-retour, nettoyage des fichiers inutilisés, captures privées dans la médiathèque,
axe WCAG A/AA sur quatre pages admin.

## 8. Captures de l'administration

`docs/github/captures/` : tableau de bord (desktop, mobile), centre de découverte (desktop, mobile),
réalisations, hero, intégration GitHub (données de démonstration temporaires).

## 9. Limites et risques

- **Non vérifié avec un vrai compte GitHub** : OAuth, rafraîchissement des jetons, permissions
  réelles, webhooks réels et quotas réels n'ont été testés qu'avec des simulations. **La fonctionnalité
  n'est pas déclarée prête pour la production** tant que la recette GitHub réelle n'est pas faite.
- Limites GitHub (commits non attribués, contributions privées sans détail, restrictions
  d'organisation) : voir GITHUB_SYNC.md.
- PostgreSQL VPS non chiffré : à corriger avant de stocker des jetons en production.
- Serveur de stockage à redéployer pour bénéficier de la zone privée (sinon dégradé signalé).
- Retour arrière du code après ajout de captures privées : celles-ci ne s'afficheraient plus avec
  l'ancien code (voir procédure).

## 10. Actions à effectuer par vous

1. Créer la GitHub App et renseigner les variables (GITHUB_SETUP.md).
2. Sauvegarder la production, appliquer la migration, redéployer le serveur de stockage
   (GITHUB_SYNC_DEPLOYMENT.md) — uniquement après votre décision.
3. Corriger la connexion PostgreSQL (TLS, réseau).
4. Recette réelle : connexion, synchronisation, revue des candidats, publication d'un projet.
5. Intégration avec la branche animations (ci-dessous).

## 11. Procédure de recette

Voir GITHUB_SETUP.md § 6 et la checklist de GITHUB_SYNC_DEPLOYMENT.md § 7, puis : un projet
collaboratif (PR fusionnée sur un dépôt tiers), un projet à plusieurs dépôts (regroupement),
un projet professionnel privé (confirmation, organisation masquée, captures masquables), un projet
ignoré qui ne revient pas après synchronisation, une traduction EN conservée après synchronisation.

## 12. Intégration avec la branche des animations

1. Fusionner d'abord `origin/main` (`d777e8b`) dans `main`, puis la branche animations retenue.
2. Rebaser ou fusionner `feature/github-project-sync` sur ce `main` : conflits attendus faibles —
   aucun fichier de la branche animations n'a été modifié ici. Points d'attention :
   - `features/projects/domain/presentation.js` : `HERO_SHOWCASE` supprimé ; si la branche animations l'importe, utiliser
     `pickShowcaseProjects` (même signature) ;
   - `app/[locale]/work/[slug]/page.jsx` : ajout de `participationFacts` dans le résumé latéral ;
   - `storage-server/docker-compose.yml` : volume ajouté, sans toucher la ligne `ports` de `d777e8b`.
3. Les cartes, galeries et le hero reçoivent les mêmes données qu'avant (URL d'image éventuellement
   `/api/media/...`, compatibles `next/image` sans configuration).
4. Relancer `npm test`, `npm run test:integration`, `npm run build`, `npm run test:e2e`.
