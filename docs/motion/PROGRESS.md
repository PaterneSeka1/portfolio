# Avancement réel

Dernière mise à jour : 2026-11-27.

| Lot | État | Commentaire |
| --- | --- | --- |
| 0 Audit | DONE | Audit, références (37 fiches), baseline (captures, métriques, E2E 52 ✓) |
| 1 Direction artistique | DONE | `MOTION_SYSTEM.md` ; Animation Map à compléter au fil des lots |
| 2 Fondations | DONE | Cœur, Provider, préférences, Observer v2, hooks, styles, 24 tests unitaires |
| 3 Composants fondamentaux | DONE (à intégrer) | Texte, scroll, interactions, visuels ; intégration dans les lots 4–9 |
| 4 Intro & Hero | DONE | Intro monogramme, hero typographique, scène produit 3D, navigation (header, indicateur, menu circulaire) |
| 5 Projets | DONE | Projet narratif sticky, grilles asymétriques, liste + aperçu, étude de cas (progression, chapitres, sommaire actif), élément partagé |
| 6 Expertises | DONE | Bento + 7 illustrations, marquee technologies, bandeau typographique |
| 7 Méthode & parcours | DONE | Section papier + récit sticky ; À propos en chapitres |
| 8 Infrastructure | DONE | Simulation interactive 2 scénarios |
| 9 Navigation & transitions | DONE | View Transitions, footer conclusif, contact (succès après réponse serveur) |
| 10 Compléments | IN_PROGRESS | Matrice de fidélité à rédiger |
| 11 Motion Lab | TODO | |
| 12–15 | TODO | |

## Points à vérifier
- Erreurs d'hydratation intermittentes en dev : **cause trouvée et corrigée** (MotionObserver écrivait `data-revealed` sur des éléments de pages sous Suspense pas encore hydratés). À reconfirmer sur build de prod (TO_VERIFY).
