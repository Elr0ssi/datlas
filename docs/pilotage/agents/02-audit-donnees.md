# Agent n°2 · Audit intégral du socle de données

Date : 15-16 décembre 2026 · Périmètre : `data/**`, `src/data/**/genere`, `src/data/**` (séries écrites à la main), `src/articles/dette/**`, `cache/`, `public/data-generated/`, `public/ressources/`, `db/`, `supabase/`, `scripts/{base,importer-donnees,ressources,conflits}`.
Rien n'a été modifié dans `data/`, `src/`, `cache/`, `public/` ni dans les scripts existants. Aucun commit. Les corrections sont **préparées** dans `docs/pilotage/staging/donnees/`. Rien n'y est appliqué.

## 1. Synthèse

- **Ce qui est sain (vérifié valeur par valeur, API du 15/12/2026).** PIB, PIB par habitant et balance extérieure : 32 573 valeurs, **100 % identiques** au WDI du 11/11/2026. Ancienne forme, nouvelle forme, `socle-economie.json`, `cache/globe` et `public/data-generated` : **0 écart** sur 41 709 à 45 035 valeurs. FAOSTAT QCL : à jour (2024, dernière année publiée, contrôlé dans le fichier brut FAO). Articles « dette » (Allemagne, Italie, Espagne, France) : montants identiques à Eurostat à ±0,3 %.
- **Ce qui ne l'est pas.** Six des treize indicateurs de `data/` sont des **saisies manuelles** arrondies, sans code de série, et elles s'affichent sur `/economie` : dette en montant, dette/PIB, chômage, population active, âge de la retraite, nombre d'entreprises. Écarts avec la source officielle : dette/PIB à plus de 5 points pour **35 %** des valeurs comparées (226/641, jusqu'à 207,6 pt) ; dette en montant à plus de 10 % pour **71 %** (49/69, jusqu'à ×2) ; exportations et importations à plus de 10 % pour 75 % (écart médian 20 %).
- **Démographie : le constat de l'agent 3 est confirmé.** Le socle va jusqu'en 2026. ONU WPP 2024, qui reste la dernière édition en ligne (fichiers WPP2026 : HTTP 404), s'arrête aux estimations en 2023. Les **657 valeurs par colonne** des années 2024-2026 sont des projections (variante moyenne) et ne portent aucune mention « projection ». Les causes de décès 2020-2026 viennent d'un modèle maison construit sur IHME GBD 2019, alors que GBD 2023 est paru en octobre 2025.
- **Anomalies relevées par le script** : 1 481 au total, dont **15 critiques**, 611 majeures, 819 mineures et 36 pour information. 5 propositions **P0**, détaillées en §4.

## 2. Travaux réellement effectués

1. Lecture de la charte, de `data/README.md` et de `scripts/importer-donnees/README.md`, puis des scripts `base/*`, `importer-donnees/*` et `ressources/*`. Lecture de toutes les séries écrites à la main dans `src/data/economy/*.ts`, `finance/tauxChange.ts`, `concept/tempsReel.ts` et `articles/dette/**`.
2. Interrogation des API officielles (15-16/12/2026) :
   - Banque mondiale : 14 séries complètes et 10 séries de fraîcheur, `lastupdated` 2026-11-11.
   - FMI DataMapper : WEO octobre 2026, `last-modified` 2026-10-08.
   - Eurostat `gov_10dd_edpt1` : mis à jour le 2026-10-21.
   - FAOSTAT : catalogue, puis fichier brut QCL téléchargé (max 2024, valeurs blé identiques).
   - ONU WPP : sondage des éditions publiées.
   - OMS GHO : `WHOSIS_000001`, dernière année 2023.
   - OIT rplumber : chômage, dernière année 2025.
   - Recherche web : GBD 2023, Lancet, 12/10/2025.
3. Écriture de **`scripts/audit-donnees/`**, un outil nouveau, réutilisable et sans dépendance :
   - `auditer.mjs` : contrôles locaux, cohérence entre les cinq copies, comparaison aux sources, inventaire, échantillon, rapport.
   - `distant.mjs` : connecteurs WDI, FMI, Eurostat, FAO, WPP, GHO et OIT, avec cache disque daté et trois essais. Il présente un nom de client générique, car le FMI répond 403 à l'agent par défaut de Node.
   - `staging.mjs` : propositions au format de `data/`, avec journal.
4. Trois passages réels. Le premier a été interrompu par le FMI (403 sur l'agent HTTP). Les correctifs : en-tête `user-agent`, réutilisation du cache sur 2 jours (`--age-cache`), tolérance de 1e-6 point sur les révisions, et suppression des anomalies valeur par valeur pour les séries de comparaison méthodologique (FMI contre BM).
5. Croisement avec le rapport de l'agent 7 (`docs/pilotage/agents/07-architecture.md`) :
   - PIB, PIB/hab et balance identiques : **confirmé**.
   - Inflation : l'agent 7 compte 981 écarts. J'en compte **881 au-delà de 1e-6 point**, dont 5 au-delà de 0,5 pt et 1 au-delà de 5 pt, plus 15 valeurs nouvelles. La différence vient du seuil de tolérance.
   - 5 fichiers `dette-sur-pib` à source nulle : **confirmé** (EST, LTU, LVA, RWA, UGA) et traité en staging.

## 3. Constats vérifiés (preuves)

**C1. Séries WDI : exactes, mais une ligne d'inflation hybride.** `rapport-anomalies.json → comparaisons`.
- `pib-total` : 11 764/11 764 valeurs identiques à `NY.GDP.MKTP.CD`. Même résultat pour `pib-par-habitant` (11 764) et `balance-commerciale` (9 045).
- `inflation` (source déclarée « WDI · FMI IFS ») : 8 255 valeurs identiques sur 9 136. Le pire cas : `data/economie/dette/inflation/DJI.json`, 2013, DATLAS **2,71 %** contre WDI **−12,56 %**.
- FMI WEO contre WDI sur le PIB : écart médian de 0,28 %, mais 1 673 valeurs au-delà de 10 %. Les deux sources ne sont pas interchangeables. Ce n'est pas une erreur de DATLAS.

**C2. La dette en montant n'a pas de source vérifiable et contient des erreurs grossières.**
- La source déclarée est « Economy · Capital · PIB et dettes du monde » (CSV, `src/data/economy/debtData.ts:1`).
- Comparaison à Eurostat (Maastricht, Md EUR) :
  - Pays-Bas 2024 : **1 000** contre **491** (+104 %).
  - Allemagne 2024 : **3 900** contre **2 694** (+45 %).
  - Tchéquie 2000 : 30 contre 11,6.
- Japon et Chine portent tous deux exactement **13 300** Md EUR en 2024, une copie probable.
- États-Unis 2024 : **31 500** « Md EUR », ordre de grandeur de la dette en **dollars**. Hypothèse : confusion d'unité.
- Ces valeurs s'affichent sur `/economie` (`src/data/concept/conceptEconomie.ts:53`, champ `debt_amount`).

**C3. Le ratio dette/PIB est saisi à la main, souvent faux, et nourrit l'article sur la France.** Comparaison à FMI WEO octobre 2026, `GGXWDG_NGDP` :
- 641 valeurs comparées, écart médian de 2,8 pt, P90 de 18,7 pt.
- Zimbabwe 2005 : **230 %** contre **22,4 %**.
- Suisse 2025 : 17 contre 40,1 (FMI, administrations publiques).
- Japon 2025 : 250 contre 204,8.
- Canada 2025 : 97 contre 113,6.
- Chine 2025 : 88 contre 98,6.

Autres points :
- Les valeurs « 2025 » de la saisie présentent comme observations ce qui, au moment de la saisie, était au mieux une estimation.
- `src/articles/dette/france/donnees/detteFrancaise.ts:1` importe ce fichier.
- 5 fichiers ont `"source": null, "data": {}`.

**C4. Le chômage est saisi à la main et contient une valeur impossible.**
- `data/economie/emploi/taux-chomage/ZWE.json`, 2005 : **80 %**. L'estimation modélisée de l'OIT (`SL.UEM.TOTL.ZS`) donne **4,6 %**. Ce chiffre de 80 % circule dans la presse, mais il ne mesure pas le chômage au sens du BIT.
- Autres écarts : Irak 2000, 28 contre 8,0 ; Ghana 2023, 14,7 contre 2,8. Au total, 51 valeurs à plus de 5 pt.
- Le texte du classement utilise ce champ (`conceptEconomie.ts:246-255`).

**C5. Démographie : projections non marquées.** `src/data/demographie/genere/socle-demographie.json` :
- Années 1960-2026, 219 pays.
- Sources affichées : « ONU, World Population Prospects 2024 ». Aucune mention de projection (`sources.*`, ni `src/app/demographie/page.tsx:32,48` : « 1960 à 2026 »).
- WPP 2024 publie des estimations jusqu'en 2023 et des projections ensuite. L'édition est vérifiée : le bundle de population.un.org/wpp ne référence rien au-delà de « WPP2024 », et `WPP2026_Demographic_Indicators_Medium.csv.gz` répond 404.
- Valeurs 1960-2023 contre WDI : écart médian de 0 % (population, migration nette), P90 de 1,3 % (France : WPP 66,4 M contre WDI 68,4 M en 2023, car le périmètre territorial diffère).
- Causes de décès : `meta.ts` déclare « 2020-2026 modélisés à parts de causes constantes ». Conséquences :
  - les décès liés au Covid sont ignorés, de même que les guerres d'Ukraine et de Gaza dans `conflict_annual` ;
  - aux Émirats arabes unis, la somme des 7 causes **dépasse les décès totaux** de 2011 à 2019 (9 critiques, par exemple 2019 : 11 394 contre 8 984). Les décès GBD et ceux de WPP ne concordent pas.

**C6. Doublons internes et désaccords.**
- `data/demographie/population/nombre-habitants` (saisie, 99 pays, 7 dates) contre le socle WPP : 64 valeurs à plus de 5 %, dont l'Arabie saoudite 2000 : 20,7 M contre 16,2 M (WDI). Deux populations différentes coexistent dans le dépôt.
- `autres_sources` : 530 désaccords à plus de 10 % ou plus de 5 pt avec la série principale, par exemple le PIB « saisie manuelle » contre le WDI. Ces séries ne s'affichent pas. Elles prouvent la faible qualité des saisies.

**C7. Exportations, importations et population active.**
- Exportations britanniques 2024 : **570** Md$ contre **1 148** au WDI. Les « 2024/2025 » de `tradeData.ts:1` sont des approximations.
- `population-active` est libellée « 15-64 ans », mais les valeurs correspondent à la main-d'œuvre totale : écart médian de 8 % avec `SL.TLF.TOTL.IN`, contre 25 % avec `SP.POP.1564.TO`. Népal 2023 : 17 M contre 8,3 M.

**C8. Anomalies de la source elle-même (WDI), reprises fidèlement.**
- Balance extérieure de l'Argentine 1960-1964 : environ 340 **dollars**. Même problème pour la Syrie en 1965.
- PIB de l'Irak en 1991 : 0,41 Md$ contre 180 Md$ en 1990. Même chute pour l'Azerbaïdjan en 1992.
- Ces valeurs sont identiques au WDI. Elles doivent être signalées à l'écran, pas corrigées.

**C9. Constantes et données diverses.**
- `src/data/concept/tempsReel.ts:128` : `POPULATION_PAR_AN = 70 000 000`, alors que le WDI donne +77,97 M (2023→2024) et +74,53 M (2024→2025).
- `tauxChange.ts` : écart maximal de 0,94 % avec `PA.NUS.FCRF`. C'est conforme, la source déclarée étant la BRI.
- `detteFrancaise.ts:197-209` : `seriePib()` annonce des « milliards d'euros » mais lit des dollars. La fonction est aujourd'hui inutilisée.
- FAOSTAT :
  - 279 764 valeurs, aucune négative ;
  - 48 % portent un flag E, I ou X (estimation, imputation, chiffre international) ;
  - 33 sauts ×10 chez de petits producteurs ;
  - le « monde » est recalculé par DATLAS : blé 2024, 798,455 Mt contre 798,482 Mt publiés par la FAO.
- Supabase : aucune donnée statistique n'y est stockée, ni en cache (vérifié dans `supabase/README.md` et les 13 migrations). `db/conflits` est un schéma non appliqué.
- Conflits (`chiffres-2026-10-31.json`) : 27 chiffres, dont 10 « vérifiés », 11 « estimés » et 6 « revendiqués ». Tous ont une URL.

## 4. Inventaire et recommandations

### 4.1 Inventaire par indicateur

Légende de fiabilité : A = officielle, exacte ; B = officielle mais estimée ou projetée ; C = saisie avec source vague ; D = source non identifiable ou erreurs avérées. Le détail chiffré se trouve dans `docs/pilotage/audit-donnees/inventaire.csv`.

| Indicateur | Source actuelle | Source recommandée | Dernière année DATLAS / source | Problèmes | Fiab. | Correction proposée | Prio. | Fichiers | Méthode de mise à jour |
|---|---|---|---|---|---|---|---|---|---|
| PIB nominal | WDI NY.GDP.MKTP.CD | Inchangée (+ FMI NGDPD pour N, marquée estimation) | 2025 / 2025 | Identique ; 2025 provisoire non marqué ; anomalies source IRQ 1991, AZE 1992 | A | Marquer la dernière année « provisoire » | P3 | `data/economie/pib/pib-total`, `data/countries` | API WDI, hebdomadaire |
| PIB/hab | WDI NY.GDP.PCAP.CD | Inchangée | 2025 / 2025 | Identique | A | — | P3 | `pib-par-habitant` | idem |
| Balance ext. | WDI NE.RSB.GNFS.CD | Inchangée | 2025 / 2025 | Identique ; ARG 1960-64 et SYR 1965 aberrants à la source | A | Note à l'affichage | P3 | `balance-commerciale` | idem |
| Inflation | « WDI · FMI IFS » (mélange) | WDI FP.CPI.TOTL.ZG seul ; FMI PCPIPCH en série séparée | 2025 / 2025 | 881 révisions, DJI 2013 +15 pt, 15 valeurs nouvelles | A− | Lot 1 du staging (39 fichiers) | P2 | `dette/inflation` (+ `countries`) | API WDI |
| Croissance réelle | **absente** | WDI NY.GDP.MKTP.KD.ZG ; FMI NGDP_RPCH | — / 2025 | Absente | — | Créer | P2 | — | API |
| Dette/PIB | Saisie, 7 dates | FMI WEO GGXWDG_NGDP (≤ N-1) ; Eurostat pour l'UE | 2025 / 2025 (FMI 2025 = estim.) | 35 % des valeurs > 5 pt ; ZWE 230 contre 22 ; 5 sources nulles | C | Lot 2 (194 fichiers, saisie conservée en `autres_sources`) | **P0** | `dette/dette-sur-pib`, article France | API FMI, à chaque WEO (avril, octobre) |
| Dette en montant | CSV non officiel | Eurostat gov_10dd_edpt1 (UE) ; FMI GGXWDG × change | 2024 / 2025 | Jusqu'à ×2 ; CHN = JPN ; USA en USD ? | **D** | Lot 2 pour 27 pays UE ; retrait d'affichage hors UE à décider | **P0** | `dette/dette-montant`, `debtData.ts` | API Eurostat |
| Déficit public | **absent** | FMI GGXCNL_NGDP ; Eurostat B9 | — / 2025 | Absent | — | Créer | P2 | — | API |
| Chômage | Saisie, 7 dates | OIT (WDI SL.UEM.TOTL.ZS) ; Eurostat une_rt_a | 2025 / 2025 | ZWE 80 % ; 51 valeurs > 5 pt | C | Lot 2 (187 fichiers) | **P0** (ZWE) / P1 | `emploi/taux-chomage` | API WDI/OIT |
| Population active | Saisie « 15-64 ans » | WDI SL.TLF.TOTL.IN (15 ans et +) | 2023 / 2025 | Libellé faux ; 49 valeurs > 10 % | C | Lot 2 + libellé | P1 | `emploi/population-active` | API |
| Âge de la retraite | Saisie | OCDE Pensions at a Glance | 2023 / 2024 (OCDE) | Notion non définie (légal ? effectif ?) ; Chine « 58 » | C | Décision éditoriale | P1 | `emploi/age-retraite`, `laborData.ts` | Manuelle, à chaque édition OCDE |
| Nombre d'entreprises | Saisie | Aucune série mondiale ; Eurostat/OCDE par zone | 2025 / — | Invérifiable, affiché | D | Décision : masquer ou sourcer | P1 | `entreprises/nombre-entreprises` | — |
| Exportations | Saisie « 2024/2025 » | WDI NE.EXP.GNFS.CD | 2024 / 2025 | Médiane −20 % ; GBR 570 contre 1 148 | C | Lot 2 (194 fichiers, 1960-2025) | P1 | `pib/exportations` | API WDI |
| Importations | idem | WDI NE.IMP.GNFS.CD | 2024 / 2025 | Médiane −22 % | C | Lot 2 | P1 | `pib/importations` | API WDI |
| Population (data/) | Saisie, 7 dates | WPP 2024 (déjà dans le socle) / WDI SP.POP.TOTL | 2025 / 2025 | Doublon divergent (64 valeurs > 5 %) | C | Lot 2 ou dériver du socle WPP | P2 | `demographie/population/nombre-habitants` | API |
| Population, natalité, mortalité, solde, migration (socle) | WPP 2024 | WPP 2024 (dernière) ; WPP 2026 dès parution | 2026 / 2023 estim., 2100 proj. | 2024-2026 = projections non marquées | B | Marquer « projection » (code) | **P0** | `socle-demographie.json`, `meta.ts`, `page.tsx` | Fichiers WPP, tous les 2 ans |
| Causes de décès (7) | GBD 2019 + modèle DATLAS | GBD 2023 (1990-2023) ou OMS GHE | 2026 / 2023 | Modèle 2020-2026 ; ARE somme > décès ; licence non commerciale | C | Réimport GBD 2023, arrêt à 2023 | P1 | idem | Fichier IHME (licence) |
| Espérance de vie, fécondité, mortalité infantile | **absentes** | WPP via WDI SP.DYN.LE00.IN, TFRT, IMRT ; OMS | — / 2024 | Absentes | — | Créer | P2 | — | API |
| Santé, éducation, énergie, CO2 | **absentes** | WDI SH.XPD.CHEX, SE.XPD.TOTL, EG.USE.PCAP, EN.GHG.CO2.PC | — / 2023-2024 | Absentes | — | Créer | P3 | — | API |
| Migrants (stock) | absent | ONU DESA, WDI SM.POP.TOTL | — / 2024 | Absent | — | Créer | P3 | — | API |
| Ressources agricoles (18 produits) | FAOSTAT QCL | Inchangée | 2024 / 2024 | 48 % de valeurs estimées (flags), signalées ; « monde » recalculé | A | Utiliser la ligne « World » de la FAO | P3 | `public/ressources`, `data/sources/faostat` | Fichier FAO, annuel (décembre) |
| Conflits (chiffres) | Presse, Wikipédia, ONU | UCDP GED / ACLED ; HCR / IDMC | 31/10/2026 | Fiabilité hétérogène (déjà qualifiée) | C | Connecteur UCDP | P2 | `src/data/conflits/*` | API UCDP, mensuelle |
| Taux de change | BRI | Inchangée | 2026 / 2025 (WDI) | ≤ 0,94 % contre FMI | B | — | P3 | `finance/tauxChange.ts` | Manuelle, annuelle |
| Articles dette (DEU, ITA, ESP, FRA) | Banques centrales, INSEE, Eurostat | Inchangées | 2026-T1 | Conformes (±0,3 %) | A | — | P3 | `src/articles/dette/**` | Manuelle, trimestrielle |
| Accroissement mondial | Constante 70 M | WPP 2024 | — | Inventé (déclaré) | — | Dériver du socle | P2 | `concept/tempsReel.ts` | Calcul |

### 4.2 Recommandations (P0 et P1 détaillées)

| # | Constat | Problème | Recommandation | Justification / sources | Fichiers | Dépendances | Valeur | Complexité | Coût | Risques | Critère de validation | Prio. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R1 | C3 | Ratio dette/PIB affiché faux | Adopter `remplacement-saisies/…/dette-sur-pib` (FMI WEO, ≤ 2025, saisie gardée en `autres_sources`) ; marquer 2025 « estimation FMI » | API FMI GGXWDG_NGDP, WEO oct. 2026 | `data/economie/dette/dette-sur-pib/*` ; article France (import direct) | Fondateur ; agent 7 (pipeline) | Haute | Faible (copie) | 0 | L'article France change de valeurs | Audit relancé : 0 écart avec le FMI ; 0 source nulle | **P0** |
| R2 | C2 | Montant de la dette non sourcé, jusqu'à ×2 | Lot 2 pour les 27 pays UE (Eurostat) ; masquer ou marquer « non vérifié » les 65 autres jusqu'à un import FMI × change documenté | Eurostat gov_10dd_edpt1 | `dette-montant/*`, `debtData.ts`, `EconomiePage.tsx` | Fondateur (masquage) ; agent UX | Haute | Moyenne | 0 | Couverture réduite | Aucun affichage sans source officielle | **P0** |
| R3 | C4 | Chômage du Zimbabwe 80 % | Lot 2 (OIT modélisé) ; a minima, corriger ZWE | WDI SL.UEM.TOTL.ZS | `taux-chomage/*` | Fondateur | Haute | Faible | 0 | Rupture de série (définition BIT) | 0 valeur > 60 % | **P0** |
| R4 | C5 | Projections WPP présentées comme des données | Ajouter une `nature` (`estimation ≤ 2023`, `projection ≥ 2024`) dans le socle et un marquage visuel (hachures, mention) | WPP 2024, méthodologie ; charte règle 4 | `socle-demographie.json` (générateur), `meta.ts`, `GlobeDemographie`, `page.tsx` | Agents 3 et 6 (UX), agent 7 (schéma) | Haute | Faible | 0 | — | Toute valeur ≥ 2024 affichée avec la mention « projection ONU » | **P0** |
| R5 | C5 | Causes de décès modélisées et périmées | Réimporter GBD 2023 (1990-2023) ; ne plus extrapoler au-delà ; arbitrer la licence (IHME, usage non commercial) ou passer à l'OMS GHE | Lancet, 12/10/2025, DOI 10.1016/S0140-6736(25)01917-8 | idem | Fondateur (licence) | Moyenne | Moyenne | 0 | Licence | Somme des causes ≤ décès ; dernière année = dernière publiée | P1 |
| R6 | C7 | Commerce et population active approximatifs | Lot 2 (WDI), libellé « main-d'œuvre, 15 ans et plus » | WDI | `exportations`, `importations`, `population-active` | Fondateur | Moyenne | Faible | 0 | — | Écart nul avec la source | P1 |
| R7 | C2-C4 | Indicateurs invérifiables (entreprises, retraite) affichés | Masquer ou marquer « saisie non vérifiée » ; sourcer la retraite via l'OCDE | — | `nombre-entreprises`, `age-retraite` | Fondateur | Moyenne | Faible | 0 | Moins de contenu | Chaque valeur affichée a un code de série | P1 |
| R8 | — | Double vérité : `migrer.mjs` reconstruit `data/<cat>` depuis `data/countries` et les `.ts` | Faire de `data/<cat>` la seule source et importer depuis les API, pas depuis les `.ts` | `scripts/base/migrer.mjs:96-212` | scripts/base | Agent 7 | Haute | Moyenne | 0 | Écrasement silencieux d'une correction | `base:migrer` ne peut plus écraser `data/<cat>` | P1 |
| R9 | C1 | Inflation hybride BM/FMI | Lot 1 (39 fichiers) ; FMI seulement en `autres_sources` | WDI | `inflation`, `countries` | — | Faible | Faible | 0 | — | 0 révision | P2 |
| R10 | C6 | Population en double | Dériver `nombre-habitants` du socle WPP ou adopter le lot 2 | — | `demographie/population` | Agent 3 | Faible | Faible | 0 | — | Une seule population | P2 |
| R11 | absents | Croissance, déficit, espérance de vie, fécondité, mortalité infantile absents | Import WDI/FMI dans la forme `data/` | API | `data/economie`, `data/demographie` | Agent 3 | Haute | Faible | 0 | — | `_indicateur.json` présents | P2 |
| R12 | C9 | Constante de population inventée, bogue d'unité latent | Dériver du socle ; corriger `seriePib` | — | `tempsReel.ts`, `detteFrancaise.ts` | — | Faible | Faible | 0 | — | — | P2 |

## 5. Fichiers

**Analysés** : `docs/pilotage/CHARTE-AGENTS.md`, `data/README.md`, `data/**` (1 672 fiches, 13 `_indicateur.json`, `countries/` 217, `catalogue-indicateurs.json`, `referentiel-pays.json`, `pont-geographies.json`, `sources/faostat`, `sources/conflits`), `src/data/{economy,demographie,concept,finance,conflits,ressources}/**`, `src/app/{economie,demographie}/**` (`socle.json/route.ts` sert `socleEco()` et `socleDemo()`, pas un fichier), `src/articles/dette/**`, `cache/globe/**`, `public/data-generated/**`, `public/ressources/**`, `db/conflits/*`, `supabase/**`, `scripts/{base,importer-donnees,ressources,conflits}/*`, `docs/pilotage/agents/07-architecture.md`.

**Créés** :
- `scripts/audit-donnees/auditer.mjs`, `distant.mjs`, `staging.mjs`
- `docs/pilotage/audit-donnees/inventaire.csv` : 46 lignes (13 indicateurs de `data/`, 16 colonnes démographiques, ressources, conflits, change, 4 articles, 10 indicateurs absents)
- `docs/pilotage/audit-donnees/rapport-anomalies.json` : 1 481 anomalies, statistiques, cohérence, comparaisons, fraîcheur, journal API
- `docs/pilotage/audit-donnees/echantillon.csv` : 7 280 lignes, les 20 plus grandes économies (WDI 2024) et 10 petits pays (ISL, MLT, BRB, SYC, MDV, BTN, CPV, VUT, TON, DMA), années 2000-2025
- `docs/pilotage/staging/donnees/` : `LISEZ-MOI.md`, `changements.csv` (4 489 changements : lot, fichier, pays, année, ancienne et nouvelle valeur, écart, source, code, date de mise à jour de la source, date de récupération, nature), `bilan.json`, `actualisation-wdi/` (39 + 39 fichiers et 4 `_indicateur.json`), `remplacement-saisies/` (1 200 fichiers et 7 `_indicateur.json`)
- ce rapport

**Modifiés** : aucun.

## 6. Tests réalisés

| Test | Résultat |
|---|---|
| `node scripts/audit-donnees/auditer.mjs --hors-ligne` | OK, 0,3 s ; contrôles locaux seuls |
| `node scripts/audit-donnees/auditer.mjs --staging --cache <scratch>` (16/12) | OK ; 0 appel en échec dans le journal API ; 4 489 lignes de journal de staging |
| Cohérence des cinq copies | 0 écart (ancienne/nouvelle forme 41 709, socle 40 926, cache 45 035, public 41 709) |
| Échantillon de 30 pays | PIB, PIB/hab, balance : 0 % sur 2 338 points ; dette/PIB (top 20) médiane 1,8 pt, max 45,2 pt (JPN 2025) ; montant de la dette médiane 19 %, max 104 % (NLD) ; chômage médiane 0,1 pt ; population active médiane 3 %. Les petits pays n'ont aucune saisie manuelle, donc rien à comparer |
| FAOSTAT, contrôle direct du fichier brut QCL (545 Mo) | Dernière année 2024 ; blé FRA, IND, RUS 2022-2024 identiques |
| `git status data src/data cache public` | Aucun fichier de données modifié par cet agent (les `src/components/**` modifiés relèvent d'autres agents) |

Non fait : `npm run build` (réservé à l'agent 9). Le portail de données de l'ONU exige un jeton (HTTP 401), d'où le sondage des fichiers publics. `www.un.org` n'est pas joignable dans cet environnement.

## 7. Besoins envers les autres agents

### Besoins envers l'agent architecture (n°7) : le pipeline d'actualisation idéal

Ce pipeline complète son plan §4.2 (`scripts/pipeline-donnees/`) sans le refaire.

1. **Registre unique des séries** (`data/_registre.json`). Pour chaque indicateur : `source`, `code`, `url_api`, `unite_source`, `conversion` (facteur), `nature` (observation / estimation / projection / modèle / saisie), `calendrier` (WDI : mises à jour irrégulières, environ trimestrielles ; FMI WEO : avril et octobre ; Eurostat EDP : avril et octobre ; WPP : biennal, juillet ; FAOSTAT QCL : décembre ; GBD : environ tous les 2 ans), `licence`, `seuils` (révision tolérée, bornes, saut). Le `REGISTRE` de `auditer.mjs` en est le prototype.
2. **Détection** : sonder une fois par jour les métadonnées légères.
   - WDI : `/v2/sources/2` (`lastupdated`).
   - FMI : `/datamapper/api/v1/indicators` (`last-modified`, édition).
   - Eurostat : champ `updated`.
   - FAOSTAT : `datasets_E.json` (`DateUpdate`).
   - WPP : existence du fichier `WPP<AAAA>_…csv.gz`.
   - IHME : surveillance manuelle.

   Ne télécharger que si la date change. Garder la mémoire dans `etat-<source>.json`.
3. **Connecteurs** : reprendre `distant.mjs`, avec son cache daté, ses trois essais et l'en-tête `user-agent` indispensable au FMI. Les connecteurs FMI, Eurostat et FAO sont à porter sur l'interface de `commun.mjs`.
4. **Contrôles avant proposition** : ce sont ceux de `auditer.mjs`.
   - forme ;
   - ISO3 et agrégats ;
   - négatifs impossibles, zéros, sauts ×10, bornes ;
   - unité ;
   - comparaison à la version précédente : révisions au-delà du seuil, années ajoutées, valeurs disparues (jamais supprimées : signalées) ;
   - recoupement avec une seconde source (WDI/FMI, FMI/Eurostat) ;
   - années ≥ N marquées projection ;
   - synchronisation des cinq copies.

   Un contrôle critique bloque. Un contrôle majeur exige une revue.
5. **Historique** : chaque passage écrit `docs/pilotage/pipeline/<date>/` (rapport, journal des changements au format de `staging/donnees/changements.csv`). Chaque fichier de `data/` publié porte `recupere_le` et `maj_source` ; à décider avec le fondateur, car ce serait un champ nouveau. Un tag git par publication de données. Les millésimes remplacés restent consultables par git, ou en `autres_sources` pour les changements de source.
6. **Validation humaine** : PR brouillon par source et par passage, résumé lisible (nombre de révisions, 20 plus forts écarts, nouveaux pays et années, anomalies critiques), approbation obligatoire (CODEOWNERS sur `data/`), puis régénération des vues (`base:cache`, `base:socle`, `donnees:socle`, socle démographique) dans la même PR.
7. **Point d'architecture bloquant (R8)** : `scripts/base/migrer.mjs` reconstruit `data/<cat>` depuis `data/countries` et des `.ts`. Un pipeline qui écrit dans `data/<cat>` serait écrasé par le prochain `base:migrer`. Il faut soit geler `migrer.mjs`, soit faire écrire le pipeline dans les deux formes, comme le fait le lot 1 du staging, en attendant la fin de la bascule.
8. **Champ `nature` par valeur ou par plage** (au minimum `projection_a_partir_de`) dans `_indicateur.json` et dans les socles, pour satisfaire la règle 4 de la charte (R4).

### Autres besoins

- **Agent 3 (enrichissement)** : C5 confirmé. Ne pas étendre le socle démographique au-delà de 2023 sans marquage. Les indicateurs démographiques absents (espérance de vie, fécondité, mortalité infantile) sont disponibles au WDI jusqu'en 2024.
- **Agent 6 (UX/cartographie)** : marquage visuel des projections et des « saisies non vérifiées » ; note sur les valeurs aberrantes de la source (ARG 1960-64).
- **Agent 9 (contrôle qualité)** : ajouter `node scripts/audit-donnees/auditer.mjs --hors-ligne` à sa grille (rapide et déterministe).

## 8. Décisions nécessitant le fondateur

1. Appliquer ou non chaque lot du staging : R1 (dette/PIB, FMI), R3 et R6 (OIT/WDI), R2 (dette UE, Eurostat), R9 (inflation WDI seul).
2. Masquer, marquer « non vérifié » ou conserver tels quels : le montant de la dette hors UE, le nombre d'entreprises, l'âge de la retraite.
3. Licence IHME (usage non commercial) contre OMS GHE pour les causes de décès, selon le modèle économique de DATLAS.
4. Ajout de champs `recupere_le`, `maj_source` et `nature` dans le format de `data/` (le README ne prévoit que `notes` et `autres_sources`).
5. Politique d'affichage de la dernière année (provisoire WDI, estimation FMI) et des projections ONU.
