# Agent n° 4 — Géopolitique, politique et conflits

Branche : `worktree-agent-abd30938fae88de86` · worktree : `/home/user/datlas/.claude/worktrees/agent-abd30938fae88de86` · rapport du 16 décembre 2026.

## 1. Synthèse

- Le module `/conflits` est un **inventaire éditorial** (68 fiches au 31 octobre 2026), pas une base UCDP. Le dépôt ne contient **aucune donnée UCDP ni ACLED**, alors que la page les cite en mots-clés et en `isBasedOn` du JSON-LD.
- Le jeu enrichi se déclare lui-même « BASE PARTIELLE / NON PRETE A PUBLICATION AUTOMATIQUE » : 52 fiches sur 68 sont des brouillons et 57 présentent un risque éditorial élevé. La page `/conflits` est pourtant indexée et placée dans le sitemap avec une priorité de 0,9.
- **Conventions de frontières non dites.** Les trois fonds Natural Earth du site rattachent la Crimée à la Russie. Le polygone du Maroc recouvre le Sahara occidental. Dans le fond simplifié utilisé par `/conflits`, la ville de Gaza tombe dans le polygone d'Israël.
- **Chaîne d'import cassée.** `conflits:importer`, `conflits:valider` et `conflits:tout` échouent : le chemin du fichier source porte l'ancien nom. Avec le bon chemin, l'import n'est plus idempotent, parce que `enrichi.json` a été retouché à la main.
- Prototype livré : `/lab/geopolitique-v2`, rendu côté serveur et en `noindex`. Il comprend une carte de 8 organisations vérifiées à décembre 2026, deux chronologies typées et sourcées (24 événements) et le tableau des 65 conflits actifs en 2025 selon UCDP 26.1. Tous les contrôles passent : tsc, eslint, build, 30 vérifications de données et Playwright sur bureau et sur mobile.

## 2. Travaux réellement effectués

1. Lecture de la charte, de `docs/conflits/README.md` et de `COUVERTURE.md`, puis du code de `src/app/conflits`, `src/components/conflits`, `src/data/conflits` et `scripts/conflits`.
2. Exécution des scripts sans effet hors du worktree : `conflits:valider` (échec à l'étape d'idempotence), `conflits:tester-connecteurs` (6/6), `conflits:tester-fusion` (8/8). L'import a été relancé une fois avec le chemin corrigé en argument, puis `enrichi.json` a été restauré par `git checkout`. Aucun accès à Supabase.
3. Tests de point dans polygone sur les trois fonds GeoJSON du site : Crimée, Donbass, Cachemire, Aksai Chin, Sahara occidental, Gaza, Golan, Kosovo, Taïwan, Abkhazie, Ossétie du Sud, Haut-Karabakh, Somaliland, Transnistrie, Nord de Chypre.
4. Téléchargement des CSV officiels UCDP 26.1 depuis ucdp.uu.se/downloads : ACD et Battle-Related Deaths au niveau du conflit. L'API UCDP demande un jeton, elle n'a pas été utilisée. Les fichiers sont gardés hors du dépôt, avec empreinte SHA-256. Un JSON reproductible a été extrait par script.
5. Vérification des listes de membres à décembre 2026. Les sites officiels (nato.int, asean.org, au.int, odkb-csto.org…) étaient bloqués par le proxy. Les listes ont donc été recoupées sur les pages Wikipédia du 15 décembre 2026 et sur des dépêches datées.
6. Construction du prototype, d'un script d'extraction et d'un script de contrôle. Build et tests Playwright dans le worktree.
7. Ajout tardif : intégration du gabarit SEO §4.3 de l'agent 8 (`ChiffresCles`, `Citer`) par **copie** de `Citable.tsx` dans le dossier du prototype.

## 3. Constats vérifiés (avec preuves)

### 3.1 Fonctionnement et sources du module existant
- `src/app/conflits/page.tsx` sert de coquille serveur (métadonnées, JSON-LD, un paragraphe `sr-only`). Tout le reste est dans `ConflitsPage.tsx`, qui porte `"use client"` (ligne 1) et contient le globe, le panneau et les fiches. Le h1 et les fiches sont donc rendus par un composant client. Les noms des fiches ne figurent ni dans le HTML ni dans le RSC de `/conflits` : un grep de « Arménie–Azerbaïdjan » dans `.next/server/app/conflits.html` et `.rsc` donne 0.
- Il y a trois couches de données : l'inventaire (68 fiches), les dossiers locaux et l'enrichissement importé, fusionnées par `fusion.ts`. L'enrichissement porte le statut `BASE PARTIELLE / NON PRETE A PUBLICATION AUTOMATIQUE` (`enrichi.json › statut`). `data/sources/conflits/LIRE_AVANT_IMPORT_Vizualize.md:19,71` précise que « seuls ceux marqués documenté_sur_source_consultee peuvent être envisagés pour publication ».
- **Point signalé par l'agent 1, confirmé et précisé.** Il n'existe pas 68 URL indexées : aucune route `/conflits/[id]` n'existe. En revanche, `/conflits` est en `index` et figure dans le sitemap avec une priorité de 0,9 (`src/app/sitemap.ts:47`). Sa description annonce des « Fiches sourcées ». Le contenu des 68 fiches, brouillons compris, est livré à tous les visiteurs dans le JavaScript.
- `page.tsx:15` place `"UCDP", "ACLED"` dans les mots-clés et `page.tsx:37-40` déclare `isBasedOn: UCDP, ACLED`, alors qu'aucune donnée de ces deux bases n'est dans le dépôt : `public/conflits/historique/` n'existe pas et le README dit « vide ».
- Fraîcheur : inventaire et date d'arrêt au 31 octobre 2026, environ 6 semaines au 16 décembre. Les chiffres de dates postérieures sont refusés par le validateur.

### 3.2 Scripts
- `scripts/conflits/importer-enrichissement.mjs:22` lit `data/sources/conflits/Datlas_Conflits_Enrichis_2026-10-31.json`, mais le fichier présent s'appelle `Vizualize_Conflits_Enrichis_2026-10-31.json`. Résultat : ENOENT, et `conflits:valider` plante à l'étape « Idempotence » (valider.mjs:114). Tous les autres contrôles passent.
- Avec le bon chemin, l'import réécrit `enrichi.json` avec 52 écarts mot à mot : le nom du fichier source, et des tirets « — » au lieu de « , ». Le fichier commité a donc été retouché après l'import, et un nouvel import écraserait ces corrections.
- `npm run lint` (`next lint`) ne fonctionne plus sous Next 16 : la commande est interprétée comme un répertoire « lint ». Le dépôt n'a pas d'`eslint.config.*`. Pour le prototype, eslint a été lancé avec une configuration temporaire fondée sur `eslint-config-next` (core-web-vitals et typescript), placée dans le dossier de travail temporaire.

### 3.3 Territoires contestés (fonds `public/geo/*.geojson`, Natural Earth)
| Lieu testé | 50m | 50m simplifié (utilisé par /conflits) | 110m |
|---|---|---|---|
| Simferopol, Sébastopol (Crimée) | Russia | Russia | Russia |
| Donetsk | Ukraine | Ukraine | – |
| Laâyoune, Dakhla (Sahara occ.) | Morocco | Morocco (Dakhla : aucun) | Morocco |
| Gaza (ville) | Palestine | **Israel** | aucun |
| Golan | Israel | Israel | Israel |
| Srinagar / Gilgit / Aksai Chin | India / Pakistan / China | idem | – |
| Pristina, Taipei, Hargeisa, Nicosie-Nord | Kosovo, Taiwan, Somaliland, N. Cyprus | idem | – |
| Soukhoumi, Tskhinvali, Stepanakert, Tiraspol | Georgia, Georgia, Azerbaijan, Moldova | idem | – |

- Le polygone « Ukraine » s'arrête à 45,23° N alors que la Crimée descend à 44,39° N. La Crimée est donc coloriée comme russe sur le globe de `/conflits` et sur les autres globes du site. Aucune convention n'est affichée.
- Le polygone « Morocco » descend à 21,42° N et recouvre « W. Sahara » : le rendu dépend de l'ordre de dessin.
- `src/data/conflits/pays.ts` rattache « bande de Gaza » et « Cisjordanie » à Palestine, ce qui est cohérent avec le droit international. Mais avec le fond simplifié, Gaza n'est pas coloriée.
- **Neutralité.** Les catégories du module (conflit armé, violences armées, tension) sont présentées comme des catégories et non comme un score, ce qui est bien. Il manque une page ou un encart sur les conventions de frontières.

### 3.4 Couverture comparée à UCDP 26.1 (année 2025)
- UCDP recense 65 conflits étatiques actifs, dont 13 de plus de 1 000 morts au combat, soit 153 643 morts au combat en estimation centrale.
- J'ai rapproché 52 de ces conflits de 43 fiches. Restent sans fiche Datlas : Kenya–Al-Shabaab, Rwanda–FDLR, Angola–FLEC (Cabinda), Inde–CPI-maoïste, Inde–UNLFW, Inde–insurgés du Cachemire, Mozambique–Naparama, Nigeria–IPOB, Afghanistan–NRF, Yémen–STC, Pakistan–EI, Syrie–EI, Israël–Yémen.
- Les fiches VIZ-C-022 (Tigré) et VIZ-C-030 (Ituri), classées « Conflit armé », n'ont pas d'équivalent étatique actif dans UCDP 2025. Hypothèse : elles relèvent du jeu non étatique d'UCDP, non vérifié ici.
- Codage UCDP à signaler aux lecteurs : le pouvoir de Sanaa (Houthis) est codé « Government of Yemen (North Yemen) » dans les conflits 16099, 16470 et 230.

### 3.5 Erreurs factuelles
Je n'ai pas fait de relecture factuelle des 68 fiches : elle demande un travail éditorial au cas par cas. Je n'ai relevé aucune erreur dans les 5 fiches les plus complètes. Les événements de 2026 postérieurs à ma base de connaissances n'ont pas pu être contrôlés. **Hypothèse à valider** : VIZ-C-061 (« crise post-intervention américaine » au Venezuela) et VIZ-C-005 (conflit États-Unis–Israël–Iran en 2026) portent sur des faits récents qui demandent une relecture renforcée.

## 4. Recommandations

| # | Constat | Recommandation | Justification / sources | Fichiers | Valeur · complexité · risques | Validation | Priorité |
|---|---|---|---|---|---|---|---|
| R1 | Base « non prête à publication » sur une page indexée et en priorité 0,9 | Option A : `noindex` sur `/conflits` jusqu'à la relecture. Option B : n'afficher que les fiches « documenté » et marquer les autres « brouillon » de façon visible. Retirer « Fiches sourcées » de la description. | enrichi.json statut ; LIRE_AVANT_IMPORT:19,71 ; sitemap.ts:47 | page.tsx, sitemap.ts, ConflitsPage.tsx | réputation : forte · faible · perte de trafic (A) | le statut affiché correspond au statut des données | **P0** (décision du fondateur) |
| R2 | isBasedOn UCDP/ACLED sans données | Retirer ACLED. Garder UCDP seulement après l'import réel (R4). | page.tsx:15,37-40 | page.tsx | moyenne · très faible | JSON-LD exact | P1 |
| R3 | Crimée russe, Maroc qui recouvre le Sahara, Gaza absente sans aucune convention affichée | Adopter la méthode du prototype : Crimée détachée et hachurée, Sahara dessiné par-dessus, hachures et notes de statut. Publier une page « Conventions cartographiques ». Corriger la géométrie de Gaza dans le fond simplifié. | §3.3 ; AG ONU 68/262 | public/geo (via staging), composants globe | forte · moyenne · sujet sensible | tests de point dans polygone dans la CI | **P0** |
| R4 | Aucune donnée UCDP dans le dépôt | Importer ACD, BRD et GED 26.1 (CC BY 4.0) avec `extraire-ucdp.mjs` ou `importer-ucdp.mjs`. Faire relire la table de correspondance proposée (52 liens). | ucdp.uu.se/downloads | data/, src/data/conflits | forte · faible | `verifier.ts` vert | P1 |
| R5 | Import cassé et non idempotent | Corriger le chemin par défaut. Reporter les retouches manuelles dans la source ou dans des règles d'import. | importer-enrichissement.mjs:22 | scripts/conflits | moyenne · faible | `conflits:tout` vert | P1 |
| R6 | `npm run lint` hors service | Ajouter `eslint.config.mjs` (flat config next) et changer le script en `eslint .` | Next 16 a supprimé `next lint` | package.json | moyenne · faible · nouvelles alertes possibles | lint vert | P1 (agent 9) |
| R7 | Fiches non adressables, contenu seulement côté client | Créer des routes `/conflits/[slug]` statiques rendues côté serveur, avec le gabarit §4.3 de l'agent 8, et ne publier que les fiches relues. | §3.1 | nouvelles routes | forte · moyenne | HTML lisible sans JS | P2 |
| R8 | Pôle géopolitique (voir partie C) | Adopter le prototype après validation des listes sur les sites officiels. | §6 | /lab/geopolitique-v2 | forte · moyenne | conditions d'adoption (§6) | P2 |
| R9 | Couverture | Ajouter les conflits UCDP sans fiche (§3.4) et revoir la catégorie de VIZ-C-022 et VIZ-C-030. | §3.4 | inventaire (staging) | moyenne · moyenne | relecture | P3 |

## 5. Partie B — Bases de référence

Les licences marquées « à vérifier » n'ont pas pu être relues sur le site de l'éditeur, bloqué par le proxy.

| Base | URL | Licence / réutilisation | Accès | Fréquence | Limites |
|---|---|---|---|---|---|
| UCDP (ACD, BRD, GED, non étatique, unilatéral) | ucdp.uu.se/downloads | **CC BY 4.0**, attribution « UCDP » et citation de l'article annuel | CSV/XLSX libres ; API `ucdpapi.pcr.uu.se` **avec jeton** | annuelle (x.1, au printemps), GED Candidate mensuelle (préliminaire) | seuil de 25 morts ; morts au combat seulement ; codage des acteurs propre à UCDP |
| ACLED | acleddata.com | **restrictive** : compte obligatoire ; redistribution des données brutes interdite ou encadrée ; usage commercial soumis à licence (à vérifier) | API avec clé | hebdomadaire | ne pas republier les événements ; ne pas l'annoncer comme source sans accord |
| SIPRI Military Expenditure | sipri.org/databases/milex | consultation libre, citation exigée ; republication intégrale soumise à autorisation (à vérifier) | XLSX | annuelle (avril) | séries en dollars constants révisées chaque année |
| SIPRI Arms Transfers | sipri.org/databases/armstransfers | idem | requêtes en ligne, CSV | annuelle (mars) | unité TIV (volume, pas valeur marchande) |
| Correlates of War — Formal Alliances v4.1 | correlatesofwar.org | libre avec citation | CSV | figée (1816–2012) | n'est plus à jour ; ATOP 5.1 (jusqu'en 2018) plus fin |
| Adhésions aux organisations (ONU, UE, UA, ASEAN, OTAN, OTSC, OCS, BRICS, G20) | sites officiels ; COW IGO v3 (jusqu'en 2014) | faits publics ; citer le site officiel | pages HTML (pas d'API) | au fil des adhésions | à maintenir à la main avec date de vérification (méthode du prototype) |
| Sanctions : OFAC SDN | ofac.treasury.gov | domaine public (gouvernement fédéral américain) | XML/CSV | quotidienne | listes de personnes, pas des régimes de sanctions |
| Sanctions : UE (liste consolidée, EU Sanctions Map) | data.europa.eu, sanctionsmap.eu | réutilisation libre avec mention (à vérifier) | XML/CSV | continue | la carte n'offre pas d'export structuré |
| Sanctions : ONU (liste consolidée du Conseil de sécurité) | un.org/securitycouncil | libre | XML | continue | — |
| GSDB (Global Sanctions Data Base) | globalsanctionsdatabase.com | gratuite pour la recherche, sur demande (à vérifier) | fichier | irrégulière (jusqu'en 2023) | décalage d'environ 2 ans |
| V-Dem | v-dem.net | **CC BY-SA 4.0** (le partage à l'identique s'impose aux données dérivées) | CSV, R | annuelle (mars) | indices composites ; incertitude publiée |
| Polity5 | systemicpeace.org | libre, citation | XLS | **arrêtée en 2018** | à ne pas présenter comme actuelle |
| EIU Democracy Index | eiu.com | **propriétaire** | rapport | annuelle | ne pas reprendre les scores sans licence |
| Freedom House | freedomhouse.org | réutilisation avec attribution, conditions non commerciales à vérifier | XLSX | annuelle | — |
| Élections : IFES ElectionGuide, International IDEA (Voter Turnout) | electionguide.org, idea.int | consultation libre ; licence des données à vérifier | pages, XLSX (IDEA) | continue | — |
| Réfugiés : HCR, Refugee Data Finder | api.unhcr.org/population/v1 | **CC BY 4.0** | API ouverte | semestrielle | stocks, pas flux |
| Déplacés internes : IDMC, GIDD | internal-displacement.org | gratuit, clé d'API ; conditions à vérifier | API | annuelle (mai) | méthodes nationales hétérogènes |
| Dépendances énergétiques | Eurostat `nrg_ti_*` / `nrg_te_*`, UN Comtrade (SH 2709, 2711, 2701), Energy Institute Statistical Review, OWID energy | Eurostat et OWID : réutilisation libre (CC BY) ; Comtrade : conditions d'usage ; EI : citation | API (Eurostat, Comtrade), CSV | annuelle ou mensuelle | les données de l'AIE sont propriétaires : à éviter |
| Gouvernance (Banque mondiale, WGI) | api.worldbank.org | CC BY 4.0 | API | annuelle | estimations avec erreur type |

## 6. Partie C — Architecture du pôle Géopolitique

**Objets éditoriaux**
- **Fiche conflit** (`/geopolitique/conflits/[slug]`) : résumé daté, chiffres clés typés, chronologie typée, acteurs, données UCDP par année, carte des lieux, sources, encart « statut de la fiche » (brouillon, relue, publiée).
- **Fiche pays** : enrichit `/pays/[slug]` avec un onglet géopolitique : appartenances avec dates, conflits liés, régime (V-Dem), sanctions, réfugiés et déplacés, dépendances énergétiques, et des liens vers les données économiques du site (PIB, dette, commerce).
- **Fiche phénomène** : terrorisme jihadiste au Sahel, détroits, sanctions contre la Russie. Elle relie plusieurs conflits et pays, avec une carte d'enjeux.
- **Organisation** : membres datés, statuts particuliers, source et date de vérification. C'est le modèle de `organisations.ts`.

**Règles transversales**
1. Chaque énoncé porte un type parmi quatre : fait établi, estimation (source, version, fourchette), revendication (« selon X »), contesté (versions des parties). Le prototype l'applique et le validateur le contrôle.
2. Les conventions cartographiques sont écrites sur chaque carte : de quel fond il s'agit, quelles frontières de fait, et ce qui est hachuré. Un territoire contesté n'est jamais colorié comme appartenant à une partie sans note.
3. Méthode de mise à jour : UCDP chaque année au printemps, avec le script d'extraction et l'empreinte du fichier ; organisations dès qu'une adhésion change, avec un contrôle trimestriel ; chronologies au fil de l'eau, une source par événement, en remplaçant le relais Wikipédia par la source primaire. Une absence reste `null` et ne devient jamais 0.
4. Un statut éditorial par fiche commande l'indexation : `brouillon` donne noindex et un bandeau, `relue` donne index.

## 7. Fiche de version expérimentale

| Champ | Contenu |
|---|---|
| Nom | Géopolitique V2 — Test (expérimental) |
| Route | `/lab/geopolitique-v2` (noindex, nofollow ; hors sitemap ; aucun lien depuis les menus) |
| Objectif | Montrer un pôle géopolitique sourcé, indexable une fois validé, qui distingue la nature de chaque information |
| Différences avec /conflits | Rendu serveur (le texte, le SVG de la carte, la chronologie et le tableau sont dans le HTML) au lieu d'une page entièrement cliente ; données UCDP réelles (26.1) au lieu d'un inventaire éditorial seul ; conventions de frontières écrites ; types d'information explicites |
| Fonctionnalités ajoutées | Carte de 8 organisations (OTAN 32, UE 27, OTSC 6, OCS 10, BRICS 10 + 1 ambigu, ASEAN 11, UA 55, G20 19) avec dates d'adhésion, statuts (suspendu, gelé, ambigu), territoires rattachés et contestés hachurés, Crimée détachée ; chronologies Russie–Ukraine (14 événements) et Soudan (10), filtrables par nature ; tableau HTML des 65 conflits avec la mention « Estimation UCDP, version 26.1 », fourchette et lien vers la fiche Datlas ; Chiffres clés et Citer (gabarit de l'agent 8) ; définitions, conventions, sources |
| Ce qui est remplacé dans le prototype | Rien dans le site. Dans le prototype, le globe Three.js est remplacé par une carte SVG plate en projection Equal Earth calculée côté serveur, sans dépendance |
| Avantages | Lisible sans JS et indexable plus tard ; neutralité explicite ; données reproductibles (script, SHA-256) ; contrôles automatiques ; thème clair et nuit hérités de `.cg` |
| Inconvénients | HTML de 568 Ko (136 Ko gzip) : le tracé SVG est présent à la fois dans le HTML et dans le RSC ; listes d'organisations recoupées sur Wikipédia faute d'accès aux sites officiels ; chronologies sourcées par Wikipédia (relais) ; `Citable.tsx` recopié (doublon à supprimer à la fusion) |
| Tests | `npx tsc --noEmit` OK ; eslint (configuration next temporaire) OK ; `npm run build` OK (728 pages, route statique ○) ; `npx tsx scripts/lab-geopolitique/verifier.ts` : 30+ contrôles OK ; Playwright avec chromium, bureau 1440 et iPhone 13 : bandeau visible, `noindex, nofollow`, 5 chiffres clés, Citer présent, 43 zones allumées pour l'OTAN (32 + 3 territoires + 8 contestés), changement d'organisation, filtre (Ukraine : 14 → 3 revendications), onglet Soudan (10), tableau de 65 lignes, pas de débordement horizontal, **0 erreur console propre à la page** |
| Bruit constaté (préexistant) | 404 de `/_vercel/insights` et `/_vercel/speed-insights` en local, venant du layout racine (`Mesure.tsx`, Analytics) et présents aussi sur `/conflits` ; sur mobile, avertissements « CSS preload not used » sur des feuilles globales |
| Conditions d'adoption | 1) recontrôle des 8 listes sur les sites officiels ; 2) sources primaires à la place des relais Wikipédia ; 3) validation par le fondateur de la convention Crimée et territoires contestés ; 4) relecture de la table de correspondance UCDP ↔ fiches ; 5) import des données UCDP dans `data/` via staging ; 6) retrait du `noindex` et ajout au sitemap seulement après ces étapes ; 7) remplacer la copie de `Citable.tsx` par l'import de l'original |

## 8. Fichiers

**Analysés** : `src/app/conflits/page.tsx`, `src/components/conflits/*` (5), `src/data/conflits/*` (14), `scripts/conflits/*` (11), `docs/conflits/*`, `data/sources/conflits/*`, `public/geo/*.geojson` (3), `src/app/sitemap.ts`, `src/app/layout.tsx`, `src/components/concept/pieces.tsx`, `src/components/legal/*`, `globals.css`, `tailwind.config.ts`, `next.config.ts`.

**Créés** :
- `src/app/lab/geopolitique-v2/page.tsx`
- `src/components/lab-geopolitique/{CarteOrganisations.tsx, Chronologie.tsx, Citable.tsx (copie), carte.ts, chronologies.ts, organisations.ts, ucdp.ts, geopolitique.module.css, donnees/ucdp-261-actifs.json}`
- `scripts/lab-geopolitique/{extraire-ucdp.mjs, verifier.ts}`
- ce rapport

**Modifiés** : aucun. `enrichi.json` a été réécrit par le test d'import puis restauré à l'identique.

## 9. Tests réalisés et résultats
Voir le §7. Pour les scripts existants : `conflits:valider` s'arrête sur l'idempotence (ENOENT), `tester-connecteurs` passe (6/6), `tester-fusion` passe (8/8). `npm run lint` est inutilisable.

## 10. Besoins envers les autres agents
- **Agent 8 (SEO)** : brancher le prototype sur les vrais `Citable.tsx` et `Schemas.ts` à la fusion, et ajouter `schemaGlossaire` et `Dataset` quand la page sera indexable.
- **Agent 9 (qualité)** : configuration ESLint (R6) et correction du chemin d'import (R5) dans l'arbre principal.
- **Agent 1** : arbitrer avec le fondateur R1 (indexation de `/conflits`).
- **Agent cartographie / globe** : adopter la convention des territoires contestés (R3) dans `GlobeCompact` et les autres globes, qui utilisent les mêmes fonds.

## 11. Décisions nécessitant le fondateur
1. `/conflits` : passer en `noindex` ou filtrer les brouillons tant que la base est « non prête à publication » (R1).
2. Convention cartographique officielle de Datlas : Crimée détachée et hachurée, territoires contestés hachurés avec note, fond Natural Earth de fait (R3).
3. Faire entrer ou non les données UCDP (CC BY 4.0) dans `data/`, et adopter ou non la table de correspondance proposée (R4).
4. ACLED : ne pas l'utiliser, ou ouvrir un compte et une licence.
5. Traitement des statuts ambigus dans l'affichage public : Arabie saoudite aux BRICS, Arménie à l'OTSC, suspensions à l'UA.
