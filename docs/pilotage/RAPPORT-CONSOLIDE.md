# DATLAS — Rapport consolidé, vague 1 (15-16 décembre 2026)

Branche : `claude/sweet-planck-qpenjr` (poussée). **Rien n'est fusionné sur `main`, rien n'est déployé, aucune donnée de `data/` n'est modifiée.**
Rapports détaillés : `docs/pilotage/agents/01…09-*.md`. Tableau de suivi : `docs/pilotage/TABLEAU-DE-PILOTAGE.md`.

## 1. Synthèse exécutive

- **Neuf sous-agents réels ont été lancés.** Deux d'entre eux (prototypes) travaillaient dans des worktrees Git isolés. L'agent 9 a contrôlé tous les lots : aucun n'est refusé, trois sont validés avec réserves.
- **Préservation prouvée par script** : aucune route, aucun onglet, aucune redirection, aucun fichier, aucune série ni aucune valeur pays-année n'a été supprimé. Seuls 13 fichiers existants ont été modifiés, tous dans le cadre prévu.
- **Trois problèmes graves ont été découverts dans l'existant.** Deux sont corrigés ou prêts à l'être, le troisième attend votre décision :
  1. **Faille critique Next.js** (exécution de code à distance). Elle est corrigée sur la branche (16.5.1, vérifiée). **Elle reste exposée en production tant que la branche n'est pas fusionnée.**
  2. **Faille Supabase** : n'importe quel compte connecté peut se donner le rôle admin. Une migration est prête, mais pas appliquée. Aucun abus n'est constaté (3 profils, tous `lecteur`).
  3. **Données fausses affichées sur /economie.**
     - **Dette/PIB** : 226 valeurs sur 641 s'écartent de plus de 5 points de la série du FMI (Zimbabwe 2005 : 230 % contre 22,4 %).
     - **Dette en montant** : la source n'est pas identifiable (Chine = Japon = 13 300 Md€ ; Pays-Bas 1 000 contre 491 Md€ chez Eurostat).
     - **Démographie** : les années 2024-2026 sont des projections ONU présentées comme des observations.
- **Livré** : 2 prototypes expérimentaux, 1 index `/lab`, 9 corrections de cartes et d'accessibilité, 4 nouveaux indicateurs prêts hors production, un pipeline de contrôle des données et 28 tests.

## 2. Diagnostic global

**Forces.**
- Les données principales sont solides : PIB, PIB/hab et balance commerciale sont identiques à la Banque mondiale (32 573 valeurs).
- Les données FAO sont à jour.
- Le SEO technique est propre (métadonnées, sitemap, données structurées).
- La règle « une absence reste une absence » est bien appliquée dans les fichiers.

**Faiblesses.**
- **Pas de version anglaise** : il n'existe qu'une bulle de traduction mot à mot.
- **Saisies manuelles non sourcées** sur la dette, le commerce et la population active.
- **Module conflits** :
  - il est indexé alors que 52 de ses 68 fiches sont des brouillons ;
  - il cite UCDP et ACLED sans aucune de leurs données ;
  - ses frontières n'obéissent à aucune convention affichée.
- **Ressources** : uniquement agricoles (ni énergie ni minerais).
- **Architecture des cartes** : 4 moteurs de carte pour 9 usages, et 4 Mo d'images par page à globe, même sur mobile.
- **Outillage** : lint cassé, aucune intégration continue.

**Lecture stratégique (agent 1).**
- L'effort se concentre sur la vitrine : 22 des 40 derniers commits portent sur l'accueil, le globe ou l'onglet Test.
- La fenêtre de marché est réelle : le CIA World Factbook a cessé de paraître en février 2026, et le concurrent francophone (Perspective Monde) vieillit.
- Positionnement proposé : *« l'atlas francophone qui explique le monde par les données : chaque chiffre sourcé, chaque carte expliquée »*.

## 3. Améliorations réalisées (toutes sur la branche, vérifiées par l'agent 9)

| Lot | Contenu | Verdict QA |
|---|---|---|
| Sécurité Next.js | 16.2.6 → 16.5.1 et correctifs transitifs. 0 faille critique ; reste 1 faille haute (`d3-color`, côté client) | validé |
| Cartes et globes (agent 6) | Sans WebGL, Conflits, Ressources, Économie et Démographie ne plantent plus. Les 31 cartes d'articles sont colorées (451 pays sur 454 trouvés, contre 0). Focus visible, légendes accessibles, cibles tactiles de 44 px. Un vrai 0 n'est plus affiché « Indisponible » | validé avec réserves |
| SEO/GEO (agent 8) | `llms.txt` enrichis. Blocs citables et schémas JSON-LD prêts, **non branchés** | validé |
| Pipeline et tests (agent 7) | Contrôle de fraîcheur Banque mondiale, contrôle de schéma de 1 906 fichiers, verrou anti-publication, 28 tests, workflow hebdomadaire **proposé et inactif** | validé |
| Contrôle de préservation (agent 9) | `scripts/controle-preservation/` : empreinte de référence et visite automatisée en bureau, mobile et sans WebGL | — |

## 4. Versions expérimentales (non indexées, absentes des menus)

Index : **`/lab`**. Il liste, pour chaque prototype, sa page de référence, ce qu'il ajoute et ses limites.

| Version | Route | Ce qu'elle apporte | Réserves | Conditions d'adoption |
|---|---|---|---|---|
| **Géopolitique V2 — Test** | `/lab/geopolitique-v2` | Membres de 8 organisations avec dates d'adhésion. Chronologies Russie–Ukraine et Soudan, avec 24 événements typés (fait établi, estimation, revendication, contesté). 65 conflits actifs selon UCDP 26.1. Convention explicite des territoires contestés | Listes UA et OCS à recouper sur les sites officiels. Chronologies sourcées en partie par Wikipédia | Sources primaires partout. Choix de convention de frontières. Intégration d'UCDP dans `data/` |
| **Passages maritimes — Lab** | `/lab/passages-maritimes` | 28 passages, transits mensuels IMF PortWatch de 2019 à décembre 2026. Transition monde → région → détail. Filtre par marchandise, comparaison d'itinéraires, simulateur à formule affichée | Chiffres EIA (pétrole, GNL) arrêtés en juin 2025. Péages et détours à recouper. Fond de carte de 560 Ko | Recoupement des sources bloquées. Ligne éditoriale sur la crise d'Ormuz |

Fait vérifié trois fois (agent 5, moi-même, agent 9) : **Ormuz est quasi fermé**, avec 2,9 navires/jour sur les 13 premiers jours de décembre 2026, contre 85,5 en moyenne en 2025.

## 5. Données : audit (agent 2) et enrichissement (agent 3)

- **Inventaire** : 13 indicateurs économiques, 16 colonnes démographiques, 18 produits FAO.
- **Anomalies** : 1 481, dont 15 critiques et 611 majeures.
- **Inflation** : 881 révisions disponibles auprès de la Banque mondiale (pire cas : Djibouti 2013, 2,71 % contre −12,56 %).
- **Saisies manuelles à revoir** :
  - **population active** : libellée « 15-64 ans » mais contient la main-d'œuvre totale ;
  - **chômage du Zimbabwe 2005** : 80 % contre 4,6 % selon l'OIT ;
  - **exportations et importations** : environ 20 % d'écart médian avec la source.
- **Corrections préparées** : 4 489, dans `docs/pilotage/staging/donnees/`. Chaque ancienne valeur est conservée dans `autres_sources`. **Rien n'est appliqué.**
- **Piège à corriger avant toute application** : `scripts/base/migrer.mjs` régénère la nouvelle forme depuis `data/countries`. Une correction appliquée d'un seul côté serait effacée à la migration suivante.
- **Nouveaux indicateurs prêts hors production** (`docs/pilotage/staging/enrichissement/`) :
  - solde budgétaire FMI, avec projections 2026-2031 marquées ;
  - fécondité ;
  - espérance de vie ;
  - CO₂ par habitant.
- **Écartés pour licence** : SIPRI et les renouvelables (source désormais AIE ; Ember recommandé à la place).
- **Catalogue** : 30 sources supplémentaires classées P0 à P3.

## 6. Décisions qui vous reviennent (par ordre d'urgence)

1. **Fusionner la mise à jour de sécurité Next.js sur `main` et déployer** (P0). Je recommande de le faire seule, tout de suite, sans attendre le reste.
2. **Appliquer la migration Supabase** `docs/pilotage/propositions/supabase/20261216_profils_role_protege.sql` (P0). Elle est relue, réversible, et contient un bloc de retour arrière. Elle doit être appliquée par vous : l'écriture en production est interdite aux agents.
3. **Données de dette** (P0) : remplacer par FMI (dette/PIB) et Eurostat (montants UE). Pour les 65 pays hors UE non vérifiables : *masquer* ou *marquer « non vérifié »* ?
4. **Démographie 2024-2026** (P0) : afficher « projection ONU » ou ne pas les afficher ?
5. **`/conflits`** (P1) : passer en noindex, ou n'afficher que les 16 fiches relues ?
6. **DATLAS est-il commercial ?** La réponse conditionne l'usage du FMI, de l'OMS, du SIPRI, de V-Dem et des causes de décès IHME (licence non commerciale, déjà en ligne).
7. **Onglet « Test » dans le menu principal** : il pointe vers une page non indexée, sans mention « expérimental ». Le retirer, le renommer « Lab », ou le garder ? *Je ne l'ai pas touché.*
8. **Recentrage stratégique** : l'agent 1 propose 3 piliers pendant 6 mois (économie et dette, énergie et matières premières, conflits vérifiés) et un gel des refontes de l'accueil. Ce sont ses arguments ; je les partage en grande partie.
9. **Technique** :
   - ajouter `maplibre-gl` pour le futur Globe V2 (aucun coût, aucun service de tuiles payant) ;
   - réduire le sitemap de 1 999 à environ 220 pages `/comparer` ;
   - ouvrir le réseau vers eia.gov, pancanal.com, suezcanal.gov.eg, unctad.org, data.imf.org et UNESCO UIS ;
   - obtenir un jeton UCDP.

## 7. Risques

- **Production toujours vulnérable** (Next.js, Supabase) tant que les décisions 1 et 2 ne sont pas prises.
- **Crédibilité** : des chiffres de dette faux et des brouillons de conflits indexés sont en ligne aujourd'hui.
- **Licences** : IHME est non commerciale, et ACLED et SIPRI sont restrictives.
- **Ormuz 2026** : sujet sensible. Le prototype présente des transits observés ; tout récit éditorial doit être sourcé en sources primaires.

## 8. Prochaines priorités proposées (vague 2)

1. Après vos décisions 3 et 4 : appliquer les corrections de données des deux côtés (`data/countries` et nouvelle forme), puis contrôle QA.
2. Réparer `npm run lint` (configuration ESLint plate), puis brancher le pipeline en intégration continue.
3. Rendre les chiffres clés lisibles côté serveur (compteur `Odometre`), et brancher `Citable` sur les pages pays.
4. Prototype **« Énergie et matières premières — Lab »** (pétrole, gaz, lithium, cuivre, terres rares), relié aux passages maritimes.
5. Prototype **« Globe V2 — Test »** : monde → Europe → France → régions NUTS 2 (Eurostat).
6. Pages `/conflits/[slug]` pour les seules fiches relues.
