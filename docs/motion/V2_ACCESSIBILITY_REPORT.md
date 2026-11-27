# V2 — Rapport d'accessibilité

Objectif : WCAG 2.2 AA, **sans prétendre à une conformité complète** — les vérifications automatiques ne couvrent qu'une partie des critères.

## 1. Vérifié automatiquement (build de production, Chromium)

| Vérification | Résultat |
| --- | --- |
| axe-core (WCAG 2.0/2.1/2.2 A et AA), 7 pages × mouvement complet / réduit × desktop / mobile | Aucune violation *serious* ou *critical* (`tests/e2e/a11y.spec.ts`) |
| Mouvement réduit dès le chargement | Pas d'épinglage, pas de niveau graphique, pas de canvas WebGL, scène produit visible (opacité 1), cartes non collantes, texte rempli à 100 % |
| Bascule du réglage système **pendant la session** | `data-motion-active` et `data-pin` retirés à chaud, timelines GSAP annulées, scène visible ; retour automatique quand le réglage est réactivé |
| Clavier dans la scène épinglée | Un CTA estompé qui reçoit le focus ramène au début de la scène (CTA visible) |
| Galerie horizontale non épinglée | Piste focalisable (défilement au clavier), liens ordinaires |
| Nom du Hero | Nom accessible lu une fois (« Paterne SEKA »), lettres `aria-hidden` |
| Navigation, menu mobile, retour en haut, langue, ancres, retour / avance | Suites E2E existantes, toutes réussies |

## 2. Décisions d'accessibilité V2

- **Contraste du texte rempli au scroll** : opacité minimale portée de 0,16 à 0,4 (≈ 3,5:1 sur les fonds sombres, texte de grande taille ≥ 24 px semi-gras) après détection par axe.
- **Bandeaux de vélocité** : décoratifs (`aria-hidden`), leur contenu existe ailleurs (domaines dans le Hero, technologies listées par catégorie) ; exclus d'axe comme les marquees V1 (exception « décoration pure » de 1.4.3).
- **Nom monumental, chiffres romains, figure de méthode, fond shader, faisceaux, curseur** : décoratifs (`aria-hidden`), sans information propre.
- **Épinglage** : contenu dans l'ordre du DOM, aucun texte n'apparaît uniquement pendant une phase ; jamais sous 1024 px.
- **Clignotement** : aucun effet ne dépasse 3 éclairs par seconde (balayage de test : 1 passage / 1,8 s ; anneaux du 3D Pin : 1 / 0,8 s, faible contraste).
- **Animations continues** : bandeaux, faisceaux, shader, orbite de la figure — suspendus hors écran ou onglet masqué, absents en mouvement réduit. Le contrôle explicite est le réglage système (le sélecteur visible a été retiré par les travaux en cours de `main`, décision antérieure à la V2).
- **Curseur contextuel** : n'affiche que des libellés redondants (« Voir », flèche externe) ; curseur système conservé ; absent au tactile et dans les champs.
- **Transition circulaire** : partir du lien focalisé au clavier ; aucune pour le mouvement réduit.

## 3. Non vérifié

Lecteurs d'écran réels (NVDA, VoiceOver), Safari et Firefox (View Transitions, `@property`, `animation-timeline`), appareils physiques, zoom texte 200 % sur les scènes épinglées, navigation au contacteur. Le passage à 200 % de zoom réduit la largeur CSS : sous 1024 px l'épinglage est désactivé, mais cela n'a pas été testé.
