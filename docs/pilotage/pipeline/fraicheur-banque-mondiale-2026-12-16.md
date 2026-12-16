# Fraîcheur des séries Banque mondiale · 2026-12-16

Rapport généré par `scripts/pipeline-donnees/fraicheur-banque-mondiale.mjs`. **Lecture seule :** aucun fichier de `data/` n'a été modifié.

- Source : World Development Indicators — `lastupdated` de la source : **2026-11-11** (passage précédent : 2026-11-11)
- API : `https://api.worldbank.org/v2/country/all/indicator/<code>?format=json&date=1960:2026` · récupération 2026-12-16T19:56:24.678Z
- Comparaison stricte (tolérance relative 1e-9), sur l'ISO3 ; une année sans valeur n'est jamais un zéro.

## Synthèse

| Code | Dossier | Unité | lastupdated série | Nouvelle publication ? | Note méthodo. modifiée ? | Pays locaux | Absents source | Années identiques | Nouvelles années | Révisions (dont > 1 %) | Retirées | Sauts à relire |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FP.CPI.TOTL.ZG ⚠ composite | data/economie/dette/inflation | PCT | 2026-11-11 | non | non | 193 | 0 | 8155 | 15 | 981 (60) | 0 | 29 |
| NE.RSB.GNFS.CD | data/economie/pib/balance-commerciale | USD | 2026-11-11 | non | non | 194 | 0 | 9045 | 0 | 0 (0) | 0 | 0 |
| NY.GDP.PCAP.CD | data/economie/pib/pib-par-habitant | USD | 2026-11-11 | non | non | 214 | 0 | 11764 | 0 | 0 (0) | 0 | 0 |
| NY.GDP.MKTP.CD | data/economie/pib/pib-total | USD | 2026-11-11 | non | non | 214 | 0 | 11764 | 0 | 0 (0) | 0 | 0 |

> ⚠ **composite** : la source locale cite la Banque mondiale *et* un autre organisme. Un écart n'y prouve pas une révision : une partie des valeurs peut venir de l'autre source. À trancher par l'agent données avant toute mise à jour.

## FP.CPI.TOTL.ZG — Inflation (prix à la consommation) (`data/economie/dette/inflation`)

Nom à la source : *Inflation, consumer prices (annual %)* · empreinte de la note : `eb18bb9cad207d32`

**Nouvelles années** (pays concernés par année) : 1963 : 1 · 1986 : 1 · 2017 : 1 · 2018 : 1 · 2019 : 1 · 2020 : 1 · 2021 : 1 · 2022 : 1 · 2023 : 1 · 2024 : 2 · 2025 : 4

**Révisions** — les 15 plus fortes sur 981 :

| Pays | Année | Local | Banque mondiale | Écart |
|---|---|---|---|---|
| DJI | 2013 | 2.706 | -12.5631 | 121.54 % |
| BRN | 2017 | -1.2605 | -0.1713 | 86.41 % |
| BRN | 2018 | 1.0251 | 0.1505 | 85.32 % |
| BRN | 2016 | -0.2787 | -0.7391 | 62.29 % |
| PAN | 2004 | 0.4747 | 0.1826 | 61.53 % |
| SAU | 2019 | -1.193 | -2.0367 | 41.43 % |
| SAU | 2016 | 2.0535 | 2.9166 | 29.59 % |
| FIN | 2009 | -9.1736e-7 | -1.1261e-6 | 18.53 % |
| SAU | 2014 | 2.2419 | 1.8352 | 18.14 % |
| BRN | 2015 | -0.4883 | -0.4151 | 14.99 % |
| SAU | 2013 | 3.511 | 3.1218 | 11.09 % |
| SAU | 2024 | 1.6879 | 1.501 | 11.07 % |
| PAN | 2005 | 2.8559 | 3.1817 | 10.24 % |
| EST | 2009 | -0.0784 | -0.0858 | 8.57 % |
| NLD | 1996 | 2.1138 | 1.9494 | 7.78 % |

**Sauts à relire** (29, 15 premiers) :

| Pays | De | À | Avant | Après | Écart |
|---|---|---|---|---|---|
| CHL | 1971 | 1972 | 20.0522 | 77.7957 | 57.7435 pts |
| CHL | 1972 | 1973 | 77.7957 | 352.811 | 275.0153 pts |
| CHL | 1973 | 1974 | 352.811 | 504.7385 | 151.9275 pts |
| CHL | 1974 | 1975 | 504.7385 | 374.7352 | 130.0033 pts |
| CHL | 1975 | 1976 | 374.7352 | 211.9243 | 162.8109 pts |
| CHL | 1976 | 1977 | 211.9243 | 91.9542 | 119.9702 pts |
| CHL | 1977 | 1978 | 91.9542 | 40.0872 | 51.8669 pts |
| ISR | 1978 | 1979 | 50.5509 | 78.31 | 27.7591 pts |
| ISR | 1979 | 1980 | 78.31 | 131.025 | 52.715 pts |
| ISR | 1982 | 1983 | 120.3644 | 145.9515 | 25.5871 pts |
| LTU | 1992 | 1993 | 1020.6205 | 410.4519 | 610.1686 pts |
| LTU | 1993 | 1994 | 410.4519 | 72.2547 | 338.1973 pts |
| LTU | 1994 | 1995 | 72.2547 | 39.6476 | 32.607 pts |
| MEX | 1981 | 1982 | 27.9338 | 58.9134 | 30.9797 pts |
| MEX | 1982 | 1983 | 58.9134 | 101.8749 | 42.9615 pts |

## NE.RSB.GNFS.CD — Balance extérieure des biens et services (`data/economie/pib/balance-commerciale`)

Nom à la source : *External balance on goods and services (current US$)* · empreinte de la note : `8f7a1070480879ed`

**Nouvelles années** (pays concernés par année) : aucune

## NY.GDP.PCAP.CD — PIB par habitant (`data/economie/pib/pib-par-habitant`)

Nom à la source : *GDP per capita (current US$)* · empreinte de la note : `813d3e568dd4cecc`

**Nouvelles années** (pays concernés par année) : aucune

## NY.GDP.MKTP.CD — PIB (`data/economie/pib/pib-total`)

Nom à la source : *GDP (current US$)* · empreinte de la note : `1e3c8a369df752fd`

**Nouvelles années** (pays concernés par année) : aucune

## Ce que ce rapport ne fait pas

- Il ne met pas `data/` à jour. Une mise à jour passe par une proposition (`--proposition` → `docs/pilotage/staging/pipeline/`), relue, puis une pull request de données validée par le fondateur.
- Il ne tranche pas entre deux sources. Les séries « composites » demandent une décision éditoriale.
- Un saut signalé n'est pas une erreur : c'est une valeur à relire (crise, hyperinflation, rebasage des comptes nationaux).

## Journal des appels

| URL / code | Statut | Détail |
|---|---|---|
| https://api.worldbank.org/v2/sources/2?format=json | ok |  |
| https://api.worldbank.org/v2/country/all/indicator/FP.CPI.TOTL.ZG?format=json&date=1960:2026&per_page=20000&page=1 | ok |  |
| https://api.worldbank.org/v2/country/all/indicator/NE.RSB.GNFS.CD?format=json&date=1960:2026&per_page=20000&page=1 | ok |  |
| https://api.worldbank.org/v2/country/all/indicator/NY.GDP.PCAP.CD?format=json&date=1960:2026&per_page=20000&page=1 | ok |  |
| https://api.worldbank.org/v2/country/all/indicator/NY.GDP.MKTP.CD?format=json&date=1960:2026&per_page=20000&page=1 | ok |  |
