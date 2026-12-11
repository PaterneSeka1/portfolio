# Bilan de la refonte (11 décembre 2026)

Branche : `refonte/fiabilite-admin-evenements`, à partir de `main` (`4ff72ee`). Rien n’a été poussé, fusionné ni déployé. Aucune migration, aucun seed et aucun test de mutation n’a été exécuté ailleurs que sur une base PostgreSQL de test jetable (conteneur local dédié, distinct de la base de développement).

## Commits

| Commit | Lot |
|---|---|
| `a658261` | Dépendances : Next 16.5.1, React 19.3.1, Prisma 7.10.1, Nodemailer 10, storage-server (Multer 2) |
| `c796503` | Fiabilité et confidentialité, parcours GitHub + IA vérifiable |
| `ed18bf5` | Animations : corrections M1, M3 à M6 |
| `5cfdea8` | Thèmes événementiels administrables, et M2 |
| `33f5756` | CI, documentation, captures |
| `cbb1aa0` | Réorganisation : `lib/` réparti entre `server/`, `shared/` et `features/` |
| `f72c87c` | Réorganisation : Motion Kit dans `shared/motion`, test d’architecture |
| `868f4f1` | Réorganisation : styles des thèmes événementiels dans `features/appearance` |

## Correspondance avec l’audit

| Constat | État | Où |
|---|---|---|
| DEP-01 Dépendances | **Partiel** : 18 → 4 alertes de production. Restent `prisma`, `@prisma/config` et `effect` (chaîne de l’outil CLI Prisma, aucune version corrective compatible) et `zod` < 4 (migration vers zod 4 non faite). `npm audit fix --force` volontairement non utilisé. | `package.json` |
| OPS-01 CI versionnée | **Fait, non exécuté sur GitHub** (rien n’a été poussé) | `.github/workflows/ci.yml` |
| OPS-02 Données de test séparées | Fait : les tests d’intégration exigent `TEST_DATABASE_URL`, locale et différente de la `DATABASE_URL` de `.env` | `tests/integration/_guard.mjs` |
| S01 Captures d’un projet publié | Fait : `isLive`, `pendingImages`, publication transactionnelle | `features/projects/` |
| S02 Upload privé en stockage public | Fait : capacités `/health`, refus explicite | `features/media/server/storage.js`, `storage-server/` |
| S03 Cache Next Image | Fait : aperçus non optimisés, durée de cache de 300 s | `features/media/domain/media-url.js`, `next.config.js` |
| S04 Traductions arbitraires | Fait : liste blanche par entité | `shared/i18n/translatable.js` |
| S05 JSON-LD | Fait : échappement | `shared/seo/json-ld.js` |
| S06 SSRF du site lié | Fait : DNS gardé et épinglé, redirections revalidées, plafond pendant la lecture | `server/http/safe-fetch.js` |
| S07 Origine du client GitHub | Fait | `features/github/client.js` |
| S08 Révision non atomique | Fait : compare-and-set | `features/projects/server/project-writes.js` |
| S09 Restauration | Fait : restauration en brouillon ou en attente, lien privé retiré | idem |
| S10 Import | Fait : validation, aperçu avant/après, puis application | `features/settings/domain/import-plan.js` |
| S11 Suppression de médias | Fait : inventaire complet des références | `features/media/server/references.js` |
| S12 Formulaire de contact | Fait : corps borné, limites par IP et globale, anti-doublon | `app/api/contact/route.js` |
| S13 Sessions et limitation | Fait : `sessionVersion`, limitation partagée en base | `server/auth/`, `server/security/rate-limit.js` |
| S14 Livraisons webhook | Fait : bail et reprise ; purge à 30 jours | `features/github/webhooks.js` |
| S15 Port PostgreSQL | Fait : liaison à `127.0.0.1` | `docker-compose.yml` |
| ADM-01 à ADM-10 | Faits (cases à cocher, traduction explicite, application IA atomique, sauvegarde automatique sérialisée, brouillon minimal, titre SEO conservé, technologies conservées, exécutions IA reprenables, verrou de synchronisation, libellés de reprise) | voir [PARCOURS_GITHUB_IA.md](PARCOURS_GITHUB_IA.md) |
| ADM-11 Pagination et recherche côté serveur | **Non fait** | — |
| M1 à M6 | Faits (M2 dans le commit du lot 4) | `shared/motion/`, `Navbar.jsx` |
| Calendrier événementiel (§ 7) | Fait, hors mesures de performance | [CALENDRIER_THEMES.md](CALENDRIER_THEMES.md) |

## Validations exécutées

Toutes sur la machine locale, dernières exécutions sur l’état final de la branche :

- `npm run lint` : aucun problème ;
- `npm run typecheck` : aucune erreur ;
- `npm test` : 172 tests réussis, 0 échec (132 au départ ; dont 5 tests d’architecture) ;
- `npm run test:integration` sur la base jetable : 16 réussis, 1 ignoré (clés VAPID absentes), 0 échec ;
- `npm run build` (variables de test, fournisseurs non configurés) : réussi ; seul avertissement, la dépréciation de `module.register()` émise par la chaîne Next sous Node 26, déjà présente sur `main` ;
- captures Playwright avant/après sur la base jetable : voir [CAPTURES.md](CAPTURES.md). Elles ont révélé un vrai défaut (le site public plantait dès qu’un thème était actif, à cause d’une fonction appelée par le serveur depuis un module client) ; il est corrigé et couvert par un test.

## Non exécuté ou non livré

- **Suite E2E Playwright existante** (`npm run test:e2e`) : non relancée ; seules les captures ont été produites.
- **Mesures de performance** du coût des décors (hero, défilement, navigation) : non faites. Aucun gain ni coût n’est annoncé.
- **Vidéos** des animations : non produites. Les corrections M1 à M6 sont vérifiées par des tests unitaires (M5), par la relecture du code et par le build, pas par une observation en navigateur de la bascule de mouvement réduit, de la perte de contexte WebGL ou d’un échec forcé du chunk GSAP.
- **Enrichissement des animations** au-delà des corrections et des décors événementiels : non fait.
- **Lot 3, administration** : pagination et recherche côté serveur (projets, messages, médiathèque au-delà de 60 éléments), tableau de bord des exécutions IA ou synchronisations bloquées, SEO anglais éditable, page de santé des intégrations : non faits.
- **TypeScript strict** pour les contrats critiques : non fait (JSDoc vérifié par `tsc`).
- **Réorganisation** : `lib/` a disparu (voir [ARCHITECTURE.md](ARCHITECTURE.md)) ; les composants de pages (`app/_components`, `app/admin`) restent volontairement dans `app/`. Après les déplacements, seule une capture (accueil avec thème de Noël forcé) a été refaite et comparée ; la suite E2E n’a pas été relancée.
- **Navigation au clavier dans la galerie épinglée** : non vérifiée.
- **Test d’intégration de l’annulation de synchronisation** : non écrit (le comportement est couvert indirectement par les tests existants du verrou).

## Avant un déploiement

1. Relire et fusionner la branche (revue humaine), puis laisser la CI s’exécuter sur GitHub.
2. Mettre à jour le serveur de stockage et vérifier `GET /health` (voir [STOCKAGE.md](STOCKAGE.md)).
3. Sauvegarder la base, puis appliquer `npx prisma migrate deploy` (voir [MIGRATIONS_ET_RETOUR_ARRIERE.md](MIGRATIONS_ET_RETOUR_ARRIERE.md)).
4. Activer les événements souhaités dans *Apparence → Événements* après les avoir simulés.
