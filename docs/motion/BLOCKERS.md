# Blocages

| ID | Date | Blocage | Cause | Solution / alternative | Statut |
| --- | --- | --- | --- | --- | --- |
| B-01 | 2026-11-26 | Port 5436 (docker-compose) occupé | Base d'un autre projet | Conteneur dédié `portfolio_motion_db` sur 5447, `.env` local | Résolu |
| B-02 | 2026-11-26 | Lighthouse ne lance pas Chrome (WSL) ; via Chromium Playwright (`scripts/lighthouse.cjs`), dépasse 200 s puis 420 s par page | Environnement WSL / headless | Métriques de laboratoire Playwright (LCP, CLS, long tasks, JS) avant/après ; Lighthouse à exécuter sur une machine hors WSL ou en CI : `node scripts/lighthouse.cjs <url> out.json` | Contourné |
| B-03 | 2026-11-26 | Playwright 1.65 exige `chromium-1255` | Navigateur non téléchargé | `npx playwright install chromium` | Résolu |
| B-04 | 2026-11-26 | Photo/CV distants en 400 en local | `STORAGE_API_URL` absent (remotePatterns) | Base locale pointée vers `public/` ; aucun code modifié | Résolu (local) |
| B-05 | 2026-11-27 | `visibility` animée en 1 ms finissait à 1 − ε (rideau resté « visible ») | Précision de l'interpolation Chromium | Keyframe constante + `fill: forwards` | Résolu |
| B-06 | 2026-11-27 | `<ViewTransition name>` imbriqué ne s'appariait pas entre pages | Comportement du React canary | `view-transition-name` CSS natif (`SharedElement`) | Résolu |
| B-07 | 2026-11-27 | Turbopack (dev) sert parfois un module ou un CSS périmé après une écriture de fichier (composant « undefined », règles CSS absentes, faux écart d'hydratation) | Cache de développement | `touch` du fichier concerné ; vérifications finales sur build de production | Contourné |
| B-08 | 2026-11-27 | Vidéos Playwright (~34 Mo) trop lourdes pour Git | Taille | `*.webm` ignorés, planches PNG versionnées, vidéos régénérables par `scripts/motion-video.cjs` | Résolu |
