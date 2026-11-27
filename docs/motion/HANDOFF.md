# Handoff — reprise de session

## Objectif
Refonte immersive du portfolio (Next.js 16) et création du **Paterne Motion Kit** réutilisable, selon `ANIMATIONS.md` (racine, document de référence, ne pas modifier, non suivi par Git).

## Branche
`feature/immersive-motion-design` (depuis `main` 8b6b060). Ne pas pousser, ne pas fusionner sans accord.

## Environnement local
- Base dédiée : `docker start portfolio_motion_db` (PostgreSQL 16, `127.0.0.1:5447`, user/mdp/db `portfolio`). Ne pas utiliser 5436 (autre projet).
- `.env` local (non suivi, à recréer si absent) : `DATABASE_URL` vers 5447, `ADMIN_EMAIL` / `ADMIN_PASSWORD` de test locaux, `SESSION_SECRET` (`openssl rand -hex 32`), `NEXT_PUBLIC_SITE_URL=http://localhost:3100`.
- Seed (local uniquement) : `set -a; . ./.env; set +a; npm run db:seed`, puis photo/CV vers `public/` :
  `docker exec portfolio_motion_db psql -U portfolio -d portfolio -c "UPDATE \"Profile\" SET \"heroPhoto\"='/paterneSeka.jpeg', \"cvUrl\"='/CV.pdf' WHERE id='profile';"`
- Navigateurs Playwright : `PLAYWRIGHT_BASE_URL`… voir commandes.

## Architecture retenue
Voir `DECISIONS.md` (D-01 : aucune lib d'animation ; CSS + IO + rAF partagé + View Transitions) et `MOTION_SYSTEM.md`.
Kit : `app/_components/motion/{core,hooks,text,scroll,interactions,transitions,visuals,feedback,styles}` + `index.ts`.
Attributs clés sur `<html>` : `data-motion`, `data-motion-active`, `data-intro`, classe `motion-ready`.

## Commandes de vérification
```bash
npm run lint && npm run typecheck && npm test
npm run build && npx next start -p 3100 &      # serveur de prod local
npx playwright test                             # E2E (desktop + mobile)
PLAYWRIGHT_BASE_URL=http://localhost:3200 npx playwright test   # contre `next dev -p 3200`
NODE_PATH=$PWD/node_modules node scripts/motion-capture.cjs http://localhost:3100 docs/motion/captures/after
```

## Derniers résultats (build de production local)
- lint ✓, typecheck ✓, unit 29/29 ✓, build ✓, E2E **100 ✓ / 4 ignorés / 0 ✘** (inclut axe-core).
- Mesures avant/après : `PERFORMANCE_REPORT.md`. Rapport final : `IMPLEMENTATION_REPORT.md`.

## Tâches
Voir `TASKS.md` (statuts) et `PROGRESS.md`.

## Prochaine tâche précise
Mission livrée. Suites possibles (voir `IMPLEMENTATION_REPORT.md` § 7) : test Safari/Firefox/mobile réel, Lighthouse hors WSL, adaptateur MotionObserver sans Next, tests de rendu des composants, extraction du kit. Rien n'est poussé : attendre l'accord pour push / PR.
