# Agent n°5 — Flux mondiaux, détroits et canaux

Branche : `worktree-agent-a3e4d2db8ec31fb0b`. Rédigé le 16/12/2026.

## 1. Synthèse

- J'ai récupéré les transits mensuels de 28 passages (2019 – 13/12/2026) via l'API ArcGIS d'IMF PortWatch. L'importeur reproductible `scripts/flux/importer-portwatch.mjs` a tourné le 16/12/2026, après une longue série de refus de quota (erreurs 429).
- Les flux de pétrole et de GNL viennent de l'EIA, *World Oil Transit Chokepoints*, mise à jour du 03/03/2026. eia.gov n'était pas joignable : je les ai lus dans un miroir public fidèle, qui publie les sommes de contrôle de chaque fichier.
- Fait majeur, observé dans PortWatch : **Ormuz est quasi fermé depuis mars 2026**. Il passe 2,9 navires par jour en décembre 2026, contre 85,5 en moyenne en 2025. Les séries de l'EIA s'arrêtent en juin 2025 et ne décrivent pas cette crise.
- La crise de la mer Rouge est visible dans les données : Suez passe de 73,7 navires/jour (2023) à 38,5 (2025) et le cap de Bonne-Espérance de 49,1 à 89,5 (PortWatch).
- Le prototype `/lab/passages-maritimes` comprend :
  - un globe Canvas 2D qui réutilise la projection de `lab/datlas-home-v2/earth.ts`, sans nouveau moteur ;
  - le passage monde → région → détail ;
  - des flux proportionnels aux données ;
  - un filtre par marchandise, une comparaison d'itinéraires et un simulateur dont la formule est affichée ;
  - tout le texte, les tableaux et la FAQ en rendu serveur.
- Je n'ai inventé aucun péage. Seuls Suez et Panama en perçoivent un. Le Bosphore relève du régime de Montreux (droits de phare et sanitaires).
- Contrôles : tsc OK et build OK. Playwright passe sur bureau, mobile, mouvement réduit et sans JavaScript. `npm run lint` est inopérant sur tout le dépôt (`next lint` a été retiré de Next 16).
- Limites : plusieurs chiffres (péages, recettes de Suez, sécheresse de Panama, détours) n'ont été lus que dans des extraits de recherche, faute d'accès aux sites d'origine. Ils sont marqués « à recouper ».

## 2. Travaux réellement effectués

1. Lecture de la charte, de `06-cartographie-ux.md` (pas de 5e moteur) et de `08-seo-geo.md` §4.3 (gabarit de page).
2. Recherche des données :
   - PortWatch : API ArcGIS, 28 passages, agrégation mensuelle côté serveur ArcGIS en une seule requête statistique ;
   - EIA : tableaux 1 à 8 et répartitions par origine et destination ;
   - Wikipédia : géographie physique ;
   - recherches web : péages, recettes, sécheresse, détours, CNUCED.
3. Écriture de `scripts/flux/importer-portwatch.mjs`. Node, sans dépendance, réessais après les erreurs 429, date de récupération et URL inscrites dans la sortie.
4. Prototype `src/app/lab/passages-maritimes/`, avec uniquement des fichiers nouveaux. Aucun fichier existant ni aucun menu n'a été modifié.
5. Contrôles tsc, build, serveur sur le port 3202, Playwright (3 captures), puis arrêt du serveur.

## 3. Constats vérifiés (données par passage)

Légende des types : **obs.** = observation (comptage) ; **est.** = estimation ; **décl.** = déclaration d'une autorité ; **régl.** = barème ou règle ; **calc.** = calcul DATLAS.

Accès : D = interrogé directement ; M = miroir fidèle ; R = extrait de recherche, page d'origine non ouverte, **à recouper**.

Les moyennes PortWatch sont calculées ainsi : somme des transits de l'année ÷ jours publiés. Fichier : `src/app/lab/passages-maritimes/donnees/portwatch-mensuel.json`, récupéré le 16/12/2026, jeu modifié le 15/12/2026.

URL :
- PortWatch : https://portwatch.imf.org/pages/cb5856222a5b4105adc6ee7e880a1730 (service `Daily_Chokepoints_Data`) ;
- EIA : https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints (miroir : github.com/datasets/oil-chokepoints, instantané du 29/11/2026).

| Passage | Indicateur | Valeur | Unité | Période | Source | Type | Accès |
|---|---|---|---|---|---|---|---|
| Ormuz | Transits | 92,3 / 85,5 / 16,2 | navires/jour | 2023 / 2025 / 2026 (janv.–13 déc.) | PortWatch | obs. | D |
| Ormuz | Transits | 78,3 → 3,2 → 2,9 | navires/jour | févr. 2026 → mars 2026 → déc. 2026 (13 j) | PortWatch | obs. | D |
| Ormuz | Pétrole total (brut / produits) | 20,9 (14,7 / 6,1) ; 20,7 en 2024 | Mb/j | S1 2025 | EIA | est. | M |
| Ormuz | GNL | 11,4 | Gpi³/j | S1 2025 | EIA | est. | M |
| Ormuz | Destinations du brut | Chine 5,4 ; Inde 2,1 ; Corée 1,8 ; Japon 1,7 | Mb/j | S1 2025 | EIA (fig. 5) | est. | M |
| Ormuz | Oléoducs de contournement (Arabie saoudite, Émirats) | ≈ 4,7 | Mb/j | 2026 | EIA (via miroir) | est. | M |
| Ormuz | Largeur minimale ; voies de navigation | 39 km ; 2 × 2 milles nautiques | – | – | Wikipédia | – | D |
| Malacca | Transits | 220,1 / 234,5 | navires/jour | 2023 / 2025 | PortWatch | obs. | D |
| Malacca | Pétrole ; GNL | 23,2 ; 9,2 | Mb/j ; Gpi³/j | S1 2025 | EIA | est. | M |
| Malacca | Profondeur minimale ; Malaccamax | 25 m ; tirant d'eau 20,5 m, longueur 333 m | – | – | Wikipédia | – | D |
| Bab el-Mandeb | Transits | 74,0 → 32,5 → 33,5 | navires/jour | 2023 → 2024 → 2025 | PortWatch | obs. | D |
| Bab el-Mandeb | Pétrole | 9,3 → 4,1 → 4,2 | Mb/j | 2023 → 2024 → S1 2025 | EIA | est. | M |
| Bab el-Mandeb | GNL | 4,2 → 0,0 | Gpi³/j | 2023 → 2024 | EIA | est. | M |
| Suez | Transits | 73,7 → 39,6 → 38,5 | navires/jour | 2023 → 2024 → 2025 | PortWatch | obs. | D |
| Suez (+ oléoduc SUMED) | Pétrole | 8,8 → 4,8 → 4,9 | Mb/j | 2023 → 2024 → S1 2025 | EIA | est. | M |
| Suez | Recettes du canal | 10,25 → 3,991 | Md$ | 2023 → 2024 | SCA, via Ahram Online | décl. | R |
| Suez | Péage, grand porte-conteneurs | ≈ 300 000 – 700 000 | $ par passage | 2025–2026 | Lexcouncil, Ballast Markets | est. | R |
| Suez | Rabais pour porte-conteneurs ≥ 130 000 SCNT | −15 % pendant 90 jours dès le 15/05/2025 | – | 2025 | SCA, circulaire 3/2025, via PortNews | régl. | R |
| Suez | Longueur ; profondeur ; Suezmax | 193,3 km ; 24 m ; tirant d'eau 20,1 m | – | – | Wikipédia | – | D |
| Suez | Part du commerce mondial | 12 à 15 % | % | 2023 | CNUCED, *Navigating troubled waters* | est. | R |
| Suez / golfe d'Aden | Tonnage à mi-2024 | −70 % / −76 % ; arrivées au Cap +89 % | % | mi-2024 | CNUCED, RMT 2024 | est. | R |
| Panama | Transits | 33,4 / 26,5 / 31,1 | navires/jour | 2022 / 2024 / 2025 | PortWatch | obs. | D |
| Panama | Transits annuels | 11 240 (exercice 2024) ; 13 404 et 489,2 Mt PC/UMS (exercice 2025) | transits ; t PC/UMS | exercices d'octobre à septembre | ACP, rapport annuel 2025 | décl. | R |
| Panama | Pétrole | 2,0 (ex. 2024) ; 2,3 (ex. 2025), dont 2,2 vers le sud | Mb/j | exercices | EIA (données ACP) | obs. | M |
| Panama | Barème 2025, Neopanamax ≥ 10 000 EVP | 300 000 $ fixes + 30 $/EVP de capacité + 45 $/EVP chargé + 6 $/EVP vide | $ | 01/01/2025 | ACP, tarif item 1010 | régl. | R |
| Panama | Exemple : navire de 14 000 EVP, 10 000 chargés et 2 000 vides | 1 182 000 | $ par passage | 2025 | calcul d'après le barème | calc. | – |
| Panama | Sécheresse | transits limités jusqu'à 24/jour ; retour à 36/jour et 50 pieds de tirant d'eau en août 2024 | – | 2023–2024 | Bloomberg, via SupplyChainBrain | décl. | R |
| Panama | Neopanamax ; Panamax | 366 × 51,25 m, 15,2 m ; 289,6 × 32,31 m, 12,04 m | – | – | Wikipédia | – | D |
| Bosphore | Transits | 96,7 / 92,4 / 71,0 | navires/jour | 2023 / 2025 / 2026 | PortWatch | obs. | D |
| Bosphore | Pétrole | 3,3 | Mb/j | S1 2025 | EIA | est. | M |
| Bosphore | Droits (Montreux) | ≈ 4 $/t, hausse de 500 % en 2022 | $/t | 2022 | Wikipédia (Bosporus) | régl. | D |
| Bosphore | Largeur minimale ; longueur | ≈ 700 m ; 31 km | – | – | Wikipédia | – | D |
| Dardanelles | Pétrole ; GNL | 3,7 ; 0,6 | Mb/j ; Gpi³/j | S1 2025 | EIA | est. | M |
| Dardanelles | Transits | non suivi par PortWatch | – | – | – | – | – |
| Gibraltar | Transits | 146,4 / 135,4 | navires/jour | 2023 / 2025 | PortWatch | obs. | D |
| Gibraltar | Largeur minimale | 14,2 km | – | – | Wikipédia | – | D |
| Pas-de-Calais | Transits | 174,7 / 174,7 | navires/jour | 2023 / 2025 | PortWatch | obs. | D |
| Cap de Bonne-Espérance | Passages | 49,1 → 87,0 → 89,5 | navires/jour | 2023 → 2024 → 2025 | PortWatch | obs. | D |
| Cap de Bonne-Espérance | Pétrole ; GNL | 6,2 → 9,3 ; 2,1 → 7,8 | Mb/j ; Gpi³/j | 2023 → 2024 | EIA | est. | M |
| Détroits danois | Pétrole ; GNL | 4,9 ; 1,6 | Mb/j ; Gpi³/j | S1 2025 | EIA (tous les détroits danois) | est. | M |
| Øresund | Transits | 45,3 / 47,1 | navires/jour | 2023 / 2025 | PortWatch (Øresund seul) | obs. | D |
| Taïwan | Transits | 239,9 / 238,8 | navires/jour | 2023 / 2025 | PortWatch | obs. | D |
| Lombok | Transits | 37,5 / 35,8 | navires/jour | 2023 / 2025 | PortWatch | obs. | D |
| Shanghai → Rotterdam | Suez / Cap | 10 600 milles, 27 j / 13 800 milles, 35 j | milles nautiques ; jours | 16 nœuds, sans escale | Port Economics, Management and Policy | est. | R |
| Golfe du Mexique → Japon (méthanier) | Panama / Suez / Cap | 20 / 31 / 34 | jours | 2016 | EIA, Today in Energy n° 26892 | est. | R |
| Asie–Europe, porte-conteneurs médian | Coût d'un aller-retour | 1 M$ par Suez / 1,7 M$ par le Cap | $ | 2024 | CNUCED, RMT 2024 | est. | R (non affiché) |
| Ever Given | Fermeture de Suez | 6 jours (23–29/03/2021) ; 9,6 Md$/jour de marchandises | – | 2021 | Lloyd's List, via Al Jazeera | est. | R |
| Mozambique | – | Non retenu : pas de série PortWatch ni EIA. Il ne figure qu'en ligne de route schématique (les navires déroutés passent généralement au sud de Madagascar). | – | – | – | – | – |

Autres constats :

- **Totaux à ne pas additionner.** Un même pétrolier peut franchir Ormuz, puis Malacca, puis Taïwan. Les totaux par passage ne s'additionnent pas (avertissement de l'EIA).
- **Périmètres différents.** Pour les détroits danois, l'EIA couvre l'ensemble des détroits et PortWatch l'Øresund seul. Le prototype l'affiche.
- **Crise d'Ormuz 2026.** La chronologie vient de Wikipédia (*2026 Strait of Hormuz crisis*, source secondaire) : blocage depuis le 28/02/2026, environ 2 000 navires bloqués selon l'OMI (21/04), Brent jusqu'à 126 $. Elle reste à recouper avec l'OMI, l'UKMTO et l'AIE.

## 4. Recommandations

| Constat | Recommandation | Fichiers | Valeur / complexité | Risques | Critères de validation | Priorité |
|---|---|---|---|---|---|---|
| Les transits PortWatch sont la seule mesure à jour de la crise d'Ormuz. | Rafraîchir le JSON chaque semaine avec l'importeur (tâche planifiée, hors production tant que le fondateur n'a pas validé). | `scripts/flux/importer-portwatch.mjs` | Forte / faible | Quota ArcGIS partagé (les erreurs 429 peuvent durer des heures) | Le JSON indique la date du jour ; le dernier mois est complet. | P1 |
| eia.gov, pancanal.com, suezcanal.gov.eg et unctad.org sont bloqués par le réseau de l'environnement. | Ouvrir ces hôtes, puis recouper toutes les lignes « R ». | – | Forte / faible | – | Chaque ligne R passe en D ou M. | P1 |
| Le JSON PortWatch pèse 1,1 Mo dans `src/`. | Le garder côté serveur (déjà le cas), ou le déplacer vers `data/` lors de l'intégration. | `donnees/` | Faible / faible | – | Aucun octet n'est envoyé au client. | P3 |
| La vue détaillée charge `ne_50m_countries.geojson` (560 Ko gzip), au-dessus du budget de 200 Ko de l'agent 6. | Découper le fond 50m par région, ou passer au moteur commun prévu par l'agent 6. | `globe.ts` | Moyenne / moyenne | – | ≤ 200 Ko par niveau | P2 |
| Il existe un gabarit §4.3 pour une page par passage. | Créer `/passages-maritimes/[slug]` à partir de `passages.ts` une fois les lignes R recoupées. | nouvelle route | Forte (SEO) / moyenne | Contenu sensible (crise d'Ormuz) : dater chaque phrase | Rich Results valide ; « n.d. » au lieu de 0 | P2 |
| Le simulateur est volontairement simple. | Y ajouter un paramètre de consommation de carburant, mais seulement à partir d'une source publiée (OMI, CNUCED). | `Simulateur.tsx` | Moyenne / faible | Fausse précision | Chaque paramètre a sa source affichée. | P3 |

## 5. Fichiers

- Analysés :
  - `src/app/lab/datlas-home-v2/*` (earth.ts, page.tsx, DatlasGlobeScene.ts) ;
  - `src/components/globe/*` ;
  - `src/components/seo/Elements.tsx` et `PlusLoin.tsx` ;
  - `src/app/globals.css`, `tailwind.config.ts`, `next.config.ts`, `src/app/layout.tsx` ;
  - `public/geo/*`.
- Créés :
  - `scripts/flux/importer-portwatch.mjs` ;
  - `src/app/lab/passages-maritimes/` : `page.tsx`, `PassagesLab.tsx`, `Simulateur.tsx`, `globe.ts`, `passages.ts`, `routes.ts`, `sources.ts`, `portwatch.ts`, `lab.module.css`, `donnees/portwatch-mensuel.json` ;
  - `docs/pilotage/qa/captures-lab/passages-maritimes-*.png` (3 captures) ;
  - ce rapport.
- Modifiés : **aucun**. `earth.ts` (projection `project`) et les composants SEO `Elements` et `PlusLoin` sont importés sans modification.

## 6. Tests

- `npx tsc --noEmit` : OK.
- `npm run lint` : **inopérant sur tout le dépôt**. Le script lance `next lint`, retiré de Next 16 (« Invalid project directory … /lint »). Ce défaut existait avant mes changements ; à traiter par l'agent 9 (ESLint en CLI).
- `npm run build` : OK, route `/lab/passages-maritimes` statique (○). Un lien symbolique vers `node_modules` est refusé par Turbopack, d'où un `npm ci` dans le worktree.
- `npm run start -- -p 3202` et Playwright (Chromium) :
  - **bureau 1440×900 et mobile 390×844** : clic sur Ormuz → transition monde → région → détail, fiche « Détroit d'Ormuz » ; filtre Pétrole ; Échap et flèches au clavier ; comparaison Shanghai–Rotterdam ; simulateur (« Utiliser cette part » donne 45 %, soit 33,2 navires déroutés/jour, +8,3 j, 276 navires-jours/jour) ; tableau de 13 lignes ;
  - **mouvement réduit** : transitions instantanées, pas de bouton pause (pas d'animation), aucune erreur propre à la page ;
  - **sans JavaScript** : h1, tableau de 13 lignes et 6 questions de FAQ présents dans le HTML serveur ;
  - **console** : aucune erreur propre à la page. Restent 2 erreurs `_vercel/insights` et `speed-insights` en local, identiques sur `/classements`, et 2 avertissements de préchargement CSS posés par Next (feuilles `.cg` et `.lg` globales). J'ai supprimé le préchargement de l'accueil, qui en ajoutait 10 : fil d'Ariane local et lien « Retour » avec `prefetch={false}`.
- Repli sans WebGL : la page n'utilise **aucun WebGL**. Le globe est en Canvas 2D ; si le contexte 2D manque, un message renvoie au tableau.
- Serveur arrêté.

## Fiche de version expérimentale — « Passages maritimes — Lab »

- **Objectif** : répondre à deux questions : « Combien de navires et de pétrole passent par chaque détroit ? » et « Que coûte un détour ? ».
- **Route** : `/lab/passages-maritimes`. Bandeau « Expérimental », `robots: noindex, nofollow`, hors sitemap et hors menus.
- **Fonctionnalités** :
  - globe 2D orthographique (projection d'`earth.ts`), rotation au glisser et au clavier ;
  - 13 passages cliquables (boutons HTML) ;
  - transition fluide monde → région → détail, avec une échelle en km ;
  - flux en tirets animés dont l'épaisseur est proportionnelle à la valeur du filtre (navires, pétrole, GNL, porte-conteneurs, vraquiers). Le sens n'est indiqué que là où les origines et destinations de l'EIA le permettent. Sinon la flèche est double et la légende le dit ;
  - routes en pointillé déclarées « schématiques » ;
  - panneau statistique par passage : PortWatch 2023, 2025 et dernier mois, répartition par type, courbe mensuelle 2019–2026, EIA, géographie et gabarits, péage, dépendances, alternatives, perturbations, sources ;
  - comparaison d'itinéraires à partir de valeurs publiées uniquement ;
  - simulateur pédagogique : Δj = ΔD ÷ (24 × v), navires-jours = N × p × Δj (loi de Little), formule affichée, comparaison avec la baisse observée par PortWatch ;
  - texte serveur selon le gabarit §4.3 : chiffres clés, définitions et `DefinedTermSet`, tableau HTML, contexte daté, sources (avec la nature de l'accès), « citer », FAQ et `FAQPage`, `Dataset`, `BreadcrumbList`, PlusLoin vers les pays riverains.
- **Accessibilité et performance** :
  - le mouvement réduit coupe les transitions et les flux ; bouton pause des flux (WCAG 2.2.2) ;
  - focus visibles, `aria-live` pour les changements de vue ;
  - en mobile, la fiche passe sous le globe et les étiquettes sont masquées, sauf celle du passage choisi ;
  - la boucle d'animation s'arrête quand la scène est hors écran ou l'onglet masqué.
- **Tests** : voir §6.
- **Conditions d'adoption** :
  1. Recouper les lignes « R ».
  2. Valider la façon de présenter la crise d'Ormuz (fondateur).
  3. Brancher le moteur sur le contrat `Niveau` commun de l'agent 6, ou valider le Canvas 2D comme repli officiel.
  4. Ramener le fond détaillé sous 200 Ko.
  5. Faire un audit RGAA rapide (lecteur d'écran sur le panneau).
  6. Mettre en place une mise à jour hebdomadaire de PortWatch.

## 7. Besoins envers les autres agents

- **Agent 6 (cartographie)** :
  1. Exporter `project` et `View` d'`earth.ts` (ou du futur `src/lib/carto/`) comme API stable : le prototype en dépend.
  2. Fournir un fond 50m découpé par région, ou des tuiles vectorielles, pour la vue détaillée, dans la limite de 200 Ko par niveau.
  3. Le contrat `Niveau` de mon prototype est Monde (zoom 1) → Région (`zoomRegion`) → Détail (`zoomDetail`), centré sur `coord`. Il peut être repris tel quel.
  4. Pour MapLibre, il me faudrait une couche de lignes animées (sens et épaisseur proportionnelle) et des marqueurs HTML accessibles.
  5. Fournir une projection dédiée pour les vues de très près (Bosphore, 700 m de large), car le fond 50m ne résout pas les détroits étroits.
- **Agent 8 (SEO)** : `Citable.tsx` et `Schemas.ts` n'existent pas sur ma branche. J'en ai reproduit l'esprit en local. Il faudra les remplacer à la consolidation.
- **Agent 9 (QA)** : `npm run lint` est cassé sur tout le dépôt (Next 16).
- **Agent principal** : `node_modules` installé par `npm ci` dans le worktree. Il ne faut pas le committer, c'est déjà le cas.

## 8. Décisions nécessitant le fondateur

1. Comment traiter la crise d'Ormuz 2026 sur le site (ton, sources admises, fréquence de mise à jour) ?
2. Ouvrir dans l'environnement les hôtes eia.gov, pancanal.com, suezcanal.gov.eg et unctad.org, pour recouper les sources ?
3. Garder le JSON PortWatch versionné dans le dépôt, ou le régénérer à la construction ?
4. Créer à terme `/passages-maritimes/[slug]` (gabarit §4.3) ?

## Partie C — Extension aux autres flux (faisabilité)

| Flux | Sources ouvertes | Granularité | Faisabilité | Remarques |
|---|---|---|---|---|
| **Aérien (passagers)** | OACI (données payantes pour le détail) ; Eurostat `avia_paoc` / `avia_par_*` (paires d'aéroports de l'UE, gratuit) ; BTS T-100 (États-Unis, gratuit) ; OpenSky Network (trajectoires ADS-B, licence de recherche) ; OurAirports (aéroports, domaine public) | Mensuelle par paire d'aéroports (UE, États-Unis) | **Bonne** pour l'Europe et les États-Unis, **faible** au niveau mondial | Pas de jeu mondial ouvert équivalent à PortWatch. Le fret aérien (IATA) est payant. |
| **Ferroviaire (Chine–Europe, corridor médian)** | Rapports des Chemins de fer chinois et de CR Express (nombre de trains, annonces) ; Eurostat `rail_go_*` (UE) ; Banque mondiale et OCDE-FIT (études du corridor transcaspien) ; données Kazakhstan Temir Zholy (communiqués) | Annuelle, déclarative | **Moyenne** | Chiffres de propagande possibles : à présenter comme « déclarations ». Pas de flux mesuré indépendant. |
| **Gazoducs** | ENTSOG Transparency Platform (flux physiques quotidiens par point d'entrée européen, API ouverte) ; Global Energy Monitor (tracés, CC BY 4.0) ; IEA Gas Trade Flows (gratuit avec inscription) | Quotidienne (UE) ; mensuelle (IEA) | **Très bonne** pour l'Europe | ENTSOG est le meilleur candidat : sens et volume réels, comme pour les détroits. |
| **Oléoducs** | Global Energy Monitor (Global Oil Infrastructure Tracker) ; EIA (capacités de contournement d'Ormuz) | Capacités, rarement des flux | **Moyenne** | Afficher des capacités, pas des flux. |
| **Câbles sous-marins** | TeleGeography Submarine Cable Map (tracés publics, licence CC BY-SA pour le jeu GitHub historique) ; Wikipédia | Tracés et dates, pas de débit | **Bonne** pour la carte, **nulle** pour les volumes | Les ruptures (mer Rouge 2024, Baltique 2023-2024) sont documentées dans la presse. |
| **Terrestre (routier, frontières)** | Eurostat `road_go_*` ; UN Comtrade (mode de transport, partiel) ; Banque mondiale LPI | Annuelle | **Faible** | Les flux transfrontaliers routiers sont mal couverts hors de l'UE. |
| **Commerce par mode (toutes origines)** | UN Comtrade (`motCode` : mer, air, rail, route ; couverture inégale) ; OCDE ITF | Annuelle par paire de pays | **Moyenne** | Utile pour une vue « part maritime du commerce d'un pays ». |

Ordre conseillé : gazoducs (ENTSOG), puis câbles sous-marins (carte), puis aérien UE (Eurostat), puis ferroviaire (déclaratif). Tous peuvent réutiliser le même contrat de niveaux et le même glyphe de flux (`dessinerFlux`).
