# Blocages

| ID | Date | Blocage | Cause | Solution / alternative | Statut |
| --- | --- | --- | --- | --- | --- |
| B-01 | 2026-11-26 | Port 5436 (docker-compose) occupé | Base d'un autre projet | Conteneur dédié `portfolio_motion_db` sur 5447, `.env` local | Résolu |
| B-02 | 2026-11-26 | Lighthouse ne lance pas Chrome (WSL) puis dépasse 200 s via Chromium Playwright | Environnement WSL / headless | `scripts/lighthouse.cjs` (port de débogage) à relancer avec délai plus long en fin de mission ; à défaut, métriques de laboratoire Playwright (LCP, CLS, long tasks, JS) | Ouvert |
| B-03 | 2026-11-26 | Playwright 1.65 exige `chromium-1255` | Navigateur non téléchargé | `npx playwright install chromium` | Résolu |
| B-04 | 2026-11-26 | Photo/CV distants en 400 en local | `STORAGE_API_URL` absent (remotePatterns) | Base locale pointée vers `public/` ; aucun code modifié | Résolu (local) |
