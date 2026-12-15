# Agent n°1 · Conseiller stratégique et innovation

Date : 15 décembre 2026 · Périmètre : stratégie produit, concurrence, positionnement, modèle économique, feuille de route.
Fichier unique créé. Aucun fichier existant modifié, aucun commit, aucun build.

---

## 1. Synthèse

1. DATLAS a un vrai socle : 217 fiches pays construites depuis des données Banque mondiale et ONU, 9 classements, environ 1 700 comparaisons indexables, 18 fiches de ressources FAOSTAT, 68 fiches de conflits, une chaîne d'import reproductible. Le tout est rédigé en bon français, avec un soin réel pour les sources.
2. Le produit est **dispersé**. Sur les 40 derniers commits, 22 portent sur l'accueil, le globe ou l'onglet « Test » (voir §3.1). Pendant ce temps, l'énergie, le commerce, la santé, l'environnement et les transports, tous annoncés dans la mission, n'ont **aucune donnée** dans le dépôt.
3. **Il n'existe pas de version anglaise.** Il y a un outil de traduction mot à mot (API MyMemory) destiné à apprendre l'anglais. Le site est 100 % `fr` : `inLanguage: "fr"`, `locale: "fr_FR"`, aucun `hreflang`.
4. L'onglet « Ressources » ne contient que de l'agriculture (avocats, viande de canard, piments…). On n'y trouve ni pétrole, ni gaz, ni lithium, ni cuivre, ni terres rares. C'est le plus grand écart entre la promesse (« géopolitique des ressources ») et le réel.
5. **Fenêtre stratégique rare :** la CIA a cessé de publier le World Factbook le 4 février 2026. La référence « fiche pays neutre et sourcée » est orpheline, et aucun acteur francophone moderne ne l'occupe. Perspective Monde (Sherbrooke) est l'acteur établi, mais vieillissant.
6. **Menace structurelle :** les réponses IA de Google réduisent fortement les clics sur les requêtes factuelles, du type « PIB de la France ». Une stratégie fondée sur des milliers de pages chiffres est fragile. La valeur doit venir de l'explication, de l'interactivité et de la citabilité (GEO), pas du chiffre brut.
7. Positionnement recommandé : **« L'atlas francophone qui explique le monde par les données : chaque chiffre sourcé, chaque carte expliquée, pour se faire son propre avis en cinq minutes. »**
8. Priorités P0 : (a) sortir « Test » de la navigation et geler les essais d'accueil ; (b) créer un onglet « Énergie et matières premières » ; (c) faire de la fiche pays la « fiche de référence » post-Factbook ; (d) lancer un format récurrent « Le chiffre expliqué » ; (e) fixer une seule métrique nord : visiteurs qui reviennent.
9. Le forum, le compte, le carnet et la traduction sont des investissements prématurés pour un site sans audience mesurée. Il faut les geler, pas les supprimer (charte, règle 1).
10. Modèle économique réaliste à 12 mois : éducation (licences établissements et kits enseignants), puis licences d'infographies et de widgets pour les médias francophones. Une API payante n'a pas de sens avant d'avoir des données propres et différenciantes.

---

## 2. Travaux réellement effectués

- Lecture de la charte `docs/pilotage/CHARTE-AGENTS.md`.
- Inventaire des 40 routes `page.tsx` de `src/app` et lecture des pages clés : accueil, essais, lab, forum, pays, comparer, conflits, robots, sitemap, layout.
- Inventaire des données : `data/`, `src/data/`, `public/ressources/index.json`, `src/data/conflits/enrichi.json`, `data/catalogue-indicateurs.json`, `data/countries/*.json`.
- Comptage des articles par catalogue : `src/articles/une`, `src/articles/dette`, `src/data/*/articles.ts`, `src/data/dettes/*`.
- Historique git : 124 commits, du 14 mai 2026 au 15 décembre 2026. J'ai lu les 124 et compté les thèmes des 40 derniers.
- Lecture de la navigation (`src/components/concept/pieces.tsx`), du stockage du forum (`src/components/community/store.ts`) et de l'API de traduction (`src/app/api/translate/route.ts`).
- Recherche web sur 12 acteurs et tendances : OWID, Statista, Visual Capitalist, ACLED, CIA Factbook, Le Grand Continent, Kiel Tracker, Gapminder, IMF PortWatch, Datawrapper/Flourish, Perspective Monde, impact des AI Overviews. Les sources sont listées en §3.3.
- Limite : le réseau de la session refuse certains domaines (aljazeera.com, par exemple). Les sites concurrents n'ont pas été inspectés visuellement, seulement par recherche. Les éléments concurrentiels sont donc des **faits de sources secondaires**, signalés comme tels.

---

## 3. Constats vérifiés

### 3.1 Le produit réel (faits vérifiés dans le code)

| Élément | Constat | Preuve |
|---|---|---|
| Routes | 40 pages, dont 3 essais (`/essais/accueil-b`, `/essais/donnees-cles`, `/essais/tableau-de-bord`) et 1 lab (`/lab/datlas-home-v2`), toutes en `noindex` | `src/app/essais/*/page.tsx`, `src/app/lab/datlas-home-v2/page.tsx:12-14` |
| Onglet « Test » | **Présent dans la navigation principale** (ordinateur) et dans la barre du bas (téléphone). Il pointe vers une page `noindex` | `src/components/concept/pieces.tsx:233` et `:442` |
| Navigation | Économie, Démographie, Conflits, Ressources, **Forum**, Comparer, Articles, Test. **Absents** : Pays, Classements, Dette publique | `pieces.tsx:225-234` |
| Version anglaise | **Inexistante.** Aucun dossier i18n, aucun `hreflang`, `locale: fr_FR`. La « traduction en anglais » annoncée dans la description du site est une bulle de traduction de sélection via MyMemory | `src/app/layout.tsx` (metadata), `src/app/api/translate/route.ts:17` |
| Pays | 218 entrées au référentiel, 217 fichiers `data/countries/*.json` | `data/referentiel-pays.json`, `data/countries/` |
| Indicateurs | 4 séries par pays dans `data/countries` (PIB, PIB/hab, inflation, balance), 1960-2025. 11 « lignes » affichées sur la fiche pays (population, PIB, PIB/hab, superficie, densité, dette, inflation, chômage, natalité, mortalité, balance). 9 classements | `data/catalogue-indicateurs.json`, `src/data/seo/textes.ts:30-40`, `src/data/seo/classements.ts` |
| Comparaisons | 36 paires vedettes + chaque pays × 8 grands pays, soit environ 1 700 URL déclarées au sitemap | `src/app/sitemap.ts` |
| Ressources | **18 produits, tous agricoles** (FAOSTAT QCL) : avocats, céréales n.c.a., piments, cacao, œufs, viande de chameau, poulet, canard, porc, huile d'olive, pommes de terre, quinoa, lait, riz, tournesol, tomates, blé, vin. **Aucune ressource énergétique ni minière** | `public/ressources/index.json` |
| Conflits | 68 fiches. Le fichier source porte le statut « BASE PARTIELLE / NON PRETE A PUBLICATION AUTOMATIQUE », mais la page est publiée et indexée. Une mention « À vérifier » s'affiche par élément | `src/data/conflits/enrichi.json` (champ `statut`), `src/components/conflits/FicheDetail.tsx:48` |
| Articles | 3 articles « à la une » (Ukraine, alliances, dans 20 ans), 4 articles longs dette (France, Allemagne, Espagne, Italie), 17 analyses de dette, 7 dossiers dette, 35 « lectures » anciennes (économie 8, épidémies 8, empires 6, militaire 6, politique 7), 18 articles ressources générés. **Moins de 10 articles éditoriaux originaux de fond** | `src/articles/une/catalogue.ts`, `src/articles/dette/catalogue.ts`, `src/data/*/articles.ts`, `src/data/dettes/analyses.ts` |
| Thèmes orphelins | Épidémies, empires, militaire et politique n'existent plus que comme articles anciens, sans onglet | `src/data/{epidemics,military,politics,empires}/articles.ts` |
| Forum | Branché sur Supabase (comptes, votes, modération). Placé dans la navigation principale, sans preuve d'usage | `src/components/community/store.ts`, `src/app/forum/page.tsx` |
| « Temps réel » | Compteurs « Données en temps réel » qui sont des valeurs **annuelles étalées** sur l'année. Le code le dit honnêtement, mais pas le libellé | `src/data/ressources/tempsReel.ts:1-9` |
| SEO/GEO | Bon socle : `llms.txt`, robots ouverts aux IA, JSON-LD `Dataset` avec licence CC BY 4.0, sitemap complet. Mais `lastModified: aujourdhui` pour les pays et les paires est un signal de fraîcheur artificiel | `src/app/robots.ts`, `src/app/pays/[slug]/page.tsx:73-83`, `src/app/sitemap.ts` |
| Mesure | Vercel Analytics, Speed Insights et Clarity sont en place depuis le 12 décembre 2026. Aucune donnée d'audience n'est disponible dans le dépôt | `docs/mesure/LISEZ-MOI.md` |
| Volume de code | Environ 49 700 lignes TS/TSX dans `src` | `wc -l` |

**Trajectoire git (124 commits, 7 mois) :**
- mai-octobre : site « per-theme » (économie, épidémies, empires, militaire, politique) en anglais/français mêlés ;
- novembre : refonte « Datlas », conflits, ressources FAOSTAT, apprentissage (carnet), puis épuration (106 fichiers supprimés). On note aussi un atlas du Moyen-Orient **créé puis annulé le même jour** (`9875ea1`, `28ceb5e`) ;
- décembre : **22 des 40 derniers commits** concernent l'accueil, le globe ou l'onglet Test. Sur l'historique complet, 25 commits contiennent « accueil », « hero » ou « home », soit environ 10 refontes successives de la page d'accueil.

Conclusion factuelle : l'effort est concentré sur la vitrine (accueil, globe, animations), au détriment de la profondeur (données, sujets, articles).

### 3.2 Forces et faiblesses

**Forces (vérifiées)**
- Une chaîne de données reproductible et traçable : scripts `donnees:*`, `ressources:*`, `conflits:*` (`package.json`) et sources nommées par série (codes WDI dans `catalogue-indicateurs.json`).
- Une honnêteté méthodologique rare : états « Documenté / À vérifier » sur les conflits, commentaires explicites sur ce que les compteurs ne sont pas.
- Un SEO programmatique solide : 217 pays × fiche, FAQ et Dataset JSON-LD, classements, paires.
- Une ouverture GEO en avance : `llms.txt`, robots IA explicitement autorisés.
- Un français soigné, une identité visuelle (globe), une version mobile travaillée.
- Les articles longs de dette (France, Allemagne, Espagne, Italie) sont le meilleur exemple de ce que DATLAS peut faire de mieux que les autres : le chiffre, plus l'explication, plus l'interactivité.

**Faiblesses (vérifiées)**
- Couverture thématique très en deçà de la mission : pas d'énergie, de commerce bilatéral, de santé (hors anciens articles épidémies), d'environnement/CO₂, de transports ni de politique (élections, régimes).
- Ressources sans énergie ni minerais : c'est un contresens éditorial pour un site de géopolitique.
- Pas d'anglais : marché limité, et incohérence avec l'objectif « FR/EN cohérents ».
- Navigation polluée par « Test » et « Forum », alors que « Pays » et « Classements », probablement les pages d'entrée SEO principales, n'y figurent pas.
- Peu de contenu éditorial original : moins de 10 articles de fond.
- Conflits publiés alors que la base se déclare elle-même partielle. C'est un risque réputationnel élevé sur un sujet sensible.
- Dispersion : 3 essais, 1 lab, 2 versions d'accueil (`variante="texte"`), un forum, un compte, un carnet, un outil de traduction. Ce sont autant de surfaces à maintenir pour une équipe très réduite (hypothèse : un fondateur assisté d'agents IA).

**Redondances et fonctionnalités peu pertinentes à ce stade**

| Fonctionnalité | Avis | Justification |
|---|---|---|
| `/essais/*` (3) + `/lab/datlas-home-v2` | Geler, garder en `noindex`, sortir « Test » des menus | Un visiteur qui clique sur « Test » voit un produit inachevé. L'onglet occupe 1 place sur 6 dans la barre mobile |
| Forum | Retirer de la navigation principale (le laisser accessible) | Un forum vide nuit à la crédibilité, demande de la modération (DSA, cf. `/moderation`) et a besoin d'une masse critique d'audience qui n'existe pas. Mieux vaut des commentaires sourcés sous les articles, plus tard |
| Compte / carnet | Geler | Utile seulement s'il y a des visiteurs récurrents. Le carnet de révision a du sens dans l'offre éducation (§4), pas avant |
| Traduction MyMemory | Ne pas la présenter comme « version anglaise » | Dépendance à un service tiers gratuit, qualité variable. Dire « traduction en anglais » dans la description du site est trompeur |
| Compteurs « temps réel » | Renommer « estimation au rythme annuel » | Sinon, c'est contradictoire avec la neutralité et la charte (règle 4 : distinguer observation, estimation et projection) |

### 3.3 Concurrence et bonnes pratiques

Faits issus de sources secondaires et de pages officielles consultées par recherche (voir liens). Les jugements « ce qu'ils ne font pas » sont des **hypothèses d'analyste**.

| Acteur | Ce qu'il fait mieux | Ce qu'il ne fait pas | Espace pour DATLAS |
|---|---|---|---|
| **Our World in Data** | Profondeur (milliers d'indicateurs), rigueur, graphiques CC BY intégrables, financement par dons et subventions ([FAQ](https://ourworldindata.org/faq), [donate](https://ourworldindata.org/donate)) | Anglais seulement, peu de géopolitique ou de conflits « chauds », peu de narration pour les débutants | Ne pas le concurrencer : **le réutiliser** (CC BY) et le traduire, le contextualiser, le croiser avec la géopolitique |
| **Gapminder** | Pédagogie de la « fausse intuition » (quiz *Worldview Upgrader*, certificats) ([upgrader](https://gapminder.org/upgrader)) | Peu d'actualité, peu de géopolitique, offre francophone faible | Reprendre le principe « devinez avant de voir » sur l'actualité francophone |
| **Visual Capitalist** | Volume et viralité. Revenus : publicité, licences (plans à 849 $/mois et 2 900 $/mois relevés), adhésion VC+, sponsors ([FAQ](https://www.visualcapitalist.com/frequently-asked-questions), [licensing](https://licensing.visualcapitalist.com/?p=27544)) | Statique, peu sourcé en détail, biais « finance anglo-saxonne », parfois sponsorisé | Infographies **interactives et sourcées en français**, licenciables aux médias francophones |
| **Statista** | Exhaustivité, B2B. Prix médian estimé à environ 25 000 $/an par acheteur, selon [Vendr](https://www.vendr.com/marketplace/statista) (source tierce) | Peu d'explication, paywall, pas de récit | Montre que le **B2B de la donnée prête à l'emploi** paie. DATLAS n'a pas la profondeur pour l'attaquer de front |
| **CIA World Factbook** | Référence historique de la fiche pays | **Arrêté le 4 février 2026** ([NBC](https://www.nbcnews.com/politics/politics-news/cia-discontinues-publication-world-factbook-reference-tool-rcna257515), [Washington Times](https://m.washingtontimes.com/news/2026/feb/5/end-era-cia-discontinues-popular-world-factbook-reference-site/)) | **Opportunité n°1** : devenir la fiche pays de référence en français, puis en anglais |
| **Perspective Monde (Sherbrooke)** | Concurrent francophone direct : fiches de plus de 150 pays depuis 1945, très utilisé dans les écoles en France, au Canada, en Belgique, au Maroc et en Suisse ([USherbrooke](https://www.usherbrooke.ca/flsh/recherche/projets-de-recherche-marquants/perspective-monde)) | Interface datée, peu d'interactivité moderne (hypothèse à vérifier visuellement), fondateur à la retraite | Preuve d'une **demande éducative francophone**. DATLAS peut en être le successeur moderne, voire un partenaire |
| **Le Grand Continent** | Analyses géopolitiques de haut niveau, cartes et graphiques réservés aux abonnés, offres institutionnelles pour universités et entreprises ([offres](https://legrandcontinent.eu/fr/offre-abonnement/)) | Pas d'outil de données en libre-service, public expert | DATLAS = **l'outil grand public** qui complète ce type de revue (partenariat possible) |
| **Le Monde diplomatique (cartes)** | Cartographie éditoriale d'auteur, notoriété | Statique, payant, ligne éditoriale engagée | Neutralité affichée + interactivité |
| **Kiel Ukraine Support Tracker** | Base thématique unique, mises à jour régulières très reprises par la presse ([IfW Kiel](https://www.ifw-kiel.de/publications/news/ukraine-support-tracker-europe-now-leading-spender-on-weapons-production-for-ukraine)) | Tableur austère, en anglais | Modèle à imiter : **un tracker thématique propriétaire** génère des citations médias. DATLAS peut en **visualiser** un en français, avec attribution |
| **ACLED** | Données d'événements de conflit de référence | Licence : l'accès commercial exige une licence d'entreprise (CLUF du 8 juillet 2025), et l'usage IA est restreint ([EULA](https://acleddata.com/eula)) | Attention juridique : DATLAS, s'il devient commercial, ne peut pas réutiliser ACLED librement. **Préférer UCDP** (déjà connecté : `conflits:ucdp`) |
| **CFR Global Conflict Tracker** | Fiches conflit courtes et lisibles, autorité | Anglais, peu de données chiffrées interactives | Les fiches conflits DATLAS peuvent le dépasser en francophonie **à condition d'être vérifiées** |
| **Flourish / Datawrapper** | Outils de visualisation des rédactions, version gratuite avec mention, programme gratuit pour les rédactions chez Flourish ([Datawrapper](https://www.datawrapper.de/pricing), [Flourish](https://flourish.studio/resources/faq)) | Ce sont des outils, pas des contenus | Ne pas réinventer l'outil. Pour les médias, vendre **des contenus et des widgets prêts**, pas un éditeur |
| **The Pudding / FT / Economist** | Journalisme visuel narratif (« scrollytelling ») de très haut niveau | Rythme lent, anglais, paywall pour FT et Economist | Inspirer 1 format long interactif par mois en français |
| **IMF PortWatch / MarineTraffic** | Trafic maritime quotidien par satellite (AIS) sur 28 détroits (PortWatch) | Interfaces d'experts | Données **ouvertes et réutilisables** pour un module « routes et détroits » expliqué |

**Tendance lourde (fait vérifié, sources secondaires) :** les résumés IA de Google réduisent les clics. Selon Pew (2025), 8 % de clics avec résumé contre 15 % sans. Selon Ahrefs (décembre 2025), le taux de clic organique en position 1 baisse d'environ 58 % ([Search Engine Land](https://www.searchengineland.com/google-ai-overviews-hurting-clicks-study-459434/), [Press Gazette](https://pressgazette.co.uk/publishers/digital-journalism/google-ai-overviews-publishers-report-clickthroughs-authoritas-report/), [Ahrefs](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/)). Conséquence : les pages « PIB de X » seront de plus en plus résumées par les moteurs sans clic. Le GEO doit viser **la citation** (données exclusives, explications, tableaux exportables), pas seulement le classement.

**Espace libre identifié (synthèse) :**
1. **Francophonie** : aucun acteur moderne, neutre et interactif ne couvre économie, démographie, géopolitique et ressources en français (Perspective Monde excepté, vieillissant).
2. **Croisement** économie × géopolitique × ressources, le cœur de la différence. OWID fait l'économie et le développement, CFR et ACLED les conflits, aucun ne les relie pour le grand public. Exemple : « Qui dépend du détroit d'Ormuz, et pour quoi ? »
3. **Pédagogie** (lycée, prépa, Sciences Po, concours, « HGGSP » en France), un marché réel et identifiable.
4. **Après le Factbook** : la fiche pays de référence est à prendre.

---

## 4. Recommandations

Légende : V = valeur (1 à 5), C = complexité (1 à 5), coût en jours-agent estimés (hypothèse), R = risque.

### R1 · Sortir « Test » de la navigation, geler les essais d'accueil · **P0**
- **Constat** : `pieces.tsx:233,442` ; 22 des 40 derniers commits portent sur l'accueil ou le globe.
- **Problème** : la vitrine absorbe l'effort et un visiteur tombe sur une page expérimentale depuis le menu.
- **Recommandation** : retirer l'entrée « Test » des deux menus (ajout et retrait d'un élément de liste, sans suppression de la route). Geler toute nouvelle variante d'accueil pendant 3 mois. Décider via un test A/B mesuré (Vercel Analytics est en place), pas au ressenti.
- **Justification** : la page d'accueil représente une petite part des entrées sur un site à SEO programmatique (hypothèse à vérifier dans Analytics). Ce sont les fiches pays, classements et articles qui portent l'acquisition.
- **Fichiers** : `src/components/concept/pieces.tsx`. Agent responsable : navigation/UX.
- V4 · C1 · 0,5 j · R faible · **Validation** : « Test » absent des menus, route toujours accessible en `noindex`.
- **Décision du fondateur requise** : oui (la charte interdit de retirer un onglet, cf. §8).

### R2 · Ajouter « Pays » et « Classements » à la navigation, rétrograder « Forum » · **P0**
- Les pages qui captent la demande (fiches pays, classements) sont invisibles dans le menu. Le forum, sans masse critique, l'occupe.
- V4 · C1 · 0,5 j · R faible. **Décision du fondateur requise.**

### R3 · Onglet « Énergie et matières premières » · **P0**
- **Constat** : les 18 ressources sont agricoles (`public/ressources/index.json`).
- **Recommandation** : premier lot de 8 fiches (pétrole, gaz, charbon, uranium, lithium, cuivre, cobalt, terres rares), avec production, réserves et exportations par pays. Réutiliser le gabarit `ressources/[produit]`.
- **Sources** : Energy Institute *Statistical Review* (OWID le republie en CC BY), USGS *Mineral Commodity Summaries* (domaine public), UN Comtrade (exportations, réseau autorisé), EIA.
- **Dépendances** : agent données (import, en `staging/`), agent éditorial.
- V5 · C3 · 8-12 j · R moyen (hétérogénéité des unités, réserves déclaratives à marquer comme « revendication »).
- **Validation** : 8 fiches publiées, chaque série avec code de source et date de récupération, chaque estimation marquée comme telle.

### R4 · La fiche pays devient « la fiche de référence » post-Factbook · **P0**
- **Opportunité** : le Factbook est arrêté depuis le 4 février 2026.
- **Recommandation** : enrichir `/pays/[slug]` de façon additive avec régime politique, chef de l'État et du gouvernement (Wikidata), langues, religions, espérance de vie, émissions de CO₂, mix énergétique, 5 premiers partenaires commerciaux (Comtrade), appartenance aux organisations (UE, OTAN, BRICS, OPEP…), conflits liés, et un bloc « En 5 phrases » rédigé et neutre. Ajouter un bouton « Citer cette fiche » (APA et format presse) et l'export CSV.
- **Justification** : la page d'entrée naturelle des recherches pays, la plus citable par les IA (GEO) et la plus utile aux élèves.
- V5 · C3 · 10-15 j (217 pays, génération partiellement automatique) · R moyen (exactitude des champs politiques, à dater systématiquement).

### R5 · Format récurrent « Le chiffre expliqué » (hebdomadaire) · **P0**
- **Constat** : moins de 10 articles originaux. Le meilleur contenu (articles dette) prouve le savoir-faire.
- **Recommandation** : chaque semaine, un chiffre d'actualité, sa source, trois graphiques interactifs, ce qu'il dit, ce qu'il ne dit pas, et « ce que d'autres en concluent » (pluralité des lectures). Environ 900 mots. Diffusion en newsletter.
- **Justification** : c'est ce qui crée l'habitude de retour, la citation médiatique et un contenu que les IA ne peuvent pas résumer sans citer.
- V5 · C2 · 1,5 j par numéro · R faible.

### R6 · Une métrique nord et un tableau de bord de pilotage · **P0**
- Métrique : **visiteurs revenant à 30 jours**, complétée par les entrées organiques par type de page et les citations (backlinks ou mentions IA).
- Sans données d'audience, toutes les priorités ci-dessus restent des hypothèses. Il faut 4 à 6 semaines de mesure avant d'arbitrer forum, carnet et accueil.
- V4 · C1 · 1 j · R faible.

### R7 · Conflits : passer de « inventaire » à « fiches vérifiées » · **P1**
- **Constat** : statut « BASE PARTIELLE / NON PRETE A PUBLICATION AUTOMATIQUE », mais la page est indexée.
- **Recommandation** : publier en indexé seulement les fiches au statut « documenté ». Les autres restent visibles, avec un bandeau, en `noindex` (ou décision du fondateur). Socle chiffré : UCDP (ouvert, déjà connecté). Éviter ACLED en usage commercial (CLUF de 2025).
- **Risque si rien n'est fait** : une erreur sur Gaza, l'Ukraine ou le Soudan devient virale et ruine la promesse de neutralité.
- V5 (réputation) · C2 · 5 j · R élevé sans action.

### R8 · Version anglaise réelle, limitée et sélective · **P1** (pas P0)
- **Recommandation** : `/en/` limité aux 217 fiches pays, aux 9 classements et aux 8 fiches énergie, générés depuis les mêmes données avec des gabarits de texte traduits et des `hreflang` réciproques. Les articles restent en français au début, sauf les « tentpoles ».
- **Justification** : le marché anglophone est saturé (OWID, Statista, VC). L'anglais sert surtout le GEO et la crédibilité internationale. Le différenciateur reste le français. Faire tout le site en anglais doublerait la maintenance éditoriale.
- V3 · C3 · 8-10 j · R moyen (contenu dupliqué mal balisé).

### R9 · Offre Éducation · **P1** (commercial)
- Kits enseignants (fiches d'activité prêtes, alignées sur les programmes français d'HGGSP, SES et géographie), quiz « Devinez avant de voir », exports pour vidéoprojecteur. Ensuite, licence établissement (environ 150 à 500 € par an et par lycée, **hypothèse à tester**). Réutiliser le carnet de révision comme fonction « classe ».
- Preuve de demande : usage massif de Perspective Monde dans l'enseignement francophone.
- V4 · C3 · 15 j · R moyen (cycle de vente lent, budgets publics).

### R10 · Licences médias et widgets intégrables · **P2** (commercial)
- Widgets « carte ou classement intégrable » gratuits avec lien (acquisition et backlinks, comme OWID), puis licence de personnalisation (marque, langue) pour les médias régionaux et la PQR francophone (modèle Visual Capitalist).
- V4 · C3 · 10 j · R moyen (droits sur les données source : vérifier chaque licence, CC BY pour Banque mondiale et OWID, restrictions FAO et ACLED).

### R11 · API et jeux de données téléchargeables · **P3**
- Garder l'export CSV gratuit (R4). Une API payante n'a de sens qu'avec des données propriétaires (séries harmonisées, trackers propres). Pas avant 12 mois.

### R12 · Forum, compte, carnet : gel · **P2**
- Ne rien supprimer. Ne plus investir. Réévaluer à 6 mois si les visiteurs récurrents dépassent un seuil fixé par le fondateur (par exemple 5 000 par mois, à définir).

### R13 · Libellés « temps réel » et fraîcheur du sitemap · **P1**
- Renommer les compteurs en « estimation au rythme annuel ». Mettre dans `lastModified` la vraie date des données, pas `new Date()`.
- V3 · C1 · 1 j · R faible (crédibilité, et Google ignore les `lastmod` non fiables).

### 4.1 Nouveaux sujets d'analyse (éditorial)

1. **Ormuz, Bab el-Mandeb, Suez : qui dépend de quels détroits ?** (PortWatch + Comtrade). Selon une source secondaire non vérifiée, le trafic d'Ormuz aurait chuté d'environ 95 % en 2026. À vérifier sur PortWatch avant toute publication.
2. **La carte des dépendances aux minerais critiques** : Chine et terres rares, RDC et cobalt, Chili et lithium.
3. **Qui finance l'Ukraine ?**, à partir du Kiel Tracker (avec attribution).
4. **La dette de la France expliquée en 10 graphiques**, en prolongeant l'existant.
5. **Démographie : quels pays vont perdre la moitié de leur population d'ici 2100 ?** (ONU WPP).
6. **Le vrai poids de l'Afrique francophone** : population, croissance, ressources. C'est un public cible naturel.
7. **Sanctions : qui commerce encore avec la Russie ?** (Comtrade miroir).
8. **Climat et énergie : qui émet, qui produit, qui paie ?** (OWID/GCP, CC BY).
9. **Élections 2027** (France) **et grandes élections mondiales** : données factuelles uniquement (participation, résultats officiels).
10. **Santé mondiale : espérance de vie, le grand rattrapage ?** (OMS GHO).

### 4.2 Expériences interactives originales (12)

| # | Expérience | Valeur ajoutée | C | Coût | Risque | Priorité |
|---|---|---|---|---|---|---|
| 1 | **« Devinez avant de voir »** : l'utilisateur trace la courbe ou place le pays, puis la réalité s'affiche (façon NYT « You Draw It » et Gapminder) | Mémorisation, partage social, pédagogie | 2 | 4 j | Faible | **P0** |
| 2 | **Le détroit fermé** : on ferme Ormuz ou Suez sur le globe et on voit les pays exposés (part de leurs importations d'énergie qui transitent par là) | Croise géopolitique et économie, cœur du positionnement | 4 | 12 j | Moyen (modèle simplifié, hypothèses à afficher) | **P1** |
| 3 | **Si le monde était 100 personnes**, version dynamique par pays et par année | Viral, pédagogique | 2 | 4 j | Faible | P1 |
| 4 | **Comparateur « à taille égale »** : la France posée sur n'importe quel pays (superficie, population, PIB) | Intuition des ordres de grandeur | 2 | 4 j | Faible | P1 |
| 5 | **Machine à remonter le temps** : un curseur de 1960 à 2025 sur le globe, avec 3 indicateurs liés | Utilise les séries existantes | 2 | 5 j | Faible | P1 |
| 6 | **Votre panier, d'où vient-il ?** : un plat choisi (pizza, café) et l'origine mondiale de ses ingrédients (FAOSTAT, déjà importé) | Valorise les 18 ressources agricoles existantes | 3 | 6 j | Moyen (agrégats) | P1 |
| 7 | **Le simulateur de dette** : taux, croissance, déficit, puis la trajectoire de la dette française (formule standard de dynamique de la dette) | Débat public, prolonge les articles dette | 3 | 6 j | Moyen (doit rester neutre, hypothèses explicites) | P1 |
| 8 | **Duel de pays** : jeu de cartes « quel pays a le plus de… », basé sur les 11 indicateurs | Rétention, classe | 2 | 3 j | Faible | P1 |
| 9 | **Le fil d'un conflit** : chronologie scrollée qui relie les événements aux chiffres (réfugiés HCR, morts UCDP, prix de l'énergie) | Comprendre « vraiment » | 4 | 10 j | Élevé (sensibilité, vérification) | P2 |
| 10 | **Votre pays en 2050** : projections démographiques ONU avec bande d'incertitude (variantes basse, moyenne, haute) | Enseigne la notion de projection | 3 | 5 j | Faible | P2 |
| 11 | **La carte des dépendances** : graphe interactif des pays et de leurs fournisseurs d'énergie et de minerais | Différenciant fort | 4 | 12 j | Moyen | P2 |
| 12 | **Lecture plurielle** : un même chiffre (dette, immigration, PIB) lu par 3 écoles de pensée, chacune avec ses sources | Incarne « penser par soi-même » et la neutralité | 3 | 2 j par sujet | Moyen (équilibre éditorial) | P2 |
| 13 | **Quiz hebdomadaire et classement de classe** (en réutilisant le carnet) | Offre éducation | 3 | 6 j | Faible | P2 |

### 4.3 Matrice impact × complexité

```
                 Complexité faible (1-2)           Complexité forte (3-5)
Impact fort  | R1 Test hors nav · R2 nav         | R3 Énergie · R4 Fiche référence
 (4-5)       | R5 Chiffre expliqué · R6 métrique | R7 Conflits vérifiés · Exp.2 Détroit
             | Exp.1 Devinez · Exp.8 Duel        | R9 Éducation · Exp.7 Dette
             |  → FAIRE MAINTENANT (P0)         |  → PLANIFIER (P0/P1)
-------------+-----------------------------------+------------------------------------
Impact moyen | R13 libellés · Exp.3 100 pers.    | R8 Anglais · R10 Widgets médias
 / faible    | Exp.4 taille égale · Exp.5 temps  | Exp.9 fil conflit · Exp.11 graphe
 (1-3)       |  → GAINS RAPIDES (P1)             | R11 API · R12 forum/compte
             |                                   |  → PLUS TARD OU GELER (P2/P3)
```

### 4.4 Positionnement en une phrase

> **DATLAS, l'atlas francophone qui explique le monde par les données : chaque chiffre sourcé, chaque carte expliquée, pour se faire son propre avis en cinq minutes.**

Ce que cela exclut : être « Statista en français » (trop de profondeur à rattraper), un réseau social (forum), une application d'apprentissage de l'anglais (traduction) ou un site d'animations 3D.

### 4.5 Feuille de route

**0 à 3 mois : resserrer et prouver**
- R1, R2, R6, R13 (semaine 1-2).
- R3 Énergie et matières premières, lot 1 (8 fiches).
- R4 Fiche pays de référence, v1 (régime, organisations, CO₂, énergie, partenaires, citer et exporter).
- R5 : 10 numéros de « Le chiffre expliqué » et newsletter.
- Expériences 1 (Devinez) et 8 (Duel).
- R7 Conflits : tri des fiches documentées et indexées.
- Jalon : 6 semaines de données d'audience, puis revue des priorités.

**3 à 6 mois : différencier**
- Expérience 2 (le détroit fermé) comme projet phare médiatique, plus l'article associé.
- Expériences 4, 5, 6, 7.
- R8 : `/en/` limité (pays, classements, énergie).
- R9 : pilote éducation avec 5 à 10 enseignants (gratuit, retours qualitatifs).
- Widgets intégrables gratuits (début de R10).

**6 à 12 mois : monétiser ce qui marche**
- Offre éducation payante (licence établissement) si le pilote est concluant.
- Licences médias (personnalisation des widgets) pour 3 à 5 médias francophones.
- Un tracker thématique propriétaire (par exemple « dépendances aux détroits » ou « minerais critiques »), mis à jour chaque mois : il sert d'actif de citation, comme le Kiel Tracker.
- Réévaluation du forum, du compte et du carnet selon la métrique nord.
- Dossiers de financement : subventions (aide à l'innovation presse, fondations, programmes francophonie), sur le modèle OWID.

### 4.6 Modèle économique réaliste (synthèse)

| Source | Réalisme à 12 mois | Commentaire |
|---|---|---|
| Publicité display | Faible | Trafic insuffisant, dégrade la confiance |
| Éducation (licences établissements, kits) | **Moyen-fort** | Demande prouvée (Perspective Monde), cycles longs, prix bas mais récurrents |
| Licences médias et widgets | Moyen | Modèle Visual Capitalist ; il faut des contenus d'actualité réguliers |
| Dons et adhésion « soutien » | Moyen | Modèle OWID et Grand Continent ; dépend de la marque |
| Subventions publiques et fondations | Moyen | Neutralité et francophonie : bons arguments |
| API, B2B données | Faible avant 12 mois | Pas de données propriétaires aujourd'hui |
| Abonnement grand public | Faible | Concurrence gratuite (OWID) |

---

## 5. Fichiers

**Analysés** : `docs/pilotage/CHARTE-AGENTS.md` ; `package.json` ; `src/app/layout.tsx`, `page.tsx`, `robots.ts`, `sitemap.ts` ; `src/app/{essais/*,lab/datlas-home-v2,forum,pays/[slug],comparer/[paire],conflits}/page.tsx` ; `src/app/api/translate/route.ts` ; `src/components/concept/pieces.tsx` ; `src/components/community/store.ts` ; `src/components/conflits/FicheDetail.tsx` ; `src/data/articles-catalogue.ts` ; `src/data/seo/{classements,textes,ressources}.ts` ; `src/data/ressources/tempsReel.ts` ; `src/data/conflits/enrichi.json` ; `src/articles/{une,dette}/catalogue.ts` ; `src/data/*/articles.ts` ; `data/catalogue-indicateurs.json`, `data/referentiel-pays.json`, `data/countries/FRA.json` ; `public/ressources/index.json` ; `docs/mesure/LISEZ-MOI.md` ; historique git (124 commits).

**Créé** : `docs/pilotage/agents/01-strategie.md` (ce fichier).

**Modifié** : aucun.

## 6. Tests réalisés et résultats

- Aucun test de code (hors périmètre, et pas de build conformément à la charte).
- Vérifications par comptage (`grep`, `wc`, lecture JSON en Python) : résultats reportés en §3.1.
- Recherches web : 12 requêtes. Un domaine (aljazeera.com) est bloqué par le réseau de la session, donc le chiffre sur Ormuz n'est **pas vérifié**.

## 7. Besoins envers les autres agents

- **Agent données** : import Energy Institute (via OWID) et USGS, plus Comtrade pour les partenaires commerciaux, en `docs/pilotage/staging/` (R3, R4). Données PortWatch sur les détroits (expérience 2). Vérifier les licences FAOSTAT et UCDP pour un usage commercial.
- **Agent SEO/GEO** : valider le constat sur `lastModified`, la stratégie `/en/` avec `hreflang` et le risque de contenu peu différencié des environ 1 700 paires comparées.
- **Agent UX/navigation** : R1 et R2 (après décision du fondateur), en version `/lab/` si c'est une refonte.
- **Agent éditorial** : gabarit « Le chiffre expliqué » et ligne de neutralité (« lecture plurielle »).
- **Agent conflits / vérification** : tri des 68 fiches entre documentées et à vérifier (R7).
- **Agent qualité (n°9)** : vérifier que l'enrichissement des fiches pays ne dégrade pas les performances.
- **Agent mesure** : tableau de bord de la métrique nord (R6), part des entrées par type de page.

## 8. Décisions nécessitant le fondateur

1. **Retirer « Test » des menus** et geler les variantes d'accueil pendant 3 mois. La charte (règle 1) interdit de retirer un onglet sans décision.
2. **Rétrograder « Forum »** hors de la navigation principale et y ajouter « Pays » et « Classements ».
3. **Conflits** : désindexer les fiches non documentées, ou les retirer de l'affichage public en attendant leur vérification.
4. **Anglais** : accepter un `/en/` partiel (données) plutôt qu'une traduction intégrale.
5. **Positionnement** : valider la phrase de §4.4 et ce qu'elle exclut.
6. **Modèle économique** : prioriser l'éducation, ou plutôt les médias, pour le premier pilote.
7. Fixer le **seuil de réactivation** du forum, du compte et du carnet.

---

## Annexe · Challenge explicite de la demande du fondateur

| Point de la demande | Pourquoi c'est discutable | Proposition |
|---|---|---|
| « Couvrir économie, démographie, politique, géopolitique, conflits, commerce, ressources, énergie, environnement, santé, transports » | Onze domaines pour une équipe d'une personne plus des agents. Le site en couvre aujourd'hui quatre partiellement. Viser large produit des pages minces, ce que Google déclasse et les IA ignorent | **Trois piliers seulement** pendant 6 mois : économie et dette, énergie et matières premières, conflits vérifiés. Les autres domaines entrent via la fiche pays |
| « Devenir une référence » | Une référence se construit par des citations (presse, enseignants, IA), pas par l'esthétique. Or l'effort récent porte à environ 55 % (22 commits sur 40) sur l'accueil et le globe | Mesurer les citations et les visiteurs récurrents. Investir dans des **données exclusives** (trackers) et l'explication |
| « Interactivité » (globes, animations 3D) | Le globe est la signature, mais il coûte en performance, en accessibilité et en temps de développement. Il est peu utile pour comparer précisément (projection sphérique, pays cachés) | Garder le globe comme **entrée**, et les vraies analyses en cartes planes, courbes et barres. L'interactivité à valeur pédagogique (expériences 1, 2, 7) vaut mieux que l'interactivité décorative |
| « FR/EN cohérents » | Il n'existe aucune version anglaise. La promesse actuelle de « traduction en anglais » repose sur MyMemory. Une traduction intégrale doublerait la charge éditoriale sur un marché saturé | `/en/` limité aux pages générées depuis les données. **Le français est l'avantage concurrentiel**, pas une contrainte |
| Forum, compte, carnet, apprentissage de l'anglais | Ce sont des fonctions de communauté et de fidélisation construites **avant** l'audience. Un forum vide est un signal négatif, et la modération DSA est une charge | Geler, mesurer, réactiver par seuil. Le carnet sera recyclé dans l'offre éducation |
| « Neutralité » et compteurs « temps réel », conflits « à vérifier » publiés | Contradiction interne : la neutralité exige d'afficher l'incertitude et de ne pas publier un inventaire qui se déclare lui-même non prêt | R7 et R13 |
| Multiplier les pages SEO (environ 1 700 paires comparées, 217 fiches) | Dans un monde de réponses IA, les pages factuelles perdent leurs clics, et des pages quasi identiques risquent d'être vues comme du contenu mince | Moins de paires indexées, et des fiches **plus riches et citables** (R4) |
| Itérer l'accueil jusqu'à la perfection | Environ 10 refontes en 7 mois, et un atlas du Moyen-Orient créé puis annulé le même jour : signe de décisions au ressenti | Règle : aucune refonte sans hypothèse écrite et sans mesure avant/après |
