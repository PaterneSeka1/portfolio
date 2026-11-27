# Motion System — direction artistique, signature et règles

## 1. Direction artistique : « Du plan à la production »

Le portfolio raconte le métier de Paterne : transformer un besoin en application qui tourne en production. La direction artistique combine :

- **R1 (créativité technique)** : profondeur des fenêtres produit, spotlight, flux techniques, bandeaux défilants.
- **R2 (storytelling éditorial)** : typographie géante révélée par masques, tonalités de sections qui changent, chapitres numérotés, cartes empilées, CTA final monumental, curseur et boutons magnétiques.
- **L'identité PS** : monogramme géométrique, bleu marine (`ink #09131e`, `surface #0f1f30`), bleu institutionnel `#133a7c`, accent `#2563eb` / `#7cb2ff`, Sora (titres) + Inter (texte).

### Enrichissements visuels
| Élément | Avant | Après |
| --- | --- | --- |
| Typographie | Titres 2,25 rem, même graisse partout | Échelle éditoriale : nom du hero jusqu'à `clamp(3.5rem, 13vw, 12.5rem)` en Sora 800, titres de sections jusqu'à 4,5 rem, eyebrows numérotés (`01 —`) |
| Tonalités | Sombre uniforme | Alternance **ink** (défaut) / **paper** (`#eef2f7`, texte marine : section méthode) / **accent** (`#133a7c → #2563eb` : appels à l'action) |
| Profondeur | Ombres légères | Fenêtres en perspective 3D (rotateX à l'entrée, parallaxe pointeur + scroll), couches à profondeurs distinctes |
| Lignes techniques | Grille de points | Lignes « blueprint » qui se tracent, connecteurs animés, paquets qui circulent (infra, expertises) |
| Monogramme | Filigrane à 1,8 % d'opacité | Signature animée : tracé puis remplissage (intro, footer) |

## 2. Signature Motion Design

| # | Effet signature | Rôle | Utilisé | Jamais | Durée / courbe |
| --- | --- | --- | --- | --- | --- |
| S1 | **Révélation typographique par masque** (mots qui montent d'une ligne de base) | Donner la voix éditoriale | Nom du hero, titres de sections, titre du footer, titres d'études de cas | Paragraphes, labels, boutons | 950 ms / mot, décalage 60 ms, `--pm-ease-enter` |
| S2 | **Monogramme tracé** (contour puis remplissage) | Signature d'auteur | Intro (1re visite), footer | Plus de 2 fois par page | Tracé 800–1400 ms, remplissage 400–700 ms |
| S3 | **Rideau / masque** (`clip-path` inset) | Transition entre états | Intro, transitions de pages, images (image reveal), menu mobile (cercle) | Petits éléments, texte courant | 800–1100 ms, `--pm-ease-mask` |
| S4 | **Profondeur** (perspective, couches) | Mettre en valeur les réalisations | Hero (fenêtres), projet principal, cartes | Textes, formulaires | Pointeur : inertie 0,12 ; scroll : `--progress` |
| S5 | **Flux techniques** (lignes, paquets) | Démontrer l'ingénierie | Infra, illustrations d'expertise, ligne de méthode | Décoration gratuite | 1,1–2,4 s, linéaire ou `enter` |
| S6 | **Interactions magnétiques** | Rendre les CTA vivants | CTA principaux (hero, footer, contact) | Liens de navigation, champs | Rayon 160 px, force 0,3, retour 400 ms |
| S7 | **Transitions éditoriales** (changement de tonalité, bandeau typographique) | Rythmer la lecture | Entre grandes sections | Au sein d'une section | Tonalité : 700 ms |

### Règles de combinaison
1. **Un seul premier plan animé à la fois** par écran : si un titre S1 joue, le visuel associé attend (décalage ≥ 200 ms) ou reste calme.
2. **Arrière-plan** : jamais plus d'une animation continue visible (marquee *ou* halo), toujours suspendue hors écran.
3. S1 et S3 ne s'appliquent pas au même élément (masque de mots *ou* masque de bloc).
4. Une apparition au scroll et un survol n'agissent jamais sur la même propriété (D-04).
5. Les sections calmes (collaboration, mentions) n'utilisent que `fade` : alternance spectaculaire / calme.

## 3. Les trois niveaux de mouvement

| Niveau | Rôle | Exemples | Amplitude |
| --- | --- | --- | --- |
| Premier plan | Ce que le visiteur doit lire | Nom du hero, titres S1, visuel de projet | Forte (masques, 110 %) |
| Second plan | Accompagne | Paragraphes, CTA, chips, listes | Moyenne (24 px, fade-up) |
| Arrière-plan | Ambiance | Grille, halo, marquee, filigrane | Faible, lente, suspendue hors écran |

## 4. Chorégraphies par section (accueil)

| Section | Attire l'attention | Apparaît en 1er | Ordre ensuite | Rythme | Pendant le scroll | Vers la suivante | Mobile | Reduced motion |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Intro (1re visite) | Monogramme | Tracé du P puis du S | Remplissage → rideau | 1,9 s, auto-terminé | — | Le rideau découvre le hero | Identique, plus petit | Absente |
| Hero | Nom géant | Lettres du prénom (34 ms/lettre) | Nom → rôle → promesse → CTA → liens → fenêtres en perspective → chips | Rapide puis posé (~1,6 s) | Scène : le nom glisse, les fenêtres se redressent (desktop) | Bandeau typographique des domaines | Pas de scène épinglée, entrée simple | Tout visible immédiatement |
| Projet principal | Capture (image reveal) | Visuel | Badges → titre S1 → étapes Problème/Solution/Points clés/Résultat | Narratif, sticky | L'étape au centre s'éclaire | — | Étapes empilées, visuel au-dessus | Toutes les étapes pleinement visibles |
| Réalisations | Cartes | Titre S1 | Cartes décalées (90 ms), hauteurs variées | Moyen | — | — | Une colonne | Statique |
| Capacités (Bento) | Illustration active | Titre | Tuiles en cascade, illustrations qui démarrent visibles | Vivant | Illustrations en pause hors écran | Changement de tonalité vers *paper* | Une colonne, illustrations simplifiées | Illustrations figées (état lisible) |
| Méthode (*paper*) | Grand numéro d'étape | Titre | Étapes ; la ligne se remplit avec la progression | Lent, éditorial | Étape active au centre | Retour vers *ink* | Liste verticale, ligne verticale | Toutes les étapes égales |
| Infrastructure | Paquet en mouvement | Titre | Nœuds → paquet → réponse | Démonstration (rejouable) | Démarre une fois visible | — | Vertical | Diagramme statique + texte |
| Collaboration | — | Fade | Chips en cascade | Calme | — | — | — | Statique |
| Parcours / CTA | CTA | Cartes | — | Calme | — | Footer | — | — |
| Footer | Phrase géante S1 | Monogramme S2 | Titre → CTA magnétique → liens | Conclusion | — | — | Typo réduite | Statique |

## 5. Tokens

Source : `app/_components/motion/core/motion.tokens.ts`, miroir CSS `styles/motion.css` (cohérence testée).

| Catégorie | Token | Valeur | Origine |
| --- | --- | --- | --- |
| Feedback | `--pm-duration-feedback` | 120 ms | cahier des charges |
| Micro-interaction | `--pm-duration-micro` | 200 ms | idem |
| Composant | `--pm-duration-component` | 380 ms | idem |
| Révélation de section | `--pm-duration-section` | 720 ms | R2 : 1000 ms, raccourci pour un recruteur pressé |
| Éditorial | `--pm-duration-editorial` | 950 ms | R2 : lignes 1100 ms |
| Cinématique | `--pm-duration-cinematic` | 1200 ms | R2 : lettres 1200 ms |
| Courbe d'entrée | `--pm-ease-enter` | `cubic-bezier(.22,.8,.2,1)` | R2 mesurée |
| Courbe de masque | `--pm-ease-mask` | `cubic-bezier(.77,0,.18,1)` | R2 mesurée |
| Expo | `--pm-ease-expo` | `cubic-bezier(.16,1,.3,1)` | existant |
| Rebond léger | `--pm-ease-emphasized` | `cubic-bezier(.3,0,0,1.15)` | existant |
| Distances | `xs/sm/md/lg/xl` | 2 / 8 / 24 / 40 / 80 px | R2 : 40 px (sections), 80 px (portrait) |
| Staggers | `chars/words/items/sections` | 32 / 60 / 90 / 140 ms | R2 : 60 ms (lettres, 4 lettres) |
| Suivi (lerp/frame) | cursor / tilt / magnetic | 0,18 / 0,12 / 0,2 | R2 : anneau 0,18 |
| Magnétique | rayon / force | 160 px / 0,3 | R2 |

Les anciennes variables `--motion-*` restent définies (compatibilité de l'admin et des composants non migrés).

## 6. Profils

| Profil | Durées | Distances | Parallaxe | Pointeur | Boucles | Intro | Usage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cinematic | ×1 | ×1 | 1 | 1 | oui | complète | site public |
| immersive | ×0,85 | ×0,8 | 0,7 | 0,8 | oui | courte | site vitrine |
| playful | ×0,75 | ×0,9 | 0,5 | 1 | oui | courte | app pédagogique (courbe à rebond) |
| professional | ×0,55 | ×0,4 | 0 | 0,3 | non | aucune | app métier, admin |
| minimal | ×0,4 | ×0,2 | 0 | 0 | non | aucune | dashboard |
| reduced | 0 | 0 | 0 | 0 | non | aucune | accessibilité |

## 7. Préférences et contrôle central

- `html[data-motion]` = choix (`auto|full|reduced`), `html[data-motion-active]` = animations autorisées, `html[data-intro]` = `full|short`.
- Script inline avant peinture (`motionBootScript`), puis `MotionProvider` synchronise en direct (changement du réglage système, autre onglet via `storage`).
- Boucles : suspendues hors écran (`data-ambient` + IntersectionObserver), en onglet masqué (rAF suspendu par le navigateur, `usePageVisibility` pour les minuteries), au survol/focus (marquee, rotation).
- Nettoyage : chaque îlot retire ses écouteurs ; la boucle de scroll partagée se désinscrit quand plus aucun abonné.
