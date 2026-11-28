# Installation et configuration — PS Admin

## 1. Installation locale

Prérequis : Node.js 20+ (Node 22+ recommandé : certains tests du Motion Kit importent des fichiers
`.ts`), Docker.

```bash
npm install
cp .env.example .env          # puis renseigner les valeurs (voir ci-dessous)
docker compose up -d          # ou un conteneur PostgreSQL dédié
npx prisma migrate deploy     # applique notamment 20261128090000_admin_pwa (additive)
npm run db:seed               # base LOCALE uniquement : le seed remplace le contenu de démonstration
npm run dev
```

⚠️ Ne jamais lancer le seed ni les tests E2E avec une `DATABASE_URL` de production. Un fichier
`.env.local` est prioritaire sur `.env` : vérifier qu'il ne pointe pas vers la production.

Administration : `http://localhost:3000/admin`. Le Service Worker fonctionne sur `localhost` (contexte
sécurisé) ; sur une autre machine du réseau local, HTTPS est nécessaire.

## 2. Variables d'environnement

| Variable | Obligatoire | Rôle |
|---|---|---|
| `SESSION_SECRET` | oui | Signature des sessions (et des aperçus de captures). `openssl rand -hex 32`. Le changer déconnecte tous les appareils. |
| `VAPID_PUBLIC_KEY` | pour les notifications | Clé publique VAPID (transmise à la page Paramètres). |
| `VAPID_PRIVATE_KEY` | pour les notifications | Clé privée VAPID — **serveur uniquement**, jamais `NEXT_PUBLIC_`. |
| `VAPID_SUBJECT` | pour les notifications | Contact exigé par les services push : `mailto:contact@votre-domaine` ou `https://votre-domaine`. À défaut, `NEXT_PUBLIC_SITE_URL` est utilisée. |

Sans les trois variables VAPID, l'administration fonctionne normalement ; la section Notifications
indique « Non configurées ».

## 3. Générer les clés VAPID

```bash
npx web-push generate-vapid-keys
```

Copier `Public Key` → `VAPID_PUBLIC_KEY`, `Private Key` → `VAPID_PRIVATE_KEY`. Les clés sont liées
aux abonnements : en changer invalide les abonnements existants (chaque appareil devra réactiver les
notifications). Générer des clés distinctes pour le local et la production.

## 4. HTTPS

- Production (Vercel) : HTTPS fourni et forcé. Le Service Worker, l'installation et Web Push
  exigent un contexte sécurisé.
- Local : `localhost` suffit. Pour tester sur un téléphone, exposer le serveur en HTTPS (tunnel,
  certificat local de confiance) — une adresse `http://192.168.x.x` ne permet ni l'installation ni
  le Service Worker.

## 5. Tests

```bash
npm run lint
npm run typecheck
npm test                     # Node 22+ (sur Node 20 : voir ci-dessous)
npm run test:integration     # moteur GitHub + chaîne Web Push (base LOCALE ; requête réelle avec un faux jeton FCM)
npm run build
npx next start -p 3220 -H localhost &
PLAYWRIGHT_BASE_URL=http://localhost:3220 npm run test:e2e
```

- Tests PWA dédiés : `tests/admin-pwa/*.test.mjs` (unitaires) et `tests/e2e/admin-pwa.spec.ts`.
- Sur Node 20, `node --test "tests/**/*.test.mjs"` ne développe pas le motif et les tests motion
  `.ts` exigent Node 22+ : lancer
  `node --test $(ls tests/**/*.test.mjs | grep -vE "motion-(core|registry|v2)")` puis
  `npx tsx --test tests/motion/motion-{core,registry,v2}.test.mjs` (shell avec `globstar`).
- Utiliser `-H localhost` et `http://localhost:…` : avec `-H 127.0.0.1`, la réécriture de locale du
  proxy (`/` → `/fr`) est résolue sur `localhost` et boucle en 308 (artefact local, préexistant).
- Les notifications réelles ne sont pas testables avec le Chromium de Playwright (pas de clés
  Google pour l'enregistrement FCM) : l'interface gère l'échec ; la recette se fait sur appareil.

## 6. Installer PS Admin

L'application s'installe depuis `https://<domaine>/admin` (ou la page de connexion). Une connexion
est demandée la première fois dans l'application installée.

### Android (Chrome, Edge, Samsung Internet)

1. Ouvrir `/admin` dans Chrome.
2. Menu ⋮ → **Installer l'application** (ou bouton « Installer » de PS Admin : carte du tableau de
   bord, menu Plus, Paramètres › Application).
3. L'icône PS Admin apparaît sur l'écran d'accueil ; appui long : raccourcis Réalisations, Messages,
   Médiathèque.
4. Notifications : PS Admin › Plus › Notifications › **Activer sur cet appareil**.

### iPhone / iPad (Safari, iOS 16.4+ pour les notifications)

1. Ouvrir `/admin` dans **Safari**.
2. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter** (PS Admin affiche ces instructions
   via « Installer l'application »).
3. Ouvrir PS Admin depuis son icône et se connecter (session séparée de Safari).
4. Notifications : uniquement depuis l'application installée — Plus › Notifications › Activer.

### Windows, macOS, Linux (Chrome, Edge)

1. Ouvrir `/admin`.
2. Icône d'installation dans la barre d'adresse, ou menu → **Installer PS Admin** (ou bouton
   « Installer l'application » dans Paramètres › Application).
3. PS Admin s'ouvre dans sa propre fenêtre et apparaît dans le menu Démarrer / le Launchpad /
   les applications.
4. Safari sur macOS (Sonoma+) : Fichier → **Ajouter au Dock**.

Firefox ordinateur ne propose pas l'installation : l'administration y reste utilisable en onglet.

## 7. Régénérer les icônes

```bash
node scripts/pwa-icons.mjs   # lit la géométrie du monogramme dans app/_components/Logo.jsx
```

Puis incrémenter `VERSION` dans `public/admin/sw.js` (les icônes sont en cache).
