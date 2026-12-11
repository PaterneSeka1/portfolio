# Architecture — PS Admin (administration PWA)

## Principe

Une seule application Next.js, une seule administration, une seule authentification. La PWA est
une **surcouche de l'administration** : manifest, icônes et Service Worker ne sont déclarés que par
le layout racine de l'administration. Le portfolio public (layout racine `app/[locale]/layout.jsx`)
n'en charge rien : aucun octet de JavaScript PWA côté visiteurs.

```text
app/
├── [locale]/…                         Portfolio public (inchangé)
├── manifest.js                        Manifest public (display: browser, non installable) — inchangé
├── admin/
│   ├── layout.jsx                     Métadonnées PWA (manifest, icônes, viewport-fit), AdminToaster, PwaRuntime
│   ├── admin.css                      Styles admin : safe areas, navigation, sheets, animations (tokens --pm-*)
│   ├── manifest.webmanifest/route.js  Manifest PS Admin (statique)
│   ├── deconnexion/route.js           POST : déconnexion (navigation complète)
│   ├── session-terminee/route.js      GET : session révoquée → cookie supprimé → connexion
│   ├── login/                         Connexion (fait partie de la PWA)
│   ├── _pwa/                          Runtime client : store, PwaRuntime, installation, déconnexion
│   └── (dashboard)/                   Shell (AdminShell) + modules ; projets/[id]/apercu (aperçu intégré)
└── api/contact/route.js               + notification « nouveau message » (after())

public/admin/
├── sw.js                              Service Worker (scope /admin)
└── icons/                             Icônes générées (scripts/pwa-icons.mjs)

shared/pwa/config.js                   Manifest, scope, icônes (source unique)
features/notifications/
├── domain/     endpoint.js (validation, SSRF), messages.js (textes génériques), badge.js (compteur pur)
├── server/     send.js (VAPID), attention.js (compteurs réels), github-events.js, subscriptions.js (appareils)
└── actions.js                         Server Actions des abonnements
features/media/client/image-prep.js    Préparation des photos sur l'appareil
server/auth/    session.js (JWT, durée, révocation), current-user.js, safe-next.js, logout.js
```

## Manifest et scope

| Clé | Valeur | Raison |
|---|---|---|
| `id`, `start_url`, `scope` | `/admin` | Pas de `trailingSlash` : `/admin/` → 308 → `/admin`. Un scope `/admin/` n'engloberait pas le tableau de bord. `/admin` (préfixe de chaîne) couvre `/admin` et `/admin/*`, rien de public. |
| `display` | `standalone` | Pas de `window-controls-overlay` (la sidebar passerait sous les boutons de fenêtre). |
| `theme_color` / `background_color` | `#0d1b2a` (navy) | Continuité avec la barre supérieure et la sidebar. Tuile de l'icône : `#133a7c` (institutional). |
| `shortcuts` | Réalisations, Messages, Médiathèque | Appui long sur l'icône (Android, Windows). |

Le layout admin déclare `metadata.manifest` et `metadata.icons` : dans Next 16, les métadonnées de
configuration d'un segment remplacent celles du fichier racine `app/manifest.js` (vérifié dans
`next/dist/lib/metadata/resolve-metadata.js`). Les pages publiques gardent le manifest public.

Limite assumée : rien n'empêche un visiteur de créer manuellement un raccourci vers le site public ;
il ne lui est simplement jamais proposé d'installer l'administration.

## Service Worker (`public/admin/sw.js`)

- Enregistré par `PwaRuntime` (layout admin, connexion comprise) avec `scope: "/admin"`,
  `updateViaCache: "none"`. Le fichier étant dans `/admin/`, l'en-tête
  `Service-Worker-Allowed: /admin` (jamais `/`) autorise ce scope sans slash (`next.config.js`).
- Servi avec `Cache-Control: no-cache` : le navigateur vérifie chaque nouvelle version.

### Politique des requêtes (liste explicite)

| Requête | Traitement |
|---|---|
| Non-GET (Server Actions, uploads, déconnexion) | Non interceptée |
| Autre origine (stockage distant, GitHub) | Non interceptée |
| Navigation dans `/admin` | Réseau seul (+ navigation preload). Échec réseau → page hors ligne **générée par le worker**, statique, `503`, `no-store` |
| Navigation hors `/admin` (y compris l'aperçu public en iframe) | Non interceptée |
| En-têtes `RSC`, `Next-Router-Prefetch`, `Next-Action` | Non interceptée (charges RSC privées) |
| `/admin/icons/*.png`, `/admin/manifest.webmanifest` | Cache d'abord, cache versionné `ps-admin-static-<VERSION>` |
| Tout le reste (`/api`, `/_next`, images, médias privés) | Non interceptée : réseau normal, jamais stocké par le worker |

Aucune stratégie générique (stale-while-revalidate, « tout GET ») ; aucune page, réponse RSC,
API, image privée ou jeton n'est stocké. Les pages admin restent servies par Next avec
`Cache-Control: private, no-cache, no-store`.

### Mises à jour

- `VERSION` dans `sw.js` : à incrémenter quand le worker ou les icônes changent. Les déploiements
  de l'application elle-même ne demandent **aucune** mise à jour du worker (pages en réseau seul).
- Nouveau worker installé → toast « Une nouvelle version de PS Admin est disponible — Recharger ».
  Pas de `skipWaiting` automatique. Le rechargement est refusé tant qu'une opération est en cours
  (`markBusy` : formulaire modifié non enregistré, envoi de captures).
- `registration.update()` au retour au premier plan (au plus toutes les 30 min) : une application
  installée ouverte depuis des jours découvre la nouvelle version.
- Activation : suppression des seuls caches `ps-admin-*` obsolètes (les autres caches du domaine
  ne sont pas touchés), `clients.claim()`.

## Authentification et sessions

Système existant conservé (compte unique, bcrypt, JWT HS256 en cookie `httpOnly`, `SameSite=Lax`,
`Secure` en production, `proxy.js`, `requireAdmin`). Ajouts :

| Élément | Détail |
|---|---|
| Durée | 12 h ; 30 jours avec « Rester connecté » (claim `rem`, même durée pour le JWT et le cookie). Jamais illimitée. |
| Révocation | `User.sessionsRevokedAt` : un JWT émis avant (à la seconde) est refusé par `getSession`/`requireAdmin` (cache par requête). Déclenchée par « Déconnecter tous les appareils » (supprime aussi tous les abonnements push) et par le changement de mot de passe (cet appareil reçoit une nouvelle session). |
| Session révoquée | `requireAdmin` redirige vers `/admin/session-terminee`, qui supprime le cookie (impossible pendant un rendu) et renvoie vers `/admin/login?expired=1`. `proxy.js` laisse passer cette route et `/admin/deconnexion`. |
| Déconnexion | Formulaire POST natif vers `/admin/deconnexion` (contrôle `Origin`, 403 en cross-site) → 303 vers la connexion : navigation complète, le Router Cache client (RSC privés) est détruit, le bouton retour ne montre plus de page privée. Avant l'envoi : `sessionStorage` `ps-admin:*`, clés locales `ps-admin:private:*`, badge et caches runtime nettoyés. Pas de `Clear-Site-Data` (effacerait les données du portfolio public et désinscrirait le worker). |
| bfcache | `pageshow` avec `persisted` → rechargement (contrôle serveur). |
| Redirection après connexion | `safeNext` : `/admin` ou `/admin/…` uniquement, sans `//`, antislash ni caractère de contrôle, jamais les routes de session. |
| Hors ligne | Connexion désactivée avec explication : aucune authentification locale. |

L'installation n'est jamais une preuve d'authentification. Sur iOS, la PWA installée a ses propres
cookies (session distincte de Safari) : une connexion est demandée une fois dans l'application.

Passkeys / WebAuthn : étudiées, non développées (voir le rapport, « Évolutions »).

## Navigation

- **Bureau (≥ 1024 px)** : sidebar fixe, état actif, badges, repliable en rail d'icônes (préférence
  par appareil, `localStorage` `ps-admin:sidebar-collapsed`, variable CSS `--admin-sidebar-w`).
- **Mobile (< 1024 px)** : barre supérieure navy (titre, retour sur les écrans imbriqués,
  notifications) + **Bottom Navigation** : Accueil, Projets (badge projets détectés), Médias,
  Messages (badge non lus), Plus. Indicateur animé, `aria-current`, cibles ≥ 44 px.
- **Plus** (bottom sheet) : Expériences, Expertises, Technologies, Profil, CV, Référencement,
  GitHub, Notifications, Paramètres, installation, portfolio, déconnexion.
- **Écrans de focus** (éditeur, nouvelle réalisation, aperçu) : la barre inférieure laisse la place
  à la barre d'actions (`data-admin-focus`). Les barres d'actions des autres écrans se placent
  au-dessus de la navigation (`bottom: var(--admin-bottom-space)`).
- **Clavier virtuel** : la barre inférieure se retire quand un champ a le focus sur écran tactile
  (`html[data-admin-kbd]`).
- **Safe areas** : `viewport-fit=cover`, `env(safe-area-inset-*)`, unités `dvh`. Zoom jamais bloqué.
  Champs en 16 px sous 640 px (pas de zoom automatique iOS).
- Retour natif préservé : aucune manipulation de l'historique (le routeur Next recharge la page sur
  un état d'historique inconnu).

## Captures depuis un téléphone

`ProjectMedia` (et la médiathèque) : galerie multiple, fichiers, collage, glisser-déposer, **appareil
photo** (`capture="environment"`, écrans tactiles), miniatures, progression par lot, nouvel essai des
envois échoués, doublons ignorés, blocage hors ligne. `features/media/client/image-prep.js` redimensionne
(2560 px de large max.) et réencode (WebP, sinon JPEG) sur l'appareil les images > 4 Mo ou non web
(HEIC/AVIF lisibles par le navigateur), car les Server Actions sont limitées à 4,5 Mo (Vercel). Le
serveur garde tous ses contrôles (type réel, optimisation, métadonnées retirées) et le stockage reste
`storage-server/` (ou `public/uploads` / `storage/private` en local). Succès affiché uniquement après
la réponse du serveur.

## Aperçu

`/admin/projets/[id]/apercu` : page publique `?preview=1` dans un cadre de même origine (formats
mobile / tablette / bureau), donc dans le scope PWA ; les liens vers `/admin` cliqués dans le cadre
sont ouverts dans l'application. Ouverture explicite dans le navigateur proposée. Les brouillons
restent protégés par la session (`?preview=1` exige `getSession`).

## Notifications Web Push

```text
Événement (contact, fin de synchro GitHub)
  → notify(event, compteurs)         features/notifications/server/send.js
      → abonnements de la catégorie  PushSubscription (catégories par appareil)
      → payload générique + badge    features/notifications/domain/messages.js, features/notifications/server/attention.js
      → web-push (VAPID, chiffrement aes128gcm, TTL, urgence, Topic)
  → Service Worker « push »          notification (tag = regroupement), badge d'icône
  → « notificationclick »            URL validée (/admin, même origine) → session vérifiée par le serveur
```

- **Déclencheurs** : `message.new` (route contact, via `after()`), `github.projects`,
  `github.collaborations`, `github.sync_issue`, `github.account` (fin de run, `deps.onFinished` du
  moteur, dérivés des compteurs par `githubEventsFromRun`), `admin.failure` (disponible, non branché :
  aucune notification fictive), `test` (cet appareil uniquement, à la demande).
- **Confidentialité** : textes génériques uniquement, jamais de nom, contenu, adresse, dépôt, client
  ou URL privée ; destinations fixes, revalidées par le worker.
- **Regroupement** : même `tag` (la notification remplace la précédente) + en-tête `Topic` (un push
  non distribué est remplacé chez le service push) ; les textes portent le total (« 3 nouveaux
  messages… »).
- **Abonnements** : un par navigateur/appareil (`endpoint` unique), catégories, libellé court
  (« Android · Chrome (app) »). Liste blanche des services push (FCM, Apple, Mozilla, WNS : pas de
  SSRF). 404/410 → suppression ; 5 échecs consécutifs → suppression. Resynchronisation à chaque
  ouverture des paramètres ; `pushsubscriptionchange` tente un renouvellement. Jamais utilisés comme
  identité.
- **Autorisation** : demandée uniquement au clic sur « Activer sur cet appareil ». iOS : seulement
  dans l'application installée (iOS 16.4+), expliqué à l'écran.
- **Clés** : `VAPID_PRIVATE_KEY` reste sur le serveur ; seule la clé publique est transmise à la page
  Paramètres. Sans clés, tout fonctionne sauf les notifications.
- **Badge d'icône** (Badging API) : messages non lus + projets détectés, mis à jour à chaque
  navigation et à chaque push ; effacé à la déconnexion. Alternative : badges de la navigation.

## Animations

Tokens du Paterne Motion Kit (`--pm-duration-*`, `--pm-ease-*`, `--pm-distance-*`) : fondu de page,
entrée échelonnée des listes, indicateur de navigation, bottom sheets, dialogues, toasts, retour
tactile (`.admin-press`), progression, coche `SuccessCheck` du Motion Kit à la publication,
squelettes. `prefers-reduced-motion` : tout devient instantané. Règle : aucune `transform` animée
sur un ancêtre d'élément `position: fixed` (il deviendrait leur bloc conteneur) — la transition de
page est un fondu d'opacité seul.
