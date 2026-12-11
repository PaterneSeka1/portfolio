# Portfolio — Paterne SEKA

Portfolio professionnel de Paterne SEKA (Full-Stack Engineer — applications métier et solutions digitales) : site public bilingue FR/EN + administration complète, construits avec Next.js (App Router) et Prisma/PostgreSQL.

## Stack

- **Frontend** : Next.js, React, TypeScript/JavaScript, Tailwind CSS (polices Inter et Sora auto-hébergées)
- **Backend** : Route Handlers & Server Actions Next.js, Prisma
- **Base de données** : PostgreSQL
- **Authentification admin** : session JWT (cookie httpOnly signé)

## Structure du dépôt

- `app/` — routage Next.js : pages, layouts, routes API et composants propres à une page.
- `features/` — une fonctionnalité par dossier (`projects`, `github`, `ai`, `media`, `appearance`,
  `profile`, `content`, `messages`, `settings`, `notifications`, `dashboard`), découpée en
  `domain/` (règles pures), `server/` (Prisma, fournisseurs), `actions` (Server Actions),
  `components/` et `data/` (contenu de départ du seed).
- `shared/` — briques sans métier : `motion/` (Motion Kit), `ui/`, `i18n/`, `seo/`, `format/`,
  `forms/`, `pwa/`, `analytics/`.
- `server/` — socle serveur : Prisma et client généré (`server/db`), authentification,
  sécurité (limitation de débit, chiffrement), fetch sortant protégé.
- `prisma/` — schéma, migrations et données de départ.
- `public/` — ressources statiques servies par Next.js.
- `scripts/` — outils de capture, de profilage et de génération.
- `storage-server/` — service de stockage déployé séparément.
- `tests/` — tests unitaires, intégration et parcours Playwright.
- `docs/` — documentation classée par fonctionnalité ; voir [l’index](docs/README.md).

## Structure du site public

| Route (FR) | Route (EN) | Contenu |
| --- | --- | --- |
| `/` | `/en` | Hero, réalisations principales, ce que je construis, méthode, mise en production, collaboration |
| `/work` | `/en/work` | Projets principaux + autres projets |
| `/work/[slug]` | `/en/work/[slug]` | Étude de cas (contexte, problème, rôle, architecture…) |
| `/expertise` | `/en/expertise` | Domaines d'expertise puis technologies |
| `/about` | `/en/about` | Parcours, collaboration, expérience (`#experience`) |
| `/contact` | `/en/contact` | Formulaire court (`?project=<slug>` pour citer un projet) |
| `/legal`, `/privacy` | `/en/legal`, `/en/privacy` | Mentions légales, confidentialité |

- Le français est servi sans préfixe (réécriture interne vers `app/[locale]` dans `proxy.js`), l'anglais sous `/en`.
- Textes d'interface : `shared/i18n/dictionaries/{fr,en}.js`. Contenu en base : colonnes en français + colonne JSON `en` (traduction, éditable dans l'admin ; un champ vide reprend le français).
- La typographie française (espaces insécables, apostrophes) est appliquée au rendu (`shared/i18n/typography.js`).
- Les anciennes URL (`/projets`, `/expertises`, `/parcours`, `/mentions-legales`, `/confidentialite`) redirigent en 308 (`next.config.js`).
- Carte de partage Open Graph : `/og/fr` et `/og/en` (1200×630, générées au build).
- Diagrammes d'architecture des études de cas : un bloc par ligne `Libellé | détail`, `- ` en début de ligne pour des branches parallèles. Ne jamais y mettre d'IP, d'URL privée ni de secret.

## Interface publique

- **Design system** : tokens dans `app/globals.css` (`@theme`) — couleurs, surfaces, rayons (`rounded-control/card/panel`), ombres (`shadow-card/raised/window`), largeur (`max-w-page`), courbes (`ease-standard/enter/exit/emphasized`) et durées de mouvement (`--motion-instant/fast/normal/slow`). Polices Sora/Inter via `@theme inline`.
- **Mouvement** (aucune bibliothèque) : entrée du hero en CSS (`.enter`, décalée par `--i`) ; révélation au scroll par simple attribut `data-reveal` (ou `data-reveal-children`), piloté par un seul îlot client, `shared/motion/MotionObserver.jsx`. Les sections restent des Server Components ; sans JavaScript ou avec `prefers-reduced-motion`, rien n'est masqué. Ne pas combiner `data-reveal` et une transformation au survol sur le même élément.
- **Effets pilotés par le scroll en CSS** (dégradation propre si non supportés) : en-tête qui se densifie, ligne de progression de la méthode.
- **Hero** : composition de fenêtres produit (`HeroShowcase`, projets listés dans `HERO_SHOWCASE` de `features/projects/domain/presentation.js`) ; parallaxe au pointeur uniquement sur pointeur fin ≥ 1024 px (`PointerTilt`, variables CSS, sans re-rendu React).
- **Captures** : `ProductFrames.jsx` affiche la première capture d'une réalisation (admin → Réalisations → Captures) ; à défaut, un schéma d'interface abstrait propre au produit, sans texte ni donnée. Ajouter des captures anonymisées remplace automatiquement les schémas (hero, projet à la une, cartes, étude de cas).
- **Points clés** (`caseStudy.highlights`, champ « Points clés » de l'éditeur) : 2 à 4 forces courtes et vérifiables, affichées sur les cartes, le projet à la une et en tête d'étude de cas. À défaut, les trois premières fonctionnalités sont utilisées.
- **Projet à la une** : la première réalisation mise en avant (ordre de l'admin).
- **Mesure d'audience** : aucun outil installé. Les éléments clés portent `data-track` (`cv_download`, `github_click`, `linkedin_click`, `case_study_open`, `contact_click`, `contact_submit`) ; `shared/analytics/track.js` les transmet à Plausible ou Umami s'ils sont ajoutés, sinon émet un événement DOM `portfolio:track`.

## Administration (`/admin`)

| Groupe | Module | Rôle |
| --- | --- | --- |
| — | Tableau de bord | Compteurs (publiées, brouillons, mises en avant, messages non lus), derniers messages, points à compléter |
| Contenu | Réalisations | Liste filtrable, éditeur par sections, captures, statut **Brouillon / Publié / Archivé**, aperçu (`/work/<slug>?preview=1`, réservé à l'admin connecté) |
| Contenu | Expérience · Expertise · Technologies | Panneaux latéraux, ordre d'affichage, affichage/masquage, version anglaise |
| Contenu | Profil & accueil | Textes du hero, coordonnées, photo, CV |
| Site | Messages · Médiathèque · Référencement | Boîte de réception, fichiers et captures, SEO de l'accueil |
| Système | Paramètres | GitHub, notifications, application installée, export / import JSON, mot de passe, déconnexion (de cet appareil ou de tous) |

- Statut *Archivé* : la réalisation disparaît du site public mais reste dans l'admin.
- Sécurité : chaque action serveur vérifie la session (`requireAdmin`), le proxy protège `/admin` et renvoie vers la connexion avec `?expired=1` si la session n'est plus valide ; 5 échecs de connexion en 15 minutes bloquent temporairement l'e-mail concerné (mémoire du serveur).
- Composants d'interface partagés : `app/admin/_ui/`.

### Application PS Admin (PWA)

L'administration — et elle seule — s'installe comme une application (« PS Admin ») sur Android,
iPhone / iPad, Windows, macOS et Linux ; le portfolio public reste un site classique.

- Même compte et même mot de passe ; session de 12 h, ou 30 jours avec « Rester connecté » ;
  « Déconnecter tous les appareils » dans Paramètres.
- Navigation mobile inférieure (Accueil, Projets, Médias, Messages, Plus), safe areas, sidebar
  repliable sur ordinateur.
- Captures depuis le téléphone (galerie, appareil photo, photos lourdes préparées sur l'appareil),
  aperçu privé intégré (`/admin/projets/<id>/apercu`).
- Notifications Web Push génériques (nouveau message, projets GitHub détectés…), activées
  appareil par appareil dans Paramètres › Notifications (clés VAPID requises).
- Aucune donnée privée en cache : hors ligne, un écran générique s'affiche.

Documentation : [`docs/admin-pwa/`](docs/admin-pwa/) — architecture (`ADMIN_PWA_ARCHITECTURE.md`),
installation et configuration (`ADMIN_PWA_SETUP.md`), déploiement (`ADMIN_PWA_DEPLOYMENT.md`),
rapport (`ADMIN_PWA_REPORT.md`), suivi (`ADMIN_PWA_PROGRESS.md`).

## Installation

Prérequis : Node.js 20+, Docker (pour la base de données locale).

```bash
npm install
cp .env.example .env
```

Renseigner dans `.env` :
- `DATABASE_URL` — laisser la valeur par défaut si vous utilisez le `docker-compose.yml` fourni
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — identifiants du compte administrateur créé par le seed
- `SESSION_SECRET` — générer avec `openssl rand -hex 32`
- `EMAIL_USER` / `EMAIL_PASS` — optionnel, pour l'envoi d'email depuis le formulaire de contact (sinon les messages sont uniquement enregistrés en base)
- `NEXT_PUBLIC_SITE_URL` — URL publique du site en production (sitemap, robots.txt, canonical)
- Intégration GitHub (facultatif, serveur uniquement) : `GITHUB_TOKEN_ENCRYPTION_KEYS`, `CRON_SECRET`,
  `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_APP_SLUG`, `GITHUB_WEBHOOK_SECRET`
  — voir `docs/github/GITHUB_SETUP.md`
- Notifications PS Admin (facultatif, serveur uniquement) : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
  `VAPID_SUBJECT` — voir `docs/admin-pwa/ADMIN_PWA_SETUP.md`

Démarrer la base de données locale :

```bash
docker compose up -d
```

Appliquer le schéma et peupler la base :

```bash
npm run db:migrate
npm run db:seed
```

## Développement

```bash
npm run dev
```

Site public : http://localhost:3000 — Administration : http://localhost:3000/admin (identifiants définis via `ADMIN_EMAIL`/`ADMIN_PASSWORD`).

## Vérifications

```bash
npm run lint
npm run typecheck
npm test        # tests unitaires (node:test, sans dépendance) : helpers projets, SEO, analytics, parité FR/EN, GitHub, règles éditoriales
npm run test:integration   # base LOCALE jetable obligatoire : TEST_DATABASE_URL (≠ DATABASE_URL), voir docs/refonte/TESTS.md
npm run build
npm run test:e2e           # Playwright + axe (base locale ; parcours admin : ADMIN_EMAIL/ADMIN_PASSWORD ; PWA : tests/e2e/admin-pwa.spec.ts)
```

## Refonte de décembre 2026

Fiabilité des révisions et des captures, confidentialité, parcours GitHub + IA avec revue champ par champ,
thèmes événementiels programmables (*Admin › Apparence*), corrections d’animations, CI versionnée.
Guides, migrations, retour arrière, captures et bilan : [`docs/refonte/`](docs/refonte/README.md).

## Thèmes événementiels

*Admin › Apparence* : Noël, Nouvel An, Pâques (calculée chaque année) et événements personnalisés,
selon un calendrier explicite (fuseau `Africa/Abidjan` par défaut, début inclus, fin exclue).
L’identité du site ne change pas ; seuls l’accent, un décor discret, un badge et un message traduit
varient. Les événements fournis sont en brouillon. Voir [`docs/refonte/CALENDRIER_THEMES.md`](docs/refonte/CALENDRIER_THEMES.md).

## Synchronisation GitHub des réalisations

GitHub sert à **découvrir** vos réalisations (dépôts personnels, contributions à des dépôts
tiers) ; rien n'est publié sans validation. Parcours : *Synchroniser GitHub* → *Réalisations ›
Détectés sur GitHub* → *Créer la fiche* (préremplie) → ajouter les captures → *Aperçu* → *Publier*.

- Connexion : Admin › Paramètres › Intégration GitHub (GitHub App ou jeton personnel en lecture).
- Synchronisation quotidienne (cron Vercel `vercel.json`), bouton manuel, webhooks.
- Une fiche publiée se modifie en brouillon : la version en ligne ne change qu'à
  « Publier les modifications ».
- Le hero de l'accueil se choisit dans *Réalisations › Mise en avant* (plus de slugs dans le code).
- Les nouvelles captures restent privées tant que le projet n'est pas publié.

Documentation : [`docs/github/`](docs/github/) — architecture et limites (`GITHUB_SYNC.md`),
configuration (`GITHUB_SETUP.md`), déploiement, sauvegardes et retour arrière
(`GITHUB_SYNC_DEPLOYMENT.md`), rapport (`GITHUB_SYNC_REPORT.md`), suivi (`GITHUB_SYNC_PROGRESS.md`).

## Déploiement (Vercel)

Le système de fichiers de Vercel est en lecture seule à l'exécution : `public/uploads` ne
fonctionne qu'en développement local. En production, les uploads (photo de profil, CV, logo,
médias, galeries projets) passent par un petit service de stockage séparé — voir
[`storage-server/`](./storage-server) — à déployer sur un VPS.

1. **Base de données** : provisionner un PostgreSQL accessible depuis Vercel et définir
   `DATABASE_URL`. Soit un fournisseur managé (Neon/Supabase, pooling de connexions inclus), soit
   auto-hébergé sur le même VPS que `storage-server` via le service `db` de son
   `docker-compose.yml` — voir [`storage-server/README.md`](./storage-server/README.md#base-de-données-postgresql-sur-le-même-vps-alternative-à-neonsupabase)
   pour les compromis (pas de TLS ni de sauvegardes automatiques par défaut).
2. **Stockage fichiers** : déployer `storage-server/` sur le VPS (voir son README), puis définir
   côté Vercel `STORAGE_API_URL` et `STORAGE_API_TOKEN` (même valeur que `STORAGE_TOKEN` sur le
   VPS). Sans ces deux variables, l'admin plantera dès qu'on tente un upload.
3. Définir les autres variables d'environnement sur Vercel : `SESSION_SECRET`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `EMAIL_USER`/`EMAIL_PASS` si SMTP, `NEXT_PUBLIC_SITE_URL` (domaine réel du
   site, pas `localhost`).
4. Appliquer les migrations et le seed **contre la base de production**, depuis votre machine :
   ```bash
   DATABASE_URL="<url de prod>" npx prisma migrate deploy
   DATABASE_URL="<url de prod>" ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
   ```
   (`npm install` régénère automatiquement le client Prisma via le script `postinstall`, y compris
   pendant le build Vercel.)

   ⚠️ Le seed **remplace** projets, expertises, compétences et expériences par le contenu de
   `features/*/data/*` (le profil et les réglages SEO sont mis à jour) et **réinitialise le mot de passe
   admin** avec `ADMIN_PASSWORD`. Exportez d'abord vos données depuis `/admin/parametres` si vous
   avez modifié du contenu dans l'admin. Pour une base existante, `prisma migrate deploy` suffit :
   les migrations conservent le contenu (l'ancien « publié » devient le statut *Publié*).
5. Déployer sur Vercel (build command par défaut : `next build`).

### Checklist rapide avant de considérer le déploiement fonctionnel

- [ ] `DATABASE_URL` de prod configuré sur Vercel, migrations appliquées, seed exécuté
- [ ] `storage-server` déployé et joignable en HTTPS (`curl https://.../health`)
- [ ] `STORAGE_API_URL` / `STORAGE_API_TOKEN` définis sur Vercel
- [ ] `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_SITE_URL` définis sur Vercel
- [ ] Test d'upload réel depuis `/admin` une fois déployé
