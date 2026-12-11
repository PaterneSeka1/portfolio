# Parcours GitHub et rédaction assistée par l’IA

## Créer une fiche depuis GitHub

*Réalisations › Détectés sur GitHub › Créer la fiche* crée immédiatement un **brouillon factuel** : titre, catégorie, liens, technologies détectées et période de participation, tirés des dépôts sélectionnés (un ou plusieurs : frontend, backend…). Aucun appel à l’IA n’a lieu pendant la création : elle ne peut donc plus échouer ou expirer à cause du fournisseur. Si l’IA est configurée, la fiche s’ouvre avec le panneau « Rédaction assistée par l’IA » déployé.

## Rédaction assistée, étape par étape

1. **Périmètre visible avant l’envoi** : fournisseur et modèle, dépôts concernés (principal, privé), nature des données transmises (README assaini, résumé des fichiers de dépendances, arborescence sans fichiers `.env`, texte du site public s’il existe, faits déjà connus des dépôts secondaires). Les secrets et le code source complet ne sont jamais envoyés.
2. **Consentement explicite** pour tout dépôt privé : sans la case cochée, le serveur refuse de lancer l’exécution.
3. **Exécution persistée et reprenable** (`AiRun`) : lecture des dépôts → rédaction française → traduction anglaise. Chaque appel reste sous le budget de 50 s de la page ; le navigateur relance l’étape suivante. Un double clic ne crée pas de doublon ; un bail empêche deux onglets d’avancer la même exécution.
4. **Échec partiel** : si la traduction échoue, le résultat français reste utilisable (statut « partiel ») et seule la traduction peut être relancée.
5. **Propositions champ par champ** : chaque champ montre la valeur actuelle et la proposition. Remplir un champ vide est présélectionné ; remplacer un texte écrit ne l’est jamais. Les affirmations à vérifier (rôle, résultats, collaboration, défis, décisions, utilisateurs) portent le badge « À vérifier ».
6. **Application atomique** : seuls les champs cochés sont appliqués, avec contrôle de la révision (pas d’écrasement d’une modification faite entre-temps). Sur une fiche publiée, ils deviennent une **modification en attente** : la page en ligne ne change qu’à la publication.

Les technologies vérifiées dans les dépôts liés sont conservées même si le modèle les omet (audit ADM-07). La version des prompts (`PROMPT_VERSION`) et la provenance (dépôt, commit, fichiers lus) sont enregistrées avec chaque exécution.

## Traduction des champs

Le bouton « Traduire… » ouvre un panneau : fournisseur affiché, champs à cocher (vides ou devenus obsolètes présélectionnés), 80 champs et 12 000 caractères au plus par envoi. Une valeur anglaise modifiée pendant la traduction n’est pas écrasée. Sans fournisseur configuré, l’envoi est refusé et la traduction reste manuelle : il n’y a plus de repli silencieux qui recopierait le texte français. `TRANSLATION_PROVIDER=none` désactive tout envoi externe.

## Configuration

`GROQ_API_KEY` (serveur uniquement), facultativement `GROQ_MODEL`, `GROQ_TRANSLATION_MODEL` et `TRANSLATION_PROVIDER`. Sans clé, le parcours GitHub fonctionne sans IA (brouillon factuel puis rédaction manuelle).

## Sécurité des sources

- Le texte du site public est récupéré par un client dédié : HTTPS uniquement, résolution DNS vérifiée puis épinglée (aucune adresse privée, locale, de lien local ou réservée), au plus 3 redirections, chacune revalidée, délai global et taille plafonnée pendant la lecture.
- Les appels à l’API GitHub restent sur l’origine configurée et son chemin de base, avec délai par requête et redirections revalidées.
