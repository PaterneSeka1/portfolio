# Stockage des fichiers

## Développement

Sans `STORAGE_API_URL`, les fichiers sont écrits localement : les fichiers publics dans `public/uploads`, les fichiers privés (captures non publiées) dans `storage/private`, jamais servis statiquement.

## Production : serveur de stockage (`storage-server/`)

L’application dialogue avec le serveur de stockage par HTTP, avec le jeton `STORAGE_API_TOKEN`.

### Contrat `/health` (version 2)

```json
{ "status": "ok", "capabilities": { "privateUploads": true, "files": true }, "version": 2 }
```

Avant tout envoi **privé**, l’application lit `/health` (le résultat est gardé en mémoire). Si `capabilities.privateUploads` est absent ou faux (ancien serveur), l’envoi est **refusé** avec le code `storage_incompatible` et un message explicite. Si un serveur répond quand même par une URL publique, le fichier est supprimé aussitôt : une capture non publiée n’est jamais exposée par erreur (audit S02). Il n’existe plus de mode « dégradé » silencieux.

**Ordre de déploiement :** mettre à jour le serveur de stockage, vérifier `/health`, puis déployer l’application.

### Suppressions

- La suppression d’un média ou d’une réalisation ne supprime un fichier que s’il n’est plus référencé nulle part (images de projets, révisions en attente et précédentes, médiathèque, profil, réglages, identité visuelle, illustrations d’événements).
- Le nettoyage des fichiers orphelins fonctionne en mode **strict** : un échec de suppression côté stockage est remonté dans la liste des échecs, au lieu d’être ignoré.

### Dépendances

Le serveur de stockage utilise Multer 2 et Express 4.22 ; `npm audit` n’y signale aucune vulnérabilité à la date de la refonte.
