# Calendrier des thèmes événementiels

Le site peut adopter un thème le temps d’un événement (Noël, Nouvel An, Pâques, événement personnalisé). **L’identité permanente ne change jamais** : typographies, mise en page, portrait, nom, navigation et textes des projets restent identiques. Un thème peut seulement modifier :

- la palette d’accent, parmi des palettes dont le contraste est vérifié par un test (texte blanc sur l’accent et accent clair sur le fond du site, au moins 4,5:1) ;
- un motif discret sous la navigation et la couleur des séparateurs ;
- un petit badge SVG original à côté du logo ;
- un décor animé léger (neige, confettis brefs, pétales, éclats) ;
- un message bref traduit (FR/EN), avec une illustration facultative tirée de la médiathèque.

L’administration choisit des **données** dans un registre (`features/appearance/domain/themes.js`) : elle ne saisit jamais de CSS ni de JavaScript. Changer une date, un message ou une option ne demande aucun redéploiement ; créer un nouveau moteur de décor en demande un.

## Règles de calendrier

Convention : **début inclus, fin exclue**, en heure locale du fuseau de l’événement (par défaut celui du site, `Africa/Abidjan`, modifiable dans l’admin). Une date sans heure vaut minuit. Le fuseau ou la position du visiteur ne sont jamais utilisés.

| Règle | Exemple | Remarque |
|---|---|---|
| Période datée | du 2027-03-01 00:00 au 2027-03-08 00:00 | Une seule occurrence. |
| Annuelle à dates fixes | du `12-20` au `01-03` | Une fin antérieure au début traverse le 31 décembre. Le 29 février est ignoré les années non bissextiles. |
| Pâques calculée | de −2 à +2 jours | Dimanche de Pâques **grégorien** (calendrier des Églises d’Occident, celui des jours fériés ivoiriens), calculé chaque année par l’algorithme anonyme grégorien et vérifié par des tests sur des dates publiées. Un ajustement éditorial par année est possible. |
| Dates saisies par année | 2027-05-16 → 2027-05-18 | Pour les fêtes mobiles sans règle fiable (par exemple une date fixée chaque année par une autorité) : la date est saisie et validée, jamais estimée en silence. |

Pâques orthodoxe n’est pas calculée : un événement qui en aurait besoin utilise des dates saisies par année.

## Résolution

`resolveAppearance({ now, timezone, mode, override, events })` est une fonction pure, avec horloge injectée :

1. mode **Désactivé** : thème normal ;
2. **dérogation manuelle** en cours (mode Manuel, avec ou sans expiration) ;
3. **événement actif** de plus haute priorité dont une occurrence contient l’instant ;
4. sinon, thème **normal**.

Départage stable entre événements actifs : priorité la plus haute, puis période la plus courte (la plus spécifique), puis début le plus récent, puis identifiant stable par ordre alphabétique. Les collisions sont signalées dans l’admin, qui montre aussi les chevauchements de l’année et leur gagnant.

À l’expiration d’une dérogation, le calendrier reprend automatiquement, sans action.

## Rendu, cache et transitions

- La décision est calculée **côté serveur** à chaque requête ; la palette, le badge et le motif sont appliqués par des attributs sur `<html>` dès le premier rendu, donc sans flash.
- La configuration (quelques lignes) est mise en cache 30 s par instance et invalidée par chaque écriture de l’admin. Les pages publiques étant dynamiques, une frontière de calendrier s’applique à l’instant exact, sans dépendre d’un cron.
- La page reçoit `nextTransition` et l’heure du serveur : un onglet resté ouvert s’actualise à la transition, et au retour de visibilité si elle est passée.

## Accessibilité et coût

- Décors `aria-hidden`, sans interaction (`pointer-events: none`), sous la navigation, jamais devant un formulaire, un bouton d’action ou le focus.
- Aucun son, aucun clignotement : les éclats pulsent lentement et faiblement ; les confettis durent environ 3 s, une fois par session, puis le composant est démonté.
- Mouvement réduit (préférence système ou choix du visiteur, suivi en direct) : aucune particule ; palette, badge et message restent.
- Mobile : densité divisée par deux ; elle suit aussi le niveau de qualité mesuré par le MotionProvider.
- Les décors continus disposent d’un bouton « Masquer les décors », mémorisé localement ; le message peut être fermé.
- Seul le moteur du thème actif est chargé, après l’hydratation (import dynamique et feuille de style dédiée).

Le coût ajouté sur le hero, le défilement et la navigation n’a **pas encore été mesuré** (voir [BILAN.md](BILAN.md)).

## Administration : Apparence → Événements

- Thème actif, source de la décision, explication et prochaine transition avec son fuseau.
- Mode (automatique, manuel, désactivé) et fuseau du calendrier.
- Dérogation manuelle avec expiration facultative, « Thème normal » et retour au calendrier.
- Simulation à une date et une heure données, en option avec les brouillons, et aperçu bureau et mobile en FR et en EN. La simulation n’existe que dans l’admin authentifiée et non indexée : aucun paramètre d’URL public ne peut activer un thème.
- Calendrier annuel (les brouillons apparaissent en pointillés) et liste des chevauchements.
- Création, modification, duplication (en brouillon), activation et désactivation, suppression ; message FR/EN, palette, décor, badge, intensité, zones de décor, illustration de la médiathèque, aperçu en direct.

Les trois événements fournis (Noël du 15 au 26 décembre, Nouvel An du 31 décembre au 2 janvier, Pâques du vendredi au lundi) sont **en brouillon** : le site public ne change pas tant qu’ils ne sont pas activés.

## Ajouter un thème

1. Ajouter une entrée dans `THEMES` (`features/appearance/domain/themes.js`) avec ses options autorisées.
2. Pour un nouveau décor : un composant dans `features/appearance/components/engines/`, déclaré dans `ENGINES` et dans la table `ENGINES` de `EventLayer.jsx`.
3. Pour une nouvelle palette : l’ajouter dans `PALETTES` ; le test de contraste la vérifie automatiquement.
