# Agent n°6 · Cartographie, animations et expérience utilisateur

Vague 1 : audit et conception. Aucun fichier existant du site n'a été modifié. Date : 15/12/2026.

---

## 1. Synthèse

1. Le site compte **4 moteurs cartographiques** pour 9 points d'usage : (a) `GlobeExplorer` (Three.js, sphère texturée en relief), utilisé partout via `GlobeCompact` ; (b) `InteractiveGlobeIcons` (Three.js, globe en points) pour l'accueil et Test ; (c) un projecteur orthographique Canvas 2D maison (`lab/datlas-home-v2/earth.ts`) ; (d) `react-simple-maps` (SVG, d3-geo) pour les 31 cartes d'articles. S'y ajoutent **3 fonds de pays** et **3 conventions lat/lon→XYZ** différentes.
2. **P0, vérifié** : sans WebGL, **/conflits, /ressources, /economie et /demographie ne s'affichent plus du tout** (« This page couldn't load »). `GlobeCompact` ne vérifie pas WebGL, et `new THREE.WebGLRenderer` lève une exception non rattrapée (`GlobeExplorer.tsx:328`).
3. **P1, vérifié** : les **31 cartes `map-highlight` des articles sont entièrement grises**. Sur 177 pays, 177 restent en `var(--surface)`. La jointure attend `ADM0_A3`, alors que le TopoJSON ne fournit qu'un code ISO numérique (`ArticleWorldMap.tsx:109`).
4. **P1, vérifié** : chaque globe compact télécharge **4,1 Mo d'images** (relief-h 444 Ko, 4k 618 Ko, 8k 3 Mo), y compris sur téléphone. La texture 8k n'est exclue ni sur mobile ni en mode compact. Une fois décodée, elle occupe environ 128 Mo de mémoire graphique, et l'accueil la charge sans que l'on ait défilé (minuterie de 2,2 s).
5. **P1, vérifié** : le canevas du globe compact reçoit le focus sans aucun indicateur visible (`outline: none` en ligne). Les légendes, qui contiennent l'échelle et la mention « Indisponible », sont `aria-hidden`. La carte d'article crée 177 arrêts de tabulation sans nom.
6. Le globe compact redessine à chaque image (≈ 74 000 sommets déplacés, 2 passes) même immobile. C'est un coût constant pour la batterie.
7. Conception : un **système d'échelle unifié** sur **MapLibre GL JS v5**, avec projection globe et passage continu à Mercator, licence BSD-3, **sans tuiles payantes** (sources GeoJSON statiques et, en option, OpenFreeMap ou PMTiles auto-hébergé). **d3-geo** sert de moteur 2D pour le SVG statique et le repli sans WebGL. Three.js reste réservé aux scènes éditoriales (accueil).
8. Première « Globe V2 — Test » recommandée : `/lab/globe-v2`, parcours **Monde → Europe → France → régions NUTS 2 → fiche région** (PIB/hab Eurostat `nama_10r_2gdp`), avec **repli SVG et vue tableau**. Elle est construite à partir du même contrat de niveaux que l'agent 5 (passages maritimes).
9. Le §4 détaille 11 expériences proposées. Le §4.4 liste 14 corrections additives, avec diff, fichier:ligne et risque.

---

## 2. Travaux réellement effectués

- Lecture de la charte et du README de `lab/datlas-home-v2`.
- Lecture du code de tous les composants cartographiques : `src/components/globe/**`, `explorer/**`, `conflits/ConflitsPage.tsx`, `ressources/RessourcesPage.tsx`, `concept/GlobeEco.tsx`, `concept/GlobeDemographie.tsx`, `concept/ouverture.tsx`, `analyses/GlobesCarrousel.tsx`, `analyses/AnalysesPage.tsx`, `analyses/PageAccueil.tsx`, `lab/datlas-home-v2/*`, `articles/ArticleWorldMap.tsx`, `compte/GlobePerso.tsx`, `essais/TableauDeBord.tsx`, ainsi que les graphiques de `comparer`, `dettes` et `ressources/article`.
- Inventaire des ressources de `public/` (textures, GeoJSON, TopoJSON) et comparaison des noms de pays entre les trois fonds.
- Lancement de `next dev -p 3106` (PID 2917, arrêté à la fin avec ses enfants 2929 et 2930). Aucun `build`.
- Playwright (Chromium 1243, rendu logiciel SwiftShader) :
  - 10 pages en bureau (1440×900) et en mobile (iPhone 13, DPR forcé à 1) : temps de chargement, images par seconde sur 3 s, octets transférés, nœuds DOM, tas JS, erreurs console ;
  - test sans WebGL (`--disable-webgl --disable-3d-apis`) ;
  - focus clavier du globe et nombre de tabulations pour l'atteindre ;
  - longues tâches lors d'un changement d'indicateur ;
  - inspection des remplissages de la carte d'article ;
  - `prefers-reduced-motion`.
- 23 captures dans `docs/pilotage/qa/captures-ux/`.

---

## 3. Constats vérifiés

### 3.1 Inventaire des visualisations cartographiques

| # | Composant | Techno | Où | Données affichées | Question à laquelle il répond |
|---|---|---|---|---|---|
| A | `explorer/GlobeExplorer.tsx` (1 072 l.) via `explorer/GlobeCompact.tsx` | Three.js, sphère `SphereGeometry(1, 384, 192)` en compact (512×256 sinon), déplacement par `relief-h.jpg`, texture relief 4k puis 8k (16k hors compact), voile de pays peint en Canvas 2D 4096×2048, frontières en `LineSegments` drapées | /economie (`GlobeEco`), /demographie (`GlobeDemographie`), /conflits, /ressources, carrousel de l'accueil, /compte (`GlobePerso`), /essais/tableau-de-bord | Choroplèthe par pays (rampe de 6 classes), repères d'événements et arcs (Conflits), contour du pays choisi | « Quelle valeur pour ce pays, comparée aux autres ? » Oui pour Économie, Démographie et Ressources. Conflits : « où ? » oui, « combien et quelle gravité ? » non (catégories seulement, et c'est assumé dans la légende). |
| B | `globe/InteractiveGlobeIcons.tsx` (635 l.) | Three.js, nuage de points (9 000 à 46 000 échantillons, masque terre 1024×512), badges DOM projetés à chaque image | Accueil (hero), `/lab/datlas-home-v2` | Trois chiffres mondiaux posés sur la sphère | Aucune question cartographique : c'est un décor. Les chiffres ne sont pas liés à leur position. Le README le reconnaît (« les points ne représentent pas des valeurs locales »). |
| C | `lab/datlas-home-v2/earth.ts` + `DatlasGlobeScene.ts` | Projection orthographique Canvas 2D maison (calée sur la caméra de B), colonnes `relief.ts`, liaisons et passage maritime schématiques | `/lab/datlas-home-v2` | PIB de 5 pays en colonnes, 4 à 6 liaisons de villes, tracé Suez/Bab el-Mandeb | Récit, pas analyse. Tracés « schématiques » déclarés. |
| D | `articles/ArticleWorldMap.tsx` | `react-simple-maps` 3.0 (SVG, d3-geo v2), `world-110m.json` (TopoJSON) | 31 sections `map-highlight` (économie 7, épidémies 8, politique 7, militaire 5, empires 4) | Pays colorés par classe | **Aucune** aujourd'hui, car tout est gris (voir 3.3). |

Hors carte (graphiques) : `comparer/ComparerPage.tsx` (courbe SVG et radar `role="img"`), `concept/EvolutionCourbe.tsx` (`aria-hidden`), `ressources/Courbes.tsx`, `ressources/article/Graphes.tsx`, `dettes/*` (tableaux HTML, bon point pour l'accessibilité). `/pays/[slug]` et `/dette-publique` n'ont aucune carte.

**Combien de globes ?** Il y a **2 moteurs WebGL** (A et B), **1 projecteur 2D** (C) et **1 moteur SVG** (D). A et B dupliquent la caméra, les écouteurs, la boucle et le nettoyage. B et C dupliquent la même projection (`earth.ts:7` : « Même perspective que la caméra de InteractiveGlobeIcons »). Les fonds aussi sont en triple : `world-110m.json` (108 Ko, TopoJSON), `ne_110m_admin_0_countries.geojson` (436 Ko) et `ne_50m_countries.simplified.geojson` (181 Ko). Vérifié : les deux fonds 110m ont exactement les mêmes 177 noms, et le 50m en compte 231. Les conventions de coordonnées sont elles aussi en triple : `versXYZ` (A), `latLonTo3D` (B, avec θ = lon+180) et `project` (C).
**Mutualisation possible** : un module `src/lib/carto/` (projection, chargement des fonds, jointure de noms, échelles de couleur, légende accessible) peut servir A, C, D et les futurs prototypes. Le moteur A est déjà mutualisé par `GlobeCompact`, ce qui est une bonne décision. B devrait rester une scène éditoriale distincte.

Ressources probablement inutilisées (hypothèse, à confirmer par l'agent 9 ; **ne rien supprimer**) : `public/explorer/relief-16k.jpg` (8,1 Mo, chargé seulement si `!compact`, or aucun appel ne passe `compact={false}`), `public/explorer/rivieres.json` (417 Ko) et `points.json` (96 Ko). Aucune référence à ces deux JSON dans `src/` hors commentaires de `data/explorer/couches.ts`.

### 3.2 Mesures (dev, Chromium headless, rendu GPU logiciel)

Avertissements : en mode dev, le JS n'est pas minifié et le HMR est compté, donc seules les **comparaisons entre pages** ont un sens. Le rendu SwiftShader est logiciel : les images par seconde sous-estiment fortement un vrai GPU, mais classent bien les scènes par coût. `maxTextureSize` vaut 8192 ici. Un iPhone 13 réel annonce 16384, donc la 8k s'y charge aussi.

| Profil | Page | load (ms) | img/s | JS (Ko) | images (Ko) | JSON/geo (Ko) | total (Ko) | canvas | nœuds DOM | tas (Mo) |
|---|---|---|---|---|---|---|---|---|---|---|
| bureau | / | 797 | 29 | 1256 | **4083** | 206 | 5719 | 2 | 1780 | 45 |
| bureau | /lab/datlas-home-v2 | 594 | 35 | 1256 | 0 | 144 | 1563 | 2 | 797 | 40 |
| bureau | /economie | 651 | 46 | 1402 | **4083** | 425 | 6179 | 1 | 1920 | 65 |
| bureau | /demographie | 606 | **4** | 1397 | **4083** | **1006** | 6645 | 1 | 1394 | 73 |
| bureau | /conflits | 801 | **4** | 1327 | **4083** | 62 | 5732 | 1 | 1527 | 45 |
| bureau | /ressources | 556 | **5** | 1407 | **4083** | 135 | 5858 | 1 | 2871 | 45 |
| bureau | /comparer | 644 | 10 | 817 | 0 | **1308** | 2353 | 0 | 1102 | 17 |
| bureau | /pays/france | 429 | 60 | 767 | 0 | 0 | 908 | 0 | 498 | 14 |
| bureau | /dette-publique | 363 | 61 | 767 | 0 | 0 | 919 | 0 | 941 | 17 |
| bureau | /articles/pib-par-pays-2025… | 2781* | 60 | 1037 | 0 | 38 | 1259 | 0 | 1240 | 30 |
| mobile | / | 509 | 60 | 1256 | **4083** | 206 | 5719 | 2 | 1780 | 45 |
| mobile | /lab/datlas-home-v2 | 477 | 60 | 1256 | 0 | 144 | 1563 | 2 | 797 | 36 |
| mobile | /economie | 654 | 8 | 1402 | **4083** | 425 | 6151 | 1 | 1918 | 69 |
| mobile | /demographie | 381 | 8 | 1397 | **4083** | 1006 | 6645 | 1 | 1392 | 69 |
| mobile | /conflits | 388 | 9 | 1327 | **4083** | 62 | 5704 | 1 | 1525 | 45 |
| mobile | /ressources | 379 | 9 | 1407 | **4083** | 135 | 5858 | 1 | 2860 | 45 |
| mobile | /comparer | 494 | 60 | 817 | 0 | 1308 | 2353 | 0 | 1102 | 17 |
| mobile | /pays/france | 545 | 60 | 767 | 0 | 0 | 908 | 0 | 498 | 14 |
| mobile | /dette-publique | 491 | 60 | 767 | 0 | 0 | 919 | 0 | 941 | 15 |
| mobile | /articles/pib-par-pays-2025… | 522 | 61 | 1037 | 0 | 38 | 1259 | 0 | 1240 | 25 |

\* La première visite inclut des images Wikimedia, bloquées par le réseau du bac à sable. L'erreur 500 sur `/_next/image?url=…wikimedia…` est liée à l'environnement, ce n'est pas un bug.

Lecture des mesures :
- **Le globe compact (A) est la scène la plus coûteuse** : 4 à 9 img/s en rendu logiciel, contre 29 à 60 pour le globe en points (B). Une scène immobile coûte autant qu'une scène animée, car la boucle appelle `renderer.render` à chaque image (`GlobeExplorer.tsx:982`), sans test de changement.
- **4,1 Mo d'images par page à globe**, mobile compris. `GlobeExplorer.tsx:339` charge la 8k dès que `maxTex >= 8192`. Seule la 16k est filtrée (`:338`). Une texture 8192×4096 RGBA représente environ 128 Mo, et ≈ 170 Mo avec les mipmaps, ce qui expose iOS Safari à une perte de contexte.
- **L'accueil charge le globe du carrousel et ses 4,1 Mo sans défilement** : `usePretGlobe` ouvre sa porte après 2 200 ms quoi qu'il arrive (`concept/ouverture.tsx:55`).
- **Changement d'indicateur sur /economie** : longues tâches de 1 563 ms (bureau) et 5 212 ms (mobile), plus une série de 150 à 650 ms (rendu logiciel). La cause probable est le repeint du voile Canvas 4096×2048 (`GlobeExplorer.tsx:386`, environ 32 Mo) suivi de son envoi à la carte graphique à chaque nouvelle coloration. C'est une hypothèse forte, à confirmer avec un profil sur GPU réel.
- /comparer charge les deux socles (363 + 945 Ko) côté client, et /demographie son socle de 945 Ko.
- Erreurs console propres au site : aucune exception sur les pages testées avec WebGL. Avertissements : « GPU stall due to ReadPixels » sur l'accueil, et une CSS préchargée mais pas utilisée (`src_components_0ems64_._.css`).
- Aucun débordement horizontal en mobile sur les 10 pages.

### 3.3 Bugs vérifiés

| ID | Constat | Preuve |
|---|---|---|
| B1 | **Sans WebGL, 4 rubriques sont blanches.** /conflits, /ressources, /demographie et /economie affichent « This page couldn't load ». Il n'y a pas de `error.tsx` dans `src/app`. L'accueil et Test, eux, ont un repli (`webglDisponible()`). | Playwright `--disable-webgl` : `body.innerText = "This page couldn't load…"`. Pile : `GlobeExplorer.tsx:328` ← `GlobeCompact.tsx:70` ← `ConflitsPage.tsx:379`. Capture `conflits-sans-webgl-bureau.png`. |
| B2 | **Cartes d'articles toutes grises.** `const a3 = props?.ADM0_A3 ?? geo.id` : le TopoJSON n'a que `id` numérique (« 242 », « 834 »…) et `properties.name`. De plus, une partie des articles utilise des clés ISO2 (`US`, `FR`, `EL`…), que `NAME_TO_A3` ignore. | 177/177 chemins en `var(--surface)` sur /articles/pib-par-pays-2025-classement-complet. Capture `article-carte-grise-bureau.png`. Simulation : avec jointure par `name` + ISO2 + 4 alias, 109/112 clés se résolvent (restent SG, absent du 110m, ainsi que TW et KP, sans ISO2 dans le socle). |
| B3 | Le canevas du globe compact prend le focus sans indicateur visible. | `outlineStyle: none` mesuré. `GlobeExplorer.tsx:809` force `outline:none`. La règle de rattrapage n'existe que pour `.xp-scene canvas:focus-visible` (`explorer.css:146`), or `GlobeCompact` utilise `.gc-scene`. |
| B4 | La carte d'article crée 177 arrêts de tabulation, sans nom ni rôle. | `svg [tabindex]` = 177. |
| B5 | Texture 8k chargée sur mobile et en compact. | `GlobeExplorer.tsx:339` ; mesures du §3.2. |
| B6 | `InteractiveGlobeIcons` ne libère pas son contexte WebGL au démontage (`renderer.dispose()` sans `forceContextLoss()`, `:543`), alors que `GlobeExplorer` le fait (`:999`). Il n'écoute pas non plus `touchcancel` : après un geste interrompu, `isDragging` reste vrai et l'élan est figé. | Lecture de code, `InteractiveGlobeIcons.tsx:426-436, 527-544`. |
| B7 | Légendes porteuses d'information masquées aux lecteurs d'écran : `gc-ech` (`GlobeEco.tsx:314`, `GlobeDemographie.tsx:328`) et `gc-leg` (`ConflitsPage.tsx:398`). | `aria-hidden="true"`. |
| B8 | `getValueIntensity` traite une vraie valeur 0 comme une absence (`economyColors.ts:41`, `if (v === 0) return null`). Une inflation de 0 % s'affiche donc « Indisponible ». C'est l'inverse de la règle n°4 de la charte, une valeur réelle présentée comme une absence. La balance commerciale, qui est signée, est en outre dessinée sur une rampe séquentielle min-max : 0 n'est pas au centre. | Lecture de code. Hors de mon périmètre direct, signalé à l'agent « économie ». |
| B9 | `prefers-reduced-motion` : la boucle de B ne fait plus tourner le globe (`AUTO_SPEED = 0`), et A n'auto-tourne pas. L'accueil n'est cependant pas statique : deux captures à 1,5 s d'intervalle diffèrent. Cause non isolée (compteur de population en direct ? rotation pilotée ?). | Playwright `reducedMotion: 'reduce'`. **Hypothèse à confirmer.** |

### 3.4 Accessibilité, mobile et lisibilité

- **Clavier.** Le globe A se pilote aux flèches, à +/− et à Échap (`GlobeExplorer.tsx:807-823`, bon point), mais il faut 21 tabulations pour l'atteindre sur /economie et rien n'annonce le pays choisi au clavier. Il n'existe aucune touche pour parcourir les pays, et la sélection d'un pays au clavier passe par les listes de la page. Le globe B n'a pas de commande clavier. Il est décoratif, ce qui est acceptable s'il est explicitement `aria-hidden`.
- **Alternatives textuelles.** Le panneau Conflits est `aria-live="polite"` (bon point). Économie et Démographie ont la fiche pays en HTML, mais rien ne donne l'équivalent tabulaire de la carte (« les 10 premiers », « les sans-donnée »). Les cartes d'articles n'ont ni `role="img"` ni liste textuelle.
- **Lisibilité.** Les légendes sont en 9,5 à 10,5 px (`globe-compact.css:26-31`), trop petit sur mobile. La légende PIB dit « Faible / Élevé » sans préciser que l'échelle est **logarithmique** (`economyColors.ts:43`), ce qui induit une lecture fausse. Les classes min-max linéaires (PIB/hab, inflation) écrasent tout le monde dans la classe basse dès qu'un pays est extrême. Je recommande des quantiles ou des seuils fixes et lisibles.
- **Accueil (capture `accueil-bureau.png`).** Au moment de la mesure, le globe en points montre la face Pacifique, une sphère presque vide où les continents se réduisent à quelques pointillés. La première impression est faible.
- **Mobile.** Le globe compact occupe toute la largeur. La molette est désactivée dans le carrousel, mais sur la page Conflits le glisser tourne le globe et la page ne défile plus quand le doigt est posé dessus (`touch-action:none`), ce qui piège le défilement sur environ 400 px. Je recommande une poignée ou un geste à deux doigts. Les boutons de zoom font 36×36 px : c'est conforme au critère WCAG 2.2 (24 px), mais en dessous des 44 px recommandés sur écran tactile.
- **Couleurs.** Les rampes violettes à 6 paliers sont monochromes, donc lisibles par les daltoniens. Les catégories de Conflits (rouge, orange, jaune) sont difficiles à distinguer en deutéranopie entre rouge et orange. Il faut ajouter une forme ou un motif.

---

## 4. Recommandations

### 4.1 Système unifié de changement d'échelle

**Principe.** Un seul **contrat de niveau** partagé par toutes les expériences, et un seul moteur par usage.

```
Niveau = { id: "monde" | "continent" | "region" | "zone" | "analyse",
           cle: string,                       // "EU", "FR", "FR10", "bab-el-mandeb"
           camera: { lon, lat, zoom, pitch?, bearing? },
           geometrie: URL d'un GeoJSON/TopoJSON à la résolution du niveau,
           couches: Couche[],                 // choroplèthe, points, flux, tracés
           panneau: () => ReactNode,          // fiche HTML, source, vue tableau
           parent?: Niveau, enfants?: (cle) => Niveau[] }
```

- **Navigation** : clic ou Entrée sur une entité → `enfants`. Échap ou fil d'Ariane → `parent`. L'adresse de la page reflète l'état (`?n=region&k=FR10`) : partage, retour arrière et indexation de la vue tableau.
- **Transitions** : `flyTo` de durée proportionnelle à l'écart de zoom (≤ 1,6 s). Avec `prefers-reduced-motion`, on passe à `jumpTo` et à des fondus de 150 ms.
- **Résolution des géométries par niveau** : monde 110m (déjà présent) → continent 50m simplifié (déjà présent) → région Natural Earth admin-1 10m, ou NUTS 2021 d'Eurostat GISCO (1:20M) → zone : extraction ciblée (côtes 10m et ports) produite par un script versionné, avec source et date.
- **Repli** : même contrat, rendu par d3-geo en SVG (projection orthographique pour le monde, conique conforme pour les régions), sans animation. Il est utilisé sans WebGL, en mode économie de données et pour l'impression.
- **Alternative textuelle obligatoire** : chaque niveau fournit une « vue tableau » HTML (valeur, rang, année, source) accessible par un bouton toujours visible.

**Choix technologiques**

| Option | Poids (gzip, ordre de grandeur) | Licence | Échelles couvertes | Pour | Contre |
|---|---|---|---|---|---|
| Three.js existant (A) | ~180 Ko (déjà payé) | MIT | Monde seulement | Rendu « signature » (relief), déjà mutualisé | Pas de projection plane ni de zoom régional net. Textures lourdes. Tout est à écrire (picking, étiquettes, a11y). |
| **MapLibre GL JS v5** | ~230 Ko, chargé à la demande | BSD-3 | Globe → Mercator en continu (projection `globe` native depuis la v5) | Zoom vectoriel net à toutes les échelles, style piloté par les données, `feature-state` pour le survol, commandes clavier intégrées, rendu à la demande, attribution gérée | Un 2e moteur WebGL. Le relief raster et les pôles (> 85°) sont limités en Mercator. |
| deck.gl 9 | 250 à 400 Ko selon les couches | MIT | Superposé à MapLibre (`MapboxOverlay`) ; `GlobeView` expérimental | Arcs, trajets animés (`TripsLayer`), 1 M de points | Lourd. À réserver à l'expérience « flux » si les couches ligne de MapLibre ne suffisent pas. |
| d3-geo (+ topojson-client) | ~15 Ko (déjà dans `node_modules` via react-simple-maps) | ISC | Toutes, en 2D | SVG statique, SSR possible, impression, repli, petites cartes d'article | Pas de WebGL : au-delà de quelques milliers d'entités, il faut passer au canvas. |
| react-simple-maps 3.0 | ~40 Ko | MIT | Monde | Déjà en place | **Dépendance de pair React 16-18** (le site est en 19), projet peu maintenu. À remplacer à terme par du d3-geo direct, en version additive. |

**Tuiles : aucun service payant.** Par défaut, il n'y a **pas de fond tuilé** : les sources GeoJSON locales suffisent jusqu'à l'échelle régionale. Pour la « zone précise », deux options : (1) **OpenFreeMap**, tuiles vectorielles gratuites, sans clé ni quota annoncé, données © OpenStreetMap (ODbL) dont l'attribution est obligatoire ; (2) **Protomaps PMTiles** auto-hébergé, en extrayant une emprise et des zooms limités pour rester sous 100 Mo. MapTiler, Mapbox et Stadia demandent une clé ou ont des quotas : **décision du fondateur** (règle 7). Dans tous les cas, la ligne d'attribution doit rester visible.

**Budgets** : 1 seul contexte WebGL par page. Moteur chargé à la demande et après interaction ou proximité. Géométrie ≤ 200 Ko gzip par niveau. DPR plafonné à 2 sur bureau et 1,5 sur mobile. Textures ≤ 4k sur pointeur grossier. Rendu à la demande : aucune image dessinée quand rien ne bouge.

### 4.2 Expériences proposées

| # | Expérience | Question | Parcours | Interactions | Données (source exacte) | Techno | Contraintes | Complexité | Perf. attendue | Mobile |
|---|---|---|---|---|---|---|---|---|---|---|
| E1 | **Zoom économique Monde → région** (prototype « Globe V2 ») | « Où se crée la richesse, du continent jusqu'à la région ? » | Globe PIB/hab → Europe → France → régions NUTS 2 → fiche région (série 2000–2023) | Clic, Entrée, Échap, fil d'Ariane, vue tableau | Pays : socle WDI existant. Régions : Eurostat `nama_10r_2gdp` (SPA/hab). Géométrie : GISCO NUTS 2021 1:20M | MapLibre v5 + repli d3-geo | Le PIB régional n'existe que pour l'UE et l'AELE : afficher « non publié » ailleurs, jamais 0 | M (2 à 3 sem.) | 60 img/s sur GPU moyen, ≤ 600 Ko de données au total | Fiche en tiroir bas, carte à 60 % de hauteur |
| E2 | **Chronologie des violences** | « Où la violence organisée s'est-elle déplacée depuis 1989 ? » | Monde → curseur d'années → région → liste d'événements → fiche conflit existante | Curseur, lecture/pause, filtre par type UCDP | UCDP GED 24.1 (événements géolocalisés, décès « best/low/high ») | MapLibre, couche heatmap par agrégat annuel puis cercles au zoom | Afficher la fourchette low/high, jamais « le » chiffre | M | 1 JSON par année (≈ 50 à 150 Ko) | Curseur pleine largeur, lecture désactivée en mouvement réduit |
| E3 | **Flux de dépendance alimentaire** | « Qui dépend de qui pour le blé, le riz, le maïs ? » | Produit → pays importateur → arcs des 10 premiers fournisseurs → part des importations | Choix produit/pays, survol d'un arc → valeur et année | FAOSTAT matrice commerciale détaillée (TM) ; UN Comtrade en contrôle | MapLibre (lignes grand cercle calculées par `d3.geoInterpolate`) ; deck.gl ArcLayer en option | Les flux miroirs déclarés diffèrent : préciser « déclaré par l'importateur » | M | ≤ 200 arcs à l'écran | Liste triée sous la carte, arcs limités aux 5 premiers |
| E4 | **Passages maritimes** (agent 5) | « Combien de navires passent, et que se passe-t-il quand un détroit se ferme ? » | Défini par l'agent 5 | — | FMI PortWatch (transits quotidiens) | Brancher sur le contrat de niveau | Ne pas dupliquer | — | — | — |
| E5 | **Centre de gravité économique 1960–2025** | « Vers où le monde a-t-il basculé ? » | Globe → trajectoire annuelle du barycentre pondéré par le PIB → arrêt sur 5 dates clés | Curseur, lecture | WDI `NY.GDP.MKTP.KD` (socle) et centroïdes Natural Earth. Méthode publiée (projection sur la sphère, comme Quah 2011) | MapLibre ligne + point, ou Three.js (A) avec un arc | C'est un calcul : écrire « estimation DATLAS, méthode » | S | Trivial | Statique en mouvement réduit |
| E6 | **« La vraie taille »** | « Groenland contre Afrique : quelles surfaces réelles ? » | Choisir un pays → le glisser sur la carte → la forme se déforme avec Mercator | Glisser (souris, doigt, flèches clavier) | Natural Earth 50m | d3-geo SVG (rotation de la projection) | Aucune | S | Un seul chemin redessiné | Très adapté (glisser au doigt) |
| E7 | **Variantes démographiques ONU** | « Combien serons-nous en 2100, selon l'hypothèse de fécondité ? » | Monde → variante basse/moyenne/haute → pays → pyramide | Bascule de variante (pas de curseur libre, pour ne rien inventer) | UN WPP 2024, variantes publiées | MapLibre choroplèthe + SVG pyramide | Ce sont des projections ONU, à étiqueter comme telles | S-M | 3 jeux × 237 pays | Bascule en onglets |
| E8 | **Comparaison synchronisée** | « Deux pays, deux indicateurs, même échelle » | /comparer → deux mini-cartes synchronisées (même zoom, même rampe) + sparkline | Choix A/B, échange, année commune | Socle existant | d3-geo SVG (léger, s'insère dans /comparer) | Même échelle de couleur imposée | S | < 50 Ko | Empilées verticalement |
| E9 | **Cartogramme PIB/population** | « Le monde à la taille de son économie » | Carte → morphing animé en cercles de Dorling → retour | Bascule « surface / PIB / population » | Socle WDI et WPP | d3-geo + d3-force (déjà calculable hors ligne) | Positions précalculées pour éviter le calcul côté client | M | 177 cercles | Bascule, pas d'animation longue |
| E10 | **« Le monde vu de… »** (avec l'agent 4) | « Que voit-on depuis Pékin, Moscou, Washington ? Distances, alliances » | Choix d'une capitale → projection azimutale équidistante → cercles de 1 000 km → couches d'alliances | Choix de la capitale, couches | Alliances : données de l'agent 4. Distances : calcul géodésique | d3-geo `geoAzimuthalEquidistant` | Neutralité : présenter plusieurs points de vue | S | SVG | Adapté |
| E11 | **Simulation de fermeture d'un détroit** (après E3 et E4) | « Si Bab el-Mandeb ferme, quelle part du blé importé est touchée, par pays ? » | Choisir un détroit → pays exposés colorés → détail par produit | Choix du détroit et du produit | FAOSTAT TM + PortWatch + hypothèse de route **explicite** | MapLibre | C'est une **simulation** : hypothèses affichées, aucun chiffre présenté comme observé | L | Calcul précalculé | Liste d'abord |

### 4.3 Recommandation « Globe V2 — Test »

- **Quoi** : `/lab/globe-v2`, avec bandeau « Expérimental » et `robots: { index: false, follow: false }`, sans aucun import modifiant les pages existantes. Elle réalise **E1** sur MapLibre v5, avec le **contrat de niveau** de §4.1, le repli d3-geo et la vue tableau.
- **Pourquoi en premier** : E1 démontre les cinq niveaux avec des données **officielles et disponibles** (Eurostat, réseau autorisé), sans tuiles et sans dépense. Elle remplace à terme le globe compact des pages Économie, Démographie et Ressources, sans toucher à l'existant avant validation. Elle mesure enfin le vrai gain (poids, images par seconde, accessibilité) face à A sur les mêmes indicateurs.
- **Ensuite** : E6 et E8 (peu coûteuses, en d3-geo, qui servent aussi la refonte des cartes d'articles), puis E2 et E3.
- **Critères de validation** : moteur chargé ≤ 250 Ko gzip à la demande ; LCP inchangé ; 60 img/s sur un portable intégré ; 0 image dessinée à l'arrêt ; parcours entier au clavier avec un focus visible ; vue tableau équivalente ; repli sans WebGL vérifié ; ≤ 1,5 Mo transférés pour le parcours complet.
- **Dépendance à ajouter** : `maplibre-gl` (BSD-3), seulement dans la route lab, par `import()` dynamique. **Décision du fondateur.**

### 4.4 Corrections additives sûres (non appliquées, à répartir)

| ID | Prio | Fichier:ligne | Diff proposé | Risque |
|---|---|---|---|---|
| C1 | **P0** | `src/components/explorer/GlobeCompact.tsx:5-7, 69` | Ajouter `import { useEffect } from "react"; import { webglDisponible } from "@/components/globe/webgl";` puis `const [gl, setGl] = useState<boolean \| null>(null); useEffect(() => setGl(webglDisponible()), []);`. Remplacer la condition `p.geo ? (` par `p.geo && gl ? (`, et dans la branche sinon : `gl === false ? <div className="xp-attente gc-sans-webgl" role="note">Le globe nécessite WebGL, indisponible sur ce navigateur. Les chiffres restent consultables dans la fiche et les listes.</div> : <div className="xp-attente" …/>`. | Faible : n'agit que si WebGL est absent. Tester Conflits, Ressources, Économie et Démographie avec `--disable-webgl`. |
| C2 | **P0** | `src/components/explorer/GlobeExplorer.tsx:328` | Défense en profondeur : `let renderer: THREE.WebGLRenderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { el.dataset.sansWebgl = "1"; return; }`. Le `return` avant toute allocation n'a rien à nettoyer. | Faible. Couvre aussi la limite d'environ 16 contextes et un pilote défaillant. |
| C3 | P1 | `src/components/explorer/globe-compact.css` (ajout en fin) | `.gc-scene canvas:focus-visible { outline: 2px solid var(--v2-vif, #7c4dff) !important; outline-offset: -3px; border-radius: 28px; }` (même règle que `explorer.css:146`). | Nul (CSS additive). |
| C4 | P1 | `src/components/explorer/GlobeExplorer.tsx:339` | Avant la ligne, insérer `const tactile = window.matchMedia("(pointer: coarse)").matches;`, puis remplacer `...(maxTex >= 8192 ? [...8k] : [])` par `...(maxTex >= 8192 && !(compact && tactile) ? ["/explorer/relief-8k.jpg"] : [])`. Gain mesuré : −3 Mo par page à globe sur mobile, environ −128 Mo de mémoire graphique. | Faible : globe un peu moins net au zoom maximal sur téléphone. |
| C5 | P1 | `src/components/articles/ArticleWorldMap.tsx:73-77, 109-110` | Jointure par nom : construire `const parNom: Record<string, Cfg> = {}` à partir des clés de `countries`, avec `ALIAS = { "United States": "United States of America", "Democratic Republic of Congo": "Dem. Rep. Congo", "DR Congo": "Dem. Rep. Congo", "Czech Republic": "Czechia", "Eswatini": "eSwatini", "Bosnia and Herzegovina": "Bosnia and Herz.", "Bosnia": "Bosnia and Herz." }` et une table `ISO2_NOM` (ISO2 → nom Natural Earth, générée une fois à partir de `socle-economie.json` `pays[nom].iso2`, plus `EL→Greece`, `TW→Taiwan`, `KP→North Korea`, sans importer le socle côté client). Puis `const cfg = a3ToConfig[a3] ?? parNom[props?.name ?? ""];`. Le code existant reste en place. | Faible. Effet : 31 cartes redeviennent colorées (109/112 clés résolues en simulation). Faire valider les couleurs et légendes par l'agent éditorial. |
| C6 | P1 | `src/components/articles/ArticleWorldMap.tsx:101, 112` | `<ComposableMap role="img" aria-label={title} …>` et `<Geography tabIndex={-1} …>`, puis après la carte : `<ul className="sr-only">{Object.entries(countries).map(([n, c]) => <li key={n}>{n}{c.label ? ` : ${c.label}` : ""}</li>)}</ul>`. | Faible. Supprime 177 arrêts de tabulation vides. |
| C7 | P1 | `src/components/concept/GlobeEco.tsx:314`, `GlobeDemographie.tsx:328`, `conflits/ConflitsPage.tsx:398` | Laisser l'`aria-hidden` visuel et ajouter juste à côté `<p className="sr-only">Légende : {metrique.label}, {annee.year}, échelle de faible à élevé{metrique.id === "gdp" ? " (logarithmique)" : ""} ; gris : donnée indisponible.</p>`. Pour Conflits, lister les catégories. | Nul. |
| C8 | P1 | `src/components/concept/GlobeEco.tsx:317` | Légende : `<span>Faible</span><span>Élevé</span>` → ajouter `{metrique.id === "gdp" ? <span className="gc-ech-log">échelle log.</span> : null}`. | Nul (texte ajouté). |
| C9 | P2 | `src/components/globe/InteractiveGlobeIcons.tsx:543` | Après `renderer.dispose();`, ajouter `renderer.forceContextLoss();`. | Faible (même pratique que `GlobeExplorer.tsx:999`). |
| C10 | P2 | `src/components/globe/InteractiveGlobeIcons.tsx:435-436, 533` | `mount.addEventListener("touchcancel", onTouchEnd);` et son `removeEventListener` dans le nettoyage. | Nul. |
| C11 | P2 | `src/components/globe/InteractiveGlobeIcons.tsx:550-553` | Sur le conteneur : `aria-hidden={markers.every(m => !m.texte) ? true : undefined}`. Les badges-icônes sont décoratifs, les cartes de chiffres restent lisibles. | Faible. |
| C12 | P2 | `src/components/explorer/GlobeExplorer.tsx:934, 966` | (a) Allouer `pulseArr` une fois par `majArcs` et faire `attr.needsUpdate = true` au lieu de `new BufferAttribute` à chaque image ; (b) calculer `idx` dans `majReperes` et non à chaque image. | Faible, mais à tester sur Conflits (arcs). |
| C13 | P2 | `src/components/concept/ouverture.tsx:48-55` | Paramètre facultatif `usePretGlobe(cible, { minuterie = true } = {})`. Le carrousel de l'accueil passerait `{ minuterie: false }` pour ne charger ses 4 Mo qu'à l'approche (`GlobesCarrousel.tsx:101`). Valeur par défaut inchangée pour les autres pages. | Faible : le globe du carrousel apparaît au défilement, avec l'attente déjà gérée. |
| C14 | P2 | `src/components/explorer/globe-compact.css:5` | `@media (pointer: coarse) { .gc-zoom button { width: 44px; height: 44px; } }` | Nul. |

**Non additif, à traiter en lab ou par le propriétaire du fichier** : (R1) rendu à la demande dans `GlobeExplorer` (drapeau `sale` positionné par les gestes, les lerps actifs, le pulse et le survol ; sinon on saute `renderer.render`). C'est P1 pour la batterie, avec un risque moyen. (R2) Voile de coloration 4096×2048 repeint à chaque changement : passer à une texture d'index par pays (1 pixel = 1 identifiant, 2048×1024 en R8) et une palette de 256 entrées en uniforme. Le changement d'indicateur ne mettrait alors à jour que 1 Ko. P1, refonte, à faire en lab. (R3) B8 (`economyColors.ts`) : traiter 0 comme une valeur, et utiliser une rampe divergente pour la balance commerciale. Revient à l'agent économie.

---

## 5. Fichiers

- **Analysés** : `src/components/explorer/{GlobeExplorer,GlobeCompact}.tsx`, `explorer.css`, `globe-compact.css`, `vues.ts` ; `src/components/globe/{InteractiveGlobeIcons,webgl}.ts(x)` ; `src/app/lab/datlas-home-v2/{page,DatlasScrollDirector,DatlasGlobeScene,earth,config,relief,Exploration}.ts(x)` + README ; `src/components/analyses/{GlobesCarrousel,AnalysesPage,PageAccueil}.tsx` ; `src/components/concept/{GlobeEco,GlobeDemographie,ouverture}.tsx` ; `src/components/conflits/ConflitsPage.tsx` ; `src/components/ressources/RessourcesPage.tsx` ; `src/components/articles/{ArticleWorldMap,ArticleBody}.tsx` ; `src/components/compte/GlobePerso.tsx` ; `src/components/essais/TableauDeBord.tsx` ; `src/components/comparer/ComparerPage.tsx` ; `src/components/dettes/*.tsx` ; `src/lib/economyColors.ts` ; `public/geo/*`, `public/geojson/world-110m.json`, `public/explorer/*`.
- **Créés** : ce fichier ; `docs/pilotage/qa/captures-ux/*.png` (23 captures : 10 pages × bureau/mobile, `article-carte-grise-bureau.png`, `conflits-sans-webgl-bureau.png`).
- **Modifiés** : aucun.

## 6. Tests réalisés et résultats

| Test | Résultat |
|---|---|
| 10 pages × 2 profils, chargement, img/s, poids, erreurs | Tableau du §3.2. Aucune exception JS avec WebGL. |
| Sans WebGL : /conflits, /ressources, /demographie, /economie | **Échec** : page entière remplacée par « This page couldn't load ». |
| Sans WebGL : /, /lab/datlas-home-v2 | OK (repli présent). |
| Remplissage de la carte d'article | **Échec** : 177/177 chemins gris. |
| Focus clavier du globe compact | Le focus est reçu, mais sans indicateur (`outline: none`). 21 tabulations pour l'atteindre sur /economie. |
| Changement d'indicateur sur /economie | Longues tâches jusqu'à 1,6 s (bureau) et 5,2 s (mobile) en rendu logiciel. Indicatif seulement. |
| `prefers-reduced-motion` sur l'accueil | L'image change encore après 1,5 s (cause à isoler). |
| Débordement horizontal mobile | Aucun sur les 10 pages. |

Limites : rendu GPU logiciel, mode dev, pas d'appareil réel, pas de lecteur d'écran réel (NVDA/VoiceOver). À refaire par l'agent 9 sur un build de production.

## 7. Besoins envers les autres agents

- **Agent 5 (passages maritimes)** : adopter le contrat `Niveau` du §4.1 (ou m'indiquer le sien) pour éviter un 5e moteur. Partager le chargeur de fonds et la projection. Choisir MapLibre ou d3-geo de façon cohérente avec E1.
- **Agent 4 (géopolitique v2)** : E10 (« le monde vu de… ») et l'éventuelle carte des alliances doivent passer par d3-geo et le même fond 50m.
- **Agent 9 (QA)** : intégrer au contrôle le test « sans WebGL » et le contrôle de remplissage des cartes d'articles. Confirmer en build de production les poids JS et la non-utilisation de `relief-16k.jpg`, `rivieres.json` et `points.json` (ne rien supprimer).
- **Agent économie/données** : B8 (zéro traité comme absence, rampe de la balance commerciale), et la mention « échelle logarithmique » dans la légende.
- **Agent principal** : répartir C1 à C14 selon les propriétaires des fichiers. C1, C2 et C5 sont les plus urgents.

## 8. Décisions nécessitant le fondateur

1. Ajouter la dépendance `maplibre-gl` (BSD-3, ~230 Ko gzip, chargée seulement dans `/lab/globe-v2`).
2. Politique de tuiles : aucune (recommandé pour la V2), OpenFreeMap (gratuit, attribution OSM) ou PMTiles auto-hébergé (stockage). **Aucun service à clé.**
3. Valider E1 (zoom Monde → régions NUTS 2, Eurostat) comme premier prototype « Globe V2 — Test ».
4. Accepter une qualité de texture réduite sur mobile (C4), en échange de −3 Mo par page et d'environ −128 Mo de mémoire graphique.
5. Statut du globe en points de l'accueil (décoratif) : le garder en scène éditoriale, ou le remplacer à terme par un globe qui porte une vraie donnée.

---

## Vague 2 — corrections appliquées (16/12/2026)

Périmètre : C1, C2, C3, C5, C6, C7, C8, C10, C14, et le correctif `economyColors.ts:41`. **Non appliqués**, comme demandé : C4, C9, C11, C12, C13. Aucun fichier de `data/`, `scripts/`, `tests/` ni `package.json` n'a été touché, et rien n'est commité.

### Modifications (fichier:ligne, diff résumé)

| Correction | Fichier:ligne | Diff résumé |
|---|---|---|
| C1 | `src/components/explorer/GlobeCompact.tsx:5, 9, 66-68, 73, 99-102, 106-109` | Import de `useEffect` et `webglDisponible`. État `gl` (null, puis le résultat du test au montage). Le globe ne se monte que si `p.geo && gl`. Si `gl === false` : `div.gc-sans-webgl role="note"` avec un message, et les boutons de zoom (inutiles) ne sont pas rendus. Comportement inchangé quand WebGL est disponible. |
| C2 | `src/components/explorer/GlobeExplorer.tsx:328-339` | `new THREE.WebGLRenderer` dans un `try/catch` (IIFE). En cas d'échec : `el.dataset.sansWebgl = "1"` et sortie de l'effet avant toute allocation. |
| C3 | `src/components/explorer/globe-compact.css:43-45` | `.gc-scene canvas:focus-visible { outline: 2px solid … !important }` |
| C14 | `src/components/explorer/globe-compact.css:46-47` | `@media (pointer: coarse) { .gc-zoom button { 44×44 } }` |
| C1 (style) | `src/components/explorer/globe-compact.css:48-50` | Mise en forme de `.gc-sans-webgl`. |
| C8 (style) | `src/components/explorer/globe-compact.css:51-52` | `.gc-ech-log` |
| C5 | `src/components/articles/ArticleWorldMap.tsx:69-111, 122-123, 157-158, 171-172` | La jointure alpha-3 existante reste le **premier choix**. En secours : `parNom[props.name]`, construit à partir des clés de l'article via `ALIAS_NOM` (7 alias) et `ISO2_NOM` (172 codes ISO2 → nom Natural Earth, tirés de `socle-economie.json`, plus EL/TW/KP/UK). L'infobulle reprend la clé d'origine de l'article. |
| C6 | `src/components/articles/ArticleWorldMap.tsx:147-148, 171, 181-186` | `role="img" aria-label={title}` sur `ComposableMap`, `tabIndex={-1}` sur chaque `Geography`, et `<ul className="sr-only">` qui liste les pays et leurs libellés. |
| C7 | `src/components/concept/GlobeEco.tsx:320-322`, `src/components/concept/GlobeDemographie.tsx:334-336`, `src/components/conflits/ConflitsPage.tsx:414-417` | Ajout d'un `<p className="sr-only">Légende du globe : …</p>` à côté des légendes visuelles `aria-hidden`, qui restent inchangées. |
| C8 | `src/components/concept/GlobeEco.tsx:317` | Mention « échelle log. » dans la légende, pour le PIB seulement. |
| C10 | `src/components/globe/InteractiveGlobeIcons.tsx:436-437, 536` | Écouteur `touchcancel` ajouté (même gestionnaire que `touchend`) et retiré au nettoyage. |
| B8 | `src/lib/economyColors.ts:41-44` | `if (v === 0) return null` remplacé par `if (!Number.isFinite(v)) return null`. |

**Vérification préalable pour B8** : les absences n'arrivent jamais sous forme de 0 dans `getValueIntensity`.
- `EconomiePage.tsx:795-797` : le lecteur de socle rend `null` pour toute valeur absente ou non finie.
- `EconomiePage.tsx:844-854` : `?? undefined`, si bien que les absences sont écartées par `if (v === undefined) return null` (`economyColors.ts:30`).
- Dans `socle-economie.json`, les zéros observés sont `inflation` (33 valeurs, de vraies mesures arrondies à 0) et `trade_balance` (131 valeurs, traitées avant cette ligne). Le PIB et le PIB/hab n'ont aucun zéro.
- Seul appelant hors de la bibliothèque : `GlobeEco.tsx:236`.
- En échelle logarithmique, 0 donne log10(1) = 0, donc la classe la plus basse et non une erreur.

### Tests

- `npx tsc --noEmit` : **OK** (code de sortie 0).
- Serveur `next dev -p 3106` puis Playwright (Chromium 1243). Le serveur a été tué deux fois de l'extérieur (SIGTERM, sans doute par un autre agent) : les phases ont été relancées une par une avec redémarrage. Le serveur est arrêté à la fin.

| Test | Avant | Après |
|---|---|---|
| Sans WebGL (`--disable-webgl --disable-webgl2`) : /conflits | « This page couldn't load » | **OK** : page complète (8 299 caractères), repli affiché, 0 erreur. Capture `v2-conflits-sans-webgl-bureau.png`. |
| Sans WebGL : /ressources | Plantage | **OK** (16 692 caractères, repli, 0 erreur) |
| Sans WebGL : /economie | Plantage | **OK** (9 769 caractères, repli, 0 erreur) |
| Sans WebGL : /demographie | Plantage | **OK** (6 327 caractères, repli, 0 erreur) |
| Avec WebGL : /conflits, /ressources, /economie, /demographie (bureau) | 1 canevas, 2 boutons de zoom | Identique : 1 canevas, 2 boutons, pas de repli, **0 erreur console nouvelle**. Le focus du canevas est désormais `solid 2px` (avant : `none`). |
| Avec WebGL : /conflits (iPhone 13) | — | OK, 0 erreur |
| Boutons de zoom (iPhone 13, /economie) | 36×36 | **44×44** |
| Légende lisible par lecteur d'écran | Absente | Présente sur /conflits, /economie, /demographie. /ressources n'était pas dans le périmètre de C7. |
| Carte d'article `pib-par-pays-2025-classement-complet` (clés : noms) | **0/177** chemins colorés, 177 `tabindex=0` | **15/177** colorés (les 15 pays de l'article), 0 `tabindex=0`, `role="img"` + `aria-label`, 15 entrées dans la liste `sr-only`. Capture `v2-article-carte-coloree-bureau.png`. |
| Carte d'article `democratie-en-recul-2025` (clés : ISO2) | 0 coloré (même cause, déduit du code : ni l'alpha-3 ni l'ISO2 n'étaient joignables) | **24/177** colorés, 24 entrées dans la liste `sr-only`. |

Une erreur WebSocket HMR est apparue une fois sur /ressources : le serveur dev a été tué pendant la visite. Elle n'est pas liée au code et n'a pas été reproduite à la relance.

**Constat éditorial nouveau, transmis à l'agent articles** : maintenant que les cartes s'affichent, on voit que certaines couleurs de pays ne correspondent pas à la légende de l'article. Sur la carte PIB, le Brésil et l'Australie sont en orange alors que la légende ne prévoit pas cette teinte. Ce sont les données de `src/data/*/articles.ts`, hors de mon périmètre.
