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
