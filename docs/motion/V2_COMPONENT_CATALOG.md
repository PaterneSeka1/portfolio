# V2 — Catalogue des composants

Pour éviter deux sources divergentes, l'API détaillée (props, valeurs par défaut, fichiers, dépendances, licences, compatibilité) est **générée depuis le registre** : `V2_REGISTRY.md`. Les composants V1 restent documentés dans `COMPONENT_CATALOG.md`.

## Composants ajoutés en V2

| Dossier | Composants |
| --- | --- |
| `core/` | `motion.quality.ts` (niveaux graphiques), `motion.velocity.ts` (vélocité du scroll), profil `showcase`, boucle lecture / écriture |
| `engines/` | `gsap-adapter.ts` (`loadGsap`, `useGsapScene`), `smooth-scroll.tsx` (Lenis), `webgl-adapter.ts` (`createGLSurface`) |
| `scenes/` | `ScrollSequence` + `sequence.ts` (`seq`, `parseSeq`, `seqMarkers`), `StackedCards`, `HorizontalGallery` |
| `text/` | `VelocityMarquee`, `ScrollTextFill`, `CharacterDisplacement`, `TextWave` |
| `images/` | `ImageTrail`, `LiquidImage` (WebGL), `ImageSliceReveal` |
| `backgrounds/` | `ShaderBackground` + `shaders.ts` (blueprint, aurora, ripple-grid, liquid), `ParticleField` (canvas), `AuroraBackground` (CSS) |
| `creative/` | `FlowField` |
| `interactions/` | `HolographicCard`, `Pin3D`, `BorderBeam`, états contextuels de `CustomCursor` |
| `scroll/` | `ToneShift` (adaptateur Next) |
| `transitions/` | `IntroSequence variant="layers"`, `PageTransition variant="circle"` |
| `registry/` | `motion.registry.ts` (47 entrées, `searchRegistry`, `installPlan`) |
| `styles/` | `scenes.css`, `lab-v2.css` |

Usage dans le portfolio : `V2_ANIMATION_MAP.md`. Chorégraphies : `V2_SCENE_CATALOG.md`. Intégration dans un autre projet : `INTEGRATION_GUIDE.md` § V2.
