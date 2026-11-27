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

## Derniers résultats
- lint ✓, typecheck ✓, unit 24/24 ✓, E2E (dev) 51 ✓ / 1 ✘ non reproductible / 2 ignorés.

## Tâches
Voir `TASKS.md` (statuts) et `PROGRESS.md`.

## Prochaine tâche précise
T4.1/T4.2 — Intro + Hero cinématique dans `app/_components/Hero.jsx` (+ `HeroShowcase.jsx`), avec `IntroSequence`, `SplitText`, `MagneticButton`, `RotatingText`.
