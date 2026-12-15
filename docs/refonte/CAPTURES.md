# Captures avant / après

Captures réalisées avec Playwright (Chrome installé localement) sur une **base de test jetable**, alimentée par le contenu public du dépôt (dossiers `data/` des fonctionnalités) et par quelques données **fictives** de démonstration (dépôt GitHub « compte-fictif/demo-portfolio », exécution IA simulée). Aucune donnée de production, aucun fournisseur réel.

- **Avant** : commit `a658261` (dépendances à jour, avant les lots de la refonte).
- **Après** : branche `refonte/fiabilite-admin-evenements`.

La photo de profil et certaines images apparaissent cassées dans les deux versions : les fichiers téléversés n’existent pas dans l’environnement de test. Ce n’est pas une régression.

## Parcours publics (thème normal : identité inchangée)

| Parcours | Avant | Après |
|---|---|---|
| Accueil, bureau | ![](captures/avant-accueil-bureau.png) | ![](captures/apres-accueil-bureau.png) |
| Accueil, mobile | ![](captures/avant-accueil-mobile.png) | ![](captures/apres-accueil-mobile.png) |
| Galerie, bureau | ![](captures/avant-galerie-bureau.png) | ![](captures/apres-galerie-bureau.png) |
| Galerie, mobile | ![](captures/avant-galerie-mobile.png) | ![](captures/apres-galerie-mobile.png) |
| Étude de cas, bureau | ![](captures/avant-etude-de-cas-bureau.png) | ![](captures/apres-etude-de-cas-bureau.png) |
| Étude de cas, mobile | ![](captures/avant-etude-de-cas-mobile.png) | ![](captures/apres-etude-de-cas-mobile.png) |

## Administration

| Parcours | Avant | Après |
|---|---|---|
| Fiche projet | ![](captures/avant-admin-projet.png) | ![](captures/apres-admin-projet.png) |
| Parcours IA (propositions champ par champ, exécution simulée) | Bandeau « Compléter avec l’IA » sans revue | ![](captures/apres-parcours-ia.png) |
| Apparence → Événements | N’existait pas | ![](captures/apres-apparence-admin.png) |
| Simulation au 24 décembre 2026, brouillons inclus | — | ![](captures/apres-apparence-simulation-noel.png) |
| Simulation au 1er janvier 2027 | — | ![](captures/apres-apparence-simulation-nouvel-an.png) |
| Simulation au 28 mars 2027 (Pâques) | — | ![](captures/apres-apparence-simulation-paques.png) |

## Site public sous chaque thème (dérogation manuelle sur la base de test)

| Thème | Bureau | Mobile |
|---|---|---|
| Noël | ![](captures/apres-site-christmas-bureau.png) | ![](captures/apres-site-christmas-mobile.png) |
| Nouvel An | ![](captures/apres-site-new-year-bureau.png) | ![](captures/apres-site-new-year-mobile.png) |
| Pâques | ![](captures/apres-site-easter-bureau.png) | ![](captures/apres-site-easter-mobile.png) |

Les captures sont des images fixes : elles montrent l’état des décors à un instant donné, pas l’animation elle-même. Les corrections d’animation M1 à M6 sont vérifiées par des tests et par la relecture du code, **pas par une vidéo** (voir [BILAN.md](BILAN.md)).

## Éditions saisonnières (branche `refonte/editions-saisonnieres`)

Mêmes conditions que ci-dessus : base de test jetable, build de production, dérogation manuelle par thème. Aucune capture de projet n’est téléversée dans la base de test : les aperçus produit restent schématiques (fenêtres de démonstration), aucun visuel n’a été inventé. Le portrait local (`public/paterneSeka.jpeg`) remplace l’URL distante utilisée en production.

- **Avant** : `main` (`4bb1184`), Noël = palette et décors posés sur la mise en page normale.
- **Après** : trois compositions distinctes (Atelier éclairé, Aube, Chapitre), décrites dans [CALENDRIER_THEMES.md](CALENDRIER_THEMES.md).

### Avant / après, premier écran (1440 × 900 et 390 × 844)

| | Bureau | Mobile |
|---|---|---|
| Thème normal (inchangé) | ![](captures/editions-normal-bureau.png) | ![](captures/editions-normal-mobile.png) |
| Noël, avant | ![](captures/editions-avant-noel-bureau.png) | ![](captures/editions-avant-noel-mobile.png) |
| Noël, après (Atelier éclairé) | ![](captures/editions-noel-bureau.png) | ![](captures/editions-noel-mobile.png) |
| Nouvel An, après (Chapitre) | ![](captures/editions-nouvel-an-bureau.png) | ![](captures/editions-nouvel-an-mobile.png) |
| Pâques, après (Aube) | ![](captures/editions-paques-bureau.png) | ![](captures/editions-paques-mobile.png) |

### Projet à la une

| Édition | Bureau | Mobile |
|---|---|---|
| Noël | ![](captures/editions-noel-une-bureau.png) | ![](captures/editions-noel-une-mobile.png) |
| Nouvel An | ![](captures/editions-nouvel-an-une-bureau.png) | ![](captures/editions-nouvel-an-une-mobile.png) |
| Pâques | ![](captures/editions-paques-une-bureau.png) | ![](captures/editions-paques-une-mobile.png) |

### Niveaux de gris, mouvement réduit, bandeau fermé

| Vue | Comparaison (normal, Noël, Nouvel An, Pâques) |
|---|---|
| Premier écran, bureau | ![](captures/editions-gris-bureau-comparaison.png) |
| Premier écran, mobile | ![](captures/editions-gris-mobile-comparaison.png) |
| Projet à la une, bureau | ![](captures/editions-gris-une-bureau-comparaison.png) |

Sans couleur, sans animation et sans bandeau, l’ancien Noël se confond avec le thème normal. Les trois éditions restent identifiables par leur structure :

- **Atelier éclairé** : portrait dans un cadre éclairé à droite, établi de deux aperçus produit sous le texte, fil lumineux qui relie le portrait au projet à la une, présenté comme une pièce éclairée.
- **Aube** : surface claire, portrait découpé en arche avec une seconde arche décalée, projet à la une ouvert sur un passe-partout clair et résumé d’usage, passage clair → sombre après le premier bloc.
- **Chapitre** : composition asymétrique, millésime en tracé de fond, portrait en découpe nette, sélection avec un projet principal et une colonne « À parcourir ensuite ».

### Largeurs intermédiaires

| Largeur | Comparaison |
|---|---|
| 320 px | ![](captures/editions-320-comparaison.png) |
| 768 px | ![](captures/editions-768-comparaison.png) |

### Pages secondaires (traitements discrets)

| Édition | Réalisations | Étude de cas | Pied de page |
|---|---|---|---|
| Noël | ![](captures/editions-noel-work.png) | ![](captures/editions-noel-etude-de-cas.png) | ![](captures/editions-noel-pied.png) |
| Nouvel An | ![](captures/editions-nouvel-an-work.png) | ![](captures/editions-nouvel-an-etude-de-cas.png) | ![](captures/editions-nouvel-an-pied.png) |
| Pâques | ![](captures/editions-paques-work.png) | ![](captures/editions-paques-etude-de-cas.png) | ![](captures/editions-paques-pied.png) |
| Rendu classique choisi par le visiteur | — | — | ![](captures/editions-rendu-classique-pied.png) |

### Aperçu dans l’administration (simulation de date, brouillons inclus, rien n’est publié)

| Simulation | Capture |
|---|---|
| 24 décembre, FR | ![](captures/editions-admin-noel.png) |
| 31 décembre, FR (millésime 2027) | ![](captures/editions-admin-31-decembre.png) |
| 1er janvier, EN (même millésime 2027) | ![](captures/editions-admin-1er-janvier-en.png) |
| 28 mars 2027, Pâques | ![](captures/editions-admin-paques.png) |
