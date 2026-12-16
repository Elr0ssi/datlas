# Staging — corrections et actualisations proposées (NON APPLIQUÉES)

Généré le 2026-12-16 par `node scripts/audit-donnees/auditer.mjs --staging` (agent n°2, audit du socle de données).
Rien ici n'est appliqué à `data/`. Application soumise à la validation du fondateur (charte, règle 6).

## Structure

- `actualisation-wdi/data/…` : PIB, PIB/hab., balance extérieure, inflation : révisions et années ajoutées d'après l'API Banque mondiale du jour. Les valeurs DATLAS absentes à la source sont **conservées**. Les fichiers `data/countries/` correspondants sont aussi fournis, car `scripts/base/migrer.mjs` reconstruit la nouvelle forme depuis l'ancienne : appliquer l'un sans l'autre serait écrasé au prochain `base:migrer`.
- `remplacement-saisies/data/…` : séries saisies à la main (dette/PIB, chômage, population, population active, exportations, importations, montant de la dette UE) remplacées par la série officielle. L'ancienne série devient `autres_sources[0]` (rien n'est perdu).
- `changements.csv` : **chaque** changement (lot, fichier, pays, année, opération, ancienne valeur, nouvelle valeur, écart, source, code de série, date de mise à jour de la source, date de récupération, nature).
- `bilan.json` : comptes par lot et par indicateur.

## Bilan

| Lot / indicateur | Bilan |
|---|---|
| actualisation-wdi/pib-total | fichiers : 0 · revisions : 0 · ajouts : 0 · conservees : 0 · nouveauxPays : 0 |
| actualisation-wdi/pib-par-habitant | fichiers : 0 · revisions : 0 · ajouts : 0 · conservees : 0 · nouveauxPays : 0 |
| actualisation-wdi/balance-commerciale | fichiers : 0 · revisions : 0 · ajouts : 0 · conservees : 0 · nouveauxPays : 0 |
| actualisation-wdi/inflation | fichiers : 39 · revisions : 881 · ajouts : 15 · conservees : 0 · nouveauxPays : 0 |
| actualisation-wdi/data-countries | fichiers : 39 |
| remplacement-saisies/exportations | fichiers : 194 · valeursRemplacees : 57 · ajouts : 8988 · paysNonCouverts : 0 · nouveauxPays : 134 · ecartsSup10 : 43 |
| remplacement-saisies/importations | fichiers : 194 · valeursRemplacees : 57 · ajouts : 8997 · paysNonCouverts : 0 · nouveauxPays : 134 · ecartsSup10 : 46 |
| remplacement-saisies/dette-sur-pib | fichiers : 194 · valeursRemplacees : 641 · ajouts : 5286 · paysNonCouverts : 2 · nouveauxPays : 92 · ecartsSup10 : 226 |
| remplacement-saisies/dette-montant | fichiers : 27 · valeursRemplacees : 69 · ajouts : 762 · paysNonCouverts : 65 · nouveauxPays : 4 · ecartsSup10 : 49 |
| remplacement-saisies/taux-chomage | fichiers : 187 · valeursRemplacees : 663 · ajouts : 5868 · paysNonCouverts : 0 · nouveauxPays : 88 · ecartsSup10 : 51 |
| remplacement-saisies/population-active | fichiers : 187 · valeursRemplacees : 121 · ajouts : 6597 · paysNonCouverts : 1 · nouveauxPays : 64 · ecartsSup10 : 49 |
| remplacement-saisies/nombre-habitants | fichiers : 217 · valeursRemplacees : 693 · ajouts : 13599 · paysNonCouverts : 0 · nouveauxPays : 118 · ecartsSup10 : 15 |

## Lot 1 : les 40 plus fortes révisions WDI

| Fichier | Année | Ancienne | Nouvelle | Écart | Source |
|---|---|---|---|---|---|
| economie/dette/inflation/DJI.json | 2013 | 2.70603242872186 | -12.563149225034 | -15.269 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/BRN.json | 2017 | -1.2605056462896 | -0.171311525411159 | 1.089 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/BRN.json | 2018 | 1.02505179290212 | 0.150523489779373 | -0.875 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2016 | 2.05347076823965 | 2.91657616797142 | 0.863 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2019 | -1.19298644533328 | -2.03668661515358 | -0.844 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/BRN.json | 2016 | -0.278693265753083 | -0.739068722339894 | -0.460 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2014 | 2.24185348779063 | 1.83519833975362 | -0.407 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2013 | 3.51104209799866 | 3.12180604247056 | -0.389 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/PAN.json | 2005 | 2.85588324760957 | 3.18170519512806 | 0.326 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/PAN.json | 2004 | 0.474723078204362 | 0.182618079189796 | -0.292 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2024 | 1.68792112375809 | 1.50098521057891 | -0.187 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2020 | 3.37234961012303 | 3.18677098411784 | -0.186 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NLD.json | 1996 | 2.11378787066774 | 1.94936867877056 | -0.164 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2023 | 2.32708518362706 | 2.47391224946225 | 0.147 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/KAZ.json | 2020 | 6.71815454861458 | 6.80371915011852 | 0.086 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/KAZ.json | 2021 | 8.04147134028401 | 7.96011920034767 | -0.081 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/BRN.json | 2015 | -0.488347420743522 | -0.415121925856354 | 0.073 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2022 | 2.47407371925372 | 2.5441644569453 | 0.070 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2021 | 3.06328988941548 | 3.12995508227416 | 0.067 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NLD.json | 2025 | 3.2595766451366 | 3.20363967869003 | -0.056 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2007 | 0.712589073634201 | 0.763566948459185 | 0.051 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2025 | 2.08420853585036 | 2.03559944812264 | -0.049 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/DNK.json | 2001 | 2.33787000255263 | 2.38467852743988 | 0.047 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2015 | 1.22269318552328 | 1.18395043440954 | -0.039 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/HUN.json | 2002 | 5.26544821583985 | 5.230535015224 | -0.035 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2024 | 3.14530134431081 | 3.18065030566136 | 0.035 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/KAZ.json | 2022 | 15.0278644440851 | 14.9948211297904 | -0.033 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/DNK.json | 2006 | 1.92422138464584 | 1.89220665393991 | -0.032 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2009 | 2.19738586853568 | 2.16512325551065 | -0.032 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2017 | 1.87510059552545 | 1.90645089780532 | 0.031 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2006 | 2.3293498075755 | 2.30157623099456 | -0.028 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/ESP.json | 2024 | 2.747147886618 | 2.77406987275873 | 0.027 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/ESP.json | 2025 | 2.699932857627 | 2.67326741144651 | -0.027 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/GIN.json | 2025 | 3.54630163142885 | 3.57096573355343 | 0.025 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/SAU.json | 2017 | -0.834845735027162 | -0.859586773607416 | -0.025 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2011 | 1.2849515880916 | 1.30890052356022 | 0.024 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2018 | 2.76483134528797 | 2.74091798999347 | -0.024 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/NOR.json | 2001 | 3.00419703998233 | 2.9814420444174 | -0.023 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/HUN.json | 2001 | 9.11680911680911 | 9.13838120104435 | 0.022 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |
| economie/dette/inflation/HUN.json | 2010 | 4.85555795691956 | 4.8771702326921 | 0.022 pt | Banque mondiale · WDI (FP.CPI.TOTL.ZG) |

## Lot 2 : les 60 plus forts écarts saisie → série officielle

| Fichier | Année | Ancienne (saisie) | Nouvelle (officielle) | Écart | Source |
|---|---|---|---|---|---|
| economie/pib/importations/IRN.json | 2024 | 40 | 135.497500555676 | 238.744 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/ZWE.json | 2005 | 230 | 22.4 | -207.600 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/ZWE.json | 2025 | 200 | 38 | -162.000 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/DNK.json | 2024 | 105 | 257.954032293244 | 145.671 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/COD.json | 2000 | 272 | 135 | -137.000 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/ZWE.json | 2023 | 200 | 76.1 | -123.900 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/DZA.json | 2024 | 25 | 54.624467791685305 | 118.498 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/exportations/DNK.json | 2024 | 140 | 301.42109919628103 | 115.301 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/pib/importations/LBY.json | 2024 | 15 | 31.895727005128897 | 112.638 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/importations/IRQ.json | 2024 | 50 | 104.5171 | 109.034 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/importations/KWT.json | 2024 | 30 | 61.5212053826164 | 105.071 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/exportations/GBR.json | 2024 | 570 | 1147.69205715476 | 101.349 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/dette/dette-montant/SVK.json | 2024 | 40 | 77.7282 | 94.321 % | Eurostat (gov_10dd_edpt1) |
| economie/pib/importations/CHE.json | 2024 | 300 | 573.729148939594 | 91.243 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/COD.json | 2005 | 200 | 112 | -88.000 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/PHL.json | 2024 | 100 | 185.25389787694698 | 85.254 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/exportations/SGP.json | 2024 | 560 | 1000.5636741496401 | 78.672 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/pib/exportations/CHE.json | 2024 | 390 | 690.605094606963 | 77.078 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/dette/dette-sur-pib/SDN.json | 2020 | 202 | 278.8 | 76.800 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/emploi/taux-chomage/ZWE.json | 2005 | 80 | 4.632 | -75.368 pt | Banque mondiale · WDI (SL.UEM.TOTL.ZS) |
| economie/pib/importations/OMN.json | 2024 | 30 | 52.2616384915475 | 74.205 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/SDN.json | 2025 | 278 | 204.4 | -73.600 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/IRQ.json | 2005 | 300 | 227.3 | -72.700 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/SAU.json | 2024 | 200 | 338.8304 | 69.415 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/emploi/population-active/NGA.json | 2023 | 65 | 110.075281 | 69.347 % | Banque mondiale · WDI (SL.TLF.TOTL.IN) |
| economie/pib/importations/SGP.json | 2024 | 470 | 794.257214123585 | 68.991 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/MMR.json | 2000 | 97 | 164.5 | 67.500 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/LBY.json | 2023 | 158 | 91.6 | -66.400 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/ZMB.json | 2000 | 195 | 261 | 66.000 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/SDN.json | 2000 | 208 | 143.2 | -64.800 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/ARG.json | 2023 | 90 | 153.4 | 63.400 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-montant/ROU.json | 2000 | 20 | 7.5328 | -62.336 % | Eurostat (gov_10dd_edpt1) |
| economie/dette/dette-montant/CZE.json | 2000 | 30 | 11.5678 | -61.441 % | Eurostat (gov_10dd_edpt1) |
| economie/pib/exportations/IRN.json | 2024 | 70 | 111.928863188398 | 59.898 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/pib/exportations/PHL.json | 2024 | 75 | 118.820216615131 | 58.427 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/pib/importations/AUT.json | 2024 | 180 | 284.227859383716 | 57.904 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/emploi/population-active/NER.json | 2023 | 7 | 11.037913 | 57.684 % | Banque mondiale · WDI (SL.TLF.TOTL.IN) |
| economie/pib/exportations/FRA.json | 2024 | 680 | 1071.06623747211 | 57.510 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/pib/exportations/OMN.json | 2024 | 45 | 70.7882964889467 | 57.307 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/dette/dette-montant/POL.json | 2024 | 300 | 470.7883 | 56.929 % | Eurostat (gov_10dd_edpt1) |
| economie/dette/dette-montant/EST.json | 2024 | 6 | 9.358799999999999 | 55.980 % | Eurostat (gov_10dd_edpt1) |
| economie/pib/importations/GBR.json | 2024 | 760 | 1174.5499410831399 | 54.546 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/exportations/IND.json | 2024 | 540 | 829.785193474459 | 53.664 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/emploi/population-active/NPL.json | 2023 | 17 | 8.335831 | -50.966 % | Banque mondiale · WDI (SL.TLF.TOTL.IN) |
| economie/dette/dette-montant/NLD.json | 2024 | 1000 | 491.251 | -50.875 % | Eurostat (gov_10dd_edpt1) |
| economie/pib/exportations/MAR.json | 2024 | 45 | 67.4542457534821 | 49.898 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/dette/dette-sur-pib/ZWE.json | 2010 | 83 | 33.2 | -49.800 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/KAZ.json | 2024 | 50 | 74.5436886744676 | 49.087 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/pib/exportations/AUT.json | 2024 | 200 | 297.76230195052 | 48.881 % | Banque mondiale · WDI (NE.EXP.GNFS.CD) |
| economie/dette/dette-sur-pib/GHA.json | 2000 | 123 | 74.5 | -48.500 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-sur-pib/LBY.json | 2020 | 190 | 238 | 48.000 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/ARG.json | 2024 | 55 | 80.94481797828101 | 47.172 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/emploi/population-active/KWT.json | 2023 | 2 | 2.922258 | 46.113 % | Banque mondiale · WDI (SL.TLF.TOTL.IN) |
| economie/pib/importations/FIN.json | 2024 | 85 | 124.11548597109399 | 46.018 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-sur-pib/SEN.json | 2025 | 82 | 127.7 | 45.700 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/dette/dette-montant/LTU.json | 2000 | 2 | 2.9120999999999997 | 45.605 % | Eurostat (gov_10dd_edpt1) |
| economie/dette/dette-montant/HUN.json | 2024 | 100 | 145.5369 | 45.537 % | Eurostat (gov_10dd_edpt1) |
| economie/dette/dette-sur-pib/JPN.json | 2025 | 250 | 204.8 | -45.200 pt | FMI · World Economic Outlook (October 2026) (GGXWDG_NGDP) |
| economie/pib/importations/SWE.json | 2024 | 215 | 311.306792242296 | 44.794 % | Banque mondiale · WDI (NE.IMP.GNFS.CD) |
| economie/dette/dette-montant/BGR.json | 2014 | 21 | 11.6191 | -44.671 % | Eurostat (gov_10dd_edpt1) |

## Non préparé (décision ou source manquante)

- `economie/emploi/age-retraite` : aucune série officielle mondiale homogène ; OCDE *Pensions at a Glance* (âge normal, hommes/femmes) pour 38 pays. Décision du fondateur sur la définition affichée.
- `economie/entreprises/nombre-entreprises` : aucune source vérifiable ; proposer le retrait de l'affichage ou une source par zone (Eurostat, OCDE). Rien n'est supprimé ici.
- `dette-montant` hors UE : nécessite FMI WEO GGXWDG (monnaie nationale) × taux de change ; conversion à documenter avant toute proposition.
- Socle démographique : WPP 2024 reste la dernière édition en ligne (sondage des fichiers WPP2026 : HTTP 404). Pas de changement de valeurs ; seul l'étiquetage « projection » des années 2024-2026 est requis (code, hors périmètre données).

## Procédure d'application (après validation)

1. Copier `actualisation-wdi/data/countries/*.json` puis `actualisation-wdi/data/economie/**` dans `data/` (ou rejouer l'import depuis l'API).
2. Pour le lot 2, choisir indicateur par indicateur ; copier les fichiers retenus.
3. `npm run base:verifier` (adapter : il compare à data/countries et aux .ts historiques), `npm run base:cache`, `npm run base:socle`, `npm run donnees:socle`.
4. Relancer `node scripts/audit-donnees/auditer.mjs` : les écarts à la source doivent tomber à zéro pour les indicateurs appliqués.
