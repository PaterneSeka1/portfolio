# Rapport d'accessibilité

Objectif : WCAG 2.2 AA. **Aucune conformité complète n'est revendiquée** : seuls les points ci-dessous ont été vérifiés.

## 1. Vérifications automatisées (réellement exécutées)

`tests/e2e/a11y.spec.ts` : axe-core 4 (`@axe-core/playwright`), règles WCAG 2.0, 2.1 et 2.2 de niveaux A et AA.
- **Périmètre** : 7 pages (`/`, `/work`, `/work/rh-vedem`, `/expertise`, `/about`, `/contact`, `/en`) × mouvement complet / réduit × desktop / mobile.
- **Conditions** : après le défilement complet et la fin des animations.
- **Résultat final** : **aucune violation « serious » ni « critical »**.

Corrections faites grâce à cet audit :

| Problème | Origine | Correction |
| --- | --- | --- |
| Libellé de la fausse barre d'adresse des fenêtres produit (9 px, 45 % de blanc) | **Préexistant** | 75 % de blanc |
| Grisement à 38 % des étapes inactives des récits | **Introduit par la refonte** | Plus de grisement du texte ; l'étape active est soulignée par un trait et un numéro plein |
| Numéros décoratifs à 35 %, libellés à 45 %, mention « Simulation pédagogique » | Refonte | 60 à 65 % |

Exclusion documentée : les bandeaux défilants `aria-hidden` (contenu répété ailleurs dans la page) relèvent de l'exception « pure décoration » du critère 1.4.3.

## 2. Vérifications fonctionnelles (E2E Playwright, réussies)

| Critère | Vérification |
| --- | --- |
| 2.3.3 / mouvement réduit | Réglage système en mode Auto : aucune intro, aucun contenu masqué, texte du hero à opacité 1 |
| Choix utilisateur | Contrôle « Animations : Auto / Complètes / Réduites » dans le pied de page, mémorisé localement, appliqué sans rechargement ; « Complètes » n'outrepasse le réglage système que par choix explicite |
| 2.2.2 Pause | Boucles (marquees, illustrations, rotation) suspendues hors écran, onglet masqué, survol/focus ; coupées en mouvement réduit et dans les profils professional/minimal ; simulation avec pause |
| 2.4.1 | Lien d'évitement → `#main` focalisé |
| 2.1.1 / 2.4.3 clavier | Menu mobile : focus déplacé dans le menu, Échap ferme et rend le focus au bouton, arrière-plan `inert` |
| 4.1.2 / noms | Titre du hero lu en une fois (« Paterne SEKA… ») et non lettre par lettre : texte complet en `pm-sr-only`, copie animée `aria-hidden` |
| Contenu non bloqué | Saut rapide en bas de page (touche Fin) : aucun élément durablement invisible ; navigations rapides : aucune page vide ; filet de sécurité CSS si JS échoue (2,5 s) |
| Intro | `aria-hidden`, `pointer-events: none`, se termine seule même sans JS |
| 1.4.10 reflow | Aucun défilement horizontal à 320 px sur 6 pages |

## 3. Vérifications par conception (relues dans le code, non testées par un outil)

- Les animations de texte n'altèrent jamais la sémantique : les titres restent des `h1`/`h2` et leurs `id` sont conservés pour les `aria-labelledby` et les ancres.
- Aucune information essentielle ne dépend du survol : aperçus d'images décoratifs, liens visibles et tactiles.
- La simulation d'infrastructure n'annonce la ligne d'état (`aria-live`) qu'après une action de l'utilisateur, jamais pendant la lecture automatique.
- Aucun clignotement au-delà de 3 Hz : cycles les plus courts d'environ 1,2 s.
- Le curseur personnalisé est décoratif et conserve le curseur système.

## 4. Non vérifié / limites

- Pas de test avec lecteur d'écran réel (NVDA, VoiceOver, TalkBack).
- Pas de test sur Safari ni Firefox, ni sur un appareil tactile physique.
- Contrastes contrôlés automatiquement sur l'état final ; les états intermédiaires d'animation ne sont pas évalués.
- Administration non auditée (non modifiée).
