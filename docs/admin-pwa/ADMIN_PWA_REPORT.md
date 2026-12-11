# Rapport — Administration PWA (PS Admin)

## 1. Audit initial (Lot 0, 28/11/2026)

### État Git

- `main` local (`e76048d`) contient déjà `feature/github-project-sync` et `feature/creative-showcase-v2` (fusions locales, non poussées).
- `origin/feature/immersive-motion-design` et `origin/refactor/portfolio-v2` : aucun commit absent de `main`.
- `origin/second` : ancienne architecture (février 2026), non fusionnée, hors sujet.
- `ADMIN_PWA.md` non suivi dans `main` : copié et versionné dans `feature/admin-pwa`. **Avant une fusion, supprimer la copie non suivie de `main`** (contenu identique), sinon Git refusera d'écraser le fichier.

### Technologies réellement présentes

Next.js 16 (App Router, Turbopack, `proxy.js`), React 19.2, Tailwind CSS 4, Prisma 7.8 + PostgreSQL, JWT HS256 (`jose`) en cookie httpOnly, `requireAdmin`, React Hot Toast, Lucide React, Zod, Playwright + Axe, `node --test`. React Hook Form est installé mais les formulaires admin utilisent `useActionState` + Zod côté serveur. Paterne Motion Kit (`shared/motion`, tokens CSS `--pm-*`).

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

## 2. Architecture retenue

Une seule application Next.js ; la PWA est portée exclusivement par le layout racine de
l'administration (`app/admin/layout.jsx`). Détails : [`ADMIN_PWA_ARCHITECTURE.md`](ADMIN_PWA_ARCHITECTURE.md).

### Décisions

| # | Décision | Justification |
|---|---|---|
| D1 | `id` / `scope` / `start_url` = `/admin` (sans slash) | `/admin/` est redirigé en 308 ; scope non élargi à `/`. |
| D2 | Manifest admin déclaré en métadonnées de configuration du layout admin ; manifest public conservé | Remplace le fichier racine pour `/admin` sans toucher au site public ni à ses métadonnées. |
| D3 | Worker statique `public/admin/sw.js` + `Service-Worker-Allowed: /admin` | Léger, sans plugin PWA (incompatibilités App Router / Turbopack), scope exact. |
| D4 | Réseau seul pour toutes les navigations, page hors ligne générée par le worker, cache limité aux icônes et au manifest | Sécurité prioritaire : aucune donnée privée ni page Next mise en cache ; les déploiements ne nécessitent pas de mise à jour du worker. |
| D5 | Mise à jour proposée, jamais forcée, bloquée pendant une saisie ou un envoi | Préserver les modifications en cours. |
| D6 | Révocation par horodatage (`User.sessionsRevokedAt`) vérifiée dans `getSession` (Node), proxy inchangé (JWT seul, Edge) | Pas de nouvelle authentification ; une requête légère par rendu admin. |
| D7 | Déconnexion par POST natif vers une route | Navigation complète : le Router Cache (RSC privés) est détruit, retour arrière sans page privée. |
| D8 | Session 12 h / 30 jours avec « Rester connecté » | Confort de l'application installée, durée bornée, révocable. |
| D9 | Thème clair conservé pour les contenus, barre supérieure et héros du tableau de bord en navy | Design system existant conservé ; structure et ambiance de la maquette reprises sans réécrire tous les modules. |
| D10 | Barre inférieure masquée sur les écrans de focus (éditeur, aperçu) | Modèle natif (barre d'onglets masquée sur un écran poussé), aucune superposition avec la barre d'actions. |
| D11 | Préparation des images sur l'appareil avant la Server Action | Limite de 4,5 Mo (Vercel) ; architecture d'upload et `storage-server/` inchangés. |
| D12 | Aperçu intégré en iframe de même origine | Reste dans le scope PWA sans l'élargir ; brouillons protégés par la session. |
| D13 | `web-push` 3.6.7 (épinglée), pas de Firebase | Standard Web Push / VAPID, gratuit ; la 4.0.0 (novembre 2026) est trop récente. |
| D14 | Notifications : textes génériques + compteurs, `tag` + `Topic` pour regrouper, liste blanche des services push | Confidentialité sur écran verrouillé, pas de rafale, pas de SSRF. |
| D15 | Événement `admin.failure` défini mais non branché | Aucune notification fictive : à relier à de vrais échecs (voir Évolutions). |
| D16 | Passkeys non développées | Facultatif selon le cahier des charges ; ne pas retarder la PWA (voir Évolutions). |
| D17 | Pas de CSP stricte ajoutée | Next injecte des scripts inline ; une CSP à nonces toucherait aussi le site public (hors périmètre). `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy` existants conservés. |

## 3. Fonctionnalités réalisées

- **PWA** : manifest dédié, icônes PS (any, maskable, Apple, monochrome, badge, raccourcis),
  installation Android / desktop (bouton natif), instructions iOS, aucun popup intrusif
  (carte discrète refermable 30 jours, menu Plus, Paramètres).
- **Service Worker** : politique explicite, hors ligne générique, navigation preload, caches
  versionnés et nettoyés, mise à jour sans réinstallation.
- **Authentification** : même compte, « Rester connecté », révocation, déconnexion sécurisée,
  écran de connexion mobile, connexion bloquée hors ligne.
- **Navigation** : Bottom Navigation, menu Plus, barre supérieure, safe areas, clavier virtuel,
  sidebar repliable.
- **Interfaces** : tableau de bord mobile (maquette), « À traiter » sur données réelles, accès rapides,
  filtre « Sans captures », navigation par sections de l'éditeur, bottom sheets, champs 16 px.
- **Captures depuis le téléphone** : appareil photo, galerie multiple, préparation des photos
  lourdes / HEIC, miniatures, progression, nouvel essai, doublons, hors ligne.
- **Aperçu** intégré (mobile / tablette / bureau) avec ouverture externe explicite.
- **Notifications** : Web Push / VAPID, catégories par appareil, test, révocation par appareil,
  nouveaux messages et événements GitHub, badges d'icône.
- **Animations** : tokens du Motion Kit, `prefers-reduced-motion`, coche de publication.

## 4. Fichiers

Nouveaux : `app/admin/_pwa/*`, `app/admin/admin.css`, `app/admin/manifest.webmanifest/route.js`,
`app/admin/deconnexion/route.js`, `app/admin/session-terminee/route.js`,
`app/admin/(dashboard)/projets/[id]/apercu/*`, `app/admin/(dashboard)/parametres/{PushSettings,ApplicationPanel,RevokeSessions}.jsx`,
`shared/pwa/config.js`, `features/notifications/{domain,server}/*`, `features/media/client/image-prep.js`, `features/notifications/actions.js`, `features/notifications/server/subscriptions.js`, `server/auth/{safe-next,logout}.js`,
`public/admin/sw.js`, `public/admin/icons/*`, `scripts/pwa-icons.mjs`,
`prisma/migrations/20261128090000_admin_pwa/`, `tests/admin-pwa/*`, `tests/e2e/admin-pwa.spec.ts`,
`tests/integration/push.integration.mjs`, `docs/admin-pwa/*`.

Modifiés (administration) : `app/admin/layout.jsx`, `AdminShell.jsx`, `(dashboard)/layout.jsx`,
`(dashboard)/page.jsx`, `(dashboard)/loading.jsx`, `GitHubDashboardCard.jsx`, `login/*`,
`_ui/{primitives,overlays,GitHubSyncButton}.jsx`, `projets/{ProjectEditor,ProjectMedia,ProjectsList,page,[id]/page}.jsx`,
`medias/MediaLibrary.jsx`, `profil/ProfileEditor.jsx`, `parametres/{page,SettingsPanels}.jsx`.

Modifiés (partagés, changements minimaux) : `proxy.js` (2 routes de session laissées passer),
`next.config.js` (en-têtes ajoutés), `server/auth/*`, `features/dashboard/server/overview.js` (champ ajouté),
`features/github/sync.js` (dépendance `onFinished` injectable, 1 appel en fin de run),
`app/api/contact/route.js` (notification après réponse), `prisma/schema.prisma` (additif),
`package.json` (`web-push`), `README.md`, `.env.example`.

**Non modifiés** : tout `app/[locale]/`, `app/_components/` (Motion Kit), `app/globals.css`,
`app/manifest.js`, `shared/i18n/`.

## 5. Captures

Avant : [`captures/avant/`](captures/avant/) · Après : [`captures/apres/`](captures/apres/)
(tableau de bord mobile et bureau, connexion, menu Plus, éditeur, aperçu).

## 6. Tests exécutés (28/11/2026, base locale `portfolio_pwa_db`, `next start` de production)

| Suite | Résultat |
|---|---|
| `npm run lint` | ✅ 0 erreur |
| `npm run typecheck` | ✅ |
| Tests unitaires (`node --test`, 104 fichiers de tests hors motion `.ts`) | ✅ 104/104 — dont 28 nouveaux tests PWA (`tests/admin-pwa/`) |
| Tests unitaires motion `.ts` (via `tsx`, Node 20 sur ce serveur) | ✅ 28/28 |
| `npm run test:integration` (moteur GitHub + chaîne Web Push) | ✅ 9/9 — le service push réel (FCM) a répondu 410 au faux jeton et l'abonnement a été supprimé |
| `npm run build` | ✅ |
| `tests/e2e/admin-pwa.spec.ts` (desktop + mobile) | ✅ 52 réussis, 6 ignorés (blocs exécutés une seule fois) |
| Suite E2E complète (toutes specs, desktop + mobile) | 170 réussis, 27 ignorés, 9 échecs **sans lien avec la branche** : 8 sur `public.spec.ts` (photo de profil du seed sur le stockage distant, refusée par `next/image` faute de `STORAGE_API_URL` dans le `.env` local → après configuration : **52/52**) et 1 test `showcase-v2` « velocity », instable sous charge (**15/15** en relance isolée). |

Couverture E2E PWA : périmètre (aucun manifest admin, Service Worker ni bouton d'installation sur
`/`, `/work`, `/about`, `/contact`, `/en`), manifest et icônes, en-têtes du worker, enregistrement
et scope, contenu des caches, mode hors ligne sans donnée privée, mauvais mot de passe, accès direct
et retour vers la page demandée, durée du cookie, redirection ouverte refusée, URL de notification
avec session expirée, déconnexion + bouton retour, POST de déconnexion cross-site refusé,
révocation « tous les appareils » (compte de test dédié), Bottom Navigation, menu Plus (Échap,
navigation, état actif), barre d'actions de l'éditeur, clavier virtuel, bouton d'installation
uniquement si le navigateur le propose, absence de débordement et de contenu masqué à 320, 360,
390, 430, 768, 1024, 1440 px et en paysage, photo de 4,5 Mo préparée sur l'appareil puis confirmée
par le serveur, axe (connexion, tableau de bord, paramètres, réalisations) sans violation sérieuse.

### Tests manuels / non réalisés

| Élément | État |
|---|---|
| Installation réelle Android, iPhone, Windows, macOS | ❌ **Non testée** (aucun appareil disponible) — checklist dans `ADMIN_PWA_DEPLOYMENT.md` §5 |
| Réception réelle d'une notification | ❌ **Non testée** : le Chromium de Playwright ne peut pas s'enregistrer auprès de FCM ; l'interface gère cet échec ; la chaîne serveur est validée jusqu'au service push |
| Masques d'icônes (Android adaptatif, iOS) | Vérifiés visuellement sur planche (zone de sécurité maskable respectée), pas sur écran d'accueil réel |
| Clavier virtuel réel, encoches | Simulés (focus tactile, safe areas CSS) ; à confirmer sur appareil |

## 7. Limitations et risques

- iOS : notifications uniquement dans l'application installée (iOS 16.4+) ; session de la PWA
  séparée de Safari ; pas d'invite d'installation (instructions affichées).
- Livraison des notifications non garantie (économie d'énergie, Ne pas déranger).
- Les sessions de 7 jours émises avant le déploiement restent valides jusqu'à leur expiration.
- `getSession` ajoute une requête légère (`User` par identifiant) aux rendus admin et aux aperçus.
- Un worker installé subsiste chez l'administrateur après un retour arrière du code : procédure de
  désinstallation dans `ADMIN_PWA_DEPLOYMENT.md` §6.
- Les photos HEIC ne sont converties que si le navigateur sait les décoder (Safari) ; iOS convertit
  en JPEG automatiquement avec le sélecteur utilisé.
- Environnement de ce serveur : Node 20 (voir `ADMIN_PWA_SETUP.md` §5) ; `next start -H 127.0.0.1`
  boucle en 308 (artefact local préexistant, utiliser `-H localhost`).

## 8. Configurations restantes (avant production, avec votre accord)

1. Générer et déclarer les clés VAPID sur Vercel (`ADMIN_PWA_SETUP.md` §3).
2. Sauvegarde Neon puis `prisma migrate deploy` (migration additive).
3. Fusion de `feature/admin-pwa` (supprimer d'abord la copie non suivie de `ADMIN_PWA.md` dans `main`), déploiement.
4. Recette sur appareils réels.

## 9. Checklist finale (cahier des charges §55)

- [x] Seule l'administration possède le manifest PWA dédié (E2E).
- [x] Le portfolio public reste un site classique (E2E, aucun fichier public modifié).
- [x] La page de connexion fait partie du périmètre PWA (E2E).
- [x] Tous les modules administratifs restent accessibles (navigation desktop et mobile, E2E).
- [x] L'application possède une véritable icône PS (générée depuis le monogramme officiel).
- [ ] Le mode standalone fonctionne sur les navigateurs compatibles — manifest valide, non vérifié sur appareil.
- [ ] L'installation Android est disponible lorsque supportée — non vérifiée sur appareil.
- [ ] L'installation iOS est documentée et fonctionnelle — documentée, non vérifiée sur appareil.
- [ ] L'installation desktop est vérifiée — non vérifiée en installation réelle.
- [x] Le même compte administrateur est utilisé.
- [x] Aucun nouveau mot de passe n'est nécessaire.
- [x] Les sessions expirées sont correctement gérées (E2E, révocation incluse).
- [x] Les routes privées restent protégées (E2E).
- [x] Aucune donnée privée n'est mise en cache involontairement (E2E Cache Storage + unitaires).
- [x] Les tokens ne sont jamais stockés dans des caches publics.
- [x] Le mode hors ligne affiche une interface générique (E2E).
- [x] La mise à jour ne nécessite pas de réinstallation (worker versionné, mise à jour proposée ; réseau seul pour les pages).
- [x] La navbar mobile est fonctionnelle (E2E).
- [x] Les safe areas sont respectées (CSS ; à confirmer sur appareil à encoche).
- [x] La sidebar desktop reste fonctionnelle (E2E).
- [x] Les formulaires sont adaptés au mobile.
- [x] Les captures peuvent être ajoutées depuis un smartphone (E2E en émulation mobile ; appareil réel à confirmer).
- [ ] Les notifications push fonctionnent sur les plateformes compatibles — chaîne serveur validée, réception réelle non vérifiée.
- [x] Les notifications ne révèlent aucune information confidentielle (unitaires).
- [x] Les paramètres de notification sont disponibles.
- [x] Les futures fonctionnalités GitHub peuvent être intégrées (événements branchés sur le moteur).
- [x] Les animations restent cohérentes (tokens du Motion Kit, mouvement réduit).
- [x] Le portfolio public ne subit aucune régression (public.spec 52/52, aucun fichier public modifié).
- [x] Les tests d'accessibilité réussissent (axe admin + suite a11y publique).
- [x] Le lint réussit.
- [x] Le typecheck réussit.
- [x] Les tests réussissent (voir §6 : échecs restants liés à l'environnement, corrigés ou instables).
- [x] Le build réussit.
- [x] Aucune donnée existante n'a été perdue (migration additive, base de production jamais touchée).
- [x] Aucun déploiement non autorisé n'a été effectué.
