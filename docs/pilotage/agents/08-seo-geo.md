# Agent n° 8 · SEO, GEO et visibilité numérique

Date : 15 décembre 2026. Arbre principal `/home/user/datlas`, branche `claude/sweet-planck-qpenjr` (commit `3c4e176`). Aucun commit.

## 1. Synthèse

- Le socle SEO est **solide** : les 40 routes ont des métadonnées, 37 ont une URL canonique, le sitemap couvre toutes les pages indexables (2 578 URL, aucun doublon, aucune page `/lab`, `/essais`, `/lecture`, `/compte` ou `/carnet`). On y trouve aussi des JSON-LD Dataset, BreadcrumbList et FAQPage sur les pages de données, un llms.txt et un llms-full.txt générés à la construction, et des robots.txt ouverts aux assistants d'IA.
- **P1, chiffres clés absents du HTML** : le compteur `Odometre` (21 usages : accueil, Économie, Démographie, Conflits, Ressources) envoie côté serveur des colonnes « 0123456789 » en `aria-hidden`. La valeur n'apparaît en texte (`aria-label`) qu'après l'exécution du JavaScript. Les chiffres posés sur le globe d'accueil n'existent qu'en WebGL. Ces mêmes valeurs figurent ailleurs dans le HTML, notamment dans les classements.
- **P1, échelle des comparaisons** : 1 999 des 2 578 URL du sitemap (78 %) sont des pages `/comparer/a-vs-b` construites sur un même gabarit. Le risque est qu'un grand nombre reste « découverte, non indexée » et dilue le budget d'exploration. Il faut réduire la liste aux paires utiles (proposition, non appliquée).
- **P1, aucune URL par conflit** : 68 fiches sourcées n'ont qu'une seule adresse (`/conflits`). C'est la principale opportunité en géopolitique.
- **Bilingue : la stratégie n'existe pas.** Pas de page anglaise, pas de `hreflang`. `/api/translate` est un outil de traduction de sélection (MyMemory) pour l'apprentissage, pas une version anglaise du site.
- Ajouts effectués : 2 nouveaux composants SEO (JSON-LD, plus des blocs citables rendus côté serveur) et des sections supplémentaires dans llms.txt et llms-full.txt (articles à la une, inventaire des 68 conflits, consignes de citation). `npx tsc --noEmit` passe.
- La production (datlas.world) n'était **pas joignable** depuis cette session (hôte refusé par le proxy) : tout ce qui suit vient de la lecture du code et de l'exécution locale de `sitemap()` et des routes llms.

## 2. Travaux réellement effectués

1. Lecture de la charte et de `docs/mesure/LISEZ-MOI.md`.
2. Inventaire des 40 `page.tsx` : métadonnées, robots, canonical, JSON-LD, h1, rendu client ou serveur (script shell, résultats en §3.1).
3. Exécution locale de `src/app/sitemap.ts` avec `tsx` (le module `server-only` est remplacé par un bouchon dans le scratchpad) : décompte par rubrique, recherche de doublons et de routes interdites.
4. Lecture de robots.ts, layout.tsx, next.config.ts (redirections, X-Robots-Tag), lib/schema.ts, lib/llms.ts, lib/site.ts, components/seo/*, des pages pays, comparer, classements et conflits, et des composants d'accueil (AnalysesPage, DonneesCles, Roulement).
5. Tentatives sur https://datlas.world (curl et WebFetch) : refusées par le réseau de la session.
6. Corrections additives (voir §5) et vérification par `npx tsc --noEmit` et par un rendu local des deux routes llms.
7. Rédaction du gabarit des futurs modules géopolitique et passages maritimes (§4.3).

## 3. Constats vérifiés (avec preuves)

### 3.1 Indexabilité route par route

| Route | Métadonnées | robots | canonical | JSON-LD | h1 (fichier) | Sitemap |
|---|---|---|---|---|---|---|
| `/` | oui | index | `/` | WebSite + Organization (layout), FAQPage (PageAccueil) | « Datlas » (AnalysesPage.tsx:273) | oui |
| `/economie`, `/demographie`, `/ressources`, `/conflits` | oui | index | oui | Dataset + BreadcrumbList (+FAQ) | dans le composant client (EconomiePage.tsx:1019, DemographiePage.tsx:638, RessourcesPage.tsx:297, ConflitsPage.tsx:317) | oui |
| `/pays`, `/pays/[slug]`, `/pays/[slug]/ressources` | oui | index | oui | oui | oui | oui (≈ 200 + ressources) |
| `/pays/[slug]/dette-publique` | via `articleRedige().metadata` | index | oui (fiche.tsx de chaque article) | Article | dans l'article | oui (4) |
| `/classements`, `/classements/[indicateur]` | oui | index | oui | Dataset, BreadcrumbList, FAQ | oui | oui (1 + 9) |
| `/comparer`, `/comparer/[paire]` | oui | index | oui, inverse → 308 | BreadcrumbList, FAQPage, WebPage | oui | oui (1 + 1 998) |
| `/ressources/[produit]` | oui | index | oui | oui | dans le composant | oui (18) |
| `/dette-publique` (+ `[slug]`, `analyses/[slug]`) | oui | index | oui | oui | oui ou composant | oui (96) |
| `/articles`, `/articles/[slug]` | oui | index | oui | Article | oui | oui (38) |
| pages de confiance et légales (`/methodologie`, `/sources`, `/cgu`…) | oui | index | oui | non (sauf méthodologie-données, plan du site) | `PageDoc.tsx` | oui |
| `/forum` | oui | index | oui | non | ForumPage.tsx (client) | oui |
| `/lecture/[slug]` | oui | **noindex** | oui | non | – | non ✔ |
| `/compte`, `/compte/connexion`, `/carnet` | oui | **noindex** + Disallow robots.txt | – | – | – | non ✔ |
| `/lab/datlas-home-v2` | oui | **noindex, nofollow** (page.tsx:13) | – | – | – | non ✔ |
| `/essais/accueil-b`, `/essais/donnees-cles`, `/essais/tableau-de-bord` | oui | **noindex, nofollow** | – | – | – | non ✔ |

- Les domaines `*.vercel.app` reçoivent `X-Robots-Tag: noindex, nofollow` (next.config.ts, `headers()`) : bonne protection contre le contenu dupliqué.
- `/lab` et `/essais` ne sont **pas** bloqués dans robots.txt, et c'est voulu : un `noindex` n'est lu que si la page peut être explorée.

### 3.2 robots.ts
- `src/app/robots.ts` : `*` est autorisé sauf `/compte`, `/carnet` et `/api/`. Un second groupe vise explicitement 15 robots d'IA (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot…) avec les mêmes interdictions, plus `sitemap` et `host`. Le fichier est conforme et n'a pas été modifié.
- Remarque : le second groupe n'ouvre rien de plus que `*`. Il est surtout déclaratif, ce qui est sans danger.

### 3.3 sitemap.ts (exécuté localement)
- 2 578 URL, 0 doublon. Répartition : comparer 1 999, pays 399, dette-publique 96, articles 38, ressources 19, classements 10, pages isolées 17.
- Toutes les familles de pages utiles sont présentes : pays, classements, comparer, articles, dette publique, `ressources/[produit]`, `pays/[slug]/ressources`.
- `lastModified` vaut `new Date()` (date de construction) pour pays, comparer, dette et classements, et une date figée **2025-07-01** pour `/` et `/articles` (sitemap.ts:13, 134, 140). Google ignore un `lastmod` qu'il juge peu fiable : ce signal est donc perdu.
- Les comparaisons sont ajoutées de façon massive : `pairesVedettes(36)` plus chaque pays face aux 8 plus grandes économies (sitemap.ts:79-80).

### 3.4 Canonical, hreflang, Open Graph
- Canonical présent sur 37 routes. Les 3 routes `/essais` et `/lab` n'en ont pas, ce qui est normal pour des pages noindex.
- **Aucun `hreflang`** (`grep -rn "hreflang\|languages:" src` ne renvoie rien). `html lang="fr"` et `og:locale fr_FR` sont posés. Avec un site entièrement en français, c'est cohérent.
- Images Open Graph : globale (`src/app/opengraph-image.tsx`), plus `pays/[slug]`, `pays/[slug]/dette-publique` et `comparer/[paire]`. Classements, ressources, articles à la une et rubriques reprennent l'image globale.
- Quand une page définit son propre `openGraph` sans `siteName` ni `locale` (par exemple `/economie`), ces champs disparaissent : la fusion des métadonnées par Next est superficielle (P3).

### 3.5 Données structurées
- Layout : WebSite et Organization (avec publishingPrinciples, correctionsPolicy et ownershipFundingInfo, très bons signaux de confiance). `sameAs: []` est vide.
- Dataset sur `/economie`, `/demographie`, `/conflits`, `/ressources`, `/classements/*`, `/pays/*`. Article sur les articles de dette et à la une (`src/articles/une/registre.tsx:54-55`, avec `dateModified = publie`).
- `src/lib/schema.ts` exporte `DATASET_SCHEMAS`, qui n'est **importé nulle part**. Il pointe vers des adresses `/map/...` redirigées et annonce une licence CC BY 4.0 que les mentions légales ne reprennent pas (mentions-legales/page.tsx:64). C'est du code mort, mais il ne faut pas le réutiliser tel quel (P3).

### 3.6 llms.txt / llms-full.txt
- Ils sont générés à la construction depuis `src/lib/llms.ts` : rubriques, 9 classements, 18 ressources, dette, pays, méthode, puis dans la version longue le top 10 et le rang de la France par indicateur, et les productions.
- Ce qui manquait (et a été ajouté, voir §5) : les 3 articles à la une, l'inventaire des conflits, les consignes de citation et la date de génération.

### 3.7 Contenu rendu côté serveur ou enfermé dans le JavaScript
- **Odometre** (`src/components/concept/Roulement.tsx:291-327`) : le rendu serveur produit, pour chaque chiffre, une colonne de spans « 0 1 2 … 9 » en `aria-hidden`. L'`aria-label` portant la valeur n'est posé qu'en JavaScript (ligne 258). Un robot qui n'exécute pas le JavaScript, et la plupart des collecteurs d'IA, lisent donc « 0123456789 0123456789… » à la place de « 105,4 T$ ». 21 usages dans 9 composants (accueil, Économie, Démographie, Conflits, Ressources, globes).
- **DonneesCles** (`src/components/analyses/DonneesCles.tsx:88-102`) : la phrase en mots est un `<span>` vide côté serveur, remplie par `textContent` après le chargement.
- **Globe d'accueil** (`AnalysesPage.tsx:196`, `ssr: false`) : les cinq marqueurs (PIB mondial, 1re économie, population, dette de la France, 200+ pays) n'existent qu'en WebGL.
- Les pages SEO (`/pays`, `/classements`, `/comparer`) sont en revanche entièrement rendues côté serveur, avec des tableaux HTML (classements, comparer) et des courbes SVG (`Mini`).
- Le texte caché `sr-only` de `/conflits` (page.tsx:52-56) contient la phrase clé : c'est bien, mais un texte caché n'est pas un texte visible. Mieux vaut le rendre visible dans l'introduction.

### 3.8 Structure des URL et maillage
- Les URL sont lisibles et françaises (`/pays/france`, `/comparer/chine-vs-etats-unis`, `/classements/pib-par-habitant`). Une paire inversée renvoie une 308 vers sa forme canonique.
- Fil d'Ariane visible et balisé sur les pages SEO, blocs `PlusLoin` sur les rubriques.
- **Lien sitewide vers une page noindex** : le menu `EnTete` contient « Test » → `/lab/datlas-home-v2` (`src/components/concept/pieces.tsx:233` et `:442`). Chaque page passe ainsi un lien vers une page non indexable, et l'expérimental est exposé au public.
- **Liens internes vers des redirections** : `/map/${theme}` (`src/components/lecture/LectureArticle.tsx:347`) et `carte: "/map/economy"` (`src/data/community/debates.ts:55…151`) passent par une 308.

### 3.9 Performance (hypothèses, faute de construction et de production accessibles)
- Les pages rubriques sont des composants client de 800 à 1 400 lignes (EconomiePage 1 380, RessourcesPage 951, DemographiePage 899, ConflitsPage 813), plus three.js pour les globes. `allegerSocle` réduit déjà les données envoyées sur `/economie`.
- Je n'ai pas pu mesurer le poids du HTML ni le LCP. À confirmer avec Speed Insights (déjà en place) ou par l'agent n° 9 après `npm run build`.

### 3.10 Bilingue
- `/api/translate` (`src/app/api/translate/route.ts`) traduit un texte de 500 caractères au plus via MyMemory, pour la bulle d'apprentissage (`TranslationBubble`, `SelectionApprentissage`). **Aucune page anglaise.**
- La description du layout et l'Organization (`availableLanguage: ["French","English"]`) évoquent l'anglais : cela reste exact (traduction d'apprentissage, contact) mais ne doit pas être présenté comme une version anglaise.

## 4. Recommandations

### 4.1 Problèmes

| # | Constat | Recommandation | Fichiers | Valeur / complexité | Risques | Critère de validation | P |
|---|---|---|---|---|---|---|---|
| R1 | Les chiffres des Odometre sont illisibles sans JavaScript | Rendre côté serveur un texte caché portant la valeur de base (déterministe, sans lecture de l'heure) et poser l'`aria-label` initial. Diff en §4.4-a | `src/components/concept/Roulement.tsx` | Forte / faible | Faible : pas d'écart d'hydratation, car la valeur dépend seulement de `cible` | `curl /economie \| grep "T\\$"` montre la valeur en texte ; aucune erreur d'hydratation en console | **P1** |
| R2 | 1 999 pages comparer dans le sitemap | Ne déclarer que `pairesVedettes(36)`, les paires de voisins et les paires des 20 plus grandes économies (≈ 300). Les autres restent accessibles et liées, mais hors sitemap. Diff en §4.4-b | `src/app/sitemap.ts` | Moyenne à forte / faible | Si des paires sont déjà indexées, elles le resteront (rien n'est supprimé) | Search Console : ratio indexées/déclarées > 70 % sur 8 semaines | **P1** (décision fondateur) |
| R3 | Pas de page par conflit | Créer `/conflits/[id-slug]` : 68 pages générées depuis l'inventaire, avec le gabarit §4.3. D'abord sous `/lab`, puis en production après validation | nouvelle route, `src/data/conflits` | Forte / moyenne | Contenu sensible : dater et sourcer chaque phrase, catégoriser (conflit, violence, tension) | 68 pages avec h1, source et date en HTML ; Dataset/Article valides au Rich Results Test | **P1** |
| R4 | Lien « Test » vers `/lab` dans le menu global | Retirer ce lien du menu public, ou le réserver au mode développement | `src/components/concept/pieces.tsx:233,442` | Moyenne / très faible | Aucun pour le SEO ; le fondateur s'en sert peut-être pour ses démonstrations | Plus aucun lien vers `/lab` dans le HTML de `/` | **P1** (décision fondateur) |
| R5 | `lastModified` peu fiable (date de construction ou 2025-07-01) | Utiliser la vraie date de mise à jour des données (année du millésime, `inventaire.date_inventaire`, `MODIFIE` des articles) | `src/app/sitemap.ts` | Moyenne / faible | – | Les `lastmod` changent seulement quand les données changent | P2 |
| R6 | Filet de sécurité absent pour les futures routes `/lab/*` | Ajouter `src/app/lab/layout.tsx`, qui pose `robots: { index:false, follow:false }` pour toutes les routes enfants (diff en §4.4-c). Non appliqué : un layout n'est pas une page et pourrait entrer en conflit avec les worktrees des autres agents | `src/app/lab/layout.tsx` (nouveau) | Moyenne / très faible | Conflit de fusion si un autre agent en crée un | `curl /lab/x` renvoie `noindex` même sans métadonnées sur la page | P2 |
| R7 | Liens internes vers `/map/*` (redirections) | Remplacer par les cibles finales (`/economie`, `/`) | `LectureArticle.tsx:347`, `data/community/debates.ts` | Faible / très faible | – | 0 lien `/map/` dans `src` | P2 |
| R8 | `/conflits` : la phrase clé n'existe qu'en `sr-only` | La rendre visible dans l'introduction (date, nombre, avertissement) | `ConflitsPage.tsx` | Moyenne / faible | – | Phrase visible au-dessus du globe | P2 |
| R9 | Images OG génériques pour classements, ressources et articles à la une | Ajouter `opengraph-image.tsx` par segment, sur le modèle de `pays/[slug]` | `src/app/classements/[indicateur]/`, `src/app/ressources/[produit]/` | Moyenne (partages) / faible | – | Aperçu correct dans le débogueur de partage | P2 |
| R10 | `og:siteName` et `og:locale` perdus sur les pages qui redéfinissent `openGraph` | Ajouter `siteName: "Datlas", locale: "fr_FR"` à ces pages | `economie`, `demographie`, `conflits`, `/`… | Faible / très faible | – | Balises présentes | P3 |
| R11 | `DATASET_SCHEMAS` mort (adresses `/map`, licence CC BY non attestée) | Supprimer, ou marquer obsolète (décision de l'agent principal, puisque la charte interdit de supprimer) | `src/lib/schema.ts` | Faible | Réutilisation par erreur | – | P3 |
| R12 | `Organization.sameAs` vide | Renseigner les comptes officiels (réseaux, Wikidata s'il y en a un) | `src/app/layout.tsx` | Moyenne pour le GEO (identité de l'entité) / très faible | N'inscrire que des comptes réels | – | P2 (fondateur) |

### 4.2 Opportunités

**a) Pages pays × indicateur** (`/pays/france/dette-publique` existe déjà pour 4 pays). Étendre à `/pays/[slug]/pib`, `/inflation`, `/chomage`, `/population` sur un gabarit court : h1 « PIB de la France (2024) », phrase factuelle datée et sourcée, série en tableau HTML (une ligne par année), rang mondial, comparaison avec les voisins, FAQ. Pour éviter le contenu mince à grande échelle, ne générer une page que si la série compte au moins 15 années observées. Valeur forte, complexité moyenne. **P2** (après R2).

**b) Conflits** : voir R3. Une page par fiche, plus une page par région. Seuls ces champs, présents dans l'inventaire, peuvent être affichés : nom, catégorie, zone, acteurs, situation, source et date. Pas de bilan humain inventé.

**c) Passages stratégiques** : une page par détroit ou canal (Ormuz, Malacca, Bab-el-Mandeb, Suez, Panama, Bosphore, Gibraltar, Danois, Douvres, Cap de Bonne-Espérance…) selon le gabarit §4.3. Sources ouvertes possibles : IMF PortWatch (transits journaliers, réseau autorisé par la charte), EIA *World Oil Transit Chokepoints*, CNUCED *Review of Maritime Transport*. C'est l'agent du module qui vérifie et date chaque chiffre.

**d) GEO (contenu citable par les assistants d'IA)**
- Une phrase autonome par chiffre : « [Sujet] : [valeur] en [année] ([organisme], [jeu]) ». C'est le composant `ChiffresCles` créé.
- Des tableaux HTML avec `<caption>`, `<th scope>`, la source et la date (composant `TableauDonnees`).
- Une date de mise à jour visible et une phrase « Pour citer » (composant `Citer`).
- Dataset et Article avec `isBasedOn` / `citation` vers la source d'origine (fabriques `Schemas.ts`).
- llms.txt complété (fait) ; à terme, une ligne par nouveau module.
- Pas de texte caché en `sr-only` à la place du visible ; pas de chiffre seulement dans le canevas.
- Aucun classement ni aucune citation par un assistant ne peut être promis. Ces mesures rendent seulement le contenu plus facile à extraire et à attribuer.

**e) Anglais** : ne pas publier de traduction automatique en masse (risque de contenu de faible qualité). Si le fondateur le décide, commencer par un sous-ensemble `/en/` (classements, 20 fiches pays, passages maritimes), traduit et relu, avec `alternates.languages` et `hreflang` réciproques. **P3, décision du fondateur.**

**f) 50 requêtes cibles** (intention ; page DATLAS qui y répond, existante ou à créer [*]). Elles servent à orienter le contenu ; aucune position n'est garantie.

| # | Requête | Intention | Page |
|---|---|---|---|
| 1 | pib par pays 2024 | information / classement | /classements/pib |
| 2 | classement pib mondial | classement | /classements/pib |
| 3 | pays le plus riche du monde pib par habitant | classement | /classements/pib-par-habitant |
| 4 | population mondiale en temps réel | donnée | /demographie |
| 5 | pays les plus peuplés du monde | classement | /classements/population |
| 6 | taux d'inflation par pays | classement | /classements/inflation |
| 7 | taux de chômage par pays europe | classement | /classements/chomage |
| 8 | pays les plus endettés du monde | classement | /dette-publique/analyses/pays-les-plus-endettes |
| 9 | dette publique france en % du pib | donnée | /pays/france/dette-publique |
| 10 | dette publique italie | donnée | /pays/italie/dette-publique |
| 11 | dette allemagne vs france | comparaison | /comparer/allemagne-vs-france |
| 12 | chine vs états-unis économie | comparaison | /comparer/chine-vs-etats-unis |
| 13 | inde ou chine population | comparaison | /comparer/chine-vs-inde |
| 14 | france en chiffres | navigation / donnée | /pays/france |
| 15 | pib de l'inde | donnée | /pays/inde, [*] /pays/inde/pib |
| 16 | évolution du pib de la chine depuis 1960 | série | /pays/chine, [*] /pays/chine/pib |
| 17 | balance commerciale par pays | classement | /classements/balance-commerciale |
| 18 | taux de natalité par pays | classement | /classements/natalite |
| 19 | densité de population par pays | classement | /classements/densite |
| 20 | premier producteur mondial de blé | classement | /ressources/ble |
| 21 | production mondiale de riz par pays | classement | /ressources/riz |
| 22 | pourquoi l'ukraine est stratégique | explication | /articles/ukraine-pourquoi-strategique-economiquement |
| 23 | plus grandes alliances économiques | explication | /articles/plus-grandes-alliances-economiques-mondiales |
| 24 | quel pays dominera l'économie mondiale | prospective | /articles/quel-pays-dominera-dans-20-ans |
| 25 | carte des conflits dans le monde | carte | /conflits |
| 26 | guerres en cours dans le monde 2026 | liste datée | /conflits, [*] /conflits/[slug] |
| 27 | conflit soudan explication | explication | [*] /conflits/guerre-civile-soudan |
| 28 | détroit d'ormuz pétrole pourcentage | donnée | [*] /passages-maritimes/detroit-d-ormuz |
| 29 | détroit de malacca importance | explication | [*] /passages-maritimes/detroit-de-malacca |
| 30 | canal de suez trafic mer rouge | donnée datée | [*] /passages-maritimes/canal-de-suez |
| 31 | bab el mandeb houthis navires | actualité / explication | [*] /passages-maritimes/bab-el-mandeb |
| 32 | canal de panama sécheresse transits | donnée | [*] /passages-maritimes/canal-de-panama |
| 33 | qu'est-ce qu'un point de passage stratégique | définition | [*] /passages-maritimes |
| 34 | d'où viennent les données de datlas | confiance | /sources, /methodologie |
| 35 | world gdp ranking by country | ranking | /classements/pib (FR) ; [*] /en/ |
| 36 | most indebted countries | ranking | /dette-publique/analyses/… ; [*] /en/ |
| 37 | inflation rate by country | ranking | [*] /en/rankings/inflation |
| 38 | unemployment rate by country | ranking | [*] /en/ |
| 39 | china vs us economy comparison | comparison | [*] /en/compare/… |
| 40 | world population live | data | /demographie ; [*] /en/ |
| 41 | strait of hormuz oil share | data | [*] /en/chokepoints/strait-of-hormuz |
| 42 | strait of malacca trade volume | data | [*] /en/chokepoints/… |
| 43 | suez canal transits 2025 | data | [*] /en/chokepoints/suez-canal |
| 44 | panama canal transits per day | data | [*] /en/chokepoints/panama-canal |
| 45 | maritime chokepoints list | list | [*] /en/chokepoints |
| 46 | ongoing armed conflicts list | list | [*] /en/conflicts |
| 47 | largest wheat producers | ranking | /ressources/ble ; [*] /en/ |
| 48 | france public debt percent of gdp | data | /pays/france/dette-publique ; [*] /en/ |
| 49 | why is ukraine economically important | explanation | /articles/ukraine… ; [*] /en/ |
| 50 | countries by population density | ranking | /classements/densite ; [*] /en/ |

Les requêtes 35 à 50 n'ont aujourd'hui qu'une réponse en français. Elles ne deviennent atteignables qu'avec l'option e).

### 4.3 Gabarit des futurs modules (géopolitique et passages maritimes)

S'applique à `/lab/geopolitique-v2` et `/lab/passages-maritimes` puis, après validation, à leur route de production (proposition : `/geopolitique/[slug]` et `/passages-maritimes/[slug]`). **Tant qu'une page est sous `/lab`, elle garde `robots: { index:false, follow:false }` et reste hors sitemap.** Le reste du gabarit s'y applique quand même, pour que le passage en production ne demande aucune réécriture.

**Ordre de la page (tout en HTML rendu côté serveur, globe ou canevas en plus, jamais à la place)**

1. `<Fil>` : Accueil › Passages maritimes › Détroit d'Ormuz.
2. `<h1>` = la question ou l'objet, avec l'année : « Détroit d'Ormuz : pétrole, trafic et enjeux (2026) ».
3. Introduction (2 ou 3 phrases, moins de 60 mots), qui répond directement : « Le détroit d'Ormuz relie le golfe Persique au golfe d'Oman. En [année], [x] millions de barils par jour y ont transité, soit [y] % de … ([organisme], [jeu]). » Une valeur non vérifiée n'est pas écrite.
4. `<ChiffresCles>` : 3 à 6 chiffres, chacun avec sa date, sa source et sa nature (observation, estimation, projection, revendication).
5. Le globe ou la carte (composant client). Le canevas porte un `aria-label` et renvoie au tableau.
6. `<h2>` Définitions : `<dl>` des termes (détroit, point de passage stratégique, TEU, transit, port en lourd…), plus `schemaGlossaire`.
7. `<h2>` Les données : `<TableauDonnees>` (série par année ou par mois, cellule absente = « n.d. »).
8. `<h2>` Contexte et enjeux : texte daté, chaque affirmation sourcée ; les revendications sont présentées comme telles (« selon le gouvernement X »).
9. `<h2>` Sources : liste des organismes, jeux, codes de série, URL et dates de récupération.
10. `<Citer>` : date de mise à jour visible et formule de citation.
11. `<Faq>` (4 à 6 questions réelles, réponses de 1 ou 2 phrases reprenant les chiffres datés), plus `schemaFaq`.
12. `<PlusLoin>` : pays riverains (`/pays/…`), passages voisins, conflits liés (`/conflits/...`), ressources (`/ressources/petrole` s'il existe).

**Métadonnées (exemple)**

```ts
export const metadata: Metadata = {
  title: { absolute: "Détroit d'Ormuz : pétrole, trafic et enjeux (2026) | Datlas" }, // ≤ 60 caractères avant « | Datlas » si possible
  description: "Combien de pétrole passe par le détroit d'Ormuz ? Volumes, part mondiale, pays riverains et risques, chiffres datés et sourcés (EIA, PortWatch).", // 140-158 caractères
  alternates: { canonical: "/passages-maritimes/detroit-d-ormuz" },
  openGraph: { type: "article", url: urlAbs("/passages-maritimes/detroit-d-ormuz"), siteName: "Datlas", locale: "fr_FR",
               title: "Détroit d'Ormuz : pétrole, trafic et enjeux", description: "…" },
  twitter: { card: "summary_large_image", title: "Détroit d'Ormuz", description: "…" },
  robots: { index: false, follow: false }, // ← SOUS /lab UNIQUEMENT ; à retirer au passage en production
};
```

**JSON-LD (avec les fabriques créées)**

```tsx
import { JsonLd, schemaFaq, schemaFil } from "@/components/seo/Elements";
import { schemaArticleDate, schemaGlossaire, schemaJeuDeDonnees, schemaLieu } from "@/components/seo/Schemas";
import { ChiffresCles, Citer, TableauDonnees } from "@/components/seo/Citable";

<JsonLd data={[
  schemaFil([{ label: "Accueil", url: SITE_URL }, { label: "Passages maritimes", url: urlAbs("/passages-maritimes") }, { label: "Détroit d'Ormuz", url }]),
  schemaLieu({ nom: "Détroit d'Ormuz", url, pays: ["Iran", "Oman"], memeQue: ["https://fr.wikipedia.org/wiki/Détroit_d'Ormuz"] }),
  schemaJeuDeDonnees({ nom: "Transits quotidiens par le détroit d'Ormuz", description: "…", url, couvertureTemporelle: "2019/2026",
    couvertureSpatiale: "Détroit d'Ormuz", modifie: "2026-12-01", sources: [{ nom: "IMF PortWatch", url: "https://portwatch.imf.org", organisme: "FMI" }] }),
  schemaArticleDate({ titre: "Détroit d'Ormuz : pétrole, trafic et enjeux", description: "…", url, publie: "2026-12-20" }),
  schemaGlossaire({ nom: "Vocabulaire du transport maritime", url, termes: [{ terme: "Point de passage stratégique", definition: "…" }] }),
  schemaFaq(faq),
]} />
```

**Module géopolitique (variante)** : le h1 porte l'objet daté (« Guerre civile au Soudan : acteurs, zones et chronologie (inventaire du 31 octobre 2026) ») ; `ChiffresCles` ne reprend que des chiffres d'UCDP, d'ACLED ou d'une source nommée, avec leur nature ; on ajoute `schemaPage` avec `sujets` = pays concernés. Pas de `Event` schema (dates de début et de fin incertaines). La catégorie (« conflit armé », « violences armées », « tension géopolitique ») figure dans le h1 ou dans la première phrase.

**Contrôles avant mise en production** : h1 unique ; chiffre clé présent dans `curl | grep` ; source et date visibles à côté de chaque chiffre ; canonical ; page ajoutée à `sitemap.ts` et à `llms.txt` ; Rich Results Test valide ; aucun `noindex` résiduel ; liens entrants depuis `/pays/[riverain]` et la rubrique.

### 4.4 Diffs proposés (non appliqués, hors périmètre)

**a) R1 – `src/components/concept/Roulement.tsx`** (texte lisible côté serveur, valeur déterministe)

```diff
@@ export function Odometre(
   let i = -1;
+  /* Le nombre en clair, dans le HTML livré : lu par les moteurs, les assistants d'IA et les lecteurs d'écran avant le JavaScript.
+     C'est la valeur de base (déterministe, sans lecture de l'heure) : aucun écart d'hydratation. */
+  const enClair =
+    new Intl.NumberFormat("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(cible) +
+    unite.replace(/&nbsp;/g, " ");
   return (
-    <span ref={racine} className={`rl ${className ?? ""}`} role="text">
+    <span ref={racine} className={`rl ${className ?? ""}`} role="text" aria-label={enClair}>
+      <span className="sr-only">{enClair}</span>
       {cases.map((c, k) => {
```
Vérifier que `sr-only` existe dans les styles globaux (sinon, utiliser la classe équivalente du projet). Pour les compteurs continus, la valeur de base correspond à la date `depuis` : la phrase visible voisine doit indiquer cette date.

**b) R2 – `src/app/sitemap.ts`** (réduction des paires déclarées ; les pages restent en ligne)

```diff
-  for (const [a, b] of pairesVedettes(36)) ajoute(a, b);
-  const grands = paysVedettes(8);
-  for (const p of tousLesPays()) for (const g of grands) if (p.nom !== g.nom) ajoute(p, g);
+  for (const [a, b] of pairesVedettes(36)) ajoute(a, b);
+  /* Les 20 plus grandes économies entre elles (190 paires) : les seules comparaisons
+     que l'on déclare. Les autres existent et restent liées depuis les fiches pays. */
+  const grands = paysVedettes(20);
+  for (const p of grands) for (const g of grands) if (p.nom !== g.nom) ajoute(p, g);
```

**c) R6 – nouveau `src/app/lab/layout.tsx`**

```tsx
import type { Metadata } from "next";
/* Toute route expérimentale est hors index, même si sa page oublie de le dire. */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function LabLayout({ children }: { children: React.ReactNode }) { return children; }
```

**d) R5 – `src/app/sitemap.ts`** : remplacer `LAST_MODIFIED_STATIC` (2025-07-01) de `/` et `/articles` par la date la plus récente de `CATALOGUE_UNE[].publie` et de `CATALOGUE_DETTE[].modifie`. Pour `/conflits`, utiliser `inventaire.date_inventaire` au lieu de la date figée 2026-09-22.

## 5. Fichiers

**Analysés** : `src/app/**/page.tsx` (40), `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `llms.txt/route.ts`, `llms-full.txt/route.ts`, `opengraph-image.tsx` (4), `next.config.ts`, `src/lib/{schema,llms,site}.ts`, `src/components/seo/*`, `src/components/analyses/{AnalysesPage,DonneesCles,PageAccueil}.tsx`, `src/components/concept/{Roulement,pieces,EconomiePage}.tsx`, `src/components/conflits/ConflitsPage.tsx`, `src/data/conflits/*`, `src/articles/{dette,une}/catalogue.ts`, `src/app/api/translate/route.ts`, `src/app/lab/**`, `src/app/essais/**`.

**Créés**
- `src/components/seo/Schemas.ts` : fabriques JSON-LD `schemaJeuDeDonnees`, `schemaArticleDate`, `schemaListeClassee`, `schemaLieu`, `schemaGlossaire` et `schemaPage` (propriétés vides omises ; s'utilisent avec `JsonLd` existant).
- `src/components/seo/Citable.tsx` : composants serveur `ChiffresCles`, `TableauDonnees` et `Citer` (« n.d. » pour une valeur absente, source et date en clair).
- `docs/pilotage/agents/08-seo-geo.md` (ce rapport).

**Modifiés (additifs)**
- `src/app/llms.txt/route.ts` : sections « Articles à la une », « Conflits » et « Citer Datlas » insérées avant « Optional » ; le texte de `llmsCourt()` est inchangé.
- `src/app/llms-full.txt/route.ts` : le texte de `llmsComplet()` est suivi des articles à la une et de l'inventaire des 68 conflits par catégorie (nom, région, zone, situation, description, source et URL, date de fiche), avec les avertissements de l'inventaire déjà affichés sur `/conflits`.

Aucune page existante n'importe les nouveaux composants : le comportement du site ne change pas. Non modifiés : `robots.ts` (conforme), `sitemap.ts` (complet ; propositions en §4.4) et les pages `/lab` et `/essais` (toutes ont déjà `noindex, nofollow`).

## 6. Tests réalisés

| Test | Résultat |
|---|---|
| `npx tsc --noEmit` | OK (code 0) |
| Exécution de `sitemap()` (tsx) | 2 578 URL, 0 doublon, 0 URL lab/essais/lecture/compte/carnet |
| Rendu local de `GET` llms.txt | 104 lignes ; sections dans l'ordre, « Optional » en dernier |
| Rendu local de `GET` llms-full.txt | 457 lignes ; 68 fiches réparties en 3 catégories (dont 29 conflits armés) |
| curl / WebFetch https://datlas.world | **Impossible** : hôte refusé par le réseau de la session (à refaire si l'hôte est autorisé) |
| `npm run build` | Non lancé (réservé à l'agent n° 9) |

## 7. Besoins envers les autres agents

- **Agent n° 9 (qualité)** : après la construction, vérifier `/llms.txt` et `/llms-full.txt` (statique, 200, `text/plain`) et mesurer le poids HTML et JS de `/`, `/economie` et `/conflits`. Vérifier aussi, en HTML brut, que les chiffres clés sont absents tant que R1 n'est pas appliqué (`curl -s / | grep -c 0123456789`).
- **Agents géopolitique et passages maritimes** : suivre le gabarit §4.3 et utiliser `Schemas.ts` et `Citable.tsx`. Garder `noindex` sous `/lab`. Me transmettre la liste des slugs et des sources pour llms.txt et le sitemap au passage en production.
- **Agent front/design (propriétaire de `Roulement.tsx` et `pieces.tsx`)** : appliquer R1 (diff §4.4-a) et R4.
- **Agent données conflits** : fournir des slugs stables par fiche (`id` + nom) pour R3.

## 8. Décisions nécessitant le fondateur

1. Réduire les comparaisons déclarées dans le sitemap de 1 999 à environ 220 (R2).
2. Retirer le lien « Test » du menu public (R4).
3. Créer des pages par conflit (R3), sujet sensible sur le plan éditorial.
4. Version anglaise : la faire ou non, et sur quel périmètre (§4.2-e).
5. Comptes officiels à déclarer dans `sameAs` (R12) et licence de réutilisation des contenus Datlas (à préciser dans les mentions légales avant de l'annoncer dans un Dataset).
6. Autoriser `datlas.world` dans le réseau des sessions d'agents, pour auditer la production.
