# Configuration de l'intégration GitHub

Temps estimé : 15 minutes. Aucune permission d'écriture n'est demandée.

## 1. Générer les secrets serveur

```bash
# Chiffrement des jetons (32 octets). Format : identifiant:clé
echo "GITHUB_TOKEN_ENCRYPTION_KEYS=\"k1:$(openssl rand -base64 32)\""
# Protection du cron (≥ 16 caractères)
echo "CRON_SECRET=\"$(openssl rand -hex 24)\""
# Secret des webhooks
echo "GITHUB_WEBHOOK_SECRET=\"$(openssl rand -hex 32)\""
```

Conservez la clé de chiffrement dans un gestionnaire de secrets : sans elle, les jetons stockés
sont illisibles (il suffit alors de reconnecter le compte).

## 2. Créer la GitHub App

GitHub › Settings › Developer settings › **GitHub Apps** › New GitHub App.

| Champ | Valeur |
|---|---|
| GitHub App name | ex. `portfolio-<votre-login>-sync` (le slug sert à `GITHUB_APP_SLUG`) |
| Homepage URL | URL du portfolio |
| Callback URL | `https://<domaine>/api/github/oauth/callback` (en local : `http://localhost:3000/api/github/oauth/callback`) |
| Expire user authorization tokens | ✅ coché (jetons de 8 h renouvelés automatiquement) |
| Request user authorization (OAuth) during installation | ✅ coché |
| Webhook › Active | ✅, URL `https://<domaine>/api/github/webhook`, secret = `GITHUB_WEBHOOK_SECRET` |

**Permissions (Repository) — toutes en lecture seule** :

| Permission | Accès | Usage |
|---|---|---|
| Metadata | Read-only (obligatoire) | dépôts, topics, langages |
| Contents | Read-only | README et manifestes autorisés |
| Pull requests | Read-only | état fusionné / fermé des PR |

Aucune permission d'organisation ou de compte supplémentaire n'est nécessaire.

**Événements** : `Repository`, `Push`, `Installation` (cochés automatiquement), `GitHub app authorization`.

Where can this GitHub App be installed : **Only on this account** suffit ; choisissez « Any account »
seulement si vous devez l'installer sur une organisation dont vous n'êtes pas propriétaire.

Après création : notez le **Client ID**, générez un **Client secret**. La clé privée de l'App
n'est pas utilisée (pas de jeton d'installation).

## 3. Variables d'environnement

```dotenv
GITHUB_APP_CLIENT_ID="Iv1.xxxxxxxx"
GITHUB_APP_CLIENT_SECRET="xxxxxxxx"
GITHUB_APP_SLUG="portfolio-votre-login-sync"
GITHUB_WEBHOOK_SECRET="…"
GITHUB_TOKEN_ENCRYPTION_KEYS="k1:…"
CRON_SECRET="…"
# Facultatif : URL de rappel explicite (sinon NEXT_PUBLIC_SITE_URL + /api/github/oauth/callback)
# GITHUB_OAUTH_REDIRECT_URI="https://<domaine>/api/github/oauth/callback"
```

Toutes sont **serveur uniquement** (jamais de préfixe `NEXT_PUBLIC_`).

## 4. Autoriser les dépôts et organisations

1. Admin › Paramètres › Intégration GitHub › **Connecter mon compte GitHub**.
2. Sur GitHub, installez l'App sur votre compte et choisissez **All repositories** ou une sélection.
3. Pour une organisation : « Choisir les dépôts et organisations autorisés » › installer sur
   l'organisation (un propriétaire de l'organisation peut devoir approuver).
4. Vérifiez dans le panneau : identité, organisations visibles, état « Connecté ».

### Alternative : jeton personnel

Si vous ne souhaitez pas créer d'App : GitHub › Settings › Developer settings › Personal access
tokens › **Fine-grained**, accès aux dépôts voulus, permissions *Metadata* et *Contents* en lecture
(*Pull requests* en lecture conseillé), expiration ≤ 1 an. Collez-le dans « Connexion par jeton
personnel ». Il est chiffré, n'est jamais réaffiché ; pensez à le renouveler avant expiration.

## 5. Planification

- **Vercel** : `vercel.json` déclare un cron quotidien sur `/api/github/cron` ; Vercel envoie
  automatiquement `Authorization: Bearer $CRON_SECRET` quand la variable existe.
- **VPS** (alternative ou complément) :
  ```cron
  17 4 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/github/cron > /dev/null
  ```
- Désactivable dans Paramètres (« Synchronisation quotidienne automatique »).

## 6. Tester

1. Paramètres › « Synchroniser GitHub » : le toast affiche les étapes, puis le résultat.
2. Réalisations › **Détectés sur GitHub** : vérifiez les raisons de détection.
3. « Créer la fiche » sur un dépôt personnel → brouillon prérempli ; ajoutez une capture ;
   « Aperçu » ; « Publier ».
4. Webhook : GitHub App › Advanced › Recent deliveries doit afficher `200`. Rendez privé un dépôt
   de test lié : sa fiche est signalée et le lien retiré.
5. Cron : `curl -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/github/cron`
   → `{"done":true,…}` ; sans en-tête → `401`.

## Rotation de la clé de chiffrement

1. Ajoutez la nouvelle clé **en tête** : `GITHUB_TOKEN_ENCRYPTION_KEYS="k2:<nouvelle>,k1:<ancienne>"`, déployez.
2. Paramètres › Sécurité avancée › « Rechiffrer les jetons ».
3. Retirez `k1`, déployez.

## Rédaction automatique par IA (Groq)

À la création d'une fiche depuis « Détectés sur GitHub », le dépôt est relu (README complet,
arborescence, dépendances, y compris celles des sous-projets d'un monorepo) ainsi que le texte
du site en ligne. L'IA rédige ensuite la fiche en français, puis la version anglaise.
Dans une fiche en brouillon déjà créée, le bouton **« Compléter avec l'IA »** remplit
uniquement les champs vides.

| Variable | Obligatoire | Rôle |
|---|---|---|
| `GROQ_API_KEY` | oui | clé créée sur console.groq.com › API Keys |
| `GROQ_MODEL` | non | rédaction, par défaut `openai/gpt-oss-120b` (schéma JSON strict) |
| `GROQ_TRANSLATION_MODEL` | non | traduction, par défaut `openai/gpt-oss-20b` (quota distinct) |

Règles appliquées : aucun chiffre, client, témoignage ni résultat inventé ; un champ non
documenté reste vide ; les phrases contenant une IP, une adresse interne ou un secret sont
retirées ; le site n'est lu qu'en HTTPS public. Sans clé ou en cas d'erreur Groq (quota de
l'offre gratuite), la fiche est préparée sans IA et l'administration l'indique.
