# Tableau de pilotage DATLAS

Mis à jour par l'agent principal. Statuts : À lancer · En cours · En attente d'accès · En attente de validation · En contrôle qualité · En correction · Terminé et vérifié · Bloqué.

## Vague 1 — lancée le 15/12/2026

| # | Agent | Mission (vague 1) | Isolation | Fichiers autorisés | Statut |
|---|---|---|---|---|---|
| 1 | Stratégie & innovation | Positionnement, concurrence, feuille de route, challenge | lecture seule | `docs/pilotage/agents/01-*` | Terminé et vérifié |
| 2 | Audit du socle de données | Inventaire de tous les indicateurs, comparaison aux API officielles, corrections préparées en staging | arbre principal, nouveaux fichiers | `scripts/audit-donnees/**`, `docs/pilotage/{audit-donnees,staging/donnees}/**` | Terminé et vérifié (corrections en attente de validation) |
| 3 | Recherche & enrichissement | Catalogue de nouvelles sources + 3-5 imports préparés en staging | arbre principal, nouveaux fichiers | `scripts/enrichissement/**`, `docs/pilotage/staging/enrichissement/**` | Terminé et vérifié (promotion en attente de validation) |
| 4 | Géopolitique & conflits | Audit du module conflits + prototype `/lab/geopolitique-v2` | **worktree + branche dédiée** | nouveaux fichiers uniquement | Terminé, validé avec réserves — fusionné |
| 5 | Flux, détroits & canaux | Données sourcées par passage + prototype `/lab/passages-maritimes` | **worktree + branche dédiée** | nouveaux fichiers uniquement | Terminé, validé avec réserves — fusionné |
| 6 | Cartographie & UX | Audit mesuré des globes/cartes, système d'échelles, corrections proposées | lecture seule | `docs/pilotage/agents/06-*`, captures | Terminé, validé avec réserves — corrections fusionnées |
| 7 | Architecture & automatisation | Audit technique, noyau de pipeline de données, tests `node --test` | arbre principal, nouveaux fichiers + ajouts de scripts npm | `scripts/pipeline-donnees/**`, `tests/**`, `package.json` (ajouts) | Terminé et vérifié |
| 8 | SEO & GEO | Audit, corrections additives (robots, sitemap, llms.txt, noindex des pages d'essai), gabarit de pages indexables | arbre principal, fichiers SEO listés | `src/app/robots.ts`, `sitemap.ts`, `llms*.txt`, `src/components/seo/**`, metadata `/lab` `/essais` | Terminé et vérifié |
| 9 | Contrôle qualité | Ligne de base de préservation (routes, empreinte des données), build, lint, tests, Playwright | arbre principal, seul à lancer le build | `scripts/controle-preservation/**`, `docs/pilotage/qa/**` | Terminé (contrôle vague 2 effectué) |

## Boucle de contrôle qualité
1. Chaque agent livre → l'agent 9 compare à l'empreinte de référence (aucune suppression de route, de fichier, de série, de paire pays-année) + build + lint + tests + Playwright.
2. Anomalie → renvoyée à l'agent responsable via l'agent principal → nouvelle version → nouveau contrôle (3 tentatives max, sinon blocage documenté).
3. Seuls les résultats validés sont fusionnés dans la branche de travail. Rien n'est poussé sur `main`, rien n'est déployé.

## Décisions en attente du fondateur
Voir `docs/pilotage/RAPPORT-CONSOLIDE.md` §6 (9 décisions, classées par urgence).

## Correction QA effectuée par l'agent principal
- V2-04 : mois partiel de décembre 2026 signalé dans le chapeau de `/lab/passages-maritimes`.
- V2-07 (1 erreur ESLint `set-state-in-effect` dans GlobeCompact) : conservée, motif identique à 44 occurrences existantes, à traiter avec la réparation du lint.
