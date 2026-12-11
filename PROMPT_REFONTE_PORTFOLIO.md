# Prompt d’implémentation — portfolio Paterne SEKA

Tu interviens comme développeur senior Next.js/React, responsable de la fiabilité des données, de l’expérience d’administration et de la direction des animations. Travaille sur le dépôt existant jusqu’à produire une amélioration concrète, vérifiée et documentée.

## 1. Contexte et objectif

- Dépôt : `PaterneSeka1/portfolio`.
- Site : `https://paterne.vercel.app/`.
- Audit de référence : `AUDIT_PORTFOLIO_2026-12-11.md`, effectué sur `main` au commit `4ff72eef0f39a29a42a5aed754672bf731d7f859`. Relis l’état courant : ce commit peut avoir évolué.
- Référence créative complémentaire : `https://www.slase.dev/fr`, pour l’adaptation visuelle aux événements et la cohérence entre identité, décors et interactions. Les assets, textes, personnage et code de ce site ne sont pas à recopier.

Je veux faire évoluer mon portfolio dans quatre directions liées :

1. Rendre toute l’administration plus fiable, cohérente, agréable et utilisable sur mobile.
2. Améliorer le parcours **synchronisation GitHub → remplissage assisté par IA → relecture → publication**. C’est ma fonctionnalité distinctive ; conserve-la et rends-la plus utile.
3. Enrichir les animations publiques, leur continuité et leur qualité, en réutilisant le système déjà installé.
4. Réorganiser le code et ajouter un système de thèmes événementiels, activé selon un calendrier et pilotable dans l’admin : Noël, Pâques, Nouvel An et événements personnalisés.

Le résultat doit conserver mon identité Paterne, les projets réels, FR/EN, les URLs, les contenus et les fonctions utiles existantes. Le dépôt utilise Next App Router, React, Prisma/PostgreSQL, Tailwind, GSAP, Lenis, un Motion Kit, une PWA admin et un service de stockage. Inspecte leurs versions et frontières avant de les modifier.

## 2. Mode de travail

Commence par lire les instructions du dépôt, l’audit, les routes, le schéma Prisma, les scripts et les principaux parcours. Vérifie l’état Git et préserve tout travail déjà présent. Établis une baseline sur une branche ou un worktree isolé, avec une base de test jetable et des fournisseurs simulés.

Présente un plan bref, puis implémente par lots cohérents. Prends les décisions techniques courantes sans me demander de choisir chaque détail. Si un point exige une décision produit réellement bloquante, avance d’abord sur tout ce qui est déterminé et expose précisément le choix restant.

Pour chaque lot : identifie l’invariant ou l’amélioration visée, implémente, exécute les vérifications nécessaires et examine le résultat réel. Les refactors doivent préserver le comportement lorsqu’ils ne corrigent pas explicitement un défaut. Ne déplace pas des fichiers uniquement pour embellir une arborescence.

Travaille sans données sensibles réelles dans les fixtures et sans mutation de production. Ne lance pas le seed destructif, les tests de mutation ou une migration sur une base non isolée. Ne pousse pas, ne fusionne pas et ne déploie pas sans instruction correspondante. Documente les migrations et le retour arrière ; conserve les migrations historiques appliquées.

## 3. Corriger d’abord la fiabilité et les frontières de confidentialité

Vérifie les constats de l’audit sur le HEAD courant et corrige ceux qui subsistent.

### 3.1 Sauvegarde, révisions et publication

- Corrige la sérialisation de `showScreenshots`. Une case décochée doit persister `false`, rester décochée après rechargement et masquer les captures après publication. Pour un formulaire partiel, utilise un contrat explicite au lieu d’un défaut ambigu.
- Centralise création, sauvegarde, publication, archivage, restauration et application IA dans des cas d’usage cohérents. Une écriture fondée sur une révision attendue doit comparer et modifier atomiquement cette même révision. Deux écritures concurrentes de la même version ne doivent pas toutes deux réussir.
- Unifie autosave et sauvegarde manuelle autour d’une version de saisie/snapshot envoyé et d’une version acquittée. Sérialise les écritures, regroupe les changements en attente et maintiens l’état modifié si des frappes ont eu lieu pendant une requête. L’heure de réception ne constitue pas la preuve que le contenu courant est sauvegardé.
- Préserve la saisie en cas d’erreur ou de conflit. Propose un diff/rechargement explicite ; protège fermeture, navigation interne et mise à jour PWA quand des changements restent non enregistrés. L’état de sauvegarde doit rester visible et annoncé sur mobile.
- Sépare validation de brouillon et validation de publication. Un brouillon incomplet doit pouvoir être conservé avec des types et bornes sûrs ; la publication exige la checklist métier complète.
- Fais suivre aux médias le même cycle éditorial que le texte : couverture, ordre, légendes, références et suppressions appartiennent à une révision. Modifier une fiche publiée prépare un brouillon ; la version publique reste identique jusqu’à publication.
- La restauration d’une ancienne version passe par les contraintes actuelles. Un dépôt devenu privé, un média désormais interdit ou une autorisation retirée ne doivent pas réapparaître par restauration.

### 3.2 Médias et restauration

- Un upload demandé privé ne doit jamais réussir en public. Vérifie les capacités et le contrat du stockage, échoue clairement si incompatible et nettoie tout upload accidentel. Coordonne le client et `storage-server`.
- Vérifie de bout en bout le risque lié au cache des images privées/prévisualisées. Évite leur passage dans un cache partagé de dérivés qui survivrait à l’expiration du jeton ; sers les aperçus avec le contrôle et la politique de cache adaptés. Définis le versionnement et la révocation des médias publics.
- Centralise le calcul des références de médias : projets, révisions publiées/en attente/précédentes, médiathèque, profil, CV, OG et autres usages. Ne supprime physiquement un fichier qu’après disparition de toutes ses références ; les échecs de nettoyage doivent être traçables et réessayables.
- Valide entièrement les imports avant toute mutation : version de format, schémas stricts, tailles, relations, URLs, traductions et règles éditoriales. Affiche les remplacements/suppressions prévus, conserve la transaction et la confirmation déjà existantes. Distingue export de données et sauvegarde complète incluant les fichiers.

### 3.3 Données externes, traduction et sécurité

- Retire les envois de traduction déclenchés simplement au montage ou au blur. La traduction passe par une action explicite ou une préférence clairement activée, un fournisseur configuré et un périmètre visible. Aucun secours automatique vers un fournisseur non choisi. Déplacer l’appel côté serveur ne supprime pas le transfert externe : limite réellement les données envoyées.
- Définis les champs traduisibles par entité. Aucune clé arbitraire de `en` ne doit réintroduire images, organisation, état ou données internes masqués. Réapplique la projection publique après localisation et valide les traductions à l’écriture/import.
- Utilise un sérialiseur JSON-LD commun qui protège le contexte HTML, notamment l’échappement de `<`, sur toutes les pages concernées.
- Centralise la récupération des sources publiques de l’IA : HTTPS et origines validées, vérification des adresses DNS et de la destination réellement jointe, contrôle de chaque redirection, délais, nombre de sauts et plafond d’octets en streaming. Ne charge pas tout le corps avant de tronquer.
- Dans le client GitHub, compare des origines URL normalisées au lieu de `startsWith`. Ne transmets jamais Authorization à une origine différente. Propage les signaux d’annulation et le budget restant.
- Corrige la révocation de session à la même seconde avec une version/identité de session adaptée. Prévois des limites de connexion/contact cohérentes entre instances, la confiance explicite envers le proxy et la déduplication des soumissions de contact. Conserve les protections auth/OAuth/HMAC déjà présentes.
- Donne aux livraisons webhook un bail de traitement expirant et une reprise idempotente après interruption. Une livraison bloquée en état `received` ne doit pas devenir irrécupérable.
- Mets à niveau les dépendances affectées vers des versions stables corrigées et compatibles, y compris le service de stockage. Analyse les avis et les changements majeurs ; n’applique pas `npm audit fix --force` aveuglément. Aligne les versions liées à Next/React/ESLint et vérifie les migrations de bibliothèques.

## 4. Faire du parcours GitHub + IA un outil éditorial fiable

### 4.1 Synchronisation et découvertes

Conserve la qualification des découvertes, les preuves de contribution et le regroupement de dépôts qui composent une même réalisation. L’interface doit expliquer pourquoi un dépôt apparaît et distinguer accès technique, propriété et participation.

Montre les étapes et compteurs réels du serveur, les erreurs actionnables, le dernier succès et la reprise disponible. Différencie « réessayable à partir de » de la prochaine exécution effectivement planifiée. Un quota réinitialisé ne garantit pas à lui seul la reprise d’un worker.

Corrige l’annulation de synchronisation : état d’annulation persistant, vérification entre étapes, bail avec propriétaire/génération, sortie à perte du bail et finalisation conditionnelle. Une ancienne tranche ne doit pas continuer à écrire après une annulation reconnue ni marquer en succès un travail annulé pendant qu’un nouveau s’exécute.

### 4.2 Préparation de la fiche

Crée d’abord un brouillon factuel durable. Lance ensuite une exécution IA persistée avec identifiant, statut, étapes, modèle/version de prompt, sources, révision de départ, résultat partiel, erreur et possibilité de reprise. Fixe un budget global cohérent avec l’hébergement ; deux appels successifs de 40 secondes et leurs retries ne tiennent pas automatiquement dans 60 secondes.

Réutilise Next/Prisma et les mécanismes existants lorsque suffisants. N’ajoute pas Redis, un backend supplémentaire ou une infrastructure de jobs uniquement pour cette refonte. Si un worker planifié est nécessaire, implémente réellement son déclenchement, ses baux, sa reprise et son observabilité, et documente ses contraintes de déploiement.

Collecte des faits bornés pour **tous les dépôts sélectionnés** : principal et secondaires, README assaini, résumés de manifestes, faits utiles autorisés, commit analysé et site public autorisé. Une simple liste des noms secondaires est insuffisante pour décrire une architecture front/back. Conserve les technologies vérifiées même si le modèle les omet.

Préserve explicitement les restrictions existantes : `readmeForPrompt`, chemins ignorés dont `.env`, résumés `summarizeManifests` limités aux informations structurelles autorisées et plafonds de lecture. N’élargis pas la collecte au code/configuration bruts ni aux secrets. Persiste surtout provenance, commit, empreintes et extraits assainis nécessaires, sans README brut par défaut. Pour la rédaction IA comme pour la traduction, affiche et contrôle le fournisseur et le périmètre transmis ; l’accès GitHub à un dépôt privé n’autorise pas implicitement son transfert à un prestataire IA.

Traite le contenu des README/pages comme des données non fiables. Les prompts versionnés imposent une sortie structurée validée ; aucun texte de source ne peut ordonner un envoi de secret, une publication ou une modification de règles. N’invente ni clients, ni métriques, ni résultats, ni dates, ni contribution personnelle. Un lien configuré ne prouve pas qu’un service est en production.

### 4.3 Relecture et application

Ajoute un panneau de propositions IA : origine des informations, points à vérifier, comparaison avant/après, acceptation/refus par champ, protection des textes manuels et régénération ciblée. Affiche clairement les champs qui seront complétés ou remplacés.

Les propositions restent liées à leur version de départ. Avant application, utilise le contrôle de révision atomique. Si une personne a modifié ou publié entre-temps, préserve les nouvelles données et présente un conflit. Sur un projet publié, applique aux modifications en attente. Aucun appel IA, traduction ou sync ne publie implicitement.

Conserve les résultats FR même si EN échoue. Rends les traductions obsolètes repérables lorsqu’un champ source change. Corrige la perte de `seoTitle` à la création grâce à un mapping de persistance commun et testé.

Prévois fournisseurs absents, 429, timeout, réseau perdu, fermeture d’onglet, double clic et reprise. Le parcours manuel reste utilisable. Une opération reprise ne crée pas deux fiches et ne refacture pas inutilement les étapes déjà validées lorsque leur résultat est disponible.

## 5. Améliorer toute l’administration

Réutilise les primitives existantes, puis unifie espacement, typographie, boutons, champs, tableaux, badges de statut, confirmations, toasts, états vide/chargement/erreur et dialogues. Les données affichées doivent être réelles.

- **Dashboard :** conserve compteurs et « À traiter » ; ajoute les opérations IA/sync bloquées et des liens vers l’action pertinente. Évite les graphiques décoratifs sans source.
- **Projets et découvertes :** recherche, filtres, tri et pagination serveur avec paramètres URL validés ; projection légère pour les listes ; sélection de la page distincte de tous les résultats ; actions groupées explicites et récupérables lorsque possible.
- **Éditeur :** sections lisibles, navigation par ancres ou onglets adaptés, barre d’action accessible sur mobile, aperçu privé desktop/mobile, checklist de publication et états de sauvegarde exacts. Découpe contrôleur de formulaire, sections, panneau IA, médias et publication par responsabilité.
- **Médiathèque :** retrouver toutes les images, y compris au-delà des 60 dernières ; filtres, recherche serveur, usages et visibilité ; upload/progrès/retry ; couverture, ordre et alt FR/EN ; réordonnancement aussi au clavier.
- **Profil, expériences, expertises et compétences :** mêmes conventions de validation, erreurs, dirty state, traduction explicite et réordonnancement accessible.
- **Messages :** recherche/pagination, détail lisible, nouveau/lu/archivé et actions groupées. N’envoie aucune réponse automatiquement.
- **SEO :** édition et aperçu FR/EN, fallbacks clairs, canonical/hreflang/OG/sitemap préservés ; rends l’accueil anglais éditable si le modèle le permet et migre proprement les valeurs actuelles.
- **Paramètres :** santé réelle des intégrations GitHub/IA/notifications/stockage, erreurs compréhensibles, export/import vérifié et sessions. Les détails développeur vont dans un panneau diagnostic utile, sans secrets.
- **Apparence et événements :** implémente le module détaillé en section 7.

Les interactions fonctionnent au clavier et au tactile : focus visible, erreur liée au champ, focus restauré à la fermeture d’un dialogue, announcements utiles, contraste, texte zoomé à 200 % et absence de dépendance au hover. Préserve le scope admin de la PWA et son refus de mettre les données privées en cache.

Les animations admin restent brèves et fonctionnelles : panneau 150–220 ms, insertion/retrait de ligne discret, progression réelle, confirmation de publication avec le composant existant. Respecte le mouvement réduit et ne retarde jamais une sauvegarde pour terminer un effet.

## 6. Enrichir les animations publiques avec une direction cohérente

### 6.1 Réutiliser et stabiliser

Inventorie les scènes réellement montées dans les pages. Conserve MotionProvider, les profils, tokens, observer, boucle lecture/écriture, registry, GSAP/ScrollTrigger, Lenis et adaptateurs WebGL. N’ajoute pas une seconde bibliothèque d’animation ou de smooth scroll sans besoin précis et mesuré.

Corrige d’abord :

1. `VelocityMarquee` doit réagir à une modification du réglage système pendant la visite, arrêter sa RAF et réinitialiser sa transformation.
2. Le menu mobile doit se fermer en franchissant le breakpoint desktop et libérer `inert`/overflow/focus.
3. La galerie doit avoir un repli local natif si le chunk GSAP échoue, si l’initialisation dépasse le délai ou si une capacité disparaît.
4. Les cartes ne doivent jamais couper texte/CTA en paysage, faible hauteur ou texte agrandi. Désactive l’empilement si le contenu ne tient pas.
5. La détection `webgl:false` doit interdire WebGL même si le niveau général est balanced. La restauration de contexte doit rétablir l’état ready ; les erreurs d’init nettoient les ressources partiellement créées.

### 6.2 Résultat visuel demandé

- **Hero :** compose une entrée unique coordonnant nom, portrait, présentation et CTA. Réutilise les séquences existantes ; fais évoluer la sortie vers la première réalisation pour donner une continuité visuelle. Le contenu reste immédiatement accessible, sans écran d’attente obligatoire.
- **Accueil :** donne un rythme clair au projet vedette, aux cartes et aux expertises. Les reveals servent la hiérarchie ; limite les mouvements simultanés. Utilise les vraies captures et leur cadrage, pas des placeholders lorsque les médias existent.
- **Galerie :** conserve une forte mise en valeur des projets et assure l’accès intégral au clavier. Le focus sur une carte hors écran doit l’exposer. Mobile : gestes natifs, textes complets, effets plus courts et pas de pin forcé.
- **Navigation vers une étude de cas :** utilise une transition de visuel partagé lorsque compatible, avec un fallback immédiat. Vérifie l’effet réel dans le runtime Next installé, retour/avance, changement FR/EN et scroll/focus. Ne conclus pas au support à partir d’un attribut ou du seul export du paquet React nu.
- **Études de cas :** révélations de blocs, visuels et progression au service de l’explication ; CTA suivant clair ; comparaison avant/après seulement lorsqu’un vrai contenu le justifie.
- **Microinteractions :** boutons, liens, cartes et indicateurs suivent les mêmes tokens. Tilt/parallaxe uniquement sur pointeur précis et selon qualité. Un hover et une séquence scroll ne contrôlent pas simultanément le même `transform` : utilise des wrappers et une responsabilité claire.

Privilégie transform/opacity lorsque pertinent, réserve les dimensions des médias et évite les lectures/écritures de layout mélangées. Suspends les effets continus hors écran, en arrière-plan ou lorsque le mouvement est refusé. Les animations doivent se nettoyer lors des navigations répétées.

Valide trois dégradations différentes : JavaScript absent ; boot exécuté mais hydration interrompue ; moteur optionnel indisponible. Tout projet et CTA reste accessible dans chacune. Les scènes doivent vivre dans les vraies pages ; une démonstration dans Motion Lab ne suffit pas.

## 7. Ajouter un système de thèmes événementiels administrable

### 7.1 Inspiration correctement interprétée

La référence Slase présente un système public de saisons et de décors. Son code livré distingue notamment `none`, `christmas`, `valentine`, `easter` et `independence`, avec assets par emplacement et effets associés. L’inspection a aussi montré un thème `none` utilisant des logos de Noël configurés comme médias de base. Cela ne suffit pas à prouver son calendrier backend.

Construis donc **notre propre système de calendrier explicite**, adapté à Paterne, sans supposer qu’il faut reproduire la technique interne de Slase. L’identité permanente, le thème événementiel et le niveau de mouvement doivent être indépendants.

### 7.2 Identité et thèmes à livrer

Préserve couleurs principales, typographies, lisibilité, portrait et nom Paterne. Un événement peut modifier les couleurs d’accent autorisées, un motif de fond, une petite décoration du logo, les séparateurs, quelques particules et un message bref traduit. Il ne change pas la navigation ni les textes des projets.

Implémente un registre typé de thèmes :

| Thème | Direction visuelle |
|---|---|
| Normal | Identité actuelle raffinée, sans décor événementiel |
| Noël | Touches lumineuses, décor discret et neige légère optionnelle ; aucune accumulation devant le contenu |
| Nouvel An | Accent festif, transition lumineuse ou confettis brefs et limités, sans son ni boucle persistante |
| Pâques | Accents doux, motifs originaux et petits éléments décoratifs ; aucune obligation de mini-jeu |
| Événement personnalisé | Palette/médias/message choisis dans les options autorisées du registre ; période libre |

Permets ensuite d’ajouter d’autres thèmes, par exemple une célébration locale, sans réécrire le moteur. Ces exemples ne doivent pas présumer les croyances ou préférences des visiteurs. Tout thème est désactivable ; le thème normal est complet et soigné.

Crée des visuels originaux ou utilise des assets déjà autorisés. Aucun téléchargement/recyclage des logos, avatars ou décors de Slase. Si un effet fonctionne avec CSS/SVG existants, n’ajoute pas un moteur 3D pour le seul décor.

### 7.3 Calendrier et résolution

Modélise des événements persistés avec identifiant stable, titre, état brouillon/actif, thème du registre, priorité, règle de calendrier, fuseau, message FR/EN, médias autorisés et niveau d’intensité. Adapte le schéma exact au projet sans dupliquer inutilement les paramètres.

Gère : plage datée ; répétition annuelle à dates fixes ; plage qui traverse le 31 décembre ; événement mobile calculé ; date annuelle saisie/ajustée manuellement. Pour Pâques, documente le calendrier retenu, calcule chaque année avec une fonction déterministe testée et permets un ajustement éditorial. Ne fixe pas Pâques au même jour/mois pour toutes les années. D’autres fêtes mobiles nécessitent une règle ou une date validée, pas une estimation cachée.

Utilise `Africa/Abidjan` comme fuseau initial du site, configurable. Les instants sont stockés/comparés sans ambiguïté ; les périodes suivent une convention documentée début inclus/fin exclue. Ne base pas le choix public sur une géolocalisation ou un fuseau supposé du visiteur.

Crée un résolveur pur, par exemple `resolveAppearance({ now, timezone, mode, override, events })`, avec horloge injectée. Ordre public : désactivation générale → dérogation manuelle active → événement programmé de priorité la plus haute → thème normal. Définis le départage stable des égalités et montre les collisions dans l’admin. Une dérogation peut expirer ; après expiration, le mode automatique reprend.

Calcule le thème initial côté serveur et transmets la même décision à l’hydratation. Évite le flash d’un mauvais thème. La stratégie de cache doit prendre en compte les changements de configuration et la prochaine frontière du calendrier. Le passage automatique ne dépend pas exclusivement d’un cron quotidien. Pour un onglet longtemps ouvert, réévalue au prochain changement et au retour de visibilité avec une référence temporelle cohérente.

### 7.4 Page admin « Apparence → Événements »

Livre une interface complète avec :

- thème actif, mode automatique/manuel/désactivé et explication de la décision ;
- prochaine transition et fuseau visibles ;
- calendrier annuel et liste des périodes ;
- création, duplication, modification, activation/désactivation et priorité ;
- avertissement de chevauchement et simulation du gagnant ;
- éditeur de message FR/EN et sélection de médias autorisés ;
- intensité, périmètre des décors et aperçu desktop/mobile ;
- prévisualisation à une date/heure simulée, indépendante de la configuration publique ;
- retour au thème normal et dérogation manuelle avec expiration.

La prévisualisation reste authentifiée, non indexable et non cachée publiquement. Un paramètre d’URL public ne doit pas activer un thème de test pour les autres visiteurs. Les opérations sont validées côté serveur et protégées par l’auth existante.

L’admin modifie des données et choisit un moteur visuel enregistré. Elle ne saisit pas de JavaScript ni de CSS arbitraire. Changer une date, un message ou un asset autorisé ne nécessite pas de redéploiement ; développer un nouveau moteur d’effet peut en nécessiter un.

### 7.5 Mouvement, accessibilité et coût

Branche les décors sur MotionProvider et les profils existants. Respecte le mouvement réduit dès le chargement et en cours de visite. En mode réduit, propose la même identité en version statique ou sans particules. Sur mobile et capacité limitée, réduis la densité et privilégie CSS/SVG.

Les décors sont `aria-hidden` et `pointer-events:none` lorsqu’ils n’ont aucune fonction ; ils ne masquent ni formulaire, ni CTA, ni focus. Aucun son automatique, aucun éclair clignotant, aucune intro imposée. Un effet continu doit disposer d’une pause/masquage accessible adaptée ; un effet bref doit s’arrêter et libérer ses ressources.

Charge uniquement les ressources du thème actif, de façon différée pour les effets non essentiels. Conserve un repli si un asset est absent. Mesure le coût ajouté sur le hero, le scroll et la navigation, comparé au thème normal. Ne promets pas un gain de performance sans mesure.

## 8. Réorganiser progressivement le dépôt

Garde un monolithe Next.js modulaire. Cible proposée, à adapter à l’état courant :

| Emplacement | Rôle |
|---|---|
| `app/` | Routing, layouts, metadata, composition et adaptateurs minces |
| `features/projects/` | Domaine éditorial, DTO/schémas, cas d’usage et éditeur |
| `features/github/` | Comptes, sync, baux, découvertes, associations et UI |
| `features/ai/` | Sources, prompts, fournisseur, exécutions, suggestions et fusion |
| `features/media/` | Références, stockage métier, versions et médiathèque |
| `features/appearance/` | Calendrier, résolveur, thèmes et administration événementielle |
| `features/profile/`, `content/`, `messages/`, `settings/` | Autres domaines cohérents |
| `shared/ui/`, `shared/motion/`, `shared/i18n/` | Primitives, kit d’animation et localisation réellement communs |
| `server/` | Prisma, auth, configuration et transports techniques communs |
| `prisma/`, `storage-server/`, `tests/`, `docs/` | Persistance, service existant, validation et documentation |

Le domaine n’importe pas React/Next/Prisma. Les actions valident et délèguent ; l’orchestration appelle les services métier et les adaptateurs. Protège les modules serveur et empêche leur import dans le bundle client. Une fonctionnalité ne dépend pas des chemins internes de l’interface d’une autre.

Migre d’abord les contrats critiques vers TypeScript strict : projet/révision, mutation/resultats, IA, médias, événements. Dérive les types des schémas lorsque pertinent et supprime les types parallèles obsolètes. Ne généralise pas `any` et n’active pas `checkJs` globalement sans traiter les erreurs.

Utilise l’alias `@/` déjà disponible. Remplace les imports profonds au fil des modules déplacés. Scinde `globals.css` par tokens, base et fonctionnalités lorsque cela clarifie la cascade. Conserve les conventions Tailwind ; n’introduis pas de second système de styles.

Ne crée pas d’abstraction générique avant d’avoir plusieurs usages réels. Un réexport temporaire est possible pour migrer, mais retire ensuite l’ancienne implémentation. Aucun fichier vide, duplication permanente ou déplacement cosmétique en masse.

## 9. Vérifications et critères d’acceptation

Ajoute les tests qui empêchent les régressions identifiées et vérifie les parcours, pas une copie des détails d’implémentation. Utilise uniquement une base isolée explicitement dédiée aux tests. N’interprète pas un test ignoré comme un succès.

### Données et admin

- Case captures décochée → relecture DB et rendu anonyme sans captures.
- Deux écritures simultanées d’une même révision → un succès, un conflit.
- Saisie pendant sauvegarde → dernière saisie encore marquée modifiée, puis réellement persistée.
- Réponse IA après édition ou publication concurrente → aucune perte ni mutation publique implicite.
- Médias modifiés sur publié → public inchangé avant publication ; preview, abandon et restauration cohérents.
- Brouillon partiel sauvegardable ; publication refusée avec erreurs utiles.
- Titre SEO IA conservé ; faits du dépôt secondaire préservés ; FR conservé si EN échoue.
- Traduction non déclenchée par simple ouverture/blur ; fournisseur et champs conformes au choix.
- Imports invalides rejetés avant mutation ; langues incapables de réintroduire des champs privés ; JSON-LD sûr.
- Expiration d’aperçu/dépublication vérifiées en HTTP contre build local ; suppression de fichier partagé sûre.
- Annulation/réessai de sync, expiration de bail et reprise webhook sans doubles effets.
- Recherche d’un média ancien et pagination stable ; formulaires et dialogues au clavier/mobile.

### Événements

- Début/fin exacts, passage d’année, fuseau du site et calendrier mobile sur plusieurs années avec dates attendues vérifiées.
- Aucun événement, chevauchement, égalité de priorité, événement désactivé, dérogation et expiration.
- Prévisualisation admin sans changement du public ni pollution de cache.
- Bon thème à la première peinture, après frontière de date et retour d’un onglet longtemps ouvert.
- FR/EN, asset manquant, mouvement réduit à chaud, faible capacité et ressources des thèmes inactifs non chargées.

### Animations et rendu

- Ouvrir menu à 390 px puis passer à 900 px : aucun verrouillage résiduel.
- Parcourir tous les projets avec Tab/Shift+Tab : focus et CTA visibles.
- Portrait/paysage, faible hauteur, textes longs, zoom 200 %, FR/EN.
- Réduction du mouvement activée pendant une animation ; aucun RAF décoratif qui continue inutilement.
- Chunk GSAP bloqué, WebGL indisponible/perdu/restauré ; contenu accessible dans tous les replis.
- Dix allers-retours de navigation pour vérifier nettoyage, scroll, focus et stabilité.
- Transition de page observée réellement, avec fallback dans un navigateur sans support.

Exécute lint, typecheck, tests unitaires, intégration ciblée, build et E2E pertinents. Ajoute une CI versionnée avec PostgreSQL jetable et séparation des secrets de test. Mesure les performances avant/après dans un environnement décrit ; utilise les rapports historiques seulement comme contexte.

## 10. Livraison attendue

Produis le code fonctionnel par lots relisibles, les migrations nécessaires et la documentation en français. Mets à jour README, architecture, règles éditoriales, fonctionnement GitHub/IA, stockage, calendrier des thèmes, tests et procédure de déploiement/retour arrière. Sépare les anciens briefs des guides actuels.

Livre des captures ou vidéos avant/après des mêmes parcours : accueil, galerie, étude de cas, admin projet, parcours IA et aperçu de plusieurs événements. N’annonce pas une animation comme terminée parce qu’un composant existe ; montre-la dans la page concernée.

Ton compte rendu final doit expliquer ce qui a changé, pourquoi, comment l’utiliser, les validations réellement exécutées, les migrations/configurations à appliquer et les limites restantes. S’il reste un blocage d’environnement, distingue précisément ce qui est implémenté de ce qui n’a pas pu être exécuté. Ne présente pas le travail comme intégralement validé si un contrôle essentiel manque.

Ordre de travail recommandé : baseline et dépendances → invariants de données/confidentialité → extraction des services → administration et GitHub/IA → calendrier événementiel → enrichissement motion → validation, documentation et revue. Poursuis jusqu’à un résultat concret ; ne t’arrête pas à une proposition d’arborescence ou à un plan.
