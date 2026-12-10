# MISSION — PHASE 2 : CREATIVE SHOWCASE & PATERNE MOTION KIT V2

## 1. Rôle

Agis comme une équipe senior spécialisée en :

- Creative Frontend Development.
- Motion Design.
- Direction artistique digitale.
- UI/UX Design.
- React et Next.js.
- GSAP et ScrollTrigger.
- Motion.
- WebGL.
- Three.js.
- Shaders.
- Animations physiques.
- Software Architecture.
- Accessibilité.
- Optimisation des performances.
- Tests fonctionnels et visuels.

Tu dois analyser, concevoir, implémenter, tester, optimiser et documenter les améliorations.

Ne te limite pas à proposer des recommandations.

---

# PARTIE I — CONTEXTE ET AMBITION

## 2. Contexte

Tu interviens sur mon portfolio :

https://github.com/PaterneSeka1/portfolio

Le fichier [`ANIMATIONS.md`](ANIMATIONS.md), dans `docs/motion/`, contient le cahier des charges initial.

Une première refonte immersive a déjà été réalisée.

Elle a permis de construire le Paterne Motion Kit, d'améliorer le Hero, la navigation, les projets, les expertises, le storytelling, les transitions et les micro-interactions.

Le résultat est beaucoup mieux qu'auparavant.

Cependant, je trouve que le portfolio manque toujours d'animations.

Je souhaite une expérience beaucoup plus vivante, expressive, dynamique et immersive.

Je ne veux plus simplement d'un portfolio professionnel contenant des composants animés.

Je veux que le portfolio lui-même se comporte comme une véritable expérience interactive.

## 3. Références principales

Analyser de nouveau :

- https://www.elmachhoune.me/
- https://nenefofana.up.railway.app/

Je souhaite retrouver leurs comportements d'animation avec une fidélité élevée, tout en conservant mon identité.

La nouvelle version doit également dépasser ces références lorsque des techniques plus intéressantes peuvent être utilisées.

## 4. Changement de philosophie

La première refonte a privilégié :

- La sobriété.
- La légèreté.
- Les animations CSS.
- Les révélations ponctuelles.
- Les interactions discrètes.
- Une approche professionnelle relativement institutionnelle.

Cette approche a produit une bonne fondation technique, mais elle ne correspond pas entièrement à mon ambition créative.

Pour cette deuxième phase :

- Ne réduis pas systématiquement l'intensité des animations.
- Ne remplace pas automatiquement un effet spectaculaire par un simple fade-in.
- Ne rejette pas une bibliothèque uniquement pour éviter une dépendance.
- Ne limite pas le projet à CSS.
- Ne limite pas les animations aux entrées de composants.
- Ne considère pas un effet comme inutile simplement parce qu'il est décoratif.

Une animation décorative peut être pertinente si elle renforce l'identité visuelle, la profondeur, la cohérence ou l'immersion.

En revanche, toute animation doit rester compatible avec une navigation utilisable, une bonne lisibilité et une expérience accessible.

Implémente, mesure, optimise, puis décide.

Ne supprime pas prématurément un effet intéressant sur la base d'une hypothèse de performance.

---

# PARTIE II — AUDIT DE LA VERSION ACTUELLE

## 5. Lecture du contexte

Lire intégralement :

- `ANIMATIONS.md`
- `docs/motion/AUDIT_MOTION.md`
- `docs/motion/REFERENCE_ANIMATIONS.md`
- `docs/motion/MOTION_SYSTEM.md`
- `docs/motion/ANIMATION_MAP.md`
- `docs/motion/COMPONENT_CATALOG.md`
- `docs/motion/INTEGRATION_GUIDE.md`
- `docs/motion/IMPLEMENTATION_REPORT.md`
- `docs/motion/PERFORMANCE_REPORT.md`
- `docs/motion/ACCESSIBILITY_REPORT.md`
- Les documents de suivi et de reprise existants.

Ne recommence pas la première mission depuis zéro.

## 6. Audit Git

Analyser toutes les branches locales et distantes.

Le dernier audit GitHub a identifié :

- `main`
- `feature/immersive-motion-design`
- `refactor/portfolio-v2`
- `second`

À la date du précédent audit, main était en avance de deux commits sur feature/immersive-motion-design.

Commit de référence observé : `d777e8b`.

Vérifier l'état réel du dépôt avant de prendre une décision.

Créer une nouvelle branche :

`feature/creative-showcase-v2`

Utiliser un worktree si des travaux sont en cours.

Ne pas écraser les modifications existantes.

## 7. Audit réel des animations V1

Identifier :

- Les animations réellement utilisées.
- Les animations disponibles uniquement dans le Motion Lab.
- Les composants créés mais inutilisés.
- Les animations simplifiées.
- Les animations écartées.
- Les animations trop discrètes.
- Les animations qui ne fonctionnent qu'une fois.
- Les animations peu visibles sur mobile.
- Les effets peu perceptibles par l'utilisateur.
- Les sections encore statiques.
- Les transitions insuffisantes.
- Les éventuelles régressions.

Le précédent audit a relevé notamment :

- Une majorité d'animations ponctuelles.
- Un manque de transformations continues liées au scroll.
- Un profil cinematic relativement modéré.
- Des cartes empilées non utilisées.
- Un Hero non épinglé.
- Des effets WebGL écartés.
- Des bordures animées remplacées par des effets plus simples.
- Des animations 3D réduites.
- Des transitions entre sections insuffisamment développées.

Vérifier chaque constat dans le code et dans le navigateur.

## 8. Vérification des préférences d'animation

Avant de conclure qu'une animation manque, vérifier :

- `prefers-reduced-motion`.
- La préférence enregistrée dans localStorage.
- La clé `pm-motion`.
- Les attributs `data-motion-active`.
- Le profil réellement appliqué.
- Les variables CSS du Motion Kit.
- Les conditions liées au viewport.
- Les conditions liées au type de pointeur.
- Les observateurs de visibilité.
- Les éventuelles erreurs d'hydratation.
- Les erreurs JavaScript.
- Les animations suspendues par erreur.
- Les animations interrompues lors d'une navigation.

Vérifier que le mode Complet fonctionne réellement lorsque les préférences système le permettent.

Ne pas contourner les préférences d'accessibilité.

## 9. Baseline visuelle

Avant toute modification :

- Lancer le portfolio.
- Examiner toutes les pages publiques.
- Enregistrer des vidéos de navigation.
- Enregistrer des vidéos de défilement.
- Capturer les interactions principales.
- Mesurer les performances.
- Identifier les zones peu animées.

Conserver ces preuves afin de pouvoir comparer réellement la V1 et la V2.

---

# PARTIE III — ANALYSE DES RÉFÉRENCES

## 10. Réanalyse approfondie

Utiliser Playwright et les outils de développement du navigateur.

Ne pas se contenter des observations documentées lors de la première mission.

Analyser :

- Premier chargement.
- Visite répétée.
- Navigation.
- Défilement lent.
- Défilement rapide.
- Défilement inverse.
- Changements de direction.
- Interactions au pointeur.
- Survol.
- Clic.
- Transitions.
- Mobile.
- Tablette.
- Desktop.
- Comportement des animations interrompues.

Examiner particulièrement les effets documentés :

- R1-04.
- R1-08.
- R1-09.
- R1-10.
- R1-12.
- R2-06.
- R2-08.
- R2-09.
- R2-12.
- R2-13.
- R2-19.

Identifier pourquoi ils n'ont pas été reproduits fidèlement lors de la première phase.

Trouver des solutions permettant de les intégrer correctement.

## 11. Références supplémentaires

Étudier les démonstrations et documentations de :

- https://reactbits.dev/
- https://ui.aceternity.com/
- https://magicui.design/
- https://tympanus.net/codrops/
- https://gsap.com/
- https://motion.dev/
- https://www.awwwards.com/
- https://www.cssdesignawards.com/
- https://lenis.darkroom.engineering/
- https://threejs.org/
- https://www.hover.dev/
- https://www.framer.com/motion/

Étudier également les techniques suivantes lorsqu'elles sont pertinentes :

- Kinetic Typography.
- Creative Coding.
- Generative Art.
- Scroll-driven Animations.
- Motion Choreography.
- Shader Transitions.
- Interactive Canvas.
- WebGL Image Effects.
- Fluid Simulation.
- Procedural Backgrounds.

Vérifier les licences avant toute réutilisation de code ou de composants.

Ne pas copier les contenus personnels, les logos, les photographies ou les ressources propriétaires des sites.

---

# PARTIE IV — PATERNE MOTION KIT V2

## 12. Nouveau profil Showcase

Ajouter un septième profil :

`showcase`

Conserver :

- cinematic
- immersive
- playful
- professional
- minimal
- reduced

Le profil showcase doit devenir le profil principal du portfolio public.

Il doit permettre :

- Scènes épinglées.
- Transformations continues.
- Parallaxe multicouche.
- Animations de perspective.
- Effets de profondeur.
- Transitions complexes.
- Galeries immersives.
- Typographie cinétique.
- Interactions physiques.
- Arrière-plans interactifs.
- Effets WebGL optionnels.
- Animations liées à la vitesse du scroll.

Ne pas simplement augmenter tous les multiplicateurs existants.

Le profil doit activer de véritables capacités supplémentaires.

## 13. Niveaux de qualité graphique

Créer un système interne permettant d'adapter les effets.

### High

- Effets graphiques avancés.
- Parallaxes multicouches.
- Scènes complexes.
- WebGL lorsque nécessaire.
- Interactions riches.

### Balanced

- Effets principaux conservés.
- Réduction des particules.
- Réduction des résolutions canvas.
- Simplification de certaines scènes.

### Lightweight

- Animations CSS et SVG.
- Réduction des effets coûteux.
- Expérience fluide sur appareils modestes.

### Reduced

- Contenus accessibles immédiatement.
- Absence de mouvement non essentiel.
- Alternatives statiques.

Ne pas considérer automatiquement tous les téléphones comme des appareils incapables de supporter des animations riches.

Adapter les effets selon les capacités réellement observées et les préférences utilisateur.

Ne pas collecter de données inutiles sur les appareils.

## 14. Motion Engine

Étendre le moteur existant.

Conserver :

- CSS.
- IntersectionObserver.
- RequestAnimationFrame.
- ScrollScene.
- MotionObserver.
- MotionProvider.
- View Transitions.
- SVG.

Autoriser l'intégration de :

- GSAP.
- ScrollTrigger.
- Motion.
- Lenis.
- Three.js.
- React Three Fiber.
- WebGL.
- Canvas.
- Web Animations API.

Attribuer une responsabilité claire à chaque moteur.

### CSS

Micro-interactions et animations simples.

### Motion

Transitions React, présence, springs, layout et interactions physiques.

### GSAP

Chorégraphies, timelines et transformations complexes.

### ScrollTrigger

Scènes liées au défilement et séquences épinglées.

### Lenis

Défilement fluide lorsque son intégration est réellement bénéfique.

### Three.js et WebGL

Scènes graphiques, shaders et effets impossibles ou trop complexes en CSS.

Ne pas faire contrôler la même propriété d'un même élément par plusieurs moteurs simultanément.

## 15. Architecture cible

Étendre l'architecture existante.

```text
app/_components/motion/
├── core/
│   ├── MotionProvider.tsx
│   ├── MotionObserver.jsx
│   ├── MotionPreferences.tsx
│   ├── motion.config.ts
│   ├── motion.tokens.ts
│   ├── motion.presets.ts
│   ├── motion.types.ts
│   ├── motion.loop.ts
│   └── motion.utils.ts
│
├── engines/
│   ├── gsap-adapter.ts
│   ├── scroll-trigger.ts
│   ├── motion-adapter.ts
│   ├── smooth-scroll.ts
│   └── webgl-adapter.ts
│
├── scenes/
│   ├── PinnedScene.tsx
│   ├── ScrollSequence.tsx
│   ├── CinematicScene.tsx
│   ├── StackedCards.tsx
│   ├── HorizontalGallery.tsx
│   ├── ScrollStory.tsx
│   ├── SceneTransition.tsx
│   └── PerspectiveScene.tsx
│
├── text/
│   ├── SplitText.tsx
│   ├── KineticTypography.tsx
│   ├── TextScramble.tsx
│   ├── ScrollTextFill.tsx
│   ├── TextStrokeReveal.tsx
│   ├── VelocityMarquee.tsx
│   ├── CharacterDisplacement.tsx
│   └── TextMorph.tsx
│
├── images/
│   ├── ImageReveal.tsx
│   ├── ImageSliceReveal.tsx
│   ├── ImageDistortion.tsx
│   ├── ImageTrail.tsx
│   ├── ImageStack.tsx
│   ├── ImageParallax.tsx
│   └── DisplacementTransition.tsx
│
├── interactions/
│   ├── PointerTilt.jsx
│   ├── MagneticButton.tsx
│   ├── CustomCursor.tsx
│   ├── CursorTrail.tsx
│   ├── HolographicCard.tsx
│   ├── Pin3D.tsx
│   ├── BorderBeam.tsx
│   ├── MovingBorder.tsx
│   ├── SpotlightCard.tsx
│   └── HoverImagePreview.tsx
│
├── backgrounds/
│   ├── AuroraBackground.tsx
│   ├── ParticleField.tsx
│   ├── InteractiveGrid.tsx
│   ├── BackgroundBeams.tsx
│   ├── GridDistortion.tsx
│   ├── AnimatedNoise.tsx
│   ├── CanvasReveal.tsx
│   └── MeshGradient.tsx
│
├── transitions/
│   ├── PageTransition.tsx
│   ├── AnimatedMenu.tsx
│   ├── MaskTransition.tsx
│   ├── SharedElement.tsx
│   ├── CircularReveal.tsx
│   └── LiquidTransition.tsx
│
├── visuals/
├── feedback/
├── hooks/
├── styles/
└── index.ts
```

Cette architecture constitue une cible et non une obligation de créer artificiellement tous ces fichiers.

Réutiliser les composants déjà présents.

Ne pas créer de doublons.

Séparer les primitives réutilisables des scènes spécifiques au portfolio.

---

# PARTIE V — CHORÉGRAPHIE ET EXPÉRIENCE GLOBALE

## 16. Animation de la page entière

La nouvelle version doit animer la composition générale et pas seulement les composants individuels.

Travailler à trois niveaux :

### Premier niveau : composants

- Boutons.
- Textes.
- Images.
- Cartes.
- Icônes.

### Deuxième niveau : sections

- Transformations de compositions.
- Évolutions de perspectives.
- Storytelling.
- Séquences continues.
- Transitions de couleurs.

### Troisième niveau : expérience globale

- Continuité entre les sections.
- Changements de profondeur.
- Navigation cinématique.
- Rythme général.
- Transformations liées à la progression du visiteur.

Les trois niveaux doivent être cohérents.

## 17. Motion Choreography

Créer des timelines de référence pour les principales scènes.

Chaque scène doit définir :

- Un point de départ.
- Un point d'arrivée.
- Des états intermédiaires.
- Des transformations.
- Une progression.
- Un rythme.
- Des interactions.
- Une alternative mobile.
- Une alternative accessible.

Prévoir des animations qui peuvent évoluer dans les deux directions du scroll.

Éviter une succession d'animations indépendantes qui donnent l'impression de clignoter sans continuité.

## 18. Scroll Velocity

Créer un système permettant d'exploiter :

- La vitesse du défilement.
- Sa direction.
- Son accélération.
- Son ralentissement.

Applications possibles :

- Inclinaison légère des cartes.
- Accélération du marquee.
- Déformation typographique.
- Parallaxe.
- Effets de profondeur.
- Réaction des arrière-plans.

Les effets doivent revenir progressivement à leur état normal lorsque le scroll s'arrête.

Ne jamais rendre le défilement imprévisible ou difficile à contrôler.

## 19. Transitions entre sections

Créer une continuité graphique entre les sections.

Exemples :

- Le visuel du Hero devient une présentation de projet.
- Une ligne du projet se transforme en diagramme.
- Un titre se transforme en bandeau typographique.
- Un fond change progressivement de couleur.
- Une image s'agrandit et révèle la section suivante.
- Un monogramme devient un masque de transition.
- Les éléments se recomposent pour introduire une nouvelle section.

Créer des primitives réutilisables.

Ne pas introduire d'informations supplémentaires simplement pour remplir les transitions.

---

# PARTIE VI — HERO CINÉMATIQUE AVANCÉ

## 20. Introduction

Améliorer l'introduction existante.

Étudier :

- Animation du logo.
- Tracé SVG.
- Morphing.
- Masques.
- Révélation typographique.
- Transition vers le portrait.
- Ouverture par rideaux.
- Révélation en plusieurs couches.

Créer une introduction avec une véritable signature personnelle.

Ne pas ajouter de faux pourcentage de chargement.

Préserver l'accès rapide au contenu et une alternative en mouvement réduit.

## 21. Hero épinglé

Créer une scène cinématique épinglée sur desktop.

Le scroll doit piloter directement la progression.

Séquence indicative :

### Phase 1 — Identité

- Nom monumental.
- Portrait.
- Intitulé professionnel.
- Proposition de valeur.
- Arrière-plan réactif.

### Phase 2 — Décomposition

- Les lignes du nom se séparent.
- Les lettres évoluent.
- Le portrait se déplace.
- Les éléments secondaires changent d'opacité et de profondeur.

### Phase 3 — Perspective

- Les fenêtres produit apparaissent.
- Elles se déplacent sur plusieurs couches.
- La perspective évolue.
- Les visuels changent d'échelle.

### Phase 4 — Immersion

- Une fenêtre principale s'agrandit.
- Les autres éléments se repositionnent.
- Le fond évolue.
- Le projet devient le centre de l'attention.

### Phase 5 — Transition

- Le Hero se transforme progressivement en section projets.
- Le défilement normal reprend naturellement.

Adapter la longueur de cette séquence afin d'éviter un parcours excessivement long.

Ne pas piéger l'utilisateur dans la scène.

Les liens et CTA doivent rester accessibles.

## 22. HeroShowcase avancé

Améliorer profondément le composant existant.

Je souhaite :

- Fenêtres flottantes.
- Perspective expressive.
- Profondeur multicouche.
- Décomposition et recomposition.
- Rotation 3D.
- Parallaxe au scroll.
- Parallaxe au pointeur.
- Déplacement avec inertie.
- Reflets subtils.
- Animations de contours.
- Changement progressif d'échelle.

Étudier la possibilité de présenter plusieurs réalisations sous forme d'une scène interactive.

Utiliser les captures réelles lorsqu'elles sont disponibles.

Ne pas inventer de captures ou de données.

## 23. Arrière-plan du Hero

Créer une ambiance vivante.

Étudier :

- Aurora.
- Animated Mesh Gradient.
- Interactive Grid.
- Background Beams.
- Halo réactif.
- Lignes de blueprint.
- Déformations légères.
- Canvas Reveal.

Sélectionner un effet principal et des accompagnements légers.

Le fond doit renforcer l'identité technologique du portfolio sans réduire la lisibilité.

---

# PARTIE VII — PRÉSENTATION IMMERSIVE DES PROJETS

## 24. Stacked Cards

Réintroduire les cartes empilées au défilement.

La première version les avait écartées en raison de problèmes de hauteur.

Résoudre cette difficulté en distinguant :

- Les présentations visuelles compactes.
- Les informations détaillées.
- Les liens vers les études de cas.

Prévoir :

- Superposition.
- Changement d'échelle.
- Perspective.
- Déplacement vertical.
- Profondeur.
- Transition entre cartes.
- Indicateur de progression.

Sur mobile, adopter une composition adaptée.

Ne jamais masquer définitivement le contenu.

## 25. Galerie horizontale

Créer une galerie horizontale immersive sur desktop.

Prévoir :

- Grandes captures.
- Déplacement horizontal piloté par le scroll.
- Numéros animés.
- Titres dynamiques.
- Parallaxe interne.
- Transition entre images.
- Progression.
- CTA accessibles.

Sur mobile, prévoir un défilement tactile ou une présentation verticale adaptée.

Ne pas détourner systématiquement le scroll vertical.

## 26. Projet principal

Transformer le projet principal en scène narrative.

La capture et les éléments visuels doivent évoluer selon les étapes :

- Problème.
- Conception.
- Solution.
- Fonctionnalités.
- Architecture.
- Résultats réels.

Ne pas simplement changer la couleur de l'étape active.

Créer une transformation visible de l'illustration et de la composition.

## 27. Holographic Cards

Créer des cartes interactives proches des effets 3D observés dans le premier portfolio.

Prévoir :

- Inclinaison expressive.
- Perspective.
- Couches indépendantes.
- Reflets.
- Spotlight.
- Border Beam.
- CTA flottant.
- Faisceau visuel.
- Anneaux animés.

Étudier une inclinaison pouvant atteindre les valeurs observées dans la référence lorsque cela reste ergonomique.

Préserver la lisibilité des textes.

Réserver les inclinaisons importantes aux visuels plutôt qu'aux blocs textuels longs.

## 28. 3D Pin Effect

Créer un composant réutilisable reproduisant le principe de la carte 3D avec :

- Carte inclinée.
- Élément flottant.
- Faisceau.
- Anneaux.
- Profondeur.
- Animation de retour.

Intégrer au Motion Lab et utiliser sur des projets sélectionnés.

## 29. Navigation entre projets

Créer des transitions avancées entre :

- Carte.
- Miniature.
- Galerie.
- Étude de cas.
- Projet suivant.

Étudier :

- Shared Element Transitions.
- Image Expansion.
- Mask Reveal.
- Perspective Transition.
- Image Morph.
- Dissolve.

Préserver les comportements de navigation natifs et le retour arrière.

---

# PARTIE VIII — ANIMATIONS D'IMAGES

## 30. Catalogue avancé

Créer ou intégrer les effets pertinents suivants :

- Image Slice Reveal.
- Image Curtain.
- Image Stack.
- Image Trail.
- Image Distortion.
- Image Displacement.
- Liquid Transition.
- RGB Shift.
- Glitch léger.
- Image Morphing.
- Pixel Reveal.
- Grid Reveal.
- Image Parallax.
- Perspective Reveal.
- Image Zoom.
- Image Mask.
- Image Ripple.
- Hover Image Preview.

Tester ces animations dans le Motion Lab.

Sélectionner celles qui correspondent au portfolio.

## 31. Image Trail

Étudier un effet dans lequel des miniatures de projets apparaissent temporairement lors du déplacement du pointeur dans une zone définie.

Utiliser uniquement des images autorisées.

Prévoir :

- Nombre maximal d'images.
- Durée de vie.
- Distance minimale entre apparitions.
- Nettoyage.
- Désactivation hors zone.
- Désactivation tactile.
- Reduced motion.

Ne pas laisser l'effet envahir les liens ou les contenus essentiels.

## 32. Displacement et shaders

Étudier des transitions d'images basées sur des shaders.

Objectifs :

- Déformation contrôlée.
- Transition fluide entre deux visuels.
- Effet liquide.
- Distorsion au survol.
- Réaction au pointeur.

Utiliser WebGL uniquement lorsque cela apporte un résultat réellement supérieur.

Prévoir une alternative CSS ou statique si WebGL échoue.

---

# PARTIE IX — TYPOGRAPHIE CINÉTIQUE

## 33. Kinetic Typography

La typographie doit devenir un élément majeur de l'expérience.

Créer des variantes :

- Letter Reveal.
- Word Reveal.
- Line Reveal.
- Character Displacement.
- Text Scramble.
- Text Shuffle.
- Text Morph.
- Text Stroke Reveal.
- Scroll Text Fill.
- Text Stretch.
- Text Wave.
- Text Mask.
- Rotating Text.
- Variable Font Animation.
- Velocity Text.
- Split Text.
- Blur Reveal.

Ne pas utiliser le même effet sur tous les titres.

## 34. Scroll Text Fill

Créer des sections dans lesquelles un texte évolue progressivement selon le scroll.

Exemples :

- Texte contour vers texte plein.
- Mots qui deviennent visibles progressivement.
- Changement progressif de couleur.
- Révélation par masque.
- Déplacement de certaines lettres.

Le texte complet doit rester accessible aux lecteurs d'écran.

Éviter de ralentir la lecture des paragraphes importants.

## 35. Velocity Marquee

Créer un marquee qui réagit à la vitesse et à la direction du scroll.

Prévoir :

- Accélération progressive.
- Inertie.
- Changement de direction.
- Retour à la vitesse normale.
- Pause.
- Reduced motion.

Utiliser pour les technologies, domaines d'expertise et transitions éditoriales.

## 36. Typographie monumentale

Exploiter davantage :

- Les grandes tailles.
- Les compositions asymétriques.
- Les lettres en contour.
- Les titres sur plusieurs niveaux.
- Les masques.
- Les espaces négatifs.
- Les transformations au défilement.

Préserver une expérience lisible en français et en anglais.

---

# PARTIE X — ARRIÈRE-PLANS ET CREATIVE CODING

## 37. Catalogue graphique

Étudier et implémenter les effets pertinents parmi :

- Aurora Background.
- Animated Mesh Gradient.
- Background Beams.
- Interactive Grid.
- Grid Distortion.
- Particle Field.
- Canvas Reveal.
- Animated Noise.
- Flowing Lines.
- Ripple Grid.
- Particle Connections.
- Orbiting Elements.
- Animated Shapes.
- Fluid Cursor.
- Gradient Waves.
- Dot Grid.
- Star Field.
- Procedural Patterns.
- Shader Background.

Les effets non retenus pour le portfolio peuvent enrichir le Motion Lab.

## 38. Arrière-plans réactifs

Créer des fonds capables de réagir :

- Au pointeur.
- Au scroll.
- À la section active.
- À la progression d'une scène.
- À une interaction.
- Au changement de page.

Éviter les fonds génériques sans lien avec la direction artistique.

## 39. Changement de tonalité

Créer une évolution cohérente des couleurs pendant la navigation.

Prévoir des transitions entre :

- Bleu marine profond.
- Surfaces intermédiaires.
- Sections claires.
- Bleu institutionnel.
- Accents.

La navigation doit adapter automatiquement son contraste lorsque nécessaire.

Ne pas simplement inverser arbitrairement toutes les couleurs.

## 40. WebGL et Canvas

Je souhaite que ces technologies soient réellement étudiées pendant cette phase.

Créer des démonstrations concrètes lorsque pertinentes.

Applications possibles :

- Distorsion d'images.
- Arrière-plan interactif.
- Révélation par particules.
- Effets de lumière.
- Transitions liquides.
- Scènes 3D.
- Animation du monogramme.

Ne pas introduire un moteur WebGL global sur toutes les pages.

Charger les effets uniquement lorsqu'ils sont nécessaires.

Prévoir la gestion de la perte du contexte WebGL.

---

# PARTIE XI — INTERACTIONS PHYSIQUES

## 41. Magnetic Interactions

Améliorer les boutons magnétiques existants.

Prévoir :

- Rayon configurable.
- Force configurable.
- Inertie.
- Spring.
- Déplacement indépendant du libellé.
- Retour progressif.
- Réaction à la vitesse du pointeur.

Maintenir une zone interactive stable.

## 42. Curseur contextuel

Améliorer le curseur personnalisé.

États possibles :

- Default.
- Link.
- View Project.
- Explore.
- Drag.
- Next.
- Previous.
- Close.
- External Link.

Le curseur doit pouvoir changer :

- Taille.
- Forme.
- Libellé.
- Couleur.
- Opacité.
- Inertie.

Préserver le curseur natif dans les champs de formulaire et les situations nécessaires.

Désactiver sur les appareils tactiles.

## 43. Interactions physiques supplémentaires

Étudier :

- Spring Animation.
- Elastic Hover.
- Inertia.
- Drag Interaction.
- Momentum.
- Floating Elements.
- Magnetic Cards.
- Pointer Attraction.
- Pointer Repulsion.

Ces effets doivent être utilisés intelligemment et non sur chaque composant.

## 44. Bordures et lumières

Réintroduire les effets écartés lors de la première phase :

- Border Beam.
- Moving Border.
- Rotating Conic Gradient.
- Animated Border.
- Spotlight.
- Edge Glow.
- Light Sweep.

Les effets continus doivent être suspendus hors écran.

---

# PARTIE XII — EXPERTISES ET STORYTELLING

## 45. Bento Grid vivant

Améliorer les expertises existantes.

Les illustrations doivent réagir à la visibilité et aux interactions.

Prévoir des transformations telles que :

- Lignes de code qui apparaissent.
- Interfaces qui se composent.
- Requêtes entre services.
- Connexions qui s'établissent.
- Bases de données qui réagissent.
- Conteneurs qui se construisent.
- Pipelines qui progressent.
- Flux techniques.

Créer des compositions originales au lieu d'utiliser uniquement des cartes statiques avec une petite animation interne.

## 46. Méthode de travail

Transformer la méthode en storytelling visuel.

À chaque étape :

- Le texte évolue.
- L'illustration change.
- Les lignes se transforment.
- Les formes évoluent.
- Le numéro s'anime.
- La composition se reconfigure.

Conserver la possibilité de lire rapidement toutes les étapes.

## 47. Infrastructure

Améliorer la simulation existante.

Prévoir :

- Flux animés.
- Paquets.
- Requêtes.
- Réponses.
- Connexions.
- Transformations de nœuds.
- Étapes actives.
- Perspective.
- Simulation du déploiement.
- Simulation d'une requête utilisateur.

Créer une transition visuelle entre les diagrammes lorsque le scénario change.

Présenter uniquement des simulations pédagogiques.

Ne jamais exposer de données techniques privées.

## 48. Parcours professionnel

Créer une expérience narrative inspirée du second portfolio.

Prévoir :

- Chapitres.
- Dates animées.
- Chiffres roulants.
- Images.
- Cartes empilées.
- Sticky Storytelling.
- Révélations de texte.
- Transitions de tonalité.
- Évolution de la composition.

Utiliser exclusivement les données réelles.

---

# PARTIE XIII — NAVIGATION ET TRANSITIONS

## 49. Navigation flottante

Réévaluer la possibilité d'une navigation flottante premium.

Prévoir :

- Apparition.
- Disparition au scroll.
- Réapparition à la remontée.
- Indicateur actif.
- Adaptation des couleurs.
- Morphing.
- Transformation du header selon le contexte.

Conserver un accès rapide au CV et au changement de langue.

## 50. Menu immersif

Enrichir le menu existant.

Étudier :

- Masque circulaire.
- Rideau.
- Révélation des liens.
- Numérotation.
- Aperçus visuels.
- Animation du hamburger.
- Transitions de fermeture.
- Transformation du fond.

Préserver la gestion du focus, Échap et le clavier.

## 51. Page Transitions

Améliorer les transitions existantes.

Prévoir des variantes :

- Curtain.
- Mask.
- Circular.
- Perspective.
- Shared Element.
- Color Transition.
- Image Expansion.
- Typography Transition.
- Liquid Transition lorsque compatible.

Les transitions doivent être interruptibles.

Ne pas introduire de délai artificiel avant chaque changement de page.

## 52. Progression de lecture

Créer des indicateurs adaptés :

- Barre de progression.
- Anneau circulaire.
- Progression par chapitre.
- Indicateur de section active.

Étudier un bouton de retour en haut avec un anneau de progression animé.

---

# PARTIE XIV — FOOTER ET CONCLUSION

## 53. Footer immersif

Le footer doit être une véritable conclusion visuelle.

Prévoir :

- Grande typographie.
- Monogramme animé.
- CTA magnétique.
- Animation au scroll.
- Transition de tonalité.
- Liens roulants.
- Progression.
- Retour en haut.

Étudier une révélation progressive du footer pendant le défilement final.

Éviter les informations répétitives.

## 54. Contact

Conserver une expérience rapide.

Améliorer :

- Titre animé.
- Transitions des champs.
- États de focus.
- Feedback.
- Toasts.
- Validation.
- Animation de succès.
- Animation d'erreur.

Les animations ne doivent jamais retarder la saisie ou masquer les résultats réels.

---

# PARTIE XV — MOTION LAB V2

## 55. Objectif

Le Motion Lab actuel contient, selon le rapport d'implémentation, 14 démonstrations.

Je souhaite en faire un véritable laboratoire de Creative Frontend.

Viser un catalogue de 40 à 60 animations distinctes et réellement fonctionnelles, voire davantage si les effets apportent une valeur réelle.

Ne pas dupliquer artificiellement les animations pour atteindre un nombre.

## 56. Catégories

Organiser le laboratoire par :

- Text.
- Scroll.
- Scenes.
- Images.
- Interactions.
- Transitions.
- Backgrounds.
- 3D.
- WebGL.
- Canvas.
- SVG.
- Feedback.
- Layout.
- Navigation.
- Creative Coding.

## 57. Prévisualisation

Chaque animation doit disposer d'une véritable démonstration.

Prévoir :

- Relecture.
- Pause.
- Reprise.
- Réinitialisation.
- Contrôle de la progression.
- Durée.
- Délai.
- Stagger.
- Easing.
- Intensité.
- Rotation.
- Perspective.
- Vitesse.
- Couleurs.
- Profil.
- Reduced motion.

Les paramètres doivent réellement modifier le comportement.

## 58. Timeline Inspector

Créer un inspecteur de timeline pour les scènes complexes.

Permettre :

- Lecture.
- Pause.
- Relecture.
- Avancement manuel.
- Retour arrière.
- Visualisation de la progression.
- Identification des étapes.
- Affichage des durées.
- Visualisation des déclencheurs.

Le laboratoire doit faciliter la compréhension des animations.

## 59. Comparateur V1/V2

Créer un comparateur permettant de visualiser :

- Animation existante.
- Animation améliorée.
- Variante légère.
- Variante showcase.
- Variante mobile.
- Variante reduced.

Afficher uniquement les mesures réellement disponibles.

## 60. Export du code

Chaque démonstration doit comporter :

- Exemple d'utilisation.
- Props.
- Valeurs par défaut.
- Dépendances.
- Styles nécessaires.
- Instructions d'installation.
- Licence.
- Source d'inspiration.
- Bouton de copie.

Le code copié doit correspondre aux paramètres sélectionnés.

## 61. Registry de composants

Préparer un registre interne des animations.

Chaque entrée doit contenir :

- Identifiant stable.
- Nom.
- Catégorie.
- Description.
- Fichiers nécessaires.
- Dépendances obligatoires.
- Dépendances optionnelles.
- Props.
- Exemples.
- Compatibilité.
- Licence.
- Contraintes.
- Profil recommandé.

Étudier une future commande d'installation sélective inspirée des registries de composants.

Exemple futur :

```bash
npx paterne-motion add magnetic-button
```

Cette commande est une vision cible, pas une obligation de publier immédiatement un CLI.

L'objectif est de pouvoir réutiliser une animation sans copier l'intégralité du portfolio.

## 62. Favoris et presets

Dans le Motion Lab, étudier :

- Favoris.
- Presets personnalisés.
- Paramètres enregistrés localement.
- Comparaison de variantes.
- Export de configuration.

N'ajouter ces fonctionnalités que si elles améliorent réellement mon travail de réutilisation.

Ne pas transformer le laboratoire en application inutilement complexe.

## 63. Protection

Le Motion Lab doit rester inaccessible en production publique par défaut.

Préserver les protections existantes.

Ne pas exposer les outils de développement ni les données privées.

---

# PARTIE XVI — RÉUTILISATION DANS TOUS MES PROJETS

## 64. Bibliothèque indépendante

Le Motion Kit ne doit pas dépendre :

- Des données du portfolio.
- De Prisma.
- De PostgreSQL.
- De l'administration.
- Des routes spécifiques.
- Des informations personnelles.
- De l'identité graphique.
- Des projets professionnels.

Préparer une véritable extraction future.

## 65. Architecture future

```text
paterne-motion-kit/
├── packages/
│   ├── core/
│   ├── react/
│   ├── next/
│   ├── scroll/
│   ├── webgl/
│   ├── styles/
│   └── registry/
│
├── apps/
│   ├── playground/
│   └── documentation/
│
├── examples/
│   ├── portfolio/
│   ├── landing-page/
│   ├── educational-app/
│   └── dashboard/
│
├── tests/
├── docs/
└── README.md
```

Ne pas transformer immédiatement le portfolio en monorepo uniquement pour atteindre cette structure.

Préparer les frontières techniques.

## 66. Exemples de réutilisation

Prévoir des exemples pour :

- Portfolio créatif.
- Site vitrine.
- Site événementiel.
- Application pédagogique.
- Tesla Académie.
- Plateforme scoute.
- Application chorale.
- Application métier.
- Dashboard.

Les exemples doivent utiliser des données fictives génériques, sans incorporer de données privées provenant de mes projets professionnels.

## 67. Installation sélective

Permettre à terme d'utiliser :

- Un seul composant.
- Une seule catégorie.
- Un profil.
- Un ensemble d'animations.
- Le MotionProvider.
- Un moteur optionnel.

Éviter de charger GSAP, Three.js ou WebGL dans une application qui utilise uniquement des boutons animés.

Documenter les dépendances optionnelles.

---

# PARTIE XVII — RESPONSIVE ET ACCESSIBILITÉ

## 68. Mobile immersif

Je ne veux pas que la version mobile soit systématiquement privée d'animations.

Créer une véritable direction Motion Design pour mobile.

Adapter :

- Hero.
- Typographie.
- Images.
- Cartes.
- Storytelling.
- Galeries.
- Transitions.
- Arrière-plans.

Remplacer les interactions au pointeur par des interactions adaptées :

- Tap.
- Scroll.
- Swipe.
- Progression.
- Animation de pression.

Ne pas simuler un hover inaccessible.

## 69. Petits écrans

Tester :

- 320 px.
- 375 px.
- 390 px.
- 430 px.
- 768 px.
- 1024 px.
- 1280 px.
- 1440 px.
- 1920 px.
- Écrans ultrawide lorsque possible.

Vérifier les orientations portrait et paysage.

Éviter les problèmes de hauteur liés aux sections épinglées.

## 70. Reduced Motion

Préserver la préférence système.

Le mode réduit doit :

- Afficher les contenus immédiatement.
- Désactiver les mouvements importants.
- Désactiver les parallaxes fortes.
- Désactiver les rotations importantes.
- Supprimer les mouvements continus non essentiels.
- Préserver toutes les fonctionnalités.

Tester le changement de préférence pendant une session.

## 71. Accessibilité

Préserver :

- Navigation clavier.
- Focus.
- Sémantique.
- Contrastes.
- Labels.
- ARIA.
- Alternatives textuelles.
- Gestion des menus.
- Gestion des modales.
- Liens directs.
- Ordre de lecture.

Éviter les effets de clignotement dangereux.

Prévoir des contrôles pour interrompre les animations continues pertinentes.

Viser WCAG 2.2 AA sans prétendre à une conformité complète lorsque certains critères ne sont pas vérifiés.

---

# PARTIE XVIII — PERFORMANCE ET ROBUSTESSE

## 72. Performance adaptative

Ne pas sacrifier les effets visuels sans les avoir évalués.

Mesurer :

- JavaScript initial.
- JavaScript différé.
- Temps d'exécution.
- Long tasks.
- Frame drops.
- Mémoire.
- Coût CPU.
- Coût GPU lorsque mesurable.
- Temps de rendu.
- LCP.
- CLS.
- TBT.
- INP lorsque réellement mesurable.

Comparer avec la V1.

## 73. Rendu graphique

Pour les effets avancés :

- Limiter le nombre de particules.
- Adapter la résolution.
- Adapter le device pixel ratio.
- Réduire les ressources sur les appareils modestes.
- Suspendre les animations hors écran.
- Suspendre les animations lorsque l'onglet est masqué.
- Détruire les contextes inutilisés.
- Nettoyer les textures.
- Nettoyer les géométries.
- Nettoyer les listeners.
- Nettoyer les timelines.

Éviter une boucle de rendu par composant lorsqu'une boucle partagée est suffisante.

## 74. Gestion des scènes

Les scènes doivent supporter :

- Montage.
- Démontage.
- Changement de route.
- Redimensionnement.
- Changement de langue.
- Interruption.
- Scroll inverse.
- Retour arrière.
- Navigation rapide.
- Perte de visibilité.
- Reduced motion.

Utiliser des mécanismes de nettoyage adaptés à GSAP, Motion et WebGL.

Éviter les fuites mémoire.

## 75. Fallbacks

Prévoir une alternative lorsque :

- JavaScript est désactivé.
- WebGL est indisponible.
- Une animation échoue.
- Une image ne charge pas.
- Une bibliothèque ne se charge pas.
- Le navigateur ne supporte pas une API.
- L'utilisateur active reduced motion.

Le portfolio doit rester utilisable.

## 76. Budget de performance

Définir un budget réaliste après audit.

Objectifs Core Web Vitals :

- LCP inférieur ou égal à 2,5 secondes.
- INP inférieur ou égal à 200 ms.
- CLS inférieur ou égal à 0,1.

Viser une fluidité proche de 60 FPS lorsque l'appareil le permet.

Ne pas annoncer une mesure non réalisée.

Distinguer les données de laboratoire des données réelles.

---

# PARTIE XIX — PRÉSERVATION DES FONCTIONNALITÉS

## 77. Architecture existante

Préserver :

- Next.js App Router.
- React.
- Tailwind CSS.
- Prisma.
- PostgreSQL.
- Server Components.
- Administration.
- Authentification.
- Médias.
- Stockage.
- Contenus dynamiques.
- Bilinguisme.
- SEO.
- Études de cas.
- Analytics.

Ne pas transformer inutilement les pages en Client Components.

## 78. Données

Ne jamais :

- Réinitialiser la base de données.
- Exécuter le seed en production.
- Inventer des statistiques.
- Inventer des compétences.
- Inventer des expériences.
- Inventer des résultats.
- Exposer des données professionnelles privées.

Utiliser les contenus administrables existants.

## 79. SEO

Préserver :

- Métadonnées.
- JSON-LD.
- Open Graph.
- Hreflang.
- Canonical.
- Sitemap.
- Robots.
- Routes.
- Redirections.
- Contenu HTML serveur.

Les effets graphiques ne doivent pas remplacer les véritables textes et images sémantiques.

---

# PARTIE XX — TESTS VISUELS ET TECHNIQUES

## 80. Tests dans un navigateur

Utiliser Playwright.

Tester réellement :

- Chargement.
- Introduction.
- Scroll lent.
- Scroll rapide.
- Scroll inverse.
- Arrêt du scroll.
- Changement de direction.
- Survol.
- Clic.
- Navigation.
- Retour arrière.
- Retour avant.
- Changement de langue.
- Mobile.
- Desktop.
- Reduced motion.

## 81. Captures temporelles

Pour les scènes importantes, capturer plusieurs états.

Exemple :

- Progression 0 %.
- Progression 25 %.
- Progression 50 %.
- Progression 75 %.
- Progression 100 %.

Vérifier que les transformations sont réellement différentes.

Ne pas considérer qu'une animation fonctionne simplement parce qu'une classe CSS est présente.

## 82. Comparaisons vidéo

Créer des vidéos avant/après :

- Hero.
- Navigation.
- Projets.
- Scroll.
- Storytelling.
- Expertises.
- Transitions.
- Mobile.

Comparer visuellement la V1 et la V2.

Comparer également les comportements pertinents avec les références.

## 83. Tests automatisés

Ajouter des tests pour :

- Motion profiles.
- Activation des scènes.
- Scroll progress.
- Cleanup.
- Reduced motion.
- Navigation rapide.
- Changements de viewport.
- Préférences.
- Fallbacks.
- Composants.
- Registry.
- Motion Lab.

Tester la présence et le comportement des animations effectivement attendues.

## 84. Tests de non-régression

Exécuter les tests existants.

Vérifier :

- Administration.
- Authentification.
- Gestion des projets.
- Traductions.
- Upload.
- CV.
- Contact.
- SEO.
- Navigation.
- Confidentialité.

Exécuter les commandes disponibles :

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Adapter aux scripts réellement présents.

Ne pas supprimer les tests pour faire passer le build.

---

# PARTIE XXI — EXÉCUTION

## 85. Lots de travail

### Lot 0 — Audit V1

- Git.
- Documentation.
- Code.
- Préférences.
- Baseline.
- Vidéos.
- Références.

### Lot 1 — Direction artistique V2

- Motion Signature.
- Chorégraphie.
- Rythme.
- Transition entre sections.
- Animation Map.

### Lot 2 — Motion Engine

- Profil Showcase.
- Niveaux graphiques.
- Adaptateurs.
- Gestion du scroll.
- Nettoyage.
- Gestion des ressources.

### Lot 3 — Primitives avancées

- Scènes épinglées.
- Scroll Sequence.
- Scroll Velocity.
- Parallaxe multicouche.
- Transitions.
- Stacked Cards.

### Lot 4 — Hero

- Introduction.
- Hero cinématique.
- Perspective.
- HeroShowcase.
- Transition vers les projets.

### Lot 5 — Projets

- Galerie horizontale.
- Cartes empilées.
- 3D Pin.
- Holographic Cards.
- Études de cas.
- Shared Elements.

### Lot 6 — Typographie

- Kinetic Typography.
- Scroll Text Fill.
- Text Morph.
- Velocity Marquee.
- Text Scramble.

### Lot 7 — Images

- Distortion.
- Image Trail.
- Displacement.
- Image Stack.
- Transitions avancées.

### Lot 8 — Creative Coding

- Backgrounds.
- Canvas.
- WebGL.
- Shaders.
- Particules.
- Effets interactifs.

### Lot 9 — Storytelling

- Expertises.
- Méthode.
- Infrastructure.
- Parcours.

### Lot 10 — Navigation et transitions

- Navigation flottante.
- Menu.
- Page Transitions.
- Section Transitions.
- Progression.
- Footer.

### Lot 11 — Motion Lab

- Catalogue.
- Démonstrations.
- Paramètres.
- Timeline Inspector.
- Comparateur.
- Registry.

### Lot 12 — Réutilisation

- Architecture indépendante.
- Installation sélective.
- Exemples.
- Documentation.
- Profils.

### Lot 13 — Responsive

- Mobile.
- Tablette.
- Desktop.
- Interactions tactiles.
- Accessibilité.

### Lot 14 — Optimisation

- CPU.
- GPU.
- Bundle.
- Mémoire.
- Nettoyage.
- Fallbacks.

### Lot 15 — Recette finale

- Tests.
- Captures.
- Vidéos.
- Comparaisons.
- Corrections.
- Documentation.

## 86. Autonomie

Exécuter les lots dans un ordre cohérent.

Ne pas demander de validation pour chaque décision technique ordinaire.

Si des tâches indépendantes peuvent être exécutées en parallèle, organiser le travail sans conflits de fichiers.

Ne jamais écraser les modifications d'un autre agent.

Documenter les blocages.

Continuer les tâches indépendantes.

Demander une autorisation uniquement pour :

- Opération destructive.
- Coût externe.
- Publication.
- Déploiement.
- Accès indispensable indisponible.
- Modification majeure hors périmètre.
- Exposition de données privées.

## 87. Continuité

Mettre régulièrement à jour :

- `TASKS.md`
- `PROGRESS.md`
- `DECISIONS.md`
- `HANDOFF.md`
- `BLOCKERS.md`

La mission doit pouvoir être reprise par Claude Code ou Codex sans recommencer l'ensemble du travail.

Créer des commits cohérents.

Ne pas fusionner automatiquement dans main.

Ne pas déployer automatiquement.

---

# PARTIE XXII — LIVRABLES

## 88. Documentation

Créer ou mettre à jour :

```text
docs/motion/
├── V2_AUDIT.md
├── V2_EXECUTION_PLAN.md
├── V2_REFERENCE_COMPARISON.md
├── V2_MOTION_SYSTEM.md
├── V2_ANIMATION_MAP.md
├── V2_SCENE_CATALOG.md
├── V2_COMPONENT_CATALOG.md
├── V2_REGISTRY.md
├── V2_PERFORMANCE_REPORT.md
├── V2_ACCESSIBILITY_REPORT.md
├── V2_VISUAL_TEST_REPORT.md
├── V2_IMPLEMENTATION_REPORT.md
├── TASKS.md
├── PROGRESS.md
├── DECISIONS.md
├── BLOCKERS.md
├── HANDOFF.md
└── CHANGELOG.md
```

Éviter la duplication documentaire.

Adapter les fichiers existants lorsque cela est plus pertinent.

## 89. Matrice de comparaison

Créer une comparaison détaillée :

| Animation | Référence | V1 | V2 | Fidélité | Statut |
| --- | --- | --- | --- | --- | --- |

Pour chaque animation, préciser :

- Observation vérifiée.
- Différences.
- Implémentation.
- Comportement mobile.
- Accessibilité.
- Performances.
- Dépendances.
- Fichier source.
- Utilisation réelle dans le portfolio.
- Disponibilité dans le Motion Lab.

## 90. Rapport final

Présenter :

- Les améliorations visibles.
- Les animations réellement intégrées.
- Les scènes créées.
- Les animations disponibles uniquement dans le laboratoire.
- Les effets non retenus.
- Les raisons.
- Les bibliothèques utilisées.
- Les dépendances ajoutées.
- Les mesures.
- Les tests.
- Les limitations.
- Les décisions.
- Les instructions de réutilisation.

Ne pas annoncer un travail terminé si le rendu n'a pas été vérifié.

---

# PARTIE XXIII — CRITÈRES D'ACCEPTATION

## 91. Critères visuels

La V2 doit présenter une différence immédiatement perceptible par rapport à la V1.

Je dois pouvoir constater :

- Un Hero réellement cinématique.
- Des scènes épinglées maîtrisées.
- Des transformations continues au scroll.
- Des compositions qui évoluent.
- Des images animées.
- Des cartes empilées.
- Une galerie immersive.
- Des effets de perspective.
- Des interactions 3D.
- Des arrière-plans vivants.
- Une typographie cinétique.
- Des transitions entre sections.
- Une navigation travaillée.
- Un storytelling visuel.
- Une conclusion immersive.

## 92. Critères Motion Design

Je ne veux pas uniquement :

- Davantage de fade-in.
- Davantage de petits déplacements.
- Davantage de gradients.
- Davantage de halos.
- Davantage de cartes.

Je veux de nouvelles familles d'animations.

Les mouvements doivent être visibles, cohérents et expressifs.

Chaque grande scène doit avoir une identité propre.

## 93. Critères techniques

- Architecture préservée.
- Administration fonctionnelle.
- Données dynamiques préservées.
- SEO préservé.
- Bilinguisme fonctionnel.
- Pas de régression critique.
- Pas d'erreur d'hydratation.
- Pas de contenu inaccessible.
- Pas de fuite mémoire identifiable.
- Fallbacks fonctionnels.
- Tests exécutés.
- Build vérifié.

## 94. Critères de réutilisabilité

- Motion Kit indépendant.
- Sept profils.
- Composants configurables.
- Moteurs optionnels.
- Motion Lab enrichi.
- Registry documenté.
- Code copiable.
- Exemples d'intégration.
- Installation sélective préparée.
- Architecture extractible.

## 95. Revue critique finale

Après l'implémentation, effectuer une revue complète dans le navigateur.

Poser les questions suivantes :

- La V2 est-elle réellement beaucoup plus animée que la V1 ?
- Le scroll transforme-t-il réellement les compositions ?
- Les animations sont-elles visibles sur mobile ?
- Le Hero est-il suffisamment immersif ?
- Les projets sont-ils mémorables ?
- Les sections sont-elles liées visuellement ?
- Les animations sont-elles variées ?
- Les interactions sont-elles cohérentes ?
- Les références initiales sont-elles correctement représentées ?
- Le Motion Kit permet-il réellement de réutiliser les effets ?
- Le résultat reste-t-il professionnel ?

Si la réponse à un critère important est négative, identifier la cause et effectuer les corrections possibles avant de clôturer la mission.

---

# INSTRUCTIONS FINALES

Cette phase doit être beaucoup plus ambitieuse que la première.

Je ne souhaite pas repartir de zéro.

Je veux conserver tout le travail déjà effectué et le pousser beaucoup plus loin.

Ne te limite pas aux animations CSS simples.

Explore les possibilités offertes par GSAP, ScrollTrigger, Motion, Canvas, WebGL et les techniques de Creative Frontend.

Ne rejette pas automatiquement un effet spectaculaire.

Implémente-le, teste-le, mesure-le et optimise-le avant de décider s'il doit être conservé.

Je veux que mon portfolio soit vivant dès son chargement, pendant le défilement, pendant les interactions, pendant les changements de section et pendant la navigation entre les pages.

Je souhaite également que le Paterne Motion Kit devienne une bibliothèque de référence pour l'ensemble de mes futurs projets.

Ne crée pas d'informations inutiles.

Ne surcharge pas le contenu.

Ne dégrade pas les fonctionnalités existantes.

Sois ambitieux visuellement et rigoureux techniquement.

Commence maintenant par l'audit réel de la V1, puis exécute effectivement tous les lots possibles.

Ne t'arrête pas après avoir proposé un plan.
