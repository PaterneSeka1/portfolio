# Rapport — Administration PWA (PS Admin)

## 1. Audit initial (Lot 0, 28/11/2026)

### État Git

- `main` local (`e76048d`) contient déjà `feature/github-project-sync` et `feature/creative-showcase-v2` (fusions locales, non poussées).
- `origin/feature/immersive-motion-design` et `origin/refactor/portfolio-v2` : aucun commit absent de `main`.
- `origin/second` : ancienne architecture (février 2026), non fusionnée, hors sujet.
- `ADMIN_PWA.md` non suivi dans `main` : copié et versionné dans `feature/admin-pwa`. **Avant une fusion, supprimer la copie non suivie de `main`** (contenu identique), sinon Git refusera d'écraser le fichier.

### Technologies réellement présentes

Next.js 16 (App Router, Turbopack, `proxy.js`), React 19.2, Tailwind CSS 4, Prisma 7.8 + PostgreSQL, JWT HS256 (`jose`) en cookie httpOnly, `requireAdmin`, React Hot Toast, Lucide React, Zod, Playwright + Axe, `node --test`. React Hook Form est installé mais les formulaires admin utilisent `useActionState` + Zod côté serveur. Paterne Motion Kit (`app/_components/motion`, tokens CSS `--pm-*`).

### Architecture

- **Deux layouts racines** : `app/[locale]/layout.jsx` (portfolio public) et `app/admin/layout.jsx` (administration). Aucun `app/layout.js`. Le code admin n'est donc jamais chargé par le site public.
- Routes admin : `/admin/login`, `/admin` (tableau de bord), `/admin/projets[/nouveau|/[id]]`, `/admin/experiences`, `/admin/expertises`, `/admin/competences` (technologies), `/admin/profil` (profil, accueil et CV), `/admin/messages[/[id]]`, `/admin/medias`, `/admin/seo`, `/admin/parametres` (GitHub, sauvegarde, mot de passe).
- `proxy.js` protège `/admin/*` (vérification JWT) et redirige vers `/admin/login?next=…&expired=1`. Les fichiers contenant un point (`*.js`, `*.webmanifest`, `*.png`) sont exclus du matcher.
- `trailingSlash` non défini : `/admin/` → 308 → `/admin`.

### Constats

| Priorité | Constat | Traitement |
|---|---|---|
| **P0** | `app/manifest.js` (manifest public, `display: browser`) est injecté dans **toutes** les pages, y compris `/admin/login` et l'administration. | Le layout admin déclare son propre `manifest` et ses `icons` (les métadonnées de configuration d'un segment enfant remplacent le fichier racine, vérifié dans `resolve-metadata.js`). Le manifest public reste inchangé et non installable en application (`display: browser`). |
| **P0** | Un scope `/admin/` n'engloberait pas `/admin` (redirection 308 du slash final). | Identifiant, `start_url` et scope fixés à `/admin`. |
| P1 | Session JWT de 7 jours sans révocation possible (perte d'un téléphone = session valide 7 jours). | Révocation par `User.sessionsRevokedAt` vérifiée par `requireAdmin`, « Déconnecter tous les appareils », révocation au changement de mot de passe, option « Rester connecté ». |
| P1 | Pas de navigation adaptée au mobile (tiroir latéral uniquement), aucune gestion des safe areas. | Bottom Navigation Bar + menu « Plus » + safe areas. |
| P1 | Champs en 15 px : iOS zoome automatiquement à la mise au point (< 16 px). | 16 px sur mobile. |
| P1 | Uploads limités à 4 Mo via Server Actions : les photos de smartphone dépassent souvent cette taille (et iOS fournit du HEIC). | Préparation des images côté client (redimensionnement / réencodage) avant l'envoi, en conservant le contrôle serveur. |
| P1 | L'aperçu d'une réalisation quitte l'administration (`window.location.assign('/work/…')`), hors du scope PWA. | Aperçu intégré `/admin/projets/[id]/apercu` + ouverture externe explicite. |
| P2 | Barre d'actions fixe de l'éditeur sans safe area ; tiroir latéral ; `Sheet` latéral peu adapté au pouce. | Bottom sheets sur mobile, safe areas. |
| P2 | Toasts en haut à droite (chevauchent la barre supérieure sur mobile). | Position adaptée et style du design system. |
| P3 | Pas de CSP stricte (scripts inline de Next). | Hors périmètre : documenté. |

Vérifié comme correct : pages admin servies avec `Cache-Control: private, no-cache, no-store` (dynamiques), `robots: noindex` sur le layout admin, `robots.txt` bloque `/admin` et `/api`, cookie `httpOnly` + `sameSite=lax` + `secure` en production, redirection `next` limitée à `/admin`, throttle de connexion, captures privées servies par une route signée. La base de production est désormais Neon avec `sslmode=require` : la mention « PostgreSQL distante sans TLS » du cahier des charges ne s'applique plus à l'environnement constaté.

### Environnement de test

Le `.env.local` du dépôt principal pointe vers la base Neon de production : aucune migration, aucun seed et aucun test E2E n'y ont été exécutés. Une base dédiée `portfolio_pwa_db` (port 5449) a été créée.

Captures « avant » : [`captures/avant/`](captures/avant/).
