# MISSION — TRANSFORMATION DE L'ADMINISTRATION DU PORTFOLIO EN APPLICATION PWA

## 1. Rôle

Agis comme une équipe senior composée des expertises suivantes :

- Senior Full Stack Engineer.
- Expert Next.js et React.
- Expert Progressive Web Apps.
- Mobile UI/UX Designer.
- Software Architect.
- Expert en cybersécurité.
- DevOps Engineer.
- QA Engineer.
- Expert en accessibilité et performances web.

Adopte une approche professionnelle, critique, méthodique et orientée résultats.

Ne te limite pas à produire un audit, une maquette ou des recommandations. Réalise concrètement l'implémentation, les tests, les corrections et la documentation.

---

## 2. Contexte du projet

Tu interviens sur mon portfolio personnel :

https://github.com/PaterneSeka1/portfolio

L'architecture identifiée lors du précédent audit repose sur :

- Next.js 16 avec App Router.
- React 19.
- Tailwind CSS 4.
- TypeScript et JavaScript.
- Prisma 7.8.
- PostgreSQL.
- Server Actions et Route Handlers.
- Authentification JWT avec cookies httpOnly.
- Vérification administrateur via `requireAdmin`.
- React Hot Toast.
- Lucide React.
- React Hook Form.
- Zod.
- Playwright.
- Axe.
- Déploiement documenté sur Vercel.
- Service de stockage distant dans `storage-server/`.
- Portfolio public bilingue FR/EN.

Vérifie l'état réel de ces technologies dans la branche de travail avant toute implémentation.

Mon portfolio possède déjà une administration complète.

Je souhaite désormais pouvoir installer cette administration sur mon téléphone et mon ordinateur comme une véritable application, sans rendre le portfolio public lui-même installable en tant que PWA.

---

## 3. Objectif principal

Transformer exclusivement les éléments suivants en PWA :

- La page de connexion administrateur.
- Le tableau de bord administrateur.
- La gestion des réalisations.
- La gestion des expériences.
- La gestion des expertises.
- La gestion des technologies.
- La gestion du profil.
- La gestion du CV.
- La médiathèque.
- La gestion des messages.
- Le référencement.
- Les paramètres.
- La future intégration GitHub.
- Toutes les autres fonctionnalités administratives existantes.

Le portfolio public doit rester un site web classique.

Les visiteurs ne doivent pas être invités à installer mon administration lorsqu'ils consultent mon portfolio.

Je veux pouvoir ouvrir l'administration directement depuis une icône sur mon téléphone, sans passer par mon navigateur habituel ni saisir manuellement l'URL.

---

## 4. Organisation des travaux en parallèle

Plusieurs évolutions du portfolio sont prévues ou peuvent être en cours.

### Chantier 1 — Animations

Fichier :

`../motion/ANIMATIONS.md`

Branche :

`feature/immersive-motion-design`

Objectifs :

- Expérience immersive.
- Animations avancées.
- Paterne Motion Kit.
- Amélioration du portfolio public.

### Chantier 2 — Synchronisation GitHub

Fichier prévu :

`docs/github/GITHUB_SYNC_IMPLEMENTATION.md`

Branche prévue :

`feature/github-project-sync`

Objectifs :

- Détection automatique des dépôts.
- Détection des projets collaboratifs.
- Import des métadonnées.
- Gestion des captures.
- Validation et publication.

### Chantier 3 — Administration PWA

Créer une branche dédiée :

`feature/admin-pwa`

Cette mission doit pouvoir avancer indépendamment des deux autres.

Avant de commencer :

- Vérifier `git status`.
- Examiner toutes les branches locales et distantes.
- Vérifier les travaux non fusionnés.
- Identifier les conflits potentiels.
- Lire les fichiers de spécifications disponibles.
- Choisir une branche de référence cohérente.
- Utiliser un Git worktree indépendant lorsque nécessaire.

Ne jamais écraser les travaux d'une autre session.

Ne jamais effectuer de reset destructif.

Ne pas fusionner automatiquement dans `main`.

Ne pas déployer en production sans mon autorisation.

---

## 5. Audit préalable obligatoire

Examiner notamment :

- L'architecture Next.js.
- Les layouts.
- Les routes administratives.
- La véritable route de connexion administrateur.
- Le fichier `proxy.js` ou son équivalent.
- Les mécanismes d'authentification.
- Les Server Actions.
- Les Route Handlers.
- Les cookies.
- La durée des sessions.
- Le responsive actuel.
- La sidebar.
- Les composants de navigation.
- Les formulaires.
- Le système de notifications.
- Les mécanismes d'upload.
- Le stockage distant.
- Les mécanismes de cache.
- Les métadonnées.
- Les icônes et ressources de marque.
- Les éventuels manifests ou Service Workers existants.
- Les configurations de production.
- Les tests.

Identifier les problèmes par priorité :

- P0 : critique.
- P1 : important.
- P2 : amélioration.
- P3 : facultatif.

Ne pas supposer que les fonctionnalités décrites dans le README fonctionnent correctement sans les vérifier.

Conserver des captures de l'administration actuelle sur desktop et mobile avant les modifications.

---

# PARTIE I — ARCHITECTURE PWA

## 6. Périmètre strict de la PWA

La PWA doit être limitée au périmètre administratif.

| Route | PWA |
|---|---|
| `/` | Non |
| `/work` | Non |
| `/work/[slug]` | Non |
| `/expertise` | Non |
| `/about` | Non |
| `/contact` | Non |
| `/en/*` | Non |
| `/admin` | Oui |
| Page de connexion admin | Oui |
| `/admin/*` | Oui |

Vérifier les véritables routes existantes.

Le manifest ne doit être référencé que dans les layouts ou pages administratives.

Le Service Worker ne doit pas être enregistré par le layout public.

Vérifier que les métadonnées Next.js ne propagent pas involontairement le manifest vers le site public.

Ne pas créer un manifest global à la racine si cela rend le portfolio public installable.

Tenir compte des limitations propres aux navigateurs : l'absence de manifest public ne peut pas empêcher un utilisateur de créer manuellement un raccourci vers un site web.

L'objectif est que seule l'administration soit proposée et configurée comme une véritable application PWA dédiée.

## 7. Architecture recommandée

Conserver une seule application Next.js.

Ne pas créer :

- Une deuxième application frontend.
- Une application React Native.
- Une application Flutter.
- Une nouvelle API.
- Une deuxième base de données.
- Un nouveau système d'authentification.
- Un microservice uniquement pour la PWA.

Étudier une architecture équivalente à :

```text
app/
├── [locale]/
│   └── Portfolio public
├── admin/
│   ├── layout
│   ├── manifest
│   ├── login/
│   ├── dashboard/
│   ├── offline/
│   └── Modules administratifs
└── api/
    └── Notifications et services nécessaires

public/
└── admin/
    ├── sw.js
    └── icons/

lib/
└── pwa/
```

Cette arborescence est indicative.

Adapter les chemins à l'architecture réelle du dépôt.

Ne pas déplacer inutilement les fichiers existants.

## 8. Manifest dédié

Créer un manifest spécifique à l'administration.

Configuration indicative :

```json
{
  "id": "/admin/",
  "name": "Paterne SEKA — Administration",
  "short_name": "PS Admin",
  "start_url": "/admin/",
  "scope": "/admin/",
  "display": "standalone",
  "orientation": "any",
  "theme_color": "#133A7C",
  "background_color": "#0D1B2A",
  "lang": "fr"
}
```

Adapter les couleurs aux véritables paramètres de marque.

Vérifier impérativement :

- Les redirections Next.js.
- La configuration `trailingSlash`.
- Le comportement de `/admin` et `/admin/`.
- La route de connexion.
- Le périmètre de navigation.
- Le comportement des callbacks GitHub.
- La stabilité de l'identifiant de l'application.

L'URL finale après redirection doit rester compatible avec le scope choisi.

Ne pas élargir le scope à `/` simplement pour contourner un problème de redirection.

## 9. Installation

Permettre l'installation sur les plateformes compatibles :

- Android.
- iOS.
- Windows.
- macOS.
- Linux.

Gérer les différences entre :

- Chrome.
- Edge.
- Safari.
- Les autres navigateurs compatibles.

Prévoir un bouton « Installer l'application » dans l'administration lorsque l'installation est disponible.

Sur iOS, proposer des instructions adaptées à l'ajout sur l'écran d'accueil lorsque nécessaire.

Ne pas afficher le bouton lorsque :

- L'application est déjà installée.
- Le navigateur ne permet pas l'installation via le mécanisme utilisé.
- Le contexte est inadapté.

Ne pas afficher de popup d'installation intrusive à chaque connexion.

Ne jamais déclencher une demande d'installation sur les pages publiques.

---

# PARTIE II — IDENTITÉ VISUELLE

## 10. Identité de l'application

Nom proposé :

**PS Admin**

Nom complet :

**Paterne SEKA — Administration**

Créer une identité cohérente avec mon portfolio.

Conserver :

- Le monogramme PS.
- Les couleurs de marque.
- Les typographies.
- Le design system existant.

L'application doit avoir sa propre identité administrative, sans dénaturer celle du portfolio.

## 11. Icônes

Créer les ressources nécessaires :

- Icône 192 × 192.
- Icône 512 × 512.
- Icônes maskable adaptées.
- Apple Touch Icon.
- Ressources complémentaires si nécessaires.

Réutiliser le véritable logo ou monogramme présent dans le dépôt.

Ne pas utiliser des icônes génériques de Next.js.

Vérifier le rendu :

- Sur écran d'accueil Android.
- Sur écran d'accueil iOS.
- Dans les interfaces d'applications installées sur ordinateur.
- Avec les différents masques appliqués par les systèmes.

Ne pas étirer le logo.

Respecter les zones de sécurité des icônes maskable.

## 12. Écran de lancement

Prévoir une expérience de lancement soignée.

Lorsque le système le permet, utiliser les couleurs et icônes du manifest.

Pour les états de chargement internes, prévoir :

- Monogramme PS.
- Transition légère.
- Skeleton ou indicateur adapté.
- Vérification de session.

Ne pas ajouter un écran de chargement artificiellement long.

Ne pas imposer une animation de plusieurs secondes à chaque ouverture.

---

# PARTIE III — AUTHENTIFICATION ET SÉCURITÉ

## 13. Authentification existante

Conserver intégralement le système actuel :

- Compte administrateur.
- Mot de passe.
- JWT.
- Cookies httpOnly.
- Vérifications côté serveur.
- `requireAdmin`.
- Protection des routes.

Je ne veux pas avoir deux comptes ou deux mots de passe pour le même portfolio.

Le compte utilisé dans le navigateur doit être le même que celui utilisé dans la PWA.

Ne pas remplacer l'authentification existante par GitHub OAuth.

La connexion GitHub destinée à synchroniser les projets doit rester indépendante.

## 14. Parcours de connexion

Lorsque j'ouvre l'application :

1. Vérifier la session existante côté serveur.
2. Si elle est valide, afficher l'administration.
3. Si elle est expirée, afficher la connexion.
4. Après authentification, revenir vers la page administrative demandée lorsque cela est sécurisé.
5. En cas de déconnexion, revenir immédiatement à la connexion.

Vérifier le comportement avec :

- Une session valide.
- Une session expirée.
- Une première installation.
- Une réinstallation.
- Une ouverture après plusieurs jours.
- Une ouverture depuis une notification.
- Une perte de connexion Internet.

Ne pas considérer l'installation de la PWA comme une preuve d'authentification.

Ne pas supposer que les sessions navigateur et PWA sont toujours partagées sur tous les systèmes.

## 15. Persistance de la session

Étudier la configuration actuelle de la durée de session.

Permettre une expérience confortable sans réduire excessivement la sécurité.

Si nécessaire, proposer une option sécurisée « Se souvenir de moi ».

Ne jamais :

- Stocker le mot de passe.
- Stocker les tokens dans `localStorage`.
- Créer une session permanente sans expiration.
- Désactiver les vérifications serveur.
- Contourner l'authentification hors ligne.

Prévoir une gestion cohérente de la révocation et de la déconnexion.

## 16. Authentification biométrique optionnelle

Étudier la possibilité d'ajouter ultérieurement des passkeys avec WebAuthn.

Cela pourrait permettre une connexion via :

- Empreinte digitale.
- Face ID.
- Windows Hello.
- Autres mécanismes compatibles.

Cette fonctionnalité doit rester optionnelle.

Elle ne doit pas remplacer obligatoirement le mot de passe.

Ne pas développer une fausse authentification biométrique locale.

Ne pas retarder la PWA principale pour cette fonctionnalité.

---

# PARTIE IV — SERVICE WORKER ET CACHE

## 17. Service Worker dédié

Créer un Service Worker dont le périmètre est exclusivement administratif.

Il devra être enregistré uniquement depuis l'administration.

Vérifier son emplacement et son scope réel.

Ne pas utiliser `Service-Worker-Allowed: /` sans justification.

Ne pas intercepter ou modifier les navigations publiques du portfolio.

Attention : un Service Worker contrôlant une page administrative peut également recevoir les requêtes de ressources émises par cette page. Le scope seul ne suffit donc pas à garantir la confidentialité.

Mettre en place une politique explicite de traitement des requêtes.

Privilégier une implémentation légère.

Étudier les solutions natives ou les bibliothèques compatibles avec Next.js 16.

Ne pas installer automatiquement un ancien plugin PWA incompatible avec App Router, Turbopack ou l'architecture actuelle.

## 18. Stratégie de cache

La sécurité des données administratives est prioritaire.

| Ressource | Stratégie |
|---|---|
| Icônes PWA | Cache autorisé |
| Ressources statiques publiques versionnées | Cache autorisé |
| Page hors ligne générique | Cache autorisé |
| Pages administratives authentifiées | Network only |
| Authentification | Network only |
| Server Actions | Network only |
| Réponses RSC sensibles | Network only |
| API administratives | Network only |
| Messages privés | Network only |
| Métadonnées GitHub privées | Network only |
| Captures privées | Network only |
| Tokens | Jamais mis en cache |
| Publication | Network only |

Utiliser une liste explicite des ressources autorisées dans le cache.

Ne jamais mettre automatiquement en cache toutes les requêtes GET.

Ne jamais utiliser une stratégie générale de type stale-while-revalidate sur les pages administratives privées.

Vérifier les particularités Next.js :

- RSC.
- Flight responses.
- Prefetch.
- Router Cache.
- Server Actions.
- Optimisation des images.
- Cache serveur.
- CDN.

L'application ne doit jamais afficher les données d'une ancienne session après une déconnexion.

## 19. Mode hors ligne

Je ne souhaite pas, dans cette première version, un mode hors ligne intégral.

L'administration doit principalement être une application connectée.

En l'absence d'Internet, afficher une interface générique élégante indiquant :

- L'absence de connexion.
- L'impossibilité d'accéder aux données administratives.
- Un bouton « Réessayer ».
- Un retour automatique ou contrôlé lorsque la connexion revient.

Ne pas afficher de données privées enregistrées précédemment.

Ne pas permettre :

- La connexion hors ligne.
- La synchronisation GitHub hors ligne.
- La publication hors ligne.
- L'envoi de fichiers hors ligne.
- La consultation non authentifiée des données privées.

Une éventuelle préparation locale de brouillons pourra être étudiée ultérieurement avec des garanties de sécurité adaptées.

## 20. Mise à jour de la PWA

Prévoir une gestion propre des nouvelles versions.

Lorsque l'application a été mise à jour :

- Détecter le nouveau Service Worker.
- Informer discrètement l'utilisateur si nécessaire.
- Proposer un rechargement.
- Préserver les modifications en cours.
- Éviter les rechargements forcés pendant un formulaire ou un upload.

Versionner les caches.

Nettoyer les anciens caches appartenant à la PWA administrative.

Ne pas supprimer les caches appartenant à d'autres fonctionnalités du même domaine.

Éviter les problèmes de compatibilité entre un ancien client et une nouvelle version du serveur.

Je ne veux pas avoir à désinstaller et réinstaller l'application après chaque déploiement.

---

# PARTIE V — REFONTE MOBILE DE L'ADMINISTRATION

## 21. Vision UX

Je veux une véritable expérience d'application mobile.

Il ne suffit pas de rendre l'administration actuelle installable si son interface reste conçue uniquement pour ordinateur.

L'expérience doit être :

- Moderne.
- Premium.
- Fluide.
- Simple.
- Rapide.
- Responsive.
- Accessible.
- Cohérente avec mon portfolio.

Éviter les informations inutiles et les interfaces surchargées.

## 22. Navigation desktop

Conserver ou améliorer la sidebar actuelle.

Prévoir :

- Navigation fixe.
- État actif identifiable.
- Repli lorsque pertinent.
- Organisation logique des modules.
- Accès rapide aux fonctionnalités importantes.

Le mode desktop doit rester adapté à une utilisation intensive.

## 23. Navigation mobile inférieure

Sur smartphone, remplacer la sidebar permanente par une Bottom Navigation Bar fixe.

Organisation recommandée :

1. Accueil.
2. Projets.
3. Médias.
4. Messages.
5. Plus.

Le menu « Plus » doit donner accès aux autres fonctionnalités :

- Expériences.
- Expertises.
- Technologies.
- Profil.
- CV.
- Référencement.
- Paramètres.
- GitHub.
- Notifications.
- Déconnexion.

Adapter cette organisation aux véritables fonctionnalités existantes.

Les boutons doivent posséder :

- Une icône.
- Un libellé court.
- Un état actif.
- Une animation discrète.
- Une zone tactile confortable.

Utiliser Lucide React.

Ne pas installer une nouvelle bibliothèque d'icônes sans nécessité.

Ne pas utiliser une sidebar réduite à quelques pixels sur mobile.

## 24. Safe Areas

Gérer correctement les zones de sécurité des appareils.

Prendre en compte :

- Les encoches.
- Les barres système.
- Les indicateurs d'accueil iOS.
- Le clavier virtuel.
- Les écrans à coins arrondis.

Utiliser les mécanismes CSS appropriés :

- `env(safe-area-inset-top)`
- `env(safe-area-inset-bottom)`
- Unités dynamiques de viewport.

La navbar inférieure ne doit jamais masquer le contenu ni les boutons de formulaire.

Ne pas désactiver arbitrairement le zoom utilisateur.

## 25. Tableau de bord mobile

Le tableau de bord doit afficher uniquement les informations utiles :

- Réalisations publiées.
- Nouveaux projets détectés.
- Brouillons.
- Messages non lus.
- Éléments nécessitant mon intervention.
- Dernière synchronisation GitHub.

Prévoir des accès rapides vers :

- Synchroniser GitHub.
- Ajouter des captures.
- Consulter les nouveaux projets.
- Consulter les messages.
- Prévisualiser un projet.

Éviter les graphiques décoratifs sans valeur opérationnelle.

## 26. Formulaires mobiles

Tous les formulaires doivent être adaptés aux petits écrans.

Prévoir :

- Champs facilement accessibles.
- Labels visibles.
- Messages d'erreur compréhensibles.
- Clavier adapté au type de champ.
- Boutons d'action correctement positionnés.
- Sections repliables pour les longs formulaires.
- Enregistrement fiable.
- Protection contre la perte des modifications.

Lorsqu'un formulaire est long, prévoir une action principale facilement accessible sans masquer le contenu.

Les formulaires existants doivent conserver leurs validations Zod et React Hook Form lorsque ces outils sont utilisés.

## 27. Tableaux et listes

Adapter les tableaux administratifs au mobile.

Lorsque nécessaire, transformer les lignes complexes en cartes compactes.

Conserver :

- Recherche.
- Filtres.
- Pagination.
- Tri.
- Actions contextuelles.

Éviter les débordements horizontaux globaux.

Ne pas afficher des dizaines de colonnes illisibles sur téléphone.

## 28. Gestes et interactions

Étudier des interactions adaptées au mobile :

- Rafraîchissement manuel.
- Glisser-déposer lorsque pertinent.
- Bottom sheets.
- Panneaux contextuels.
- Fermeture accessible des dialogues.
- Retour naturel entre les pages.

Ne pas introduire de gestes obligatoires sans alternative accessible.

Préserver le fonctionnement natif du bouton retour.

---

# PARTIE VI — GESTION DES PROJETS DEPUIS LA PWA

## 29. Compatibilité avec la synchronisation GitHub

La PWA devra être compatible avec la mission décrite dans `docs/github/GITHUB_SYNC_IMPLEMENTATION.md` lorsqu'elle sera disponible.

Ne pas réimplémenter le moteur de synchronisation si celui-ci est développé dans une autre branche.

Préparer une interface administrative capable d'accueillir :

- Les nouveaux projets personnels.
- Les projets collaboratifs.
- Les contributions externes.
- Les projets professionnels.
- Les brouillons.
- Les projets à valider.
- Les projets publiés.
- Les projets ignorés.

Le parcours mobile cible est :

1. Recevoir une notification.
2. Ouvrir PS Admin.
3. Consulter le projet détecté.
4. Vérifier les informations.
5. Ajouter les captures depuis le téléphone.
6. Prévisualiser.
7. Valider la publication.

Aucun projet ne doit être publié automatiquement.

## 30. Upload depuis le téléphone

Permettre facilement :

- La sélection de plusieurs images depuis la galerie.
- La sélection de fichiers.
- Le collage lorsque le navigateur le permet.
- La prise de photo lorsque cela est pertinent.
- La prévisualisation.
- Le remplacement.
- La réorganisation.
- Le choix de la couverture.
- La suppression.

Afficher la progression des uploads.

Gérer les erreurs réseau.

Prévenir les doubles envois.

Ne jamais afficher un upload comme réussi avant confirmation du serveur.

Réutiliser la médiathèque et le service `storage-server/` existants.

Ne pas utiliser le système de fichiers éphémère de Vercel comme stockage persistant.

## 31. Prévisualisation publique

Le portfolio dispose déjà d'un mécanisme de prévisualisation des réalisations.

Auditer et réutiliser cette fonctionnalité.

Comme les routes publiques se trouvent en dehors du scope de la PWA administrative, prévoir une expérience claire pour la prévisualisation :

- Aperçu privé intégré dans l'administration lorsque possible.
- Ouverture externe explicite lorsque nécessaire.
- Retour simple vers le projet en cours d'édition.

Ne pas élargir le scope PWA à tout le portfolio pour résoudre ce problème.

Les brouillons et leurs médias doivent rester protégés.

---

# PARTIE VII — NOTIFICATIONS PUSH

## 32. Objectif

Je veux être informé des événements importants directement sur mon téléphone, même lorsque l'application n'est pas ouverte, dans la limite des capacités du système et du navigateur.

Utiliser les standards Web Push et VAPID lorsque compatibles.

Ne pas imposer Firebase ou un service payant si une implémentation native suffit.

## 33. Types de notifications

Prévoir les événements suivants.

### Messages

- Nouveau message reçu depuis le portfolio.
- Message nécessitant mon attention.

### GitHub

- Nouveau projet personnel détecté.
- Nouvelle collaboration détectée.
- Synchronisation terminée avec de nouveaux éléments.
- Problème important de synchronisation.
- Connexion GitHub révoquée ou expirée.

### Administration

- Échec important d'une opération.
- Événement nécessitant une intervention.

Ne pas envoyer de notification push pour chaque modification mineure ou chaque commit.

Regrouper les événements similaires.

Ne pas générer de notifications fictives lorsqu'une fonctionnalité n'est pas encore implémentée.

## 34. Autorisation des notifications

Ne pas demander immédiatement l'autorisation dès l'ouverture de l'application.

Créer un écran ou une section de paramètres permettant :

- Activer les notifications.
- Désactiver les notifications.
- Comprendre leur utilité.
- Tester la réception.
- Choisir les catégories souhaitées.
- Visualiser l'état d'autorisation.

Expliquer les limitations éventuelles du navigateur.

Sur iOS, vérifier les exigences propres aux applications web installées sur l'écran d'accueil.

Ne pas promettre une livraison garantie des notifications.

## 35. Confidentialité des notifications

Les notifications peuvent apparaître sur un écran verrouillé.

Ne jamais inclure par défaut :

- Le contenu intégral d'un message privé.
- Des coordonnées personnelles.
- Le nom d'un dépôt confidentiel.
- Des données clients.
- Des informations professionnelles sensibles.
- Des tokens.
- Des URLs privées.

Utiliser des formulations génériques.

Exemples :

- « Un nouveau message est disponible. »
- « Un nouveau projet GitHub a été détecté. »
- « Une synchronisation nécessite votre attention. »

L'ouverture de la notification doit conduire vers une route administrative protégée.

Si la session a expiré, demander une authentification avant d'afficher les informations.

Valider les destinations des notifications pour éviter les redirections ouvertes.

## 36. Gestion des abonnements

Prévoir une gestion fiable des abonnements Web Push.

Prendre en compte :

- Plusieurs appareils.
- Plusieurs navigateurs.
- Abonnements expirés.
- Réinstallation.
- Désinstallation.
- Révocation.
- Déconnexion.
- Erreurs de livraison.

Protéger les endpoints de souscription.

Ne jamais exposer les clés privées VAPID côté client.

Nettoyer les abonnements invalides.

Ne pas utiliser une souscription push comme identifiant de session.

## 37. Badges d'application

Étudier l'utilisation de la Badging API lorsque supportée.

Le badge pourrait représenter le nombre d'éléments nécessitant une action :

- Nouveaux projets.
- Messages non lus.

Prévoir une alternative lorsqu'elle n'est pas disponible.

Le compteur doit provenir de données réelles.

Ne pas afficher de badge trompeur.

---

# PARTIE VIII — ANIMATIONS

## 38. Compatibilité avec le Paterne Motion Kit

Lire `../motion/ANIMATIONS.md` lorsqu'il est disponible.

Respecter le travail de refonte immersive effectué ou prévu.

Ne pas créer un deuxième système d'animation concurrent.

Réutiliser les composants, tokens et mécanismes existants.

Si le Paterne Motion Kit n'est pas encore fusionné, préparer une intégration compatible sans bloquer la mission PWA.

## 39. Animations administratives

Prévoir des animations utiles pour :

- Transitions entre les pages.
- Apparition des panneaux.
- Navigation inférieure.
- Indicateur de page active.
- Modales.
- Bottom sheets.
- Listes.
- Skeletons.
- Notifications.
- Uploads.
- Synchronisation GitHub.
- Confirmation de publication.
- Changements d'état.
- Retour des boutons.

L'administration doit être agréable à utiliser sans devenir lente.

Ne pas utiliser des animations cinématiques longues pour les opérations courantes.

Respecter `prefers-reduced-motion`.

Utiliser React Hot Toast pour les notifications internes, en conservant une présentation cohérente avec le design system.

---

# PARTIE IX — SÉCURITÉ ET CONFIDENTIALITÉ

## 40. Audit de sécurité

Vérifier :

- Authentification.
- Autorisations serveur.
- Cookies.
- Expiration des sessions.
- Routes administratives.
- Service Worker.
- Cache Storage.
- IndexedDB.
- Local Storage.
- Session Storage.
- Router Cache.
- API privées.
- Notifications push.
- Uploads.
- Prévisualisations.
- Redirections.
- Stockage des médias.

Prévoir des protections adaptées contre :

- XSS.
- CSRF.
- SSRF.
- Accès non autorisés.
- Rejeu de requêtes.
- Exposition de données privées.
- Cache poisoning.
- Redirections ouvertes.
- Fuites de tokens.

## 41. Déconnexion

Lors de la déconnexion :

- Invalider la session conformément à l'architecture.
- Nettoyer les données temporaires sensibles.
- Empêcher la consultation des pages privées via le bouton retour.
- Réinitialiser les états sensibles du client.
- Nettoyer les éventuelles données locales privées.
- Gérer les abonnements push conformément aux préférences de sécurité.
- Revenir vers la connexion.

Ne pas supprimer les données serveur.

Ne pas supprimer les ressources publiques appartenant au portfolio.

## 42. HTTPS et production

La PWA doit fonctionner dans un contexte sécurisé.

Vérifier :

- HTTPS.
- Certificats.
- Headers de sécurité.
- Content Security Policy.
- Content-Type du manifest.
- Content-Type du Service Worker.
- Headers de cache du Service Worker.
- Configuration des cookies.
- Reverse proxy éventuel.

Le README existant mentionne une configuration PostgreSQL distante sans TLS.

Signaler cette configuration si elle est encore utilisée et documenter une solution sécurisée.

Ne pas modifier le VPS, les DNS ou le pare-feu sans autorisation.

---

# PARTIE X — PRÉSERVATION DU PORTFOLIO PUBLIC

## 43. Non-régression publique

Le portfolio public doit continuer de fonctionner comme avant.

Conserver :

- L'accueil.
- Les réalisations.
- Les études de cas.
- Les expertises.
- Le parcours.
- Le contact.
- Le CV.
- Les contenus bilingues.
- Les animations.
- Les URLs.
- Le SEO.
- Les métadonnées.
- Le sitemap.
- Les redirections.
- Les fonctionnalités de contact.

Ne pas afficher :

- De bouton d'installation administrative.
- De demande de notification administrative.
- De navbar administrative.
- De ressources privées.
- De données GitHub brutes.
- De manifest administratif dans les métadonnées publiques.

Ne pas enregistrer le Service Worker administratif depuis une page publique.

Les visiteurs ne doivent subir aucun coût JavaScript supplémentaire significatif lié à la PWA administrative.

## 44. Référencement

Les pages administratives ne doivent pas être indexées.

Vérifier :

- `noindex`.
- Robots.
- Sitemap.
- Métadonnées.
- Prévisualisations.
- Pages hors ligne.

Le fichier robots.txt ne doit jamais être considéré comme une protection de sécurité.

Les ressources privées doivent être protégées côté serveur.

---

# PARTIE XI — PERFORMANCES ET ACCESSIBILITÉ

## 45. Performances

Optimiser :

- Le démarrage de l'application.
- Le chargement des pages.
- Les requêtes.
- Les ressources statiques.
- Les images.
- Les composants clients.
- Les animations.
- Le poids du Service Worker.

Ne pas transformer inutilement tous les Server Components en Client Components.

Ne pas ajouter de dépendances lourdes sans justification.

Éviter les appels API redondants.

L'administration doit rester confortable sur un smartphone Android de gamme moyenne et une connexion Internet instable.

## 46. Accessibilité

Respecter :

- Navigation clavier.
- Lecteurs d'écran.
- Labels.
- Focus visible.
- Contrastes.
- Zones tactiles.
- Reduced motion.
- Gestion accessible des dialogues.
- Alternatives aux gestes.
- Messages de chargement accessibles.

Utiliser les tests Axe existants.

Tester les interfaces avec plusieurs tailles d'écran.

---

# PARTIE XII — TESTS

## 47. Tests automatisés

Réutiliser les outils existants.

Exécuter notamment :

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

Vérifier les scripts disponibles.

Ajouter des tests spécifiques à la PWA.

## 48. Tests du manifest

Vérifier :

- Validité du manifest.
- Identifiant stable.
- Nom.
- Icônes.
- Scope.
- Start URL.
- Mode standalone.
- Redirections.
- Absence de manifest administratif sur les pages publiques.

## 49. Tests du Service Worker

Tester :

- Enregistrement depuis l'administration.
- Scope correct.
- Absence d'enregistrement depuis le portfolio public.
- Cache des ressources autorisées.
- Absence de cache des réponses privées.
- Comportement hors ligne.
- Mise à jour.
- Nettoyage des anciens caches.
- Déconnexion.
- Prévention des fuites de données.

## 50. Tests d'authentification

Tester :

- Première ouverture.
- Connexion valide.
- Identifiants incorrects.
- Session valide.
- Session expirée.
- Déconnexion.
- Retour arrière.
- Reconnexion.
- Accès direct à une route privée.
- Ouverture depuis une notification.
- Ouverture hors ligne.
- Absence de données privées dans les caches.

## 51. Tests responsive

Tester au minimum les largeurs :

- 320 px.
- 360 px.
- 390 px.
- 430 px.
- 768 px.
- 1024 px.
- 1440 px.

Vérifier :

- Navbar.
- Sidebar.
- Formulaires.
- Modales.
- Tableaux.
- Upload.
- Clavier virtuel.
- Safe areas.
- Navigation.
- Orientations portrait et paysage.

## 52. Tests sur appareils réels

Prévoir une recette sur :

- Android.
- iPhone.
- Windows.
- macOS lorsque disponible.

Ne pas considérer une simple simulation Playwright comme une validation complète de l'installation sur appareil réel.

Distinguer :

- Les tests automatisés réussis.
- Les tests manuels effectués.
- Les tests restant à réaliser sur appareils indisponibles.

## 53. Tests des notifications

Tester lorsque l'environnement le permet :

- Demande d'autorisation.
- Refus.
- Souscription.
- Désinscription.
- Réception.
- Ouverture d'une notification.
- Session expirée.
- Abonnement invalide.
- Plusieurs appareils.
- Confidentialité du contenu.
- Nettoyage après révocation.

Ne pas envoyer de notifications réelles non sollicitées pendant les tests.

---

# PARTIE XIII — PLAN D'IMPLÉMENTATION

## 54. Réalisation par lots

Réaliser les lots successivement.

### Lot 0 — Audit

- Audit Git.
- Audit Next.js.
- Audit administration.
- Audit authentification.
- Audit responsive.
- Audit sécurité.
- Identification des conflits.
- Création de la branche indépendante.

### Lot 1 — Fondations PWA

- Manifest administratif.
- Icônes.
- Métadonnées dédiées.
- Start URL.
- Scope.
- Installation.

### Lot 2 — Service Worker

- Enregistrement.
- Politique de cache.
- Mode hors ligne générique.
- Gestion des mises à jour.
- Nettoyage des caches.

### Lot 3 — Authentification

- Vérification du parcours.
- Gestion des sessions.
- Connexion responsive.
- Déconnexion sécurisée.
- Protection des routes.

### Lot 4 — Navigation mobile

- Bottom Navigation Bar.
- Adaptation de la sidebar.
- Menu Plus.
- Safe areas.
- Navigation responsive.

### Lot 5 — Interfaces administratives

- Tableau de bord.
- Réalisations.
- Médias.
- Messages.
- Formulaires.
- Autres modules existants.

### Lot 6 — Notifications

- Web Push.
- VAPID.
- Abonnements.
- Paramètres.
- Notifications des messages.
- Points d'intégration GitHub.
- Badges lorsque compatibles.

### Lot 7 — Animations et expérience utilisateur

- Micro-interactions.
- Transitions.
- Toasts.
- Skeletons.
- Écrans de chargement.
- Compatibilité Motion Kit.

### Lot 8 — Sécurité et performances

- Audit du cache.
- Protection des données.
- Protection des notifications.
- Optimisation.
- Accessibilité.
- Non-régression publique.

### Lot 9 — Tests et documentation

- Tests unitaires.
- Tests d'intégration.
- Tests E2E.
- Tests PWA.
- Tests responsive.
- Tests d'accessibilité.
- Build.
- Recette.
- Documentation.

Après chaque lot :

- Vérifier les modifications.
- Exécuter les tests pertinents.
- Corriger les problèmes.
- Documenter les décisions.
- Mettre à jour le fichier de suivi.
- Créer un commit cohérent.

Ne pas s'arrêter après le premier lot.

Avancer sans interruption inutile, sauf lorsqu'une autorisation externe, une décision irréversible ou un véritable blocage nécessite mon intervention.

---

# PARTIE XIV — CRITÈRES D'ACCEPTATION

## 55. Checklist finale

- [ ] Seule l'administration possède le manifest PWA dédié.
- [ ] Le portfolio public reste un site classique.
- [ ] La page de connexion fait partie du périmètre PWA.
- [ ] Tous les modules administratifs restent accessibles.
- [ ] L'application possède une véritable icône PS.
- [ ] Le mode standalone fonctionne sur les navigateurs compatibles.
- [ ] L'installation Android est disponible lorsque supportée.
- [ ] L'installation iOS est documentée et fonctionnelle lorsque supportée.
- [ ] L'installation desktop est vérifiée.
- [ ] Le même compte administrateur est utilisé.
- [ ] Aucun nouveau mot de passe n'est nécessaire.
- [ ] Les sessions expirées sont correctement gérées.
- [ ] Les routes privées restent protégées.
- [ ] Aucune donnée privée n'est mise en cache involontairement.
- [ ] Les tokens ne sont jamais stockés dans des caches publics.
- [ ] Le mode hors ligne affiche une interface générique.
- [ ] La mise à jour ne nécessite pas de réinstallation.
- [ ] La navbar mobile est fonctionnelle.
- [ ] Les safe areas sont respectées.
- [ ] La sidebar desktop reste fonctionnelle.
- [ ] Les formulaires sont adaptés au mobile.
- [ ] Les captures peuvent être ajoutées depuis un smartphone.
- [ ] Les notifications push fonctionnent sur les plateformes compatibles.
- [ ] Les notifications ne révèlent aucune information confidentielle.
- [ ] Les paramètres de notification sont disponibles.
- [ ] Les futures fonctionnalités GitHub peuvent être intégrées.
- [ ] Les animations restent cohérentes.
- [ ] Le portfolio public ne subit aucune régression.
- [ ] Les tests d'accessibilité réussissent.
- [ ] Le lint réussit.
- [ ] Le typecheck réussit.
- [ ] Les tests réussissent.
- [ ] Le build réussit.
- [ ] Aucune donnée existante n'a été perdue.
- [ ] Aucun déploiement non autorisé n'a été effectué.

Ne jamais cocher un critère qui n'a pas été réellement vérifié.

---

# PARTIE XV — DOCUMENTATION ET LIVRABLES

## 56. Documents à produire

### `ADMIN_PWA_ARCHITECTURE.md`

Documenter :

- Architecture.
- Manifest.
- Scope.
- Service Worker.
- Politique de cache.
- Authentification.
- Sécurité.
- Notifications.
- Navigation.

### `ADMIN_PWA_SETUP.md`

Documenter :

- Installation locale.
- Configuration.
- Variables d'environnement.
- Génération des clés VAPID.
- Configuration HTTPS.
- Tests.
- Installation Android.
- Installation iOS.
- Installation desktop.

### `ADMIN_PWA_PROGRESS.md`

Documenter :

- Lots.
- Tâches terminées.
- Tâches restantes.
- Tests.
- Blocages.
- Décisions.
- Dernier commit.
- Prochaine action.

Ce fichier doit permettre à Claude Code ou Codex de reprendre la mission sans perte de contexte.

### `ADMIN_PWA_REPORT.md`

Fournir :

- Audit initial.
- Architecture retenue.
- Fonctionnalités réalisées.
- Fichiers modifiés.
- Captures avant/après.
- Tests exécutés.
- Résultats.
- Limitations.
- Risques.
- Configurations restantes.

### `ADMIN_PWA_DEPLOYMENT.md`

Documenter :

- Déploiement.
- Configuration Vercel.
- HTTPS.
- Notifications.
- Variables d'environnement.
- Migrations éventuelles.
- Vérifications post-déploiement.
- Rollback.

Mettre à jour le README et `.env.example`.

Ne jamais inclure les secrets réels.

---

# PARTIE XVI — CONTRAINTES FINALES

## 57. Contraintes impératives

- Une seule application Next.js.
- Une seule administration.
- Un seul système d'authentification.
- Le même compte et le même mot de passe.
- PWA limitée à l'administration.
- Aucune PWA administrative proposée aux visiteurs.
- Aucune donnée privée mise en cache par défaut.
- Aucun mode hors ligne intégral imposé.
- Aucune publication automatique.
- Aucun abonnement payant obligatoire.
- Aucune infrastructure disproportionnée.
- Aucune modification destructrice.
- Aucune perte de données.
- Aucune réinitialisation de la base.
- Aucun seed destructif.
- Aucun conflit volontaire avec les autres travaux.
- Aucun déploiement sans autorisation.
- Aucun résultat de test inventé.
- Aucune interface inutilement complexe.

## 58. Résultat final attendu

Je veux pouvoir installer PS Admin directement sur mon téléphone et mon ordinateur.

Lorsque j'ouvre l'application, je veux accéder à mon administration avec le même compte que celui utilisé actuellement.

Sur mobile, je veux une véritable interface d'application avec une navigation inférieure, des transitions fluides, des notifications et des formulaires agréables à utiliser.

Je veux pouvoir gérer mes projets, ajouter mes captures, consulter mes messages, modifier mon profil et publier mes réalisations depuis mon téléphone.

Lorsque la synchronisation GitHub sera intégrée, je veux recevoir une notification lorsqu'un nouveau projet ou une nouvelle collaboration est détecté, ouvrir l'application, ajouter les captures, vérifier les informations et publier.

Le portfolio public doit rester totalement indépendant de cette expérience administrative.

**Commence maintenant par auditer le dépôt réel, puis réalise concrètement toute l'implémentation lot par lot dans une branche indépendante. Ne te limite pas à une maquette ou à des recommandations. Fournis une application PWA fonctionnelle, sécurisée, testée, documentée et prête à être intégrée.**