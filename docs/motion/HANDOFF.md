# Handoff — reprise de session

## Objectif
Phase 2 « Creative Showcase » (`ANIMATIONS_V2.md`, prévaut sur les restrictions artistiques de `ANIMATIONS.md`) : portfolio beaucoup plus immersif et Paterne Motion Kit V2 réutilisable. Phase 1 : voir l'historique de ce fichier et `IMPLEMENTATION_REPORT.md`.

## Branche et worktree
- Branche `feature/creative-showcase-v2` depuis `main` `dcc0dd9`, worktree `../portfolio-showcase-v2`.
- Premier commit `0e1eea3` = travaux non commités trouvés sur `main` (retour en haut flottant, etc.), repris tels quels. Le répertoire `main` n'a pas été modifié.
- Rien n'est poussé ni fusionné : attendre l'accord.

## Environnement
Identique à la V1 : base `portfolio_motion_db` (127.0.0.1:5447), `.env` local copié depuis `../portfolio/.env` (non suivi). Après `npm ci`, `npx playwright install chromium` si besoin.

## Commandes
```bash
npm run lint && npm run typecheck && npm test
npm run build && npx next start -p 3100 &
npx playwright test --workers=2                     # 4 workers : instable sous WSL (rendu GPU logiciel)
node scripts/motion-video.cjs http://localhost:3100 docs/motion/captures/v2      # vidéos + planches
node scripts/motion-scrub.cjs http://localhost:3100/ ".hero-seq" out.png         # captures temporelles + diff
node scripts/motion-perf.cjs http://localhost:3100 out.json /                    # défilement, long tasks, mémoire
node scripts/motion-profile.cjs http://localhost:3100/                           # profil CPU
node scripts/registry-doc.mjs                                                    # régénère V2_REGISTRY.md
```
En dev (Turbopack), un fichier modifié peut être servi périmé : `touch` le fichier (B-07).

## Derniers résultats (build de production local)
lint ✓, typecheck ✓, unitaires 44/44, build ✓, E2E 117 ✓ / 0 ✘ / 11 ignorés. Détails : `V2_VISUAL_TEST_REPORT.md`, mesures : `V2_PERFORMANCE_REPORT.md`, synthèse : `V2_IMPLEMENTATION_REPORT.md`.

## Prochaine tâche précise
1. Mesurer le défilement de l'accueil sur un vrai GPU (portable + téléphone) ; si p95 > 33 ms, appliquer les leviers listés dans `V2_PERFORMANCE_REPORT.md` § 4.
2. Tester Safari / Firefox (View Transitions, `@property`, `animation-timeline`).
3. Saisir des captures anonymisées de projets dans l'admin, puis intégrer `LiquidImage` / `ImageTrail` hors du laboratoire.
4. Après accord : push et PR vers `main` ; nettoyer ensuite les modifications locales de `../portfolio` (identiques au commit `0e1eea3`).
