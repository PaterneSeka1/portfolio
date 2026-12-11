# Audit du portfolio de Paterne SEKA

**Date : 11 décembre 2026 — dépôt `PaterneSeka1/portfolio` — site : https://paterne.vercel.app/**

Référence examinée : branche `main`, commit [`4ff72eef0f39a29a42a5aed754672bf731d7f859`](https://github.com/PaterneSeka1/portfolio/tree/4ff72eef0f39a29a42a5aed754672bf731d7f859), daté du 10 décembre 2026 à 23:20:37 UTC. La référence visuelle complémentaire demandée est https://www.slase.dev/fr.

## 1. Diagnostic et décision recommandée

Le dépôt possède déjà une base ambitieuse : portfolio bilingue, administration, workflow de brouillon et publication, synchronisation GitHub, préparation de fiches par IA, gestion de médias, PWA et système d’animations avancé. La prochaine évolution doit consolider ces éléments, rendre l’administration plus simple à utiliser et mieux orchestrer les effets visuels.

**La priorité est la fiabilité du contenu.** Plusieurs chemins d’écriture ne respectent pas la même règle : le texte passe par une révision, les captures peuvent modifier directement une fiche publiée ; l’IA vérifie le statut au début, mais écrit après une attente réseau sans vérifier atomiquement la version ; une sauvegarde peut afficher « enregistré » alors qu’une saisie plus récente ne l’est pas. Une refonte visuelle seule laisserait ces défauts en place.

**Le parcours produit à mettre au centre est : synchroniser GitHub, sélectionner les dépôts, créer un brouillon, compléter avec l’IA, relire, prévisualiser, publier.** C’est l’évolution que tu souhaites valoriser. L’IA doit conserver les faits vérifiés, expliquer ses propositions et protéger les saisies humaines.

**Pour les animations, l’enjeu est la continuité et la robustesse.** Le Motion Kit, GSAP, Lenis, les profils de qualité, les scènes scroll et les adaptations au mouvement réduit existent. Il faut corriger les replis, améliorer le parcours mobile et construire des transitions cohérentes entre les scènes.

**Pour la structure, garder Next.js et Prisma est adapté.** Une organisation par fonctionnalités, avec des routes minces et des services métier communs, répond aux problèmes observés. Le système de thèmes saisonniers demandé doit devenir une fonctionnalité identifiée, administrable et testable.

Ce document distingue défauts établis dans le code, risques conditionnels et propositions. Il ne conclut pas à un incident de sécurité en production et ne donne pas de note artificielle sur 100.

## 2. Périmètre et méthode

### Référentiel

Le dépôt a été cloné en lecture seule et son historique récupéré. La liste des branches actives contient `main` ; le tag `archive/second` est historique. Les deux commits depuis la référence précédente de novembre portent principalement sur l’organisation des documents et les dépendances de développement ; l’audit a été effectué sur le nouveau HEAD, pas sur cette ancienne référence.

| Élément | Inventaire observé |
|---|---:|
| Fichiers suivis par Git | 523 |
| Fichiers sous `app/` | 186 |
| Fichiers sous `lib/` | 86 |
| Fichiers sous `docs/`, médias inclus | 161 |
| Fichiers sous `tests/` | 24 |
| Sources JS/JSX dans `app` et `lib`, hors généré | 196 |
| Sources TS/TSX dans `app` et `lib`, hors généré | 59 |
| Imports relatifs remontant au moins quatre niveaux | 107 |

L’inventaire est complet ; la lecture approfondie porte sur les domaines et chemins critiques. Chaque image, police, ligne de démo et fichier historique n’a pas été examiné individuellement. Les annexes précisent les fichiers et scénarios examinés.

Domaines couverts : architecture, configuration et dépendances ; règles éditoriales et formulaires ; dashboard et autres écrans admin ; GitHub/OAuth/webhooks/synchronisation ; sources, génération et fusion IA ; authentification ; routes publiques ; médias et stockage ; internationalisation et SEO ; animations et accessibilité ; PWA ; tests, documentation et scripts de déploiement.

### Vérifications effectivement exécutées

Environnement : Node 24.24.0, npm 11.21.3. Installation via `npm ci --ignore-scripts --no-audit --no-fund`, puis génération Prisma exécutée explicitement après lecture du script.

| Vérification | Résultat | Portée réelle |
|---|---|---|
| `prisma generate` | Réussi, Prisma 7.8.0 | Génération du client, sans migration ni accès à une base réelle |
| `npm test` | **132 réussites, 0 échec, 0 ignoré** | Fonctions et contrats couverts par la suite unitaire existante |
| `npm run lint` | Réussi | Règles ESLint configurées |
| `npm run typecheck` | Réussi | Contrôle TypeScript ; le JS n’est pas vérifié avec `checkJs` |
| `npm run build` | Réussi | Build Next 16.0.7 avec variables factices et URL de base locale inaccessible |
| Audit npm, dépendances production selon le lock principal | 18 entrées affectées | 2 critiques, 12 élevées, 4 modérées |
| Audit npm, lock `storage-server` | 3 entrées affectées | 1 critique, 1 élevée, 1 modérée |
| Liens locaux Markdown examinés | 47 fichiers, aucun chemin relatif manquant trouvé | Ne valide ni les ancres, ni l’actualité des textes, ni tous les liens externes |
| Vérifications pures ciblées | Défauts reproduits sur fixtures | Projection EN, garde d’URL, JSON-LD, révocation à la seconde, capacités WebGL, client HTTP simulé |

Les audits npm utilisent `npm audit --omit=dev --package-lock-only --json`. Les nombres sont des **entrées de dépendances signalées par npm**, pas un nombre de vulnérabilités distinctes ni une preuve d’exploitabilité de l’hébergement réel. Les dépendances transitives et conditions de chaque avis doivent être examinées avant mise à niveau.

### Limites explicites

Les tests d’intégration et Playwright nécessitant une base PostgreSQL de test n’ont pas été exécutés : aucune base isolée disponible n’a été identifiée. Le build n’atteste donc pas que les parcours DB/admin fonctionnent de bout en bout. Aucune connexion à l’administration, aucun appel IA réel, aucune mutation de production, aucun envoi de mail ou push, aucune migration et aucun déploiement n’ont été effectués.

L’infrastructure Vercel/stockage réelle, les protections edge, les secrets, le pare-feu, les sauvegardes de fichiers et les versions effectivement déployées ne sont pas attestés par le code du dépôt. Aucun score Lighthouse, gain de performance ou résultat de lecteur d’écran n’est inventé. Les rapports historiques du dépôt gardent leur valeur dans leur environnement d’origine ; ils ne constituent pas une mesure actuelle de production.

## 3. Acquis à conserver

- **Protection de l’administration :** les mutations inspectées appellent `requireAdmin` ou délèguent à une action protégée ; cookies de session protégés, algorithme JWT fixé, relecture de l’utilisateur et mécanisme de révocation.
- **Intégration GitHub structurée :** OAuth avec PKCE, état lié à l’admin, jetons chiffrés, HMAC webhook, secret cron, qualification des découvertes et distinction entre accès et contribution.
- **Modèle éditorial existant :** brouillon, publication volontaire, révision en attente, prévisualisation privée et version précédente. Les corrections doivent rendre ces règles uniformes.
- **Fonctions admin réelles :** dashboard et liste « À traiter », médias, confirmations, formulaires FR/EN, navigation mobile et PWA. Il n’est pas nécessaire d’inventer un dashboard de démonstration.
- **Projection publique et stockage privé :** sélection explicite de données publiques, fichiers privés séparés, validation des fichiers et préparation des captures. Les défauts concernent surtout leur composition avec d’autres chemins.
- **Animations présentes dans les pages publiques du code audité :** hero à étapes, shaders, cartes empilées, galerie horizontale, bandeaux, profils graphiques, adaptateurs et laboratoire. Une nouvelle bibliothèque n’est pas un préalable. La présence de chaque effet sur le déploiement actuel doit être vérifiée avant toute comparaison visuelle.
- **Fondations de validation :** 132 tests existants et outils de lint/typecheck/build opérationnels, à compléter là où les défauts réels le justifient.

## 4. Priorités de correction

P1 signifie « à traiter avant de livrer l’extension du périmètre concerné ». P2 signifie « correction ou amélioration structurante à planifier ». P3 concerne l’entretien. Ces priorités ne sont pas des scores CVSS.

| Priorité | Constat | Effet concret | Référence détaillée |
|---|---|---|---|
| P1 | Versions de dépendances affectées par des avis connus | Le lock reste sur Next 16.0.7 et d’autres dépendances signalées ; mise à niveau vérifiée nécessaire | DEP-01, section 5 |
| P1 | Désactiver les captures persiste `true` | Le choix de masquer des captures n’est pas enregistré correctement | ADM-01 |
| P1 | Images hors des révisions | Une capture change sur le public sans nouvelle publication | S01 |
| P1 | Intention de stockage privé pouvant devenir publique | Réponse d’un ancien serveur acceptée comme succès dégradé | S02 |
| P1 | Écritures concurrentes non atomiques | Deux onglets, autosave ou IA peuvent perdre des modifications | S08, ADM-03 |
| P1 | Faux acquittement d’autosave | Une frappe pendant la requête peut être annoncée comme enregistrée | ADM-04 |
| P1 | Traduction externe automatique | Des textes sont envoyés à Google/MyMemory au montage ou au blur | ADM-02 |
| P1 | JSON-LD sans échappement du contexte HTML | Une chaîne importée ou générée peut sortir de la balise script | S05 |
| P1/P2 | Projection publique avant fusion libre de traduction | Des clés EN importées peuvent réintroduire des champs masqués | S04 |
| P1/P2 | Images privées et cache d’optimisation partagé | Risque de dérivé encore servi après expiration ; repro HTTP restante | S03 |
| P1/P2 | Restauration/import hors validation courante | Ancienne donnée ou snapshot peut contourner les contraintes de publication | S09, S10 |
| P1/P2 | Collecte externe insuffisamment bornée | Filtre DNS incomplet et corps chargé avant limitation | S06 |
| P1 avant enrichissement motion | Menu mobile, mouvement réduit et panne GSAP | Verrouillage, mouvement persistant ou projets inaccessibles | M1–M3 |

Le détail complet comprend aussi la suppression de médias partagés, la reprise des webhooks, les limites de session, l’annulation de sync, le SEO généré perdu, la gestion multi-dépôts et les scénarios graphiques. Ces constats sont décrits dans les annexes, avec leurs conditions et tests.

## 5. Dépendances, architecture, typage et exploitation

### DEP-01 — Mise à niveau contrôlée des dépendances

Le `package-lock.json` installe Next **16.0.7**, React **19.2.0** et Prisma **7.8.0**. Les avis consultés confirment que 16.0.7 appartient à des plages affectées, notamment pour l’exposition de code de Server Functions. Un avis distinct concerne l’optimisation AVIF et dépend de conditions d’utilisation spécifiques. Cela ne prouve pas que ces chemins ont été exploités sur ton site.

L’action attendue est de choisir une version stable corrigée et supportée au moment de l’implémentation, aligner Next/React/eslint-config-next, inspecter les dépendances transitives, mettre à jour aussi le stockage, puis exécuter les validations. Une ancienne version « corrigée » pour un avis ne suffit pas à résoudre tous les avis plus récents. Ne pas appliquer aveuglément `npm audit fix --force`, ni passer Zod/Nodemailer à une version majeure sans adapter leur utilisation.

Sources primaires : [mise à jour de sécurité Next](https://nextjs.org/blog/security-update-2025-12-11), [avis publié par Next sur les Server Actions](https://github.com/vercel/next.js/security/advisories/GHSA-w37m-7fhw-fmv9), [avis Next concernant AVIF](https://github.com/vercel/next.js/security/advisories/GHSA-2xp9-vwfh-vxw4), [politique de support](https://nextjs.org/support-policy). Les rapports npm ont été produits sur les deux fichiers de verrouillage le jour de l’audit.

### ARC-01 — Le contrôle TypeScript vert ne couvre pas la majorité du code métier

`tsconfig.json` active `allowJs` et `strict`, mais pas `checkJs`. Sur les 255 sources inventoriées dans `app`/`lib` hors généré, 196 sont JS/JSX. Les formulaires et actions métier concernés par plusieurs défauts restent donc largement hors du contrôle de types. `lib/types.d.ts` décrit également une version plus simple des projets/images que le modèle actuel.

La migration doit commencer par les contrats de projet, les règles de publication, les services de sauvegarde, la fusion IA, les paramètres des actions et les résultats de mutation. Des schémas Zod stricts et des DTO explicites protègent les entrées/sorties. Ne pas renommer tous les fichiers en `.ts` en ajoutant `any` pour faire passer la compilation. Source : [fonctionnement officiel de checkJs](https://www.typescriptlang.org/tsconfig/checkJs.html).

### ARC-02 — Les responsabilités sont identifiables mais trop mêlées

`ProjectEditor.jsx` cumule formulaire, navigation, sauvegarde, gestion de statut, IA, erreurs et publication sur 777 lignes. `lib/actions/github.js` réunit comptes, synchronisation, découvertes, génération et associations ; `ai-draft.js` réunit collecte, prompts, appels et fusion. Les 107 imports relatifs profonds montrent aussi un coût de déplacement élevé malgré l’alias `@/` déjà disponible.

Une grande taille ne suffit pas à diagnostiquer un mauvais fichier : le registre motion, les données de seed et les démonstrations ont des raisons différentes d’être volumineux. Les extractions recommandées suivent les responsabilités et les invariants partagés.

### OPS-01 — Les vérifications ne sont pas imposées par une CI versionnée

Aucun workflow GitHub Actions ni autre pipeline versionné reconnu n’a été trouvé. Une CI simple doit vérifier installation reproductible, génération Prisma, lint, types, tests, build et scénarios critiques sur PostgreSQL jetable. L’audit des dépendances doit produire un résultat exploitable, avec traitement explicite des exceptions documentées.

### OPS-02 — Séparer strictement les données de test et d’exploitation

Le seed supprime/recrée des collections et réinitialise des éléments d’administration. Il est documenté comme destructif, mais ne constitue pas un bootstrap de production sûr. Certains tests d’intégration se contentent d’un contrôle de présence d’URL ou du mot « prod » ; cela ne garantit pas une base jetable.

Prévoir un `TEST_DATABASE_URL` distinct, un garde explicite sur l’identité de la base de test et des fixtures isolées. Séparer le bootstrap administratif du seed de démonstration. Ne jamais exécuter une suite mutante sur l’URL ordinaire de production. Le port PostgreSQL du compose de stockage est également à adapter explicitement au réseau de déploiement, sans déduire de sa configuration l’exposition du serveur réel.

### DOC-01 — Documentation riche, mais état actuel difficile à distinguer des briefs

Le README annonce encore un mouvement « sans bibliothèque » alors que GSAP et Lenis sont utilisés. Il mentionne une configuration hero historique alors que la sélection actuelle s’appuie sur les données et `heroRank`. L’index de documentation pointe beaucoup vers les cahiers des charges. Les rapports historiques sont utiles, mais doivent porter leur date et leurs limites.

Créer une entrée claire avec installation, architecture actuelle, variables par environnement, workflows de publication/IA, stockage, tests et déploiement. Ranger les briefs et comptes rendus terminés sous un espace historique. Mettre également à jour l’URL du portfolio dans les métadonnées du dépôt : l’ancienne URL Vercel indiquée ne correspond pas au lien actuel fourni.

## 6. Administration cible

### Parcours GitHub et IA

Créer immédiatement le brouillon factuel, puis enregistrer une exécution IA reprenable. Distinguer lecture des sources, rédaction FR, traduction EN, contrôle du résultat et application. Un échec en anglais doit conserver le français. Une fermeture d’onglet ne doit pas faire disparaître l’état de l’opération.

Les propositions doivent indiquer les dépôts et fichiers utilisés, le commit analysé quand disponible, les champs concernés et les points à vérifier. Une technologie détectée dans le backend secondaire doit rester présente même si le modèle ne la répète pas. Les déclarations de résultats, de clients ou de participation restent factuelles et vérifiables. L’extension multi-dépôts conserve les filtres actuels du README, les chemins exclus et les résumés bornés de manifestes ; la provenance persistée n’impose pas de conserver les sources brutes. Le périmètre transmis au fournisseur, notamment pour les dépôts privés, doit être explicite pour la rédaction comme pour la traduction.

Le panneau IA doit permettre de compléter les champs réellement vides, comparer avant/après, accepter ou refuser par champ, protéger les contenus manuels et régénérer une section. Sur une fiche publiée, les résultats vont dans la révision en attente. Les sources externes sont traitées comme des données, jamais comme des instructions de publication ou d’exfiltration.

### Cohérence des écrans

| Écran | Évolution proposée |
|---|---|
| Dashboard | Conserver les vrais compteurs ; accès direct aux brouillons à relire, opérations bloquées, sync partielle et messages non lus |
| Réalisations | Recherche, filtres, tri et pagination serveur ; état éditorial explicite ; actions groupées dont le périmètre est visible |
| Éditeur | Navigation par sections, autosave/version fiable, état visible sur mobile, erreurs associées aux champs, aperçu responsive |
| GitHub | Dernière étape, prochaine reprise réelle, historique, annulation effective, reconnexion et diagnostics compréhensibles |
| IA | Exécutions persistées, résultats partiels, sources, diff et acceptation ciblée |
| Médias | Recherche sur toute la médiathèque, usages visibles, alt/légendes, ordre/couverture accessibles au clavier, suppression sûre |
| Profil et parcours | Mêmes primitives et conventions de formulaire pour profil, expériences, expertises et compétences |
| Messages | Recherche/pagination, détail accessible, états nouveau/lu/archivé et actions groupées claires |
| SEO | Aperçus FR/EN, champs éditables et fallbacks expliqués, conservation des canonical/hreflang/sitemap |
| Paramètres | Santé réelle des intégrations, sauvegarde/restauration validée et diagnostics sans secrets |
| Apparence et événements | Calendrier des habillages, priorité, aperçu à une date donnée, activation automatique/manuelle, retour au thème normal |

Toutes les vues doivent gérer chargement, vide, erreur, succès et conflit. Les microanimations de l’admin servent la compréhension : insertion d’une ligne, ouverture d’un panneau, progrès réel d’une tâche et confirmation d’un enregistrement. Elles ne retardent pas les opérations.

## 7. Animations : direction proposée

Préserver la signature visuelle de Paterne : typographie, portrait, couleurs, projets et captures. Organiser le mouvement autour d’une progression lisible.

| Zone | Travail recommandé | Repli attendu |
|---|---|---|
| Hero | Entrée coordonnée du nom, texte, portrait et CTA ; sortie fluide vers le premier projet ; mêmes primitives du kit | Contenu immédiatement lisible en mouvement réduit, sans attente artificielle |
| Accueil | Continuité entre projet vedette, cartes et expertises ; respiration entre séquences | Hauteur naturelle si l’écran ou les textes ne permettent pas l’empilement |
| Galerie projets | Visuels qui donnent envie d’ouvrir l’étude ; progression claire et focus toujours visible | Liste ou défilement natif si GSAP indisponible, clavier ou petit écran |
| Carte vers détail | Transition d’un visuel partagé lorsque la plateforme le permet ; scroll et focus restaurés | Navigation immédiate fiable dans les autres cas |
| Étude de cas | Révélations courtes des blocs, comparaison de captures si utile, transition vers projet suivant | Toutes les informations restent accessibles sans moteur d’animation |
| Interactions | Hover/focus cohérents ; tilt limité au pointeur précis ; retours d’état sobres | Pas de hover indispensable sur tactile |
| Habillage événementiel | Palette et décor discrets, liés au calendrier, intégrés au MotionProvider | Décor statique ou absent selon préférence et capacités |

Les corrections M1–M6 précèdent l’ajout d’effets continus. Une seule couche doit contrôler une propriété animée donnée ; des wrappers distincts permettent de combiner scroll et hover sans conflit. Les scènes ont un cycle de vie explicite : prêtes, actives, suspendues, en échec, détruites.

Les anciennes mesures WSL/Chromium/SwiftShader ne prouvent pas la fluidité sur téléphone. La refonte doit mesurer à nouveau chargement, interactions, scroll, mémoire après navigation et coût des décors, dans un environnement documenté.

## 8. Référence Slase et système événementiel

Cette section est complétée par l’analyse de la référence publique jointe en annexe D. L’objectif demandé est un portfolio qui change d’habillage à Noël, à Pâques et lors d’autres événements, avec une identité Paterne reconnaissable toute l’année.

La recommandation est de séparer **identité permanente**, **thème d’événement** et **niveau de mouvement**. Les textes de projets, la navigation et le parcours de contact restent stables ; seuls des tokens visuels, quelques décors et éventuellement un message bref changent.

Le système proposé doit définir un thème normal, des événements datés, des règles récurrentes, une priorité en cas de chevauchement et une dérogation manuelle. Le fuseau par défaut est `Africa/Abidjan`, configurable dans l’admin. Noël et le Nouvel An peuvent être récurrents ; Pâques doit utiliser un calcul annuel identifié et testé ou une date éditoriale explicite, pas une date fixe réutilisée chaque année.

La prévisualisation à une date simulée reste réservée à l’admin et sans pollution du cache public. La sélection du thème initial est cohérente entre serveur et client pour éviter un flash du mauvais thème. Le cache expire au plus tard à la prochaine transition programmée ; le choix d’un thème ne nécessite pas un cron qui écrirait quotidiennement dans la base.

Une page « Apparence → Événements » permet d’examiner le thème actif et la raison de son activation, la prochaine transition, le calendrier annuel, les collisions, l’intensité du décor et les aperçus desktop/mobile. Ajouter ou éditer une période ne doit pas nécessiter un déploiement. Ajouter un nouveau moteur visuel peut rester un changement de code : l’admin choisit parmi un registre validé, sans saisir de JavaScript ou de CSS arbitraire.

## 9. Organisation cible

Les emplacements ci-dessous sont une cible de migration, pas des répertoires déjà présents.

| Emplacement | Responsabilité |
|---|---|
| `app/` | Routes, layouts, metadata, pages composées, handlers et adaptateurs d’actions minces |
| `features/projects/` | Règles éditoriales, schémas, DTO, services de création/sauvegarde/publication/restauration, éditeur |
| `features/github/` | Comptes, synchronisation, baux, découvertes, associations et interface dédiée |
| `features/ai/` | Sources bornées, prompts versionnés, fournisseur serveur, exécutions, propositions et fusion |
| `features/media/` | Références, droits, uploads, versions, médiathèque et nettoyage |
| `features/profile/`, `content/`, `messages/`, `settings/` | Autres domaines de l’administration, à créer selon responsabilités réelles |
| `features/appearance/` | Événements, règles de dates, résolution du thème, calendrier et prévisualisation |
| `shared/ui/` | Primitives réellement communes, tokens et retours d’état |
| `shared/motion/` | Kit existant, adaptateurs, profils, hooks et registre, sans dépendance métier |
| `shared/i18n/` | Contrats de traduction, dictionnaires et localisation sûre |
| `server/` | Infrastructure partagée : Prisma, auth, configuration validée, transport stockage et clients techniques |
| `prisma/` | Schéma, migrations conservées, seed de développement isolé |
| `storage-server/` | Service de stockage existant, contrat documenté et mises à niveau coordonnées |
| `tests/`, `docs/` | Tests pertinents et documentation actuelle, historique identifié |

Dans une fonctionnalité, séparer `components`, `domain`, `server` et `schemas` seulement lorsque cela clarifie réellement le module. Le domaine reste testable sans Next ni Prisma ; l’orchestration appelle les infrastructures. Les composants clients ne doivent pas importer des secrets ou Prisma. Employer `server-only` et des règles d’import là où ils rendent cette frontière vérifiable.

Migrer verticalement : extraire un cas d’usage, adapter ses appelants, vérifier son comportement, puis poursuivre. Maintenir temporairement un réexport de compatibilité si nécessaire, mais éviter deux implémentations actives du même métier. Conserver les URLs, les migrations appliquées, les identifiants, FR/EN, les redirections et le périmètre de la PWA.

## 10. Ordre d’exécution et critères de sortie

| Lot | Résultat concret | Vérification de sortie |
|---|---|---|
| 0 — Référence | Branche de travail, état Git, base de test jetable, état initial et versions supportées | Baseline reproductible, aucun accès mutuant à la production |
| 1 — Fiabilité | Dépendances, confidentialité, révisions atomiques, autosave, médias et import/restauration | Tests de régression sur les scénarios P1, pages publiques inchangées avant publication |
| 2 — Structure | Services métier partagés, contrats typés, frontières serveur/client | Imports cohérents, routes et données conservées, tests utiles verts |
| 3 — Admin et IA | Parcours fiable et repris après panne, harmonisation des écrans | Parcours GitHub → fiche → relecture → publication sur fixtures et fournisseur simulé |
| 4 — Apparence | Événements administrables, thèmes normal/Noël/Pâques/Nouvel An et événement personnalisé | Horloge injectée, frontières de dates, conflits, cache, aperçu privé, mouvement réduit |
| 5 — Motion | Enchaînements réellement visibles sur les pages, mobile et replis corrigés | Clavier, rotation, textes longs, chunk manquant, perte GPU et navigation répétée |
| 6 — Livraison | CI, documentation, captures/vidéos et bilan des limites | Commandes réellement exécutées, résultats conservés, migration et retour arrière documentés |

Les tests les plus utiles couvrent les risques identifiés : case décochée, saisie durant sauvegarde, édition/publication pendant IA, deux requêtes de même révision, médias en attente, restauration après privatisation GitHub, traduction explicite, expiration de média, source externe interdite, annulation/reprise de travail, calendrier et repli graphique.

L’acceptation visuelle nécessite des captures ou vidéos avant/après sur les mêmes pages. L’acceptation fonctionnelle exige des effets observables : une animation n’est pas validée par la seule présence d’un attribut et une opération ne tourne pas « en arrière-plan » tant qu’aucun mécanisme réel ne la reprend.

## 11. Lecture des annexes et sources

Les annexes A à C contiennent les preuves détaillées et les scénarios de validation. Leurs identifiants sont conservés pour relier le prompt et le futur suivi des corrections. Les priorités concernent les mêmes lots ; les renvois évitent de compter deux fois un défaut partagé entre admin et sécurité.

Tous les chemins cités se rapportent à [ce commit figé](https://github.com/PaterneSeka1/portfolio/tree/4ff72eef0f39a29a42a5aed754672bf731d7f859). Exemples de sources centrales : [actions projets](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/lib/actions/projects.js), [actions GitHub](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/lib/actions/github.js), [images](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/lib/actions/project-images.js), [stockage](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/lib/storage.js), [localisation](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/lib/i18n/localize.js), [types/configuration](https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/tsconfig.json).

Références techniques complémentaires : [Next — sérialisation JSON-LD](https://nextjs.org/docs/app/guides/json-ld), [OWASP — prévention SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html). Les recommandations d’architecture, de parcours et de direction artistique sont des propositions tirées de l’audit, pas des fonctionnalités attribuées au dépôt actuel.


---

## Annexe A — Administration, GitHub et IA

Date : 11 décembre 2026. Lecture seule de `PaterneSeka1/portfolio`, `main` au commit `4ff72eef0f39a29a42a5aed754672bf731d7f859`.

Aucun changement au dépôt, appel IA, changement de données ou manipulation de l'administration en production. Les constats ci-dessous viennent du code ; les courses sont des scénarios logiques étayés, pas des incidents prétendument observés. Les vérifications globales de build et de tests sont présentées en section 2.

### Couverture

Lecture complète ou ciblée des parcours dashboard, réalisations/découvertes/éditeur, médias, profil, SEO, paramètres GitHub, messages ; composants communs (`AutoTranslate`, `Toggle`, `useAction`) ; actions projets/GitHub ; règles éditoriales ; schémas ; requêtes DB ; sources/préremplissage/rédaction IA ; orchestrateur sync et cron. Fichiers principaux : `ProjectEditor.jsx`, `ProjectMedia.jsx`, `ProjectRepositories.jsx`, `DiscoveryCenter.jsx`, `ProjectsList.jsx`, `ProfileEditor.jsx`, `SeoEditor.jsx`, `GitHubIntegration.jsx`, `MessagesList.jsx`, `lib/actions/{projects,github}.js`, `lib/github/{ai-draft,prefill,sync}.js`, `lib/ai/groq.js`, `lib/admin/translate.js`, `lib/db/{projects,messages,media,github}.js`, `lib/validation/project.js`.

Hors périmètre de ce sous-audit : tests d'intrusion, données/identifiants réels, comportement visuel dans navigateur, incidents réels du fournisseur IA, volumes ou performances de production. Authentification, stockage et invariants généraux sont détaillés dans l’annexe B ; les animations dans l’annexe C.

### Priorités

#### ADM-01 — La désactivation des captures est réenregistrée comme activée

- **Priorité : P1. Constat confirmé par la sérialisation du formulaire.**
- **Preuve :** `app/admin/(dashboard)/projets/ProjectEditor.jsx:571–575` expose « Afficher les captures sur le site » et conseille de désactiver pour un projet confidentiel. `app/admin/_ui/primitives.jsx:287–301`, `Toggle`, rend une checkbox sans valeur cachée. `lib/actions/projects.js:81`, `toData`, utilise `formData.has("showScreenshots") ? ... : true`.
- **Mécanisme :** une checkbox décochée n'est pas incluse dans `FormData`. Le serveur traite cette absence comme `true`. Un enregistrement de formulaire ne peut donc pas persister `false` via ce contrôle.
- **Impact :** le choix de masquer des captures n'est pas respecté lors de publication ; risque d'exposition de captures que l'admin croit masquées.
- **Correction :** distinguer explicitement les valeurs booléennes attendues, en tenant compte d'éventuels anciens clients. Pour le formulaire complet, absence de checkbox signifie `false` ; si la compatibilité partielle est nécessaire, ajouter un marqueur de présence du contrôle, pas un défaut ambigu. Conserver la projection publique `showScreenshots` existante.
- **Validation utile :** décocher, sauvegarder, rouvrir, publier, vérifier la page anonyme et l'absence de captures. Le test de projection publique avec `showScreenshots: false` ne teste pas ce parcours formulaire.

#### ADM-02 — Des brouillons sont traduits vers deux prestataires depuis le navigateur, automatiquement

- **Priorité : P1 pour la confidentialité ; flux confirmé, transmission réelle en production non observée.**
- **Preuve :** `app/admin/_ui/AutoTranslate.jsx:33–38,63–83,125–128` lit les textes FR et lance la traduction à l'ouverture après 200 ms puis à la sortie des champs. `lib/admin/translate.js:10–17,43–64` envoie les textes dans le paramètre GET `q` à `translate.googleapis.com`, puis à `api.mymemory.translated.net` en secours. Le service n'applique pas de distinction privé/public ni de filtre des données. Le composant est utilisé par projets, profil, expériences, expertises et compétences.
- **Impact :** textes non publiés, éventuellement professionnels/confidentiels, transmis à un fournisseur externe simplement en ouvrant/éditant la fiche ; prestataires différents de la configuration Groq déjà visible pour la rédaction IA. Le texte de l'interface indique la traduction automatique, sans gouverner explicitement les fournisseurs ni le périmètre sensible.
- **Correction :** action de traduction explicite (ou préférence d'activation clairement choisie), fournisseurs autorisés configurés côté serveur, même contrat de traduction pour toute l'admin, indication des champs/source à envoyer, exclusion/masquage des données sensibles, aucun fallback vers un fournisseur non choisi. Conserver FR/EN et édition manuelle ; le déplacement côté serveur seul ne supprime pas le transfert au fournisseur.
- **Validation utile :** montage/blur sans requête externe ; action explicite ne transmet que les champs sélectionnés au fournisseur configuré ; aucun fallback inattendu ; indisponibilité n'efface rien ; résultat arrivant après saisie manuelle ne l'écrase pas.

#### ADM-03 — Le complément IA peut appliquer un état ancien après une modification ou publication concurrente

- **Priorité : P1. Course démontrable par lecture, non reproduite en production.**
- **Preuve :** `lib/actions/github.js:186–216`, `fillProjectWithAIAction`, charge le projet à 189, vérifie son statut à 194, attend les sources et l'IA à 198/210, calcule le patch depuis cet ancien objet à 213, puis met à jour avec `where: { id: projectId }` à 216. Pas de relecture de statut/révision ni compare-and-swap à l'écriture. `projectFieldsFromAi` réécrit aussi l'objet JSON `caseStudy` ou `en` fusionné depuis l'ancienne version (`lib/github/ai-draft.js:497–510`).
- **Scénario :** A commence une rédaction sur un brouillon ; B remplit un champ ou publie ; A finit et applique son ancien patch, pouvant écraser B ou modifier directement une fiche désormais publiée. La promesse « uniquement les champs vides » s'évalue au début, pas au moment de l'écriture.
- **Correction :** capturer `expectedRevision`/statut, conserver une proposition IA, puis appliquer atomiquement si la révision est toujours actuelle ; sinon présenter un conflit/diff et recalculer une fusion sur la version courante après choix explicite. Sur publié, passer par la révision en attente. Ne pas simplement enlever la protection de publication.
- **Validation utile :** fournisseur simulé suspendu, édition concurrente puis réponse ; publication concurrente puis réponse ; aucune perte des saisies et aucune mutation de la version publique. Contrôler les conflits sur les objets JSON, pas seulement les champs scalaires.
- **Point UX associé :** `ProjectEditor.jsx:325–337` avertit que les saisies non enregistrées seront perdues puis recharge la page. Mieux vaut enregistrer/figer un brouillon valide ou garder un diff local avant génération. `projectFieldsFromAi:492` considère aussi une summary de moins de 20 caractères comme vide, ce qui mérite une présentation honnête dans la sélection des champs.

#### ADM-04 — Autosave acquitte les changements faits après le début de la sauvegarde

- **Priorité : P1. Course client confirmée par le calcul d'état.**
- **Preuve :** `ProjectEditor.jsx:115,137–138` définit `dirty` par `editedAt > savedAt`. `runAutosave` capture `FormData` à 145, attend à 149, puis attribue `at: Date.now()` au retour à 161. Une frappe faite entre la capture et la réponse a une date antérieure à la réponse mais n'est pas contenue dans le snapshot envoyé. Le résultat fait pourtant passer `dirty` à `false`.
- **Impact :** faux état « Tout est enregistré » ; garde avant fermeture et protection de mise à jour PWA fondées sur `dirty` désactivées ; perte possible si départ avant la sauvegarde suivante. L'effet d'une sauvegarde explicite efface aussi le timer à 178 sans identifier la version qu'il acquitte. Pas de sérialisation explicite des requêtes autosave.
- **Correction :** utiliser compteur de mutations/snapshot envoyé et compteur acquitté, sérialiser les écritures, coalescer les changements survenus pendant la requête, conserver `dirty` tant que la dernière version saisie n'a pas été acquittée. Unifier sauvegarde explicite/autosave et gestion des conflits. Traiter navigation interne et fermeture, pas seulement `beforeunload`.
- **Validation utile :** retarder artificiellement la sauvegarde, saisir pendant l'attente, recevoir la réponse puis tenter immédiatement de naviguer ; la seconde saisie reste signalée et est finalement enregistrée. Tester une erreur et un conflit sans effacement local.
- **Mobile :** `ProjectEditor.jsx:692–705` cache entièrement l'état de sauvegarde sous `sm`; rendre cet état visible/annoncé aussi sur petit écran. Profil reproduit le calcul temporel (`ProfileEditor.jsx:84–88`) ; mutualiser le correctif où adapté.

#### ADM-05 — Le brouillon exige déjà une description complète et une technologie

- **Priorité : P2. Comportement confirmé, correction éditoriale recommandée.**
- **Preuve :** `lib/validation/project.js:22–40` impose titre 3 caractères, slug 2, résumé 20, technologies non vides. `saveProjectAction`, `lib/actions/projects.js:134–145`, applique le même parsing à toutes les intentions, dont `autosave`, `draft` et `preview`.
- **Impact :** l'utilisateur ne peut pas conserver une première ébauche incomplète ; un brouillon issu de GitHub sans README/stack peut rester en autosave « en pause ». Les contrôles de publication détaillés existent déjà dans `publicationCheck`.
- **Correction :** séparer schéma de persistance du brouillon (types, bornes, champs minimaux d'identité) et critères de publication ; afficher checklist de complétude sans empêcher la conservation du travail. Garder URL et JSON sûrs et les contrôles de visibilité.
- **Validation utile :** brouillon partiel enregistré/rechargé, publication refusée avec liste des éléments manquants ; le contenu existant reste intact.

#### ADM-06 — Le titre SEO français généré par l'IA est perdu à la création

- **Priorité : P2. Défaut confirmé.**
- **Preuve :** `lib/github/ai-draft.js:495` met `seoTitle` dans le patch ; `lib/actions/github.js:263–264` fusionne ce patch dans le brouillon ; `tx.project.create` à 270–293 énumère les champs et inclut `seoDescription` à 285, mais omet `seoTitle`.
- **Impact :** génération consommée puis donnée perdue pour une nouvelle fiche ; comportement différent du complément IA et du chemin d'enregistrement manuel.
- **Correction :** mapper le contrat de brouillon vers Prisma dans une fonction partagée, explicitement testée, incluant le titre SEO FR et les champs FR/EN attendus. Éviter les listes de champs divergentes entre création IA et édition.
- **Validation utile :** faux résultat IA avec titre SEO distinct du titre du projet ; création réelle via couche d'application puis lecture DB/metadata vérifie sa conservation.

#### ADM-07 — Une fiche regroupée peut perdre les technologies du dépôt secondaire lors de la rédaction IA

- **Priorité : P2. Risque logique étayé, pas affirmation sur toutes les sorties du modèle.**
- **Preuve :** `lib/github/prefill.js:112–114` rassemble stack/features de tous les dépôts sélectionnés. `lib/actions/github.js:247,263` enrichit seulement le dépôt principal ; `buildFrenchPrompt`, `lib/github/ai-draft.js:426`, ne donne que le nom des autres dépôts. `projectFieldsFromAi:494` remplace les technologies lorsque `onlyEmpty` est faux (cas création).
- **Impact :** pour une application front + back, l'IA peut ne décrire que le principal et remplacer une stack préremplie plus complète, malgré des preuves déjà disponibles du secondaire.
- **Correction :** collecter une enveloppe bornée de faits de tous les dépôts liés avec provenance (repo, commit, fichier), conserver l'union des technologies vérifiées et distinguer détection/source/suggestion. Ne pas envoyer l'ensemble d'un dépôt ni attribuer une contribution non prouvée.
- **Validation utile :** principal Next.js, secondaire NestJS/PostgreSQL, réponse IA seulement Next.js ; la fiche garde les technologies vérifiées du secondaire ou demande leur exclusion explicitement.

#### ADM-08 — Deux générations IA synchrones peuvent dépasser le budget de la page, sans reprise persistée

- **Priorité : P2. Risque de résilience, durée réelle non mesurée.**
- **Preuve :** pages projets/édition déclarent `maxDuration = 60` (`[id]/page.jsx:16`). `generateProjectText`, `lib/github/ai-draft.js:450,459`, attend successivement rédaction FR puis traduction EN. `lib/ai/groq.js:50,89–102` autorise 40 s par appel plus retry 429 et fallback de format ; les lectures GitHub/site précèdent. Le projet est créé seulement après cette chaîne (`lib/actions/github.js:247–270`).
- **Impact :** aucune borne globale cohérente avec le budget ; en cas d'arrêt serveur on peut perdre le résultat français ou devoir tout recommencer. Le `catch` applicatif ne gère pas une terminaison de l'exécution. Le client `DiscoveryCenter.jsx` n'expose qu'un état pending/opacity et les boutons de création ne passent pas ce pending à `Button` (177,327,345).
- **Correction :** créer le brouillon factuel d'abord ; enregistrer une exécution IA avec étapes, sources, version, résultat partiel, erreur et reprises idempotentes. Définir un budget global et rendre chaque étape reprenable. Réutiliser Next/Prisma et un mécanisme planifié adapté à l'hébergement ; ne pas imposer Redis ou un second backend sans besoin mesuré. Montrer lecture des sources, rédaction FR, traduction EN, relecture ; annulation et retry sans duplication. Désactiver le déclenchement doublé.
- **Validation utile :** fournisseur lent/429/indisponible, traduction EN échouée après FR réussie, fermeture puis reprise ; une seule fiche et résultats partiels conservés, pas de publication automatique.

#### ADM-09 — Annuler une synchronisation libère le verrou alors qu'une tranche peut continuer à écrire

- **Priorité : P2. Course logique étayée.**
- **Preuve :** `lib/github/sync.js:567–573`, `cancelRunningSync`, marque le run `failed` et remet immédiatement `lockedUntil/lockOwner` à null. `runSyncSlice:485–533` ne relit pas le statut d'annulation ; résultat de `acquireLock(owner)` à 532 ignoré. Les écritures finales 537–545 sont conditionnées uniquement par l'id du run et peuvent le remettre en `success`/`partial`.
- **Scénario :** une tranche attend GitHub ; l'admin annule ; un nouveau run obtient le verrou ; la première réponse arrive et l'ancien worker continue, éventuellement en écrivant parallèlement au nouveau. L'interface peut annoncer arrêt puis succès.
- **Correction :** annulation coopérative persistée, vérifiée entre étapes ; jeton/génération de bail testé avant mutation et fin ; sortie immédiate à perte de propriété ; ne pas libérer le verrou d'un travail qui continue sans le rendre inoffensif. Conserver les données déjà synchronisées.
- **Validation utile :** source réseau suspendue, annulation, démarrage d'une autre tranche, libération de la première ; ancien run reste annulé et ne reprend plus d'écritures après reconnaissance de l'annulation ; une seule propriété de bail valide.

#### ADM-10 — Le message de reprise automatique promet une échéance que le planificateur du dépôt ne garantit pas

- **Priorité : P2/P3. Incohérence de contrat UI prouvée ; configuration réelle inconnue.**
- **Preuve :** `GitHubSyncButton.jsx:62–65` annonce une reprise automatique vers `retryAt` (reset quota) ; 82 dit que le travail continue en arrière-plan. `vercel.json:3` ne configure qu'un cron quotidien à 04:17 UTC. `app/api/github/cron/route.js:15–22` exige le secret et `autoSync`. Un cron externe plus fréquent est possible mais non attesté par le dépôt.
- **Impact :** l'heure de retour du quota est présentée comme heure de reprise ; si cron désactivé ou absent, le travail ne reprend qu'après action utilisateur/événement futur. L'admin croit pouvoir quitter et attendre un achèvement proche.
- **Correction :** distinguer « réessayable à partir de » et prochaine exécution réellement planifiée. Afficher « Reprendre » et la dernière phase, et ne parler d'arrière-plan que si un worker/retry a effectivement été créé. Le statut vient du serveur, partagé entre onglets.
- **Validation utile :** cron désactivé, secret absent, quota jusqu'à une heure donnée et planification quotidienne ; libellés exacts, reprise au bon curseur.

#### ADM-11 — Pagination/recherche locales et choix limité de médias

- **Priorité : P2/P3. Dette de montée en charge/recommandation ; aucune lenteur mesurée.**
- **Preuve :** `lib/db/messages.js:3–4`, `lib/db/media.js:4–16`, `lib/db/projects.js:96–130` chargent toutes les lignes (projets avec JSON caseStudy/en). La pagination de `ProjectsList` est client, les filtres de `DiscoveryCenter:227–235` sont client. L'éditeur propose seulement les 60 derniers médias (`app/admin/(dashboard)/projets/[id]/page.jsx:31`).
- **Impact :** le nombre affiché à l'écran borne le rendu, pas la lecture DB ni les données transférées ; les anciennes images ne sont pas retrouvables dans le sélecteur de fiche quand elles sortent du lot de 60.
- **Correction :** pagination/recherche/tri côté serveur avec paramètres URL validés et projection des champs utiles ; recherche de médiathèque paginée, filtres type/usage/confidentialité, détail chargé à l'ouverture. Définir sélection de la page vs sélection de tous les résultats et comportements bulk. Ne pas virtualiser ou ajouter un moteur de recherche externe avant de mesurer le besoin.
- **Validation utile :** fixtures de plus d'une page avec recherche d'une image ancienne, tris stables, retour navigateur et conservation des filtres, changement de filtre remet le curseur à zéro, pas de données sensibles inutiles envoyées.

### Améliorations de toute l'administration à inclure au prompt

#### Conserver les acquis

Le dashboard affiche de vraies métriques de contenu et une liste « À traiter » (`app/admin/(dashboard)/page.jsx:33–48`), la découverte explique pourquoi un dépôt apparaît et distingue accès/contribution, le modèle utilise brouillon/publication explicite/révision en attente, la preview est interne à l'admin, les captures ont upload/préparation/progrès, il existe des confirmations et une PWA mobile. Le besoin est de rendre ces contrats cohérents et fiables, pas d'effacer l'application.

#### Parcours éditorial central

1. Synchronisation GitHub avec état serveur partagé, historique et erreurs exploitables.
2. Découvertes : filtrer, expliquer la provenance/participation, sélectionner/regrouper des dépôts.
3. Créer immédiatement un brouillon ; lancer la préparation IA avec faits vérifiés et périmètre de confidentialité connu.
4. Relecture assistée : champs proposés, origine, indication « à vérifier », diff avant/après, accepter/refuser par champ, verrouiller le contenu manuel, régénérer une section ; aucune invention de métriques/clients/rôles/résultats.
5. Édition FR/EN avec parité des sections et repérage des traductions obsolètes ; sauvegarde cohérente, navigation protégée, preview responsive.
6. Checklist de publication précise (liens/visibilité/captures/traductions) puis publication volontaire ; retour à la version précédente avec les mêmes règles de validation.

#### Écrans secondaires

- **Dashboard :** garder compteurs réels et accès rapides ; faire remonter génération bloquée, brouillon à relire, sync partielle, message non lu ; liens vers l'action précise ; aucun faux graphe analytique.
- **Projets :** filtres partageables, tri/pagination serveurs, statut et dernier enregistrement visibles sur mobile, actions bulk explicites/réversibles ; confirmation pour suppression/publication en lot seulement où utile.
- **Médias :** upload accessible, progression et retry, prévisualisation/cadrage, alt FR/EN, choix couverture/ordre, visibilité claire et références d'utilisation ; recherche des anciens médias ; les modifications de captures suivent le même cycle de publication que le texte (voir annexe B).
- **Messages :** recherche/filtre/pagination, statut nouveau/lu/archivé, détail accessible, actions groupées claires ; réponse par mailto ou rédaction uniquement si produit voulu, jamais envoyer automatiquement.
- **Profil/expériences/expertises/compétences :** mêmes primitives, validation, dirty-state, focus erreurs, gardes de sortie ; tri réordonnable aussi au clavier ; aucune traduction implicite externe.
- **SEO :** aperçu FR/EN, titres/descriptions et fallback explicites. L'accueil EN est actuellement fixe en lecture seule (`SeoEditor.jsx:69–80`), à rendre éditable si demandé dans refonte ; respecter canonical/hreflang/sitemap/publication existants.
- **Paramètres :** états de santé concrets GitHub/IA/notifications/sauvegarde/session, reprise/reconnexion expliquées ; traces sans secrets ; export/import prévisualisé, validé/versionné et récupérable (voir annexe B). Enlever de l'expérience quotidienne les détails purement d'implémentation ; garder un panneau diagnostic développeur où ils sont utiles.
- **Accessibilité et mobile :** navigation clavier, focus dans dialogues/drawers et retour du focus, erreurs associées aux champs, live regions utiles, tailles tactiles, contraste et mode mouvement réduit ; états vide/chargement/erreur/conflit explicites.

### Réorganisation pragmatique

Garder Next.js App Router + Prisma comme monolithe modulaire. Des bases existent (`lib/db`, validation, règles éditoriales pures, primitives) ; éviter une migration massive vers un autre framework ou un backend séparé sans justification.

Séparer progressivement :

- `features/projects` : règles éditoriales/validation/DTO, cas d'usage créer-sauvegarder-publier-restaurer, requêtes, éditeur et sections.
- `features/github` : comptes, client, synchronisation/reprise/verrou, découverte/réconciliation et UI liée.
- `features/ai` : fournisseurs serveur, extraction/sources bornées, schémas et prompts versionnés, exécutions/suggestions/fusion. Les sources externes sont des données non fiables, jamais des instructions.
- `features/media`, `features/messages`, `features/profile` (puis autres CRUD si utile) : propriétaires clairs des règles métier.
- `shared/ui` / `shared/lib` pour primitives réellement partagées ; `shared/server` pour Prisma/auth/storage/config sécurisée. Le code serveur n'entre pas dans le graphe client.
- `app/` garde routing, metadata, layouts, handlers/actions adaptateurs minces et composition de pages.

`ProjectEditor.jsx` (777 lignes) doit être découpé pour isoler contrôleur de sauvegarde/conflit, sections de formulaire, panneau IA/diff, checklist de publication et navigation — pas selon un nombre arbitraire de lignes. `lib/actions/github.js` mélange comptes/sync/découverte/IA/lien de dépôts/bulk ; découper selon cas d'usage. `lib/github/ai-draft.js` combine extraction/prompt/schéma/génération/fusion ; isoler la fusion pure et le contrat de persistance.

Migration par petits lots : corriger les invariants et ajouter uniquement les tests qui les protègent ; extraire sans changement de comportement ; unifier le modèle de formulaire/révision ; améliorer GitHub/IA ; harmoniser les écrans ; appliquer les animations cohérentes sur la base stabilisée. Conserver URLs publiques et admin, données, migrations, FR/EN, PWA et contraintes d'hébergement.

### Critères de résultat à donner au futur agent d'implémentation

- Aucun enregistrement/traduction/sync/IA ne publie de contenu implicitement.
- Une suggestion IA n'écrase pas les modifications humaines postérieures au snapshot ; provenance visible et données sensibles exclues ou explicitement autorisées.
- Chaque écriture éditoriale respecte la révision attendue ; média et texte suivent la même publication.
- « Enregistré » signifie que la version actuellement saisie a été acquittée, sur desktop comme mobile.
- Les brouillons partiels se conservent, la publication reste strictement validée.
- Toute opération longue peut être retrouvée, annulée et reprise sans duplication ou perte d'étape validée.
- Les libellés d'attente et de reprise décrivent le scheduler réellement configuré.
- Les tests pertinents couvrent formulaire `showScreenshots`, latence/concurrence autosave+IA, persistance SEO, multiprojet, reprise partielle, annulation de sync, traduction explicite, pagination et sélection de médias anciens.


---

## Annexe B — Sécurité, stockage, API et PWA

Référence unique : `PaterneSeka1/portfolio`, branche `main`, commit `4ff72eef0f39a29a42a5aed754672bf731d7f859`. Inspection en lecture seule d’un clone isolé. Aucun accès aux secrets, à la base, au stockage réel ou à une session administrateur ; aucun test offensif en production. Les vérifications additionnelles sont des fonctions pures ou des appels à `fetch` simulé en local.

P1 = à corriger avant d'étendre les fonctions concernées ; P2 = correction structurante à planifier. Il s'agit de priorités de travail, pas d'un score de sécurité. Un défaut de code confirmé ne prouve pas qu'un incident s'est produit. Les dépendances et leurs avis officiels sont traités en section 5.

Base des liens de preuve : https://github.com/PaterneSeka1/portfolio/blob/4ff72eef0f39a29a42a5aed754672bf731d7f859/

### S01 — Les captures d'un projet publié contournent le brouillon et la validation de publication

**P1, défaut prouvé.** Le contrat texte indique qu'une sauvegarde d'un projet publié alimente `pendingRevision`, sans modifier la version publique (`lib/actions/projects.js`, `saveWithoutPublishing`, 261–280). Mais `lib/project-editorial.js`, `REVISION_FIELDS`, 14–36, ne versionne pas les images. `lib/actions/project-images.js` crée directement les `ProjectImage` (33–66), remplace directement le fichier (79–89), modifie légendes (94–107), réordonne (116–141) et supprime (168–174), sans se soucier du statut publié ni d'une révision en attente. Les requêtes publiques sélectionnent les images réelles (`lib/db/projects.js`, `PUBLIC_SELECT`, 40–43 et `getProjects`, 62–70). La route privée autorise une image dès que son projet est publié et affiche ses captures (`app/api/media/project/[id]/[access]/route.js`, 20–29).

**Impact :** ajouter/remplacer/supprimer une capture sur une réalisation publiée change immédiatement son contenu public ; une image nouvellement chargée peut devenir accessible sans nouvelle publication. Restaurer une révision texte ne restaure pas les captures.

**Correction :** faire appartenir sélection, ordre, légendes et références de captures à une révision. Publier contenu et médias dans une transaction. Conserver les fichiers référencés par la version publiée, le brouillon et la version précédente.

**Test significatif :** sur un projet publié, ajouter/remplacer/supprimer/réordonner une capture ; le public conserve la version initiale, la prévisualisation montre les changements, puis publication et abandon/restauration produisent chacun le résultat attendu.

### S02 — L'upload « privé » peut réussir en stockage public

**P1, comportement conditionnel prouvé ; pas d'occurrence déployée démontrée.** `lib/storage.js`, `saveRemote`, 76–93, demande `visibility=private`, mais si la réponse n'annonce pas explicitement une destination privée, renvoie `{ url: json.url, private: false, degraded: true }` (86–90). `lib/actions/project-images.js`, 19–24 et 33–75, conserve ce résultat ; un avertissement arrive après upload. Le remplacement, 79–91, ne remonte pas cet avertissement de dégradation.

**Impact :** avec un serveur de stockage ancien ou incompatible, une capture destinée au brouillon est effectivement stockée publiquement. Un avertissement ne remet pas le fichier à l'abri.

**Correction :** vérifier les capacités du serveur avant l'envoi, exiger une réponse privée valide, échouer explicitement en cas d'incompatibilité et supprimer tout upload public accidentel. Aucun chemin de succès ne doit convertir une intention privée en ressource publique.

**Test :** simuler une ancienne réponse `{url: ...}` à une demande privée ; vérifier absence d'attachement DB, absence de succès utilisateur et nettoyage compensatoire.

### S03 — Le cache de Next Image dépasse la durée d'accès des images privées/prévisualisées

**P1/P2, incompatibilité de configuration et de code confirmée ; cache réel en production non sondé.** `lib/media-access.js`, 11 et 18–32, émet un jeton de prévisualisation valable 1 h. La route média répond `private, no-store` pour cet accès (`app/api/media/project/[id]/[access]/route.js`, 43–45). Pourtant les captures utilisent `<Image>` avec optimisation, sans `unoptimized`, notamment `app/admin/(dashboard)/medias/MediaLibrary.jsx`, 250, et `app/_components/ProductFrames.jsx`, 53–61. `next.config.js` ne réduit pas `minimumCacheTTL`.

Le code **installé de Next 16.0.7** confirme `minimumCacheTTL: 14400` (4 h) dans `node_modules/next/dist/shared/lib/image-config.js:57` ; `image-optimizer.js:906` prend le maximum de cette durée et du cache amont, puis `:1031` émet un cache `public`. Le cache dérivé n'applique donc pas automatiquement l'expiration du jeton à 1 h ni le `no-store` amont. La désactivation d'une capture publique n'est pas non plus nécessairement limitée aux 300 s de la route d'origine.

**Impact :** une URL optimisée déjà générée peut rester disponible après la période d'accès annoncée. Cela exige de connaître l'URL ; aucune découverte anonyme automatique ni fuite constatée n'est affirmée. **Une reproduction HTTP de bout en bout reste nécessaire** pour vérifier ce comportement dans la configuration de build/hébergement réelle : l'inspection du chemin de code et des valeurs par défaut ne remplace pas cette preuve. Ne pas présenter ce constat comme une exposition effective observée.

**Correction :** servir les aperçus privés directement, sans cache d'optimisation partagé, avec une politique de session/jeton cohérente ; réserver les dérivés durables aux versions publiées et documenter leur révocation/versionnement.

**Test :** avec un serveur local de production, générer un aperçu optimisé puis expirer/révoquer l'accès ; l'ancien dérivé ne doit plus être servi. Tester également la dépublication.

### S04 — Les traductions arbitraires peuvent annuler la projection de confidentialité

**P1/P2, invariant cassé prouvé avec une fixture locale ; données importées/malformées requises.** `lib/db/projects.js`, `toProjectView`, 49–53, exécute `toPublicProject` puis `localize`. `lib/project-public.js`, 7–16, retire correctement l'organisation et les images masquées, mais `lib/i18n/localize.js`, `mergeTranslation`, 17–35, fusionne toutes les clés de `en`, sans liste autorisée. `importDataAction` conserve ce JSON sans validation métier (`lib/actions/settings.js`, 151–156).

Fixture locale : projet `showOrganization:false`, `showScreenshots:false`, `en:{organization:'Hidden Org',images:[...]}`. Après projection : `organization:null`, `images:0`. Après localisation anglaise : `organization:'Hidden Org'`, `images:1`. Aucune base ni requête réseau utilisée. Le formulaire normal de traduction n'expose pas ces clés ; ce n'est pas une modification anonyme du site.

**Impact :** un export ancien/modifié ou d'autres données non conformes peuvent réintroduire en anglais une organisation/capture masquée, et potentiellement écraser des champs non traduisibles.

**Correction :** schémas de traduction spécifiques à chaque entité, liste explicite des champs autorisés, validation à toutes les écritures/imports ; appliquer les invariants publics en dernière étape après localisation.

**Test :** traductions contenant `organization`, `images`, `status`, `githubUrl`, `pendingRevision` non autorisés ; aucune de ces clés ne peut contourner la projection publique dans aucune locale.

### S05 — JSON-LD injecté comme HTML sans neutraliser la fin de balise script

**P1, défaut de sérialisation confirmé ; exploitation conditionnée à l'entrée de contenu malveillant.** `app/[locale]/page.jsx:65` et `app/[locale]/work/[slug]/page.jsx:153–167` utilisent `dangerouslySetInnerHTML` avec `JSON.stringify(jsonLd)`. Les chaînes peuvent provenir du profil ou du projet ; `JSON.stringify` n'échappe pas `<`. Les contrôles de champs limitent la longueur, mais ne résolvent pas ce contexte HTML. `lib/github/ai-draft.js`, `sanitizeFrench`/nettoyage, 295–305, conserve des balises. Une fixture inerte `</script><span data-audit-probe>` reste intacte après nettoyage IA et sérialisation.

**Impact :** une chaîne contenant `</script>` peut sortir du bloc JSON-LD lorsque le HTML est analysé, dans une prévisualisation ou une page publiée. Aucune capacité d'écriture anonyme ni incident avéré n'est affirmé. Les contenus importés ou dérivés de sources externes rendent cette frontière pertinente.

**Correction :** un sérialiseur JSON-LD unique qui échappe au minimum `<` en `\u003c`, utilisé aux deux points. Une CSP constitue une défense complémentaire, pas le correctif principal.

**Test :** rendre localement les pages avec une chaîne de fermeture de script inerte ; elle doit rester une donnée JSON, sans nouveau nœud HTML/script.

### S06 — La collecte du site lié à GitHub ne ferme pas la frontière SSRF et lit le corps entier

**P1/P2, garde-fou incomplet prouvé ; accès réseau interne réel non testé.** `lib/github/ai-draft.js`, `isSafePublicUrl`, 27–39, vérifie syntaxe HTTPS, ports, mots et suffixes, mais ne résout pas les IP ni ne normalise le point DNS final. `fetchSiteText`, 73–104, refait le même contrôle sur chaque redirection ; cela ne bloque pas une résolution vers un réseau privé. `collectRepoSources`, 190–215, peut utiliser la homepage d'un dépôt public. Les URLs `https://127.0.0.1.nip.io` et `https://service.internal.` sont acceptées par la fonction pure, sans les contacter.

Le plafond annoncé de 600 000 octets est appliqué par `(await response.text()).slice(...)` à la ligne 94 : le corps entier est d'abord téléchargé/décodé. Un faux `fetch` local a consommé 2 000 000 caractères avant troncature.

**Impact :** un hôte autorisé syntaxiquement peut résoudre vers une adresse interdite ; une grande réponse peut consommer davantage de mémoire/bande passante que prévu. Le déclenchement reste lié au workflow administrateur d'enrichissement.

**Correction :** adaptateur de récupération externe centralisé, résolution DNS avec vérification de toutes les adresses et connexion épinglée, validation à chaque redirection, limites de redirections/durée/octets réellement appliquées en streaming, annulation à dépassement. Une liste de destinations permises peut simplifier le besoin si compatible avec le produit.

**Test :** DNS simulé privé/loopback/IPv6, point final, redirection vers privé, changement de résolution et flux trop long ; aucune connexion interdite, arrêt du flux au plafond.

### S07 — L'égalité d'origine du client GitHub est remplacée par un simple préfixe

**P2, défaut de validation prouvé ; chemin d'exploitation réel non établi.** `lib/github/client.js`, `request`, 73–90, accepte une URL absolue si `url.startsWith(baseUrl)`, puis y attache `Authorization`. Une simulation locale avec un jeton factice a accepté `https://api.github.com.attacker.invalid/example` et ajouté `Bearer audit-placeholder`. Aucune requête ni clé réelle employée. Les URLs de pagination proviennent normalement de GitHub ; ne pas annoncer une fuite observée.

Le même client n'applique pas de délai d'expiration/signal à ses requêtes. Un budget de tranche de synchronisation ne peut pas interrompre une requête individuelle bloquée.

**Correction :** comparer les origines d'objets `URL` normalisés, préciser le chemin autorisé pour un GitHub Enterprise éventuel, gérer explicitement les redirections, ne jamais transférer Authorization vers une autre origine ; propager signal et budget de temps restant.

**Test :** domaine partageant le préfixe, identifiant dans l'URL, autre port/protocole, redirection interorigine ; aucune requête autorisée hors origine. Ajouter une réponse qui ne finit pas pour vérifier annulation et reprise.

### S08 — Le contrôle de révision n'est pas atomique

**P2, course démontrée par inspection, non exécutée contre une base.** `lib/actions/projects.js`, `saveProjectAction`, lit la révision à 180 et compare à 184–193. La publication ouvre ensuite une transaction, relit le projet à 213 mais écrit avec seulement `where:{id}` à 214–215 ; la sauvegarde brouillon fait également `where:{id}` à 266–280. Deux requêtes ayant lu la même version peuvent donc toutes deux réussir.

**Impact :** perte de modification entre onglets/appareils ou entre autosave et publication ; l'interface promet pourtant un refus des versions obsolètes. L'IA qui écrit en parallèle relève du même service métier, détaillé dans l’annexe A.

**Correction :** comparaison et écriture atomiques sur `{id,revision:expected}`, contrôle du nombre de lignes mises à jour et retour de conflit ; la transaction de publication et le snapshot doivent porter sur cette même version. Exiger le jeton pour toutes les mutations qui affectent une version.

**Test :** deux sauvegardes simultanées de la même révision : exactement un succès et un conflit ; publier en concurrence avec autosave ne perd pas silencieusement le contenu.

### S09 — Restaurer une ancienne version peut contourner les contraintes actuelles

**P1/P2, bypass métier prouvé.** `lib/actions/projects.js`, `restorePreviousRevisionAction`, 294–306, restaure directement après le seul contrôle de collision de slug, sans `checkFor`/`publicationCheck`. `lib/github/sync.js`, 100–112, retire le `githubUrl` live quand le dépôt devient privé, mais ne nettoie pas les snapshots précédents/en attente.

**Impact concret :** restaurer l'ancienne version peut remettre en ligne le lien d'un dépôt désormais privé malgré sa suppression automatique. Les conditions de divulgation et autres contraintes de publication peuvent avoir changé depuis le snapshot.

**Correction :** restaurer vers un brouillon puis faire passer la publication par le service métier commun ; à défaut, refaire tous les contrôles actuels avant remplacement. Purger les références interdites dans les snapshots si la politique de confidentialité l'exige.

**Test :** publication avec lien GitHub public, passage du dépôt en privé, restauration historique : aucun chemin ne remet ce lien sur le site public sans validation conforme à l'état présent.

### S10 — L'import restaure des objets bruts sans validation métier/version de format

**P2, défaut de validation prouvé ; action réservée à l'administrateur.** `lib/actions/settings.js`, `importDataAction`, 86–105, vérifie seulement un fichier JSON objet et la présence d'une clé de contenu connue. Les lignes 108–158 remplacent des collections avec les données entrantes filtrées par `omit`, sans schémas stricts par entité, contrôle de version du format, validation des URLs/champs JSON, ni validation de publication. Les statuts publiés, indicateurs de divulgation et snapshots sont acceptés.

La transaction de remplacement est un bon garde-fou et l'UI possède bien une confirmation explicite (`SettingsPanels.jsx`, 102–110) : ne pas prétendre le contraire. L'export contient des références de fichiers, pas une sauvegarde autonome des binaires.

**Impact :** un fichier ancien/modifié peut introduire des données que le formulaire aurait refusées, publier des entrées non conformes, ou déclencher tardivement des erreurs Prisma peu actionnables. Voir S04 pour le cas confidentialité reproductible.

**Correction :** format versionné, schémas stricts et migrations explicites, validation complète avant transaction, aperçu des remplacements/suppressions et mode import au brouillon ou restauration vérifiée ; stratégie de sauvegarde incluant les fichiers référencés.

**Test :** format inconnu, ancienne version, URL invalide, état publié incohérent, clés de traduction protégées, relation manquante ; aucune donnée modifiée avant validation, rollback intégral si écriture échoue.

### S11 — La suppression physique des médias ne vérifie pas toutes leurs références

**P2, défaut d'intégrité référentielle prouvé.** `lib/actions/media.js`, suppression, 41–46, vérifie seulement `ProjectImage` avant supprimer le fichier ; le profil, le CV, l'OG ou d'autres contenus peuvent utiliser la même URL. `lib/actions/project-images.js`, `deleteIfUnused`, 158–165, élargit aux médias/profil/settings mais omet marque et snapshots. `lib/actions/projects.js`, suppression, 354–365, vérifie seulement images/médias. À l'inverse, le nettoyage orphelin `lib/actions/media.js`, `allReferences`, 51–68, sait déjà parcourir profil/settings/brand et JSON projet y compris révisions.

**Impact :** la suppression par une entrée peut casser un contenu public ou une restauration historique réutilisant le fichier. Les erreurs de suppression physique sont absorbées par `deleteUploadedFile`, ce qui peut aussi rendre le compte rendu de nettoyage trompeur.

**Correction :** un service unique de références/ownership des médias employé partout ; suppression logique transactionnelle puis collecte physique idempotente après absence de toute référence, versions incluses ; résultat d'échec exploitable.

**Test :** image aussi utilisée en profil/OG/version précédente, suppression d'un seul usage : fichier conservé. Dernière référence retirée : suppression effectuée. Échec stockage : réessayable et visible.

### S12 — Le point de contact public peut déclencher une charge non bornée

**P2, absence de contrôle applicatif confirmée ; protections edge non connues.** `app/api/contact/route.js`, 15–95, parse chaque requête, enregistre un message puis déclenche email et push sans limitation applicative ni idempotence. Le honeypot est censé être ignoré à 31–34, mais `lib/validation/contact.js:22`, `max(0)`, rejette les valeurs non vides avant cette branche ; un champ vide ne freine pas un client automatisé.

**Impact :** spam, charge DB et notifications, consommation de quotas ; double soumission possible. Ne pas déduire l'absence d'une protection Vercel externe non inspectée.

**Correction :** limites distribuées proportionnées, petite limite de corps avant parsing, traitement cohérent du honeypot et signaux d'abus, idempotence et envoi borné/asynchrone des notifications.

**Test :** séries de requêtes simulées : au-delà du plafond aucun enregistrement/envoi ; requêtes identiques rapprochées dédupliquées ; comportement honeypot explicite.

### S13 — Deux limites de session : révocation à la seconde et throttle local au processus

**P2, révocation insuffisamment précise prouvée.** `lib/auth/session.js`, `isRevoked`, 45–55, ramène `sessionRevokedAt` à la seconde et rejette seulement `iat < revokedSec`. Un ancien jeton créé dans la même seconde que la révocation reste accepté. Le test existant `tests/admin-pwa/auth-session.test.mjs`, 39–45, attend cette égalité pour permettre le nouveau jeton, sans pouvoir distinguer l'ancien.

Fixture pure : `iat=1796988000` (11:20:00.000Z), révocation à 11:20:00.500Z, résultat `isRevoked=false`. Les durées de vie sont de 12 h/30 j : ce n'est pas seulement une fenêtre d'une seconde pour un jeton déjà émis à ce moment.

**Correction :** numéro de version de session par utilisateur ou sessions identifiées/revocation explicite, afin que le jeton nouveau et l'ancien diffèrent même émis dans la même seconde. **Test :** ancien et nouveau jeton dans la même seconde : ancien rejeté, nouveau accepté.

**P2, risque de déploiement distinct :** `lib/auth/throttle.js`, 1–9, utilise une `Map` en mémoire ; `lib/auth/actions.js`, 42–45, clé IP+email. Plusieurs instances/serverless ne partagent pas les échecs et un redémarrage les oublie. Les protections edge et la confiance accordée aux en-têtes IP du déploiement ne sont pas connues. Prévoir un stockage partagé, limites adaptées par compte et IP, extraction d'IP depuis le proxy de confiance, et un test à deux instances.

### S14 — Une livraison webhook interrompue reste « reçue » et devient irrécupérable

**P2, faille de reprise prouvée par inspection.** `lib/github/webhooks.js`, `claimDelivery`, 18–29, crée une livraison unique en état `received`. Une redélivrance n'est reprise que si l'état est `failed`. `processWebhook`, 58–95, ne passe à `processed/failed` qu'au terme du traitement ou de son catch. Si le processus est interrompu après la prise en charge, l'état peut rester `received` indéfiniment ; la redélivrance retourne duplicate.

**Impact :** événement GitHub perdu malgré les nouvelles tentatives. L'HMAC et la déduplication normale sont présents et utiles.

**Correction :** bail de traitement expirant, horodatage/identifiant de tentative, reprise des événements anciens, effets métier idempotents et rétention bornée.

**Test :** interruption entre claim et finish, nouvelle tentative après expiration : reprise unique sans double application.

Le bug d'annulation de synchronisation (libération du lock sans interrompre la tranche qui écrit encore, `lib/github/sync.js:485–573`) est pris en charge par l'audit admin/IA ; harmoniser les deux sous un modèle explicite de job/bail.

### S15 — Le compose PostgreSQL publie le port sur toutes les interfaces hôte

**P2, risque de déploiement, pas exposition constatée.** `storage-server/docker-compose.yml`, 24–25, publie `${POSTGRES_PORT:-5432}:5432`, alors que le port de stockage est lié à localhost à la ligne 7. La configuration du pare-feu, TLS et le déploiement effectif n'ont pas été examinés.

**Correction :** distinguer la configuration locale et production, réseau privé ou tunnel/DB gérée selon le besoin Vercel ; si accès externe intentionnel, règles réseau et TLS explicites. Ne pas annoncer que la base réelle est accessible publiquement.

### Confidentialité de traduction — référence croisée

L’annexe A détaille le constat principal : `app/admin/_ui/AutoTranslate.jsx:83,125–128` déclenche automatiquement la traduction au montage et au blur ; `lib/admin/translate.js` envoie le texte en requête GET à Google puis MyMemory. Il faut réunir traduction et IA sous des fournisseurs/configurations explicites, afficher et contrôler le périmètre transmis, particulièrement pour les brouillons professionnels. Ne pas dupliquer ce finding dans le rapport final.

### Protections déjà présentes à conserver

- Les actions mutantes inspectées appellent `requireAdmin` ou délèguent à une action protégée ; aucun CRUD admin public non authentifié n'a été identifié dans ce périmètre.
- JWT HS256 explicitement fixé, cookies HttpOnly/Secure en production/SameSite Lax, bcrypt, relecture de l'utilisateur et de l'état de révocation.
- Jetons GitHub chiffrés AES-256-GCM avec rotation de clés, PKCE S256, état OAuth lié à l'administrateur, signature HMAC du corps brut webhook, secret du cron comparé en temps constant.
- Les requêtes publiques de projets ont une projection explicite ; la prévisualisation exige une session administrateur. Les failles relevées portent surtout sur la composition de ces garde-fous.
- Les fichiers privés sont séparés du répertoire public et la route média contrôle publication/session/jeton. Validation du type réel des uploads et traitement des captures via Sharp.
- Le service worker admin ne met pas les pages admin/API/RSC privées en cache : seulement éléments statiques et écran générique hors ligne. Rafraîchissement bfcache et mise à jour différée pendant une opération sensible.
- L'import possède une transaction globale et une confirmation de remplacement côté interface.

### Couverture et limites

Lecture complète ou ciblée des chemins : `lib/auth/{session,current-user,actions,throttle,logout,safe-next}.js`, `proxy.js`, `next.config.js`, routes API contact/GitHub cron-webhook-OAuth/media, `lib/github/{crypto,oauth-state,client,discovery,ai-draft,webhooks,sync}.js`, `lib/actions/{projects,project-images,media,settings,push,profile}.js`, recherche des gardes d'auth dans les autres actions, `lib/storage.js`, `storage-server/server.js`, `storage-server/docker-compose.yml`, `lib/db/{projects,media,push}.js`, `lib/project-{editorial,public}.js`, `lib/push/{endpoint,send}.js`, `lib/i18n/localize.js`, service worker et runtime PWA, pages publiques/projet/aperçu et composants média, validations projet/contact, tests auth/GitHub concernés et code installé de l'optimiseur Next.

Les suites globales et l'audit de dépendances sont présentés en section 2. Mes vérifications locales supplémentaires : conservation d'une fermeture `</script>` dans JSON-LD, permissivité de la garde d'URL, lecture totale d'un faux corps de 2 millions de caractères, fuite d'en-tête vers un faux domaine partageant le préfixe uniquement dans `fetch` simulé avec token factice, frontière de révocation à la même seconde, et réintroduction de champs masqués via traduction JSON. Aucun appel de test vers une adresse privée ou vers la production.

Non couvert à l'exécution : déploiement/infrastructure réelle, DB réelle et isolation transactionnelle effective, migrations appliquées, restauration d'une vraie sauvegarde, flux OAuth/mail/push réel, interactions UI authentifiées, inspection de secrets ou analyse de fichiers téléversés réels. Ces limites doivent rester visibles dans la synthèse.


---

## Annexe C — Animations, front public et accessibilité

Référence examinée : `PaterneSeka1/portfolio`, `main`, commit `4ff72eef0f39a29a42a5aed754672bf731d7f859`. Lecture locale du clone, sans modification du dépôt. Ce volet distingue les chemins de code démontrés des scénarios à confirmer visuellement. Une vérification isolée de logique de qualité graphique a été exécutée, ainsi qu'une vérification des exports React/Next installés.

### Conclusion principale

Le système d'animation est déjà beaucoup plus avancé qu'une collection de fade-in. Les scènes sont réellement branchées dans le site public : hero en plusieurs phases, fond shader, projet à la une évoluant par étapes, cartes empilées, bandeaux de vélocité, galerie horizontale et transitions déclarées entre pages. Le prochain chantier doit améliorer la continuité entre ces scènes, la fiabilité des replis et les scénarios clavier/mobile, en réutilisant le kit existant.

La quantité de primitives disponibles n'est pas le problème prioritaire. Ajouter un nouveau moteur, un second smooth-scroll ou une deuxième infrastructure de reveal serait contre-productif.

### Existant à préserver

- `app/[locale]/layout.jsx:63–81` : boot avant première peinture, `MotionProvider profile="showcase"`, `PageTransition`, `MotionObserver`, curseur, Lenis et tonalités.
- `app/_components/Hero.jsx:55–57,119–157` et `HeroShowcase.jsx:38–53,67–145` : scènes GSAP décrites par `seq()`, décomposition du nom, déplacement du portrait, composition de fenêtres et sortie vers les projets.
- `app/[locale]/page.jsx:69–100,105–133` : StickyStory du projet principal, StackedCards, deux bandeaux VelocityMarquee, texte rempli au scroll.
- `app/[locale]/work/page.jsx:37–65` : HorizontalGallery pour les projets mis en avant, défilement horizontal natif sur petit écran.
- `ProjectCards.jsx:99–215,301–389` : narration des études de cas, visuels réels quand disponibles, tilt et liens explicites vers les détails.
- `motion/core/motion.loop.ts:18–46` : phases lecture puis écriture dans une boucle scroll partagée ; suppression des listeners et RAF quand plus d'abonnés.
- `motion/core/motion.velocity.ts:43–89` : vitesse partagée, arrêt au repos et valeurs CSS écrites sur les seuls consommateurs.
- `motion/engines/gsap-adapter.ts:28–43,69–94` : imports dynamiques et contexte GSAP nettoyé au démontage dans le chemin normal.
- `motion/core/MotionProvider.tsx:57–105` : écoute du réglage système et stockage local, niveaux graphiques, adaptation du pin à la largeur.
- `motion/styles/motion.css:107–126,238–258` : mouvement réduit CSS et secours pour les révélations si l'observer ne démarre pas.
- `motion/interactions/CustomCursor.tsx:56–85` : curseur système conservé, décorations sur pointeur souris, champs exclus.
- `motion/scenes/ScrollSequence.tsx:119–134` : correction du focus sur les CTA devenus transparents dans le hero.
- Server Components et SSR de contenu maintenus ; les interactions sont des îlots clients.

### Constats prioritaires prouvés par lecture de code

#### M1 — La bascule du mouvement réduit ne stoppe pas les bandeaux JS

**Priorité : élevée avant enrichissement.**

`motion/text/VelocityMarquee.tsx:52–58` ne lit `data-motion-active` qu'au montage. La boucle `step` (`71–82`) continue à écrire `track.style.transform`; l'effet (`116`) ne dépend ni de `useReducedMotion`, ni du contexte, ni d'une mutation de l'attribut. Les CSS réduites (`motion.css:107–126`) raccourcissent animations/transitions CSS, mais ne bloquent pas une transformation écrite par requestAnimationFrame. `scenes.css:101–103` cache seulement la copie du texte.

**Scénario :** visiter avec animation autorisée, afficher les bandeaux, activer le réglage système « réduire les animations » sans recharger. Le provider coupe le reste du système, mais les deux bandeaux d'accueil peuvent poursuivre leur mouvement. Le scénario inverse reste statique, car l'effet ayant quitté avant montage de la boucle ne redémarre pas.

**Correction :** utiliser l'activation réactive du kit (`useReducedMotion` et, si applicable, les capacités du profil), arrêter RAF/observers/vélocité dans cleanup et retirer la transformation ; recréer uniquement quand autorisé. Respecter les choix d’interface existants pour les préférences de mouvement.

**Validation utile :** comparer les transformations à deux instants après bascule OS et vérifier le retour à un rendu statique ; réactiver puis vérifier la reprise ; naviguer ensuite et contrôler l'absence de boucle orpheline. Le test actuel `showcase-v2.spec.ts:151–163` vérifie uniquement le hero et les attributs globaux.

#### M2 — Menu mobile ouvert puis largeur desktop : écran verrouillé derrière un menu caché

**Priorité : élevée, scénario mobile/rotation.**

`Navbar.jsx:55–75` applique `inert` au main/footer et `overflow:hidden` au document tant que l'état `open` est vrai. Le menu (`261`) et le bouton (`236`) portent `md:hidden`. Aucune écoute du franchissement du breakpoint ne remet `open` à false. Les listeners resize présents (`84–85`, `137–141`) ne font que mesurer la navigation.

**Scénario :** ouvrir le menu en portrait, puis tourner un appareil dont la largeur CSS paysage franchit 768 px, ou agrandir la fenêtre. Le menu et son bouton sont cachés par CSS, mais l'état React reste ouvert : main/footer inertes et scroll bloqué. Escape peut sauver une session avec clavier physique ; il n'est pas un parcours normal sur un téléphone.

**Correction :** fermer le menu dès que la media query desktop devient vraie, restaurer overflow/inert et placer le focus sur une cible encore visible. S'assurer aussi du retour du focus lors des fermetures usuelles.

**Validation utile :** ouvrir à 390 px, passer à 900 px, vérifier menu fermé, main non inert et défilement possible ; revenir au mobile et rouvrir/fermer.

#### M3 — Échec du chunk GSAP sur /work : galerie desktop sans repli natif

**Priorité : élevée pour la robustesse du parcours projets.**

Le boot active `data-pin` avant hydration (`motion.utils.ts:183–194`, layout `64`). `scenes.css:63–79` applique alors grande hauteur, sticky, `overflow:clip` au conteneur et `overflow:visible` à la piste. `HorizontalGallery.tsx:52–91` n'a aucun `onError`. L'adapter absorbe l'erreur par callback optionnel (`gsap-adapter.ts:86–88`).

**Scénario :** ouvrir directement /work sur desktop et faire échouer le chargement de GSAP/ScrollTrigger. Le CSS reste en mode galerie épinglée alors qu'aucun moteur ne translate la piste. Les diapositives suivantes sont hors du viewport et le scroller horizontal natif est désactivé. Le secours du MotionObserver ne rétablit pas le layout de cette galerie.

Le hero a déjà un `onError` (`ScrollSequence.tsx:111–116`) retirant `data-pin`, mais il ne protège pas /work ouvert directement et son retrait global est une solution trop large.

**Correction :** état local de scène (préparation, prêt, échec) et repli local vers le scroller natif en cas d'erreur, délai excessif, moteur indisponible ou perte de capacité. Réserver la hauteur sans rendre le contenu durablement inaccessible. Ne pas dépendre de l'échec d'une autre scène pour libérer l'ensemble de la page.

**Validation utile :** bloquer seulement le chunk optionnel tout en gardant le JS principal et le script de boot, puis parcourir tous les projets. Tester JavaScript complètement désactivé ne couvre pas ce cas.

#### M4 — Cartes empilées : hauteur plafonnée + overflow hidden sans contrôle d'ajustement

**Priorité : moyenne à élevée selon le rendu des données.**

`scenes.css:29–36` active sticky dès que le mouvement est autorisé, puis plafonne chaque carte à `100svh - 6rem - 2rem`, y compris sur petit écran. `ProjectCards.jsx:305–339` contient une image suivie d'un bloc texte en disposition verticale sous 1024 px, dans un article `overflow-hidden` (`307`). Aucune mesure du dépassement, aucune alternative pour faible hauteur et aucune limite liée à la taille réelle du contenu ne désactive l'empilement.

**Conséquence conditionnelle :** en paysage, avec zoom de texte ou titres/résumés longs, le visuel peut occuper la majeure partie de la hauteur autorisée et le texte/lien se retrouver coupé. Les données d'administration et la génération IA rendent la longueur de texte variable. Les commentaires affirmant qu'une carte « always fits the viewport » (`296–299`) ne constituent pas une garantie.

**Correction :** vérifier l'ajustement au viewport et revenir à une liste de hauteur naturelle en cas de manque d'espace ; adapter le visuel et la densité à la hauteur disponible. Ne pas ajouter un scroll interne arbitraire pour cacher le problème. Conserver les textes et les CTA complets.

**Validation utile :** 390×844, 844×390, texte 200 %, titre sur plusieurs lignes, description longue, FR et EN, navigation au clavier sur une carte recouverte.

#### M5 — Capacité WebGL détectée indisponible mais WebGL réautorisé

**Priorité : moyenne. Vérification de logique exécutée.**

`motion.quality.ts:51` renvoie balanced quand `signals.webgl === false`, puis `qualitySettings("balanced", showcase, signals)` (`63–64`) renvoie `webgl: caps.webgl`, donc true. La détection n'est pas respectée par le résultat utilisé par `ShaderBackground` (`51`).

Commande exécutée dans le clone :

```sh
node --input-type=module - <<'JS'
import { detectQuality, qualitySettings } from './app/_components/motion/core/motion.quality.ts';
import { motionProfiles } from './app/_components/motion/core/motion.config.ts';
const profile = motionProfiles.showcase;
const signals = { motionAllowed: true, webgl: false, cores: 8, memory: 8, width: 1440, finePointer: true };
const tier = detectQuality(signals, profile);
console.log(JSON.stringify({signals, tier, settings: qualitySettings(tier, profile, signals)}, null, 2));
JS
```

Sortie utile exacte :

```json
{
  "signals": {"motionAllowed":true,"webgl":false,"cores":8,"memory":8,"width":1440,"finePointer":true},
  "tier":"balanced",
  "settings":{"quality":"balanced","webgl":true,"dprMax":1.25,"particles":0.5,"pin":true,"smoothScroll":true}
}
```

**Correction :** calculer l'autorisation WebGL depuis le profil, le niveau ET la capacité détectée. Conserver balanced pour les animations non WebGL si approprié ; ne pas dégrader tout l'appareil inutilement. Ajouter un test de ce cas précis.

#### M6 — Restauration du contexte WebGL invisible et cleanup d'initialisation incomplet

**Priorité : moyenne, cas de perte de contexte ou erreur GPU.**

`ShaderBackground.tsx:78–81` met `ready=false` à la perte du contexte ; il ne le repasse true qu'à la création initiale. `webgl-adapter.ts:158–164` restaure le contexte et relance la boucle, sans callback de restauration exposé pour remettre ready à true. Le canvas reste donc masqué par `scenes.css:143–149`, bien que le moteur puisse de nouveau dessiner. Même schéma dans `LiquidImage.tsx:92–95`.

En outre, `webgl-adapter.ts:173–177` retourne un `destroy()` vide si init échoue. Les ressources créées avant une erreur de compilation/link/texture ne passent pas par le cleanup normal (`191–205`).

**Correction :** lifecycle explicite et idempotent init/ready/lost/restored/error/destroy, callback onRestored/onReady, cleanup des ressources partiellement initialisées. Repli CSS permanent si restauration impossible ; aucun canvas transparent en boucle inutile.

### Vérifications ciblées encore nécessaires, ne pas présenter comme bugs reproduits

#### Galerie desktop au clavier

La galerie épinglée repose sur une transformation GSAP et un parent `overflow:clip` (`scenes.css:67–79`). Elle rend la piste focusable (`HorizontalGallery.tsx:104–109`), mais ne synchronise pas le focus d'un lien hors écran avec l'avancement vertical/GSAP. Contrairement au hero, aucun focus handler n'existe pour ce parcours. Le test (`showcase-v2.spec.ts:113–114`) vérifie uniquement que le premier lien est attaché au DOM, pas qu'il est visible ou atteignable au clavier.

Tester Tab/Shift+Tab à travers tous les projets et ouvrir/retourner depuis le dernier. Si un lien reçoit le focus hors écran, assurer son exposition par déplacement coordonné ou repli au layout natif pour ce mode d'interaction. Ne pas considérer `tabIndex=0` comme une validation suffisante.

#### Transitions de pages : ne pas confondre attribut et animation

`PageTransition.jsx:7,44–47` utilise React.ViewTransition et tombe en simple children si absent. Les tests `showcase-v2.spec.ts:138–147` vérifient seulement `data-page-transition=circle`, changement d'URL en moins de 5 s, puis retour arrière. Cela ne prouve ni l'animation circulaire ni le morphing des images.

Vérification locale des bibliothèques installées :

```text
react 19.2.0: ViewTransition undefined ; unstable_ViewTransition undefined
next/dist/compiled/react 19.3.0-canary-52684925-20251110: ViewTransition symbol
next/dist/compiled/react-experimental 19.3.0-experimental-52684925-20251110: ViewTransition symbol
```

**Éviter un faux positif :** Next App Router alias React vers sa version compilée (`node_modules/next/dist/build/create-compiler-aliases.js:242–255`), donc l'absence sur le paquet `react` nu ne prouve PAS l'absence dans le site construit. `next.config.js:22–26` n'active pas `experimental.viewTransition`, mais le canal canary embarqué possède déjà l'export. Le constat certain ici est l'insuffisance du test de rendu, pas « transitions cassées ».

Valider route normale, carte→détail, détail→suivant, retour navigateur, liens clavier, changement FR/EN, reduced motion et navigateur sans support. Inspecter la transition réelle / capture temporelle, pas seulement un attribut.

#### Lenis / budgets d'animation

`smooth-scroll.tsx:39–43` maintient un RAF continu sur toutes les routes publiques où la qualité autorise Lenis. Ce choix peut être normal pour ce moteur ; il ne faut pas annoncer que toute la page a « zéro boucle au repos » sous prétexte que la boucle scroll custom s'arrête. L'import Lenis (`34–60`) n'a pas de catch et `sync()` n'est pas appelé immédiatement après la création ; les erreurs de chunk et un scroll lock déjà actif à ce moment méritent un repli natif explicite. Pas de mesure CPU actuelle tirée de cette seule lecture.

### Documentation : valeur historique et contradictions

- README.md:45 décrit encore « Mouvement (aucune bibliothèque) » et le chemin adaptateur historique. package.json:25,27 et les imports prouvent la présence actuelle de GSAP/ScrollTrigger/Lenis. Mettre cette section à jour.
- V2_IMPLEMENTATION_REPORT.md:3 parle de « aucun push, aucune fusion, aucun déploiement ». Il s'agit de l'état historique de la branche d'implémentation ; les fichiers sont aujourd'hui dans main. Dater et étiqueter le rapport historique, produire un état actuel distinct et bref.
- V2_PERFORMANCE_REPORT.md:3–4 précise les conditions : ancien build, base locale, Chromium headless sous WSL, GPU logiciel. Ces chiffres ne sont PAS les performances de production du 11 décembre.
- La même source:29,55 documente déjà une régression de défilement dans ce laboratoire (p95 accueil 67 ms ; 35 % de frames >20 ms). Elle suggère de vérifier sur matériel réel plutôt que d'affirmer une fluidité universelle. INP non mesuré (`52`).
- V2_ACCESSIBILITY_REPORT.md:28–30 annonce explicitement comme non vérifiés Safari/Firefox, lecteurs d'écran, appareils physiques et zoom texte 200 %. Il ne faut pas convertir les succès axe historiques en déclaration de conformité complète.
- V2_VISUAL_TEST_REPORT.md:61 précise que la transition circulaire a été vérifiée via attribut/navigation, pas image par image en production.
- V2_IMPLEMENTATION_REPORT.md:28,78 mentionne absence de captures à l'époque. Ne pas répéter cette absence comme état actuel sans regarder les données/live actuels.

### Clauses à intégrer au prompt d'amélioration

1. Auditer l'existant au commit de départ, faire l'inventaire des scènes réellement utilisées et conserver le Motion Kit, ses tokens, profils, observer, boucle lecture/écriture, adaptateurs GSAP/WebGL/Lenis et son registre. Ne pas installer un autre framework d'animation par défaut.
2. Corriger M1–M3 avant d'ajouter de nouveaux effets. Corriger la lisibilité des scènes M4 et les incohérences WebGL M5–M6 dans la même phase de stabilisation.
3. Créer une chorégraphie d'ensemble : identifier le rôle de chaque écran, le point d'entrée/sortie de la scène, les éléments qui persistent et la transition vers la suivante. Réutiliser la capture réelle d'un projet pour assurer la continuité hero→projet vedette→étude de cas lorsque les contenus s'y prêtent.
4. Faire évoluer les transitions existantes vers une continuité cohérente, avec un shared element réellement vérifié, une navigation sans délai artificiel, une restauration correcte de scroll/focus, un comportement stable sur retour/avance et un fallback instantané.
5. Enrichir le mobile comme un parcours propre : mouvements plus courts, visuels lisibles, gestes natifs, aucun pin imposé à un viewport bas, aucun texte amputé pour respecter une carte. Montrer l'effet sur vrais projets plutôt que seulement dans Motion Lab.
6. Définir des responsabilités de propriétés animées : une seule couche contrôle transform/opacity d'un élément à un instant donné ; utiliser des wrappers dédiés pour combiner récit scroll et hover sans concurrence de moteurs.
7. Centraliser le cycle de vie commun des animations continues : activation par préférence, qualité, visibilité, pause, erreur, réactivation et démontage. Une animation refusée ou hors écran ne doit pas continuer des écritures DOM/GPU inutiles.
8. Conserver la suppression du sélecteur public de mouvement si c'est bien une décision utilisateur ; suivre correctement le système en direct. Garder les paramètres détaillés au laboratoire et dans les outils de développement.
9. Garder contenu SSR et fallback lisible dans trois cas distincts : sans JS, boot exécuté mais hydration interrompue, moteur optionnel en erreur. Le travail sur CLS ne doit pas rendre une scène bloquée inaccessible.
10. Valider avec scénarios utiles : bascule reduce pendant animation, rotation menu ouvert, galerie intégralement au clavier, cartes longues/zoom 200 %, réseau lent et chunk GSAP manquant, contexte WebGL perdu/restauré, dix allers-retours de navigation, FR/EN.
11. Établir des mesures actuelles avec environnement documenté et comparaison à une référence reproductible : chargement, entrée des scènes, scroll, interaction, mémoire après navigations. Utiliser les anciens rapports comme historique seulement ; aucun score ni gain ne doit être inventé.
12. Mettre à jour README et docs d'architecture avec limites réellement restantes. Livrer captures/vidéo avant/après sur les mêmes parcours et un rapport des validations exécutées ; ne pas annoncer une animation comme faite sur la seule présence d'un composant ou d'un attribut.

### Couverture des fichiers examinés

Lecture du code de : layout et accueil publics, work et partie haute de la fiche projet, Navbar, Hero, HeroShowcase, ProjectCards, ProductFrames, zones pertinentes globals.css ; MotionProvider, Preferences, config, utils, quality, loop, velocity, Observer ; hooks useMotion/useInViewport/usePageVisibility ; adaptateurs GSAP/Lenis/WebGL ; ScrollSequence, StackedCards, HorizontalGallery, ScrollScene, StickyStory, ToneShift ; ShaderBackground, ParticleField, AuroraBackground, LiquidImage ; VelocityMarquee, CustomCursor, HolographicCard, MagneticButton ; CSS motion/scenes/transitions ; package.json et next.config.js ; tests E2E motion/showcase ; rapports V2 implémentation/accessibilité/performance/visuel et README. Inventaire des autres primitives et imports effectué.

Pas de prétention de revue exhaustive ligne par ligne de l'ensemble des 47 entrées du laboratoire, pas de mesures navigateur réalisées par ce sous-audit, aucune modification de source.


---

## Annexe D — Référence Slase et habillages événementiels

### Ce qui a été observé

La page [slase.dev/fr](https://www.slase.dev/fr) a été examinée dans le navigateur. Elle présente une intro graphique avec possibilité de passer, un hero avec portrait, une navigation compacte et des CTA vers projets/contact. Les changements d’ambiance accompagnent les sections. Ce rythme donne une identité à la visite ; pour Paterne, il peut inspirer les enchaînements du Motion Kit déjà présent.

Les ressources publiques confirment un catalogue saisonnier : standard, Noël, Saint-Valentin, Pâques et indépendance. Les directions visuelles et saisons sont séparées ; le provider assemble des ressources par emplacement. La page reçue déclare `season: none` tout en utilisant des logos Noël dans ses médias standards. Le bonnet visible ne prouve donc pas l’activation automatique d’une saison. Source : [configuration publique](https://www.slase.dev/_next/static/immutable/chunks/0v5_ja0f09jgs.js).

Le code prévoit neige, pétales, confettis et collecte de deux œufs. Les confettis d’indépendance se retirent après 3 800 ms. Les CSS limitent les décors sur mobile et retirent les particules en mouvement réduit. Sources : [composants saisonniers](https://www.slase.dev/_next/static/immutable/chunks/1rmx8_3d1k0i-.js), [styles saisonniers](https://www.slase.dev/_next/static/immutable/chunks/3gm593jua20rd.css).

**Le calendrier d’activation et son administration n’ont pas été vérifiés.** Le code public examiné ne suffit pas à attester leur fonctionnement côté serveur. L’automatisation décrite dans notre prompt est une exigence proposée pour ton portfolio. Aucun compte, calendrier privé, cron ou panneau admin de Slase n’a été consulté.

### Ce que je recommande de transposer

Les propositions suivantes sont une adaptation à ton dépôt, et ne décrivent pas des fonctionnalités internes supposées de Slase.

| Principe | Application à Paterne |
|---|---|
| Identité reconnaissable | Garder le nom, la palette, les typographies et les vrais projets ; limiter la variation saisonnière aux accents et décors |
| Ambiance distribuée | Relier hero, séparateurs, titres et contact avec quelques motifs cohérents |
| Mouvement utile | Renforcer les transitions entre sections et la continuité carte → étude de cas |
| Décoration par emplacement | Définir des emplacements stables et validés ; éviter des conditions de date dispersées dans chaque composant |
| Interaction facultative | Une surprise discrète peut être envisagée ensuite ; conserver les projets et le contact comme parcours principal |
| Adaptation mobile | Densité légère, pas d’ornement devant les textes/CTA, gestes et focus préservés |
| Contrôle éditorial | Créer ton propre calendrier, ses règles, priorités, prévisualisations et dérogations dans PS Admin |

Une intro plein écran supplémentaire n’est pas nécessaire pour obtenir cette cohérence. Ton hero possède déjà une narration au scroll. La meilleure évolution est de connecter cette narration au premier projet, puis à ses détails, et de laisser les thèmes enrichir l’ensemble sans ajouter une attente.

### Contrat fonctionnel proposé pour les événements

Le thème de base fonctionne toute l’année. Un événement actif fournit une palette limitée, des médias autorisés par emplacement, un message FR/EN éventuel et un niveau de décor. Un registre dans le code définit les effets disponibles ; l’admin gère leurs données, jamais du code exécutable.

L’admin propose un calendrier, un aperçu à une date simulée, une liste de conflits, la raison du thème courant et la prochaine transition. Le fonctionnement automatique s’appuie sur un résolveur pur avec horloge injectée et fuseau `Africa/Abidjan` configurable. Plages ponctuelles, récurrences annuelles et Pâques calculé ou renseigné pour chaque année doivent être pris en charge. Une période peut traverser le 31 décembre.

Un seul habillage global gagne selon une priorité et un départage stables. Une désactivation générale ramène au normal ; une dérogation temporaire affiche son expiration et reprend ensuite le calendrier. Le rendu serveur et l’hydratation partagent la décision ; le cache respecte la prochaine frontière. L’aperçu admin ne modifie ni la date du système ni le rendu public.

Prévoir au départ normal, Noël, Nouvel An, Pâques et événement personnalisé. Les autres fêtes restent des choix éditoriaux. Les illustrations sont originales ou déjà autorisées ; aucun logo, avatar, décor ou personnage de Slase n’est repris.

### Vérification et limites

L’analyse de code public couvre le HTML, les seize scripts initiaux et quatre feuilles CSS référencés dans ce HTML. Les trois ressources citées ci-dessus ont été récupérées avec HTTP 200 ; elles constituent des éléments livrés au navigateur, pas le dépôt source complet. Un dépôt public correspondant au portfolio n’a pas été identifié lors de cette recherche ; cela ne prouve pas son absence.

Empreintes SHA-256 des ressources du 11 décembre 2026 :

- Configuration : `83107882017356355060d9f178bd8076d488bb470f95a7129c0fdcb97962887f`.
- Composants : `74ee3f7acee2eaa55c914e286299426df5aadf4393e4ccacc8cb6451b73867f7`.
- Styles : `10f13c2a417b38f6be711cc11c087fec776db269f2fa0115f69a5c1924e91d02`.

Les scénarios de validation du prompt portent sur les frontières de dates, le changement d’année, les priorités, l’expiration manuelle, le cache, l’aperçu isolé, le mouvement réduit en cours de visite et le coût réel de chaque thème. Aucun niveau de performance ni conformité globale n’est attribué à Slase sur la seule lecture de son code.
