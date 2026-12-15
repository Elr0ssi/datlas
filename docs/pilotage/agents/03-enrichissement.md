# Agent n°3 · Recherche et enrichissement des données

Date : 2026-12-15 · Périmètre : `scripts/enrichissement/**`, `docs/pilotage/staging/enrichissement/**`, ce rapport. Rien n'a été écrit dans `data/`, rien n'a été commité, aucun build lancé.

## 1. Synthèse

- La base `data/` ne couvre que l'économie (PIB, dette, emploi, entreprises) et la population. Fécondité, espérance de vie, finances publiques (hors dette), climat, énergie, défense, politique : rien dans `data/`.
- Quatre indicateurs ont été importés en préparation dans `docs/pilotage/staging/enrichissement/data/`, au format exact de `data/` : **solde budgétaire % PIB** (FMI WEO, observations et projections séparées), **indice de fécondité** et **espérance de vie** (ONU WPP via Banque mondiale), **CO2 par habitant** (EDGAR via Banque mondiale). Au total : 826 fiches pays et 46 573 valeurs.
- Un script reproductible, `scripts/enrichissement/importer.mjs` (Node, sans dépendance), arrête l'import sur tout code pays hors référentiel. Il n'écrit aucun zéro pour une absence et écarte 8 micro-territoires dont EDGAR publie des zéros fictifs.
- Six échantillons ont été vérifiés à la main contre l'API source : tous identiques (section 6).
- Licences : WDI et EDGAR sont sous CC BY 4.0. Le FMI interdit la réutilisation commerciale sans autorisation, et SIPRI (dépenses militaires) au-delà de 10 % du jeu. **Ces deux points relèvent du fondateur.** Le part renouvelable de la Banque mondiale vient désormais de l'AIE (licence restrictive) : non importée.
- Le catalogue (section 4) classe 30 sources de P0 à P3. Ember via OWID, Comtrade (partenaires) et ILOSTAT sont les prochaines briques à forte valeur.

## 2. Travaux réellement effectués

1. Inventaire de l'existant :
   - `data/` : 13 indicateurs, catégories `politique/` et `ressources/` vides ;
   - `data/catalogue-indicateurs.json` : 4 clés historiques ;
   - `scripts/base/migrer.mjs:46-60` : registre ;
   - `src/data/demographie/genere/socle-demographie.json` : natalité, mortalité, migrations, causes de décès (WPP 2024 et IHME), hors `data/` ;
   - `scripts/ressources/importer-faostat.mjs` : FAOSTAT vers `public/ressources/` ;
   - `scripts/conflits/*` : UCDP.

   Aucun des quatre imports ne recouvre un de ces éléments.
2. Tests réels des API (curl et Node) : Banque mondiale, FMI DataMapper, OMS GHO, ILOSTAT, Comtrade (aperçu public), Eurostat, UNSD SDG, OWID (grapher CSV), OCDE SDMX et UCDP. Hôtes refusés par le proxy de la session : `api.imf.org`, `data.imf.org`, `api.uis.unesco.org`, `faostatservices.fao.org`, `wid.world`.
3. Vérification des licences : SIPRI (sipri.org/databases/terms), FMI (imf.org/en/about/copyright-and-terms, lues via recherche web car www.imf.org est inaccessible en web-fetch), métadonnées de source de la Banque mondiale.
4. Écriture et exécution de `scripts/enrichissement/importer.mjs`.
5. Contrôles : zéros, codes hors référentiel, échantillons comparés à la source.

## 3. Constats vérifiés

| Constat | Preuve |
|---|---|
| Aucun indicateur de fécondité, d'espérance de vie, de solde public, de CO2 ou de défense dans `data/` | `find data -maxdepth 3 -type d` ; registre `scripts/base/migrer.mjs:46-60` |
| Le socle démographique (hors `data/`) a des années jusqu'à 2026, donc des projections WPP probables, sans marquage visible dans `colonnes` | `src/data/demographie/genere/socle-demographie.json` (`annees` 1960…2026) : **à transmettre à l'agent n°2** |
| L'API DataMapper du FMI ne donne pas la limite « Estimates start after » par pays | `https://www.imf.org/external/datamapper/api/v1/GGXCNL_NGDP` ne renvoie que des valeurs ; `api.imf.org` et `data.imf.org` sont refusés (403 proxy) |
| L'API DataMapper ne renvoie pas les métadonnées sur `/indicators/<code>`, seulement sur `/indicators` | test du 2026-12-15 |
| Le FMI bloque le User-Agent par défaut de Node (réponse HTML) | test : réponse `<HTML>` ; contourné avec un User-Agent explicite |
| La Banque mondiale publie 0 t CO2/hab sur toute la série pour Nauru et Tuvalu, et des valeurs < 0,003 t pour ASM, GUM, MHL, FSM, MNP et VIR | `EN.GHG.CO2.MT.CE.AR5` NRU 2024 = 0 ; ces territoires ne sont pas estimés séparément par EDGAR |
| `EG.FEC.RNEW.ZS` (part renouvelable) a désormais pour source l'AIE | `api.worldbank.org/v2/indicator/EG.FEC.RNEW.ZS` → sourceOrganization « IEA Energy Statistics Data Browser » |
| La Banque mondiale signale que `MS.MIL.XPND.GD.ZS` relève des conditions SIPRI | data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS ; sipri.org/databases/terms (licence au-delà de 10 % du jeu, usage commercial soumis à redevance) |
| FMI : données réutilisables avec citation ; réutilisation commerciale sur autorisation (copyright@imf.org) | imf.org/en/about/copyright-and-terms (lu via recherche web) |
| UCDP exige désormais un jeton (`x-ucdp-access-token`) | `ucdpapi.pcr.uu.se` → 401 |
| L'API WPP (`population.un.org/dataportalapi`) renvoie 404 sans authentification | test du 2026-12-15 |
| Les codes FMI `UVK` et `WBG` ne sont pas des ISO3 | correspondance explicite UVK→XKX, WBG→PSE ; les groupes et régions sont exclus via `/groups` et `/regions` |

## 4. Recommandations

### 4.1 Catalogue des nouvelles sources (priorisé)

Légende des colonnes :
- **API** : ✔ testée et fonctionnelle, ✖ refusée ou soumise à jeton, ~ non testée ou intermittente ;
- **Diff.** : difficulté d'intégration (1 = facile, 5 = difficile).

| P | Thème | Indicateur · série | Source · URL | Couverture · fréq. | API | Licence | Diff. | Questions pédagogiques · croisements |
|---|---|---|---|---|---|---|---|---|
| **P0 ✔ préparé** | Finances publiques | Solde budgétaire % PIB · `GGXCNL_NGDP` | FMI WEO oct. 2026 · imf.org/external/datamapper/GGXCNL_NGDP | 197 pays, 1980-2031 (proj. 2026+), semestriel | ✔ | Réutilisation libre avec citation ; **commerciale sur autorisation** | 2 | Qui vit à crédit ? Croisement avec la dette/PIB existante : trajectoire, effet boule de neige |
| **P0 ✔ préparé** | Démographie | Indice de fécondité · `SP.DYN.TFRT.IN` | ONU WPP via BM · data.worldbank.org/indicator/SP.DYN.TFRT.IN | 217 pays, 1960-2024, annuel | ✔ | CC BY 4.0 | 1 | Transition démographique, seuil 2,1 ; croisement population, PIB/hab, retraite |
| **P0 ✔ préparé** | Santé | Espérance de vie · `SP.DYN.LE00.IN` | ONU WPP via BM | 217 pays, 1960-2024 | ✔ | CC BY 4.0 | 1 | Préston (PIB/hab × espérance de vie) ; chocs (Covid, guerres, sida) |
| **P0 ✔ préparé** | Climat | CO2/hab hors UTCATF · `EN.GHG.CO2.PC.CE.AR5` | EDGAR (JRC) via BM | 195 pays, 1970-2024 | ✔ | CC BY 4.0 | 1 | Courbe de Kuznets environnementale ; croisement PIB/hab, population |
| P1 | Finances publiques | Recettes et dépenses % PIB · `GGR_G01_GDP_PT`, `exp`, `rev` | FMI Fiscal Monitor · Public Finances in Modern History | 1800-2025 (PFMH) | ✔ (DataMapper) | idem FMI | 2 | Taille de l'État, comparaison historique longue |
| P1 | Énergie | Part renouvelable/bas carbone de l'électricité, mix par source | Ember Yearly Electricity Data, via OWID grapher ou ember-energy.org | ~215 pays, 2000-2025 | ~ (OWID : le slug a changé, 301) | **CC BY 4.0** (Ember) | 2 | Mix électrique, dépendance fossile. Remplace `EG.FEC.RNEW.ZS` (AIE, non libre) |
| P1 | Climat | CO2 de consommation par hab (empreinte) | Global Carbon Project via OWID · `consumption-co2-per-capita` | ~120 pays, 1990-2024 | ✔ | CC BY 4.0 | 2 | Émissions « importées » : production contre consommation |
| P1 | Commerce | Partenaires principaux, part du 1er partenaire, concentration (HHI) | UN Comtrade · comtradeapi.un.org | ~200 pays, 1988+, annuel | ✔ aperçu public (500 lignes) ; clé gratuite pour le volume | Conditions Comtrade (usage libre avec citation, redistribution massive restreinte) | 4 | Dépendances (Chine, UE), vulnérabilité ; **besoin agents 4 et 5** |
| P1 | Emploi | Chômage par sexe et âge, emploi informel · `UNE_DEAP_SEX_AGE_RT_A` | ILOSTAT · rplumber.ilo.org | ~190 pays, 1990+ | ✔ | CC BY 4.0 | 2 | Remplace la saisie manuelle à 7 dates de `taux-chomage` (à arbitrer avec l'agent 2) |
| P1 | Santé | Mortalité infantile, densité médicale, dépenses de santé | OMS GHO · ghoapi.azureedge.net (`MDG_0000000001`, `HWF_0001`, `GHED_CHEGDP_SHA2011`) | 194 États | ✔ | CC BY-NC-SA 3.0 IGO (**non commerciale**) | 2 | Si usage commercial : préférer BM `SP.DYN.IMRT.IN` (CC BY) |
| P1 | Défense | Dépenses militaires % PIB · `MS.MIL.XPND.GD.ZS` | SIPRI via BM | 1960-2025 | ✔ | **SIPRI : licence au-delà de 10 % du jeu** | 2 | Effort de défense, réarmement ; **décision fondateur** |
| P1 | Inégalités | Gini · `SI.POV.GINI` | BM PIP · data.worldbank.org | lacunaire (enquêtes) | ~ (timeouts BM) | CC BY 4.0 | 2 | Séries trouées : ne jamais interpoler |
| P2 | Inégalités | Part du revenu du top 10 % et du top 1 % | WID.world | 1820+ (sélection) | ✖ (wid.world refusé) | CC BY 4.0 | 3 | Concentration des revenus ; demander l'ouverture de l'hôte |
| P2 | Démographie | Âge médian, projections 2025-2100 (variante moyenne) | ONU WPP 2024 · population.un.org/wpp (CSV) | 237 territoires | ✖ API (404 / jeton) ; CSV en téléchargement | CC BY 3.0 IGO | 3 | Vieillissement. **Projections à marquer** (champ `annees_projection`) |
| P2 | Énergie | Dépendance aux importations d'énergie % · `EG.IMP.CONS.ZS` | BM (source AIE) | arrêté ~2015 | ~ | AIE : vérifier | 3 | Préférer un calcul sur Energy Institute (production − consommation), licence à vérifier |
| P2 | Énergie | Production et consommation par source | Energy Institute Statistical Review 2026 | ~80 pays, 1965+ | téléchargement XLSX | Réutilisation avec citation (vérifier usage commercial) | 3 | Pétrole, gaz, charbon : producteurs et consommateurs |
| P2 | Éducation | Dépenses d'éducation % PIB, taux d'achèvement, années de scolarité | UNESCO UIS · api.uis.unesco.org | 200 pays | ✖ (hôte refusé) ; repli BM `SE.XPD.TOTL.GD.ZS`, `SE.SEC.CMPT.LO.ZS` | CC BY-SA 3.0 IGO (UIS) / CC BY (BM) | 2 | Capital humain ; croisement fécondité (éducation des filles) |
| P2 | Innovation | R&D % PIB · `GB.XPD.RSDV.GD.ZS` ; chercheurs par million | UIS via BM | ~130 pays | ~ | CC BY 4.0 | 1 | Course technologique |
| P2 | Innovation | Brevets (PCT) par pays d'origine | OMPI IP Statistics Data Center | 1980+ | téléchargement | Conditions OMPI (citation) | 3 | |
| P2 | Technologie | Internautes % population · `IT.NET.USER.ZS` | UIT via BM | 1990+ | ~ | **UIT : réutilisation commerciale restreinte**, à vérifier | 1 | Fracture numérique |
| P2 | Ressources | Bilans alimentaires, dépendance céréalière (importations/disponibilité) | FAOSTAT FBS | 2010+ | ✖ (`faostatservices.fao.org` refusé) ; les exports CSV existent déjà dans `data/sources/faostat` | CC BY 4.0 (FAO 2023+) | 2 | Sécurité alimentaire ; s'appuyer sur `scripts/ressources` |
| P2 | Finances publiques UE | Déficit et dette au sens de Maastricht (`gov_10dd_edpt1`, B9 % PIB) | Eurostat · ec.europa.eu/eurostat/api | UE27, 1995+ | ✔ | Réutilisation libre (décision 2011/833/UE) | 1 | « Autres_sources » de contrôle pour le solde FMI des pays UE |
| P2 | Politique | Indice de démocratie électorale · `v2x_polyarchy` | V-Dem v15 (via OWID ou v-dem.net) | 1789-2025 | ✔ (OWID) | **CC BY-SA 4.0** (V-Dem) : partage à l'identique | 2 | Régimes ; **besoin agent 4** |
| P3 | Politique | Polity5 | Center for Systemic Peace | arrêté en 2018 | téléchargement | usage non commercial, plus mis à jour | 3 | À éviter (série morte) |
| P3 | Politique | Freedom in the World | Freedom House | 1973+ | XLSX | **Autorisation requise pour la republication** | 4 | Ne pas intégrer sans accord écrit |
| P3 | Climat | GES totaux (CH4, N2O inclus) | EDGAR via BM `EN.GHG.ALL.PC.CE.AR5` | 1970-2024 | ✔ | CC BY 4.0 | 1 | Extension immédiate de l'import CO2 (une ligne au registre) |
| P3 | Transports | Trafic conteneurs portuaires (EVP) · `IS.SHP.GOOD.TU` | BM (source Lloyd's/UNCTAD) | 2000+ | ~ | vérifier (tiers) | 2 | **Besoin agent 5** |
| P3 | Transports | Connectivité maritime de ligne (LSCI) | UNCTADstat | trimestriel, 2006+ | ✖ (hôte non testé) | UNCTAD : citation | 3 | **Besoin agent 5** |
| P3 | Dépendances | Réserves de change en mois d'importations · `FI.RES.TOTL.MO` | BM / FMI | 1960+ | ~ | CC BY 4.0 | 1 | Vulnérabilité extérieure |
| P3 | Dépendances | Transferts d'armes (TIV) | SIPRI Arms Transfers | 1950+ | téléchargement | SIPRI (licence) | 3 | Dépendance stratégique ; décision fondateur |

### 4.2 Fiches de recommandation des imports préparés

**R1 · Solde budgétaire % PIB (FMI WEO).**
- Constat : seule la dette/PIB existe, saisie à la main sur 7 dates repères.
- Opportunité : expliquer la dynamique de la dette (déficit + croissance) et comparer observation et projection.
- Recommandation : promouvoir vers `data/economie/finances-publiques/solde-budgetaire/`, en affichant les années de `annees_projection` en pointillés avec la mention « projection FMI ».
- Justification : série officielle, 197 pays, 1980-2031.
- Source et fichiers : `docs/pilotage/staging/enrichissement/data/economie/finances-publiques/solde-budgetaire/`.
- Dépendances : ajout d'une ligne au registre `scripts/base/migrer.mjs` (code `FISCAL_BALANCE`). `cache-globe` et le socle devront ignorer ou distinguer les années > 2025 (règle README : « 1960 à 2025 »).
- Valeur : haute. Complexité : faible. Coût : nul.
- Risques :
  - licence commerciale FMI ;
  - les années 2024-2025 peuvent être des estimations FMI, et la limite par pays n'est pas accessible depuis cette session (une note le dit dans chaque fiche).
- Critères de validation : FRA 2024 = -5,8 (vérifié) ; aucune année ≥ 2026 sans `annees_projection`.
- **P0** (sous réserve de la décision sur la licence).

**R2 · Indice de fécondité (ONU WPP via BM).**
- Constat : le socle démographique a la natalité mais pas l'indice de fécondité ; `data/demographie/` ne contient que la population.
- Recommandation : `data/demographie/natalite/indice-fecondite/`, unité `ENFANTS_PAR_FEMME` (nouvelle unité à déclarer dans l'affichage).
- Risque : valeurs modélisées (WPP), pas d'état civil.
- Critère de validation : KOR 2023 = 0,721 ; NER 2024 = 5,935 (vérifiés).
- **P0.**

**R3 · Espérance de vie (ONU WPP via BM).**
- Recommandation : `data/demographie/mortalite/esperance-vie/`, unité `ANNEES`. Ouvre la sous-catégorie « mortalité » annoncée par `data/README.md`.
- Critère de validation : JPN 2023 = 84,0412195121951 (vérifié).
- **P0.**

**R4 · CO2 par habitant (EDGAR via BM).**
- Recommandation : nouvelle catégorie `data/environnement/emissions/co2-par-habitant/`, unité `T_CO2_HAB`. **Décision : créer `environnement/` ou ranger sous `ressources/` ?**
- 8 territoires sont écartés (ASM, GUM, MHL, FSM, NRU, MNP, TUV, VIR : zéros ou valeurs résiduelles publiés par la source pour des territoires non estimés). Ils sont nommés dans `rapport-import.json`.
- Critère de validation : QAT 2024 = 47,3321641445828 ; FRA 1990 = 6,6078992929268 (vérifiés via l'API).
- **P0.**

**R5 · Ne pas importer `EG.FEC.RNEW.ZS` ni `MS.MIL.XPND.GD.ZS` en l'état.**
- `EG.FEC.RNEW.ZS` : source AIE, licence non libre. Remplacer par Ember (CC BY 4.0).
- `MS.MIL.XPND.GD.ZS` : SIPRI exige une licence au-delà de 10 % du jeu. Il faut obtenir l'autorisation SIPRI, ou se limiter à une sélection de moins de 10 % avec citation.
- **P1.**

**R6 · Script.**
- `importer.mjs` ajoute un indicateur BM ou FMI en une entrée de `REGISTRE` (exemple : GES totaux `EN.GHG.ALL.PC.CE.AR5`, R&D `GB.XPD.RSDV.GD.ZS`).
- Le promouvoir en commande npm (`enrichissement:importer`) relève de l'agent principal.
- **P2.**

### 4.3 Format des fichiers préparés

Les fichiers suivent le format de `data/` à l'identique : `country`, `indicator`, `unit`, `source`, `name` (nom français du référentiel), `iso2`, `data`, `notes`.

Champ ajouté **uniquement s'il y a lieu** : `annees_projection` (tableau des années projetées, solde FMI seulement).

Champs ajoutés dans `_indicateur.json`, à conserver ou retirer lors de la promotion : `serie`, `url`, `urlApi`, `edition`, `recupereLe`, `licence`, `anneesProjection`.

## 5. Fichiers

- **Analysés** :
  - `docs/pilotage/CHARTE-AGENTS.md`, `data/README.md`, `data/referentiel-pays.json`, `data/catalogue-indicateurs.json` ;
  - `data/economie/**/_indicateur.json` et des fiches pays ;
  - `scripts/base/migrer.mjs`, `scripts/ressources/importer-faostat.mjs` ;
  - `src/data/demographie/meta.ts`, `src/data/demographie/genere/socle-demographie.json`, `src/data/military/articles.ts`, `src/data/concept/*.ts`.
- **Créés** :
  - `scripts/enrichissement/importer.mjs` ;
  - `docs/pilotage/staging/enrichissement/data/**` (4 dossiers, 826 fiches et 4 `_indicateur.json`, 3,3 Mo) ;
  - `docs/pilotage/staging/enrichissement/rapport-import.json` ;
  - ce rapport.
- **Modifiés** : aucun.

## 6. Tests réalisés

- Exécution : `NODE_USE_ENV_PROXY=1 node scripts/enrichissement/importer.mjs` → code 0.

  | Indicateur | Pays | Valeurs | Années | Remarque |
  |---|---|---|---|---|
  | Solde budgétaire | 197 | 7 704 | 1980-2031 | projections 2026-2031 |
  | Fécondité | 217 | 14 073 | 1960-2024 | |
  | Espérance de vie | 217 | 14 071 | 1960-2024 | |
  | CO2 par habitant | 195 | 10 725 | 1970-2024 | 8 territoires écartés |

- Référentiel : aucun code hors référentiel (les 217 pays non agrégats de la BM sont tous connus).
- Zéros :
  - aucun en fécondité et en espérance de vie ;
  - solde FMI : 84 valeurs exactement nulles, réelles (solde équilibré à 0,1 point près, publication à une décimale ; exemples PNG, PHL, CHE) ;
  - CO2 : 0 après exclusion.
- Échantillons comparés à l'API source, tous identiques :
  - FRA solde 2024 = -5,8 ; USA 2024 = -7,8 ; XKX (UVK) 2031 = -2 ;
  - KOR fécondité 2023 = 0,721 ; NER 2024 = 5,935 ;
  - JPN espérance de vie 2023 = 84,0412195121951 ;
  - QAT CO2 2024 = 47,3321641445828.
- Cohérence externe : déficit France 2024 de 5,8 % (Insee) et fécondité Corée 2023 de 0,72 (Statistics Korea) concordent.
- Non lancé : `npm run build`, `base:verifier` (rien n'est dans `data/`).

## 7. Besoins envers les autres agents

- **Agent n°2 (audit)** :
  - vérifier si le socle démographique (années 2025-2026) mélange observations et projections WPP sans marquage ;
  - arbitrer le remplacement de `taux-chomage` et de `dette-sur-pib` (saisies manuelles, 7 dates) par ILOSTAT et FMI `GGXWDG_NGDP`, en `autres_sources` et non par fusion.
- **Agent n°4 (géopolitique)** :
  - V-Dem (CC BY-SA, disponible via OWID, testé) pour les régimes ;
  - SIPRI milex et transferts d'armes (licence à obtenir) ;
  - Comtrade : premier partenaire commercial et concentration (HHI) des exportations et importations, pour les dépendances ;
  - réserves de change en mois d'importations ;
  - UCDP exige maintenant un jeton : à demander au fondateur si l'agent 4 en a besoin ;
  - Freedom House : republication interdite sans accord.
- **Agent n°5 (flux maritimes)** :
  - trafic conteneurs `IS.SHP.GOOD.TU` (BM, licence tiers à vérifier) ;
  - UNCTAD LSCI (connectivité maritime) ;
  - Comtrade par mode de transport (`motCode`) ;
  - IMF PortWatch (réseau autorisé selon la charte), données de passage aux détroits ;
  - croisement avec les dépendances énergétiques (Energy Institute : importations de pétrole et de GNL).
- **Agent n°9 (QA)** : contrôler les fichiers préparés avant promotion ; vérifier que l'affichage gère `annees_projection` et les années > 2025.

## 8. Décisions nécessitant le fondateur

1. **Usage commercial ou non de DATLAS**. Ce statut conditionne :
   - le FMI (autorisation pour un usage commercial) ;
   - l'OMS GHO (non commercial) ;
   - SIPRI (licence au-delà de 10 %) ;
   - l'UIT ;
   - V-Dem (CC BY-SA : partage à l'identique).
2. Promotion des 4 imports vers `data/` (après QA).
3. Création d'une catégorie `environnement/`, ou rangement du CO2 sous `ressources/`.
4. Politique d'affichage des projections : années > 2025 dans `data/` avec `annees_projection`, ou série de projections séparée.
5. Demande d'accès réseau ou de clés pour `data.imf.org` (limite estimation/projection par pays), `wid.world`, `api.uis.unesco.org`, `faostatservices.fao.org` et UCDP (jeton), ainsi qu'une clé Comtrade gratuite.
