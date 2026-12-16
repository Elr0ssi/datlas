# Contrôle de forme de `data/` · 2026-12-16

Généré par `scripts/pipeline-donnees/controler-schema.mjs`. Lecture seule. Verdict : **publiable** · 64 avertissement(s).

Fichiers JSON : 1906 (dont 1672 fichiers pays, 13 descripteurs, 217 fiches de l'ancienne forme) · CSV bruts : 19 · autres : 6 · valeurs annuelles contrôlées (forme nouvelle) : 45035.

## Par indicateur

| Dossier | Fichiers pays | Unité | Source déclarée | Erreurs | Avertissements |
|---|---|---|---|---|---|
| demographie/population/nombre-habitants | 99 | MILLIONS_HAB | ONU · Banque mondiale · estimations sur 7 dates repères | 0 | 0 |
| economie/dette/dette-montant | 88 | MD_EUR | Economy · Capital · PIB et dettes du monde (relevés 2000, 2014, 2024) | 0 | 0 |
| economie/dette/dette-sur-pib | 104 | PCT | Saisie manuelle du site (Banque mondiale, FMI, OIT) · 7 dates repères | 0 | 11 |
| economie/dette/inflation | 193 | PCT | Banque mondiale · WDI (FP.CPI.TOTL.ZG) · FMI, International Financial Statistics | 0 | 0 |
| economie/emploi/age-retraite | 124 | ANNEES | OCDE · OIT · estimations 2023 | 0 | 0 |
| economie/emploi/population-active | 124 | MILLIONS_HAB | OCDE · OIT · estimations 2023 | 0 | 0 |
| economie/emploi/taux-chomage | 99 | PCT | Saisie manuelle du site (Banque mondiale, FMI, OIT) · 7 dates repères | 0 | 0 |
| economie/entreprises/nombre-entreprises | 99 | MILLIERS | Saisie manuelle du site (Banque mondiale, FMI, OIT) · 7 dates repères | 0 | 0 |
| economie/pib/balance-commerciale | 194 | USD | Banque mondiale · WDI (NE.RSB.GNFS.CD) | 0 | 0 |
| economie/pib/exportations | 60 | MD_USD | OMC · FMI (WEO) · Banque mondiale (BOP) | 0 | 0 |
| economie/pib/importations | 60 | MD_USD | OMC · FMI (WEO) · Banque mondiale (BOP) | 0 | 0 |
| economie/pib/pib-par-habitant | 214 | USD | Banque mondiale · WDI (NY.GDP.PCAP.CD) | 0 | 0 |
| economie/pib/pib-total | 214 | USD | Banque mondiale · WDI (NY.GDP.MKTP.CD) | 0 | 0 |

## Erreurs (bloquantes) (0)

Aucun.

## Avertissements (à relire) (64)

- countries/AND balance_commerciale : série vide
- countries/AND inflation : série vide
- countries/ASM inflation : série vide
- countries/BDI balance_commerciale : série vide
- countries/BMU inflation : série vide
- countries/BRB balance_commerciale : série vide
- countries/CHI balance_commerciale : série vide
- countries/CHI inflation : série vide
- countries/CUB inflation : série vide
- countries/DMA balance_commerciale : série vide
- countries/ERI inflation : série vide
- countries/FRO inflation : série vide
- countries/GIB balance_commerciale : série vide
- countries/GIB inflation : série vide
- countries/GIB pib : série vide
- countries/GIB pib_par_habitant : série vide
- countries/GRD balance_commerciale : série vide
- countries/GRL inflation : série vide
- countries/GUM inflation : série vide
- countries/IMN balance_commerciale : série vide
- countries/IMN inflation : série vide
- countries/JAM balance_commerciale : série vide
- countries/KNA balance_commerciale : série vide
- countries/LBR balance_commerciale : série vide
- countries/LCA balance_commerciale : série vide
- countries/LIE balance_commerciale : série vide
- countries/LIE inflation : série vide
- countries/MAF balance_commerciale : série vide
- countries/MAF inflation : série vide
- countries/MCO balance_commerciale : série vide
- countries/MCO inflation : série vide
- countries/MHL inflation : série vide
- countries/MMR balance_commerciale : série vide
- countries/MNP inflation : série vide
- countries/PRI inflation : série vide
- countries/PRK balance_commerciale : série vide
- countries/PRK inflation : série vide
- countries/PRK pib : série vide
- countries/PRK pib_par_habitant : série vide
- countries/PYF inflation : série vide
- countries/SOM inflation : série vide
- countries/SXM balance_commerciale : série vide
- countries/TCA balance_commerciale : série vide
- countries/TCA inflation : série vide
- countries/TKM inflation : série vide
- countries/TTO balance_commerciale : série vide
- countries/TUV balance_commerciale : série vide
- countries/VCT balance_commerciale : série vide
- countries/VGB balance_commerciale : série vide
- countries/VGB inflation : série vide
- countries/VGB pib : série vide
- countries/VGB pib_par_habitant : série vide
- countries/VIR inflation : série vide
- data/economie/dette/dette-sur-pib/_indicateur.json : paysCouverts=99 mais 104 fichiers pays
- economie/dette/dette-sur-pib/EST : source principale nulle et série principale vide (seules autres_sources portent des valeurs)
- economie/dette/dette-sur-pib/EST : série vide
- economie/dette/dette-sur-pib/LTU : source principale nulle et série principale vide (seules autres_sources portent des valeurs)
- economie/dette/dette-sur-pib/LTU : série vide
- economie/dette/dette-sur-pib/LVA : source principale nulle et série principale vide (seules autres_sources portent des valeurs)
- economie/dette/dette-sur-pib/LVA : série vide
- economie/dette/dette-sur-pib/RWA : source principale nulle et série principale vide (seules autres_sources portent des valeurs)
- economie/dette/dette-sur-pib/RWA : série vide
- economie/dette/dette-sur-pib/UGA : source principale nulle et série principale vide (seules autres_sources portent des valeurs)
- economie/dette/dette-sur-pib/UGA : série vide
