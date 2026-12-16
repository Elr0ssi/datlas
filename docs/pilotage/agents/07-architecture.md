# Agent n°7 · Architecture technique et automatisation

Date : 16 décembre 2026 · Périmètre : audit de l'ensemble du dépôt, conception du pipeline d'actualisation, livraison d'un premier noyau additif (scripts, tests, workflow proposé).

## 1. Synthèse

- **Deux failles graves, vérifiées.** (a) **P0 Supabase** : tout compte connecté peut se donner le rôle `admin` ou `moderateur`. La politique UPDATE de `profils` ne filtre que la ligne (la sienne), et le droit UPDATE porte sur toutes les colonnes, `role` compris. Je l'ai vérifié sur la base distante, en lecture seule. Aujourd'hui, 3 profils, tous `lecteur`. (b) **P0 dépendances** : `next` est verrouillé en 16.2.6 dans `package-lock.json`. Cette version est touchée par plusieurs CVE critiques, dont une RCE dans `next/og ImageResponse` (le site a 4 routes `opengraph-image`, dont 3 en `force-dynamic`) et une RCE dans l'optimiseur d'images. Correctif : 16.5.1.
- **P1** : redirection ouverte dans `/compte/callback` (paramètre `suite` concaténé à l'origine). `/api/translate` est un relais anonyme sans limite vers MyMemory. Pas de CSP. `npm run lint` est cassé (`next lint` n'existe plus en Next 16). Aucune CI dans le dépôt (pas de `.github/`). Jusqu'ici, aucun test unitaire.
- **Architecture** : Next 16 App Router. Pages surtout statiques ou ISR, avec 10 `generateStaticParams`. Données versionnées dans git (`data/`, 54 Mo, dont 41 Mo de CSV FAOSTAT bruts). Supabase ne sert qu'aux comptes, au forum, au carnet et au contact. **Trois moteurs de globe coexistent** (Three.js « explorer », Three.js « points », Canvas 2D du lab). La même donnée est copiée jusqu'à 5 fois (`data/` nouvelle forme, `data/countries`, `cache/globe`, `public/data-generated`, `src/**/genere`).
- **Livré** : `scripts/pipeline-donnees/` (fraîcheur Banque mondiale + contrôle de forme de tout `data/**`, rapports dans `docs/pilotage/pipeline/`, garde-fou qui refuse d'écrire dans `data/`), 4 fichiers de tests (28 tests, tous verts), un workflow GitHub **proposé et inactif**, 4 scripts npm ajoutés.
- **Premier passage réel du pipeline** : PIB, PIB par habitant et balance commerciale sont identiques au WDI du 11/11/2026 (0 révision sur 32 573 valeurs). L'inflation (source composite WDI + FMI) diffère sur 981 valeurs (60 de plus de 1 %), avec 15 nouvelles valeurs disponibles.

## 2. Travaux réellement effectués

1. Lecture de la charte, de `data/README.md`, `supabase/README.md`, `docs/**`, `next.config.ts`, `package.json`, du middleware, des routes API, des clients Supabase, des 13 migrations, des imports client et serveur, des composants globe et des scripts existants.
2. Mesures : `npm outdated`, `npm audit --omit=dev`, tailles (`du`, fichiers > 200 Ko), décompte des imports `"use client"` qui tirent des JSON, recherche des fichiers de `public/` non référencés.
3. Supabase, **en lecture seule** via MCP : `get_advisors` (sécurité et performance), `list_migrations`, et 4 requêtes `SELECT` sur le catalogue (privilèges par colonne de `profils`, déclencheurs, RLS par table, répartition des rôles). Aucune écriture, aucune migration.
4. Conception du pipeline (§4.2) et réalisation additive du noyau (§5).
5. Tests : `npm test` (28/28), `npx tsc --noEmit` (0 erreur, tests compris), deux passages réels de `pipeline:fraicheur`, un de `pipeline:schema`. Le workflow YAML a été validé avec `js-yaml`.

## 3. Constats vérifiés (avec preuves)

### 3.1 Cartographie de l'architecture

```
Navigateur ──► Vercel (Next 16.2.6 App Router, React 19.2, Turbopack)
   │            ├─ pages statiques / ISR (revalidate 30 j) : pays, comparer, classements, ressources, dette, articles
   │            ├─ dynamiques : /compte (force-dynamic + middleware Supabase), /carnet, 3 opengraph-image force-dynamic
   │            ├─ routes : /api/series (serveur, lit socle-economie.json), /api/translate (relais MyMemory),
   │            │           /economie/socle.json et /demographie/socle.json (force-static), llms.txt, sitemap, robots
   │            ├─ server actions : compte/actions.ts, compte/carnet-actions.ts, contact/actions.ts
   │            └─ @vercel/analytics + speed-insights + Clarity facultatif (components/mesure/Mesure.tsx)
   ├──► public/ (23 Mo) : geojson Natural Earth, textures relief 4k/8k/16k (13 Mo), ressources FAOSTAT JSON, lab/
   └──► Supabase umqksphaqhyairdchcxk (eu-central-1, offre gratuite) : profils, messages, votes, scores,
        signalements, favoris, carnet, contacts — RLS active sur les 8 tables

Dépôt (sources de vérité) :
  data/                 54 Mo · 1 931 fichiers · nouvelle forme catégorie/sous-cat/indicateur/ISO3.json (1 672 fichiers pays, 13 descripteurs)
  data/countries/       ancienne forme (217 fiches), « conservée le temps de la bascule »
  data/sources/         pièces brutes : 18 CSV FAOSTAT (≈ 41 Mo), enrichissement conflits
  cache/globe/          1,7 Mo, dérivé (scripts/base/cache-globe.mjs) — non lu par src/ (grep : aucun import)
  public/data-generated dérivé de data/countries (lu par src/lib/donnees, lui-même importé nulle part)
  src/data/**/genere/   socle-economie.json (290 Ko), socle-demographie.json (1,6 Mo) — importés côté serveur
  src/data/conflits/    enrichi.json (206 Ko) + 3 JSON datés — importés côté CLIENT (ConflitsPage)
  supabase/migrations/  13 fichiers = historique distant (vérifié identique via list_migrations)
  db/conflits/          001_schema.up/down.sql — schéma non appliqué (aucune trace dans Supabase)
  scripts/              base/, importer-donnees/, conflits/, ressources/, explorer/ (+ audit-donnees/ en cours, autre agent)
```

### 3.2 Technologies réellement utilisées

| Paquet | Version installée | Usage réel (nb de fichiers `src/`) | Remarque |
|---|---|---|---|
| next | 16.2.6 (lock) | partout | **CVE critiques**, dernière 16.5.1 (`npm audit`) |
| react / react-dom | 19.2.6 | partout | 19.3.1 disponible |
| three | 0.185.1 | 2 (GlobeExplorer, InteractiveGlobeIcons), chargés par `dynamic()` | sain : hors du bundle initial |
| react-simple-maps | 3.0.0 | 1 (`ArticleWorldMap`, `dynamic()`) | non maintenu pour React 19, ce qui oblige `legacy-peer-deps=true` (`.npmrc`). Tire `d3-color` vulnérable |
| framer-motion | 12.38 | 7 | |
| lucide-react | 0.468 | 47 | |
| @supabase/ssr | 0.12.7 | 3 | `@supabase/supabase-js` n'est importé nulle part directement (dépendance de `ssr`) |
| @vercel/analytics, speed-insights | 2.x | 1 (`Mesure.tsx`) | |
| tailwindcss | 3.4 | config présente | v4 disponible, migration non urgente |
| tsx | 4.23 | scripts + tests | réutilisé par `npm test`, sans nouvelle dépendance |

`npm audit --omit=dev` : 7 vulnérabilités (1 critique : next ; 5 hautes : d3-color, nanoid, postcss, sharp, source-map-js ; 1 modérée).

### 3.3 Composants réutilisables et doublons

| Moteur | Fichier | Lignes | Utilisé par |
|---|---|---|---|
| Globe « explorer » (Three.js, relief, couches) | `src/components/explorer/GlobeExplorer.tsx` + `GlobeCompact.tsx` | 1 072 | économie, démographie, conflits, ressources, tableau de bord, carrousel d'accueil, GlobePerso |
| Globe « points / icônes » (Three.js) | `src/components/globe/InteractiveGlobeIcons.tsx` | 635 | accueil (`AnalysesPage`), lab |
| Globe Canvas 2D (repli sans WebGL 2) | `src/app/lab/datlas-home-v2/DatlasGlobeScene.ts`, `earth.ts`, `relief.ts` | 314 | lab uniquement |
| Carte 2D | `src/components/articles/ArticleWorldMap.tsx` (react-simple-maps) | 146 | articles |

Le composant central est `GlobeCompact`, bien factorisé : 6 pages le partagent. La vraie duplication porte sur **trois projections et trois chargeurs GeoJSON** (`ne_110m` est lu à 5 endroits, `ne_50m` à 1). Au moment de l'audit, 8 fichiers globe/conflits étaient en cours de modification par d'autres agents (`git status`). Je n'y ai pas touché.

**Code mort ou ressources non lues (vérifié par grep)** : `src/lib/donnees/index.ts` (aucun importeur), `cache/globe/` (aucune lecture dans `src/`), `public/lab/datlas-home-v2/terre.webp` et `terre-mobile.webp` (2,9 Mo, le README du lab dit « ne sont plus chargées »). `public/ressources/*.json` a 0 référence littérale, mais ces fichiers sont chargés dynamiquement par `/ressources/${id}.json` (`src/data/ressources/charger.ts:25`) : ils sont **utilisés**.

### 3.4 Données : stockage et chargement

- **Absence ≠ zéro** : la règle est respectée dans `src/data/neo/series.ts` (null), dans `tauxChange.convertir` (null sans taux) et dans la forme `data/` (clé absente). Le contrôle de forme le confirme : **0 `null`** dans les séries.
- **Côté client** : `ConflitsPage.tsx` et `FicheDetail.tsx` (`"use client"`) importent `@/data/conflits/fusion`, qui embarque `enrichi.json`, `chiffres-*.json` et `evenements-*.json`, soit **≈ 275 Ko de JSON bruts dans le bundle de /conflits**. Je l'ai vérifié sur le build présent dans `.next/` (produit par l'agent 9) : le bloc client `.next/static/chunks/03vomj~.rpbcn.js` pèse **352 644 octets** (avant compression) et contient les dossiers de conflits (`VIZ-C-001`…). Les autres pages passent par des `import type` ou chargent les socles via des routes `force-static`. C'est bien conçu.
- **Duplication** : un même PIB vit dans `data/economie/pib/pib-total/*.json`, `data/countries/*.json`, `cache/globe/pib/*.json`, `public/data-generated/cartes/pib/*` et `src/data/economy/genere/socle-economie.json`. C'est documenté comme des vues dérivées, mais aucun contrôle automatique ne vérifie leur synchronisation, à part `donnees:controler` (manuel).
- **Source non conforme** : 5 fichiers `dette-sur-pib` (EST, LTU, LVA, RWA, UGA) ont `"source": null` et `"data": {}`. La valeur vit dans `autres_sources` (rapport `docs/pilotage/pipeline/controle-schema-2026-12-16.md`). Autres constats : 59 séries vides dans `data/countries`, et un `_indicateur.json` qui déclare `paysCouverts=99` pour 104 fichiers.
- **Instabilité de l'API Banque mondiale (fait)** : le même jour, `country/FRA/indicator/NY.GDP.MKTP.CD` a renvoyé 2025 = 3 379 842 729 586,78 (`lastupdated 2026-12-16`), puis `country/all/...` a renvoyé 3 366 315 927 447,33 (`lastupdated 2026-11-11`, égal à la base). Un appel suivant a reçu une page d'erreur 5xx en HTML. *Hypothèse* : publication WDI en cours de propagation ou caches incohérents. Conséquence pour la conception : un seul point d'accès, un contrôle d'exhaustivité, et une stabilisation sur 2 passages (§4.2).

### 3.5 Routes API

- **`/api/translate`** (`src/app/api/translate/route.ts`) : relais GET anonyme vers `api.mymemory.translated.net`. Le texte est limité à 500 caractères. `langpair` n'est pas validé. Aucune limite de débit, aucune vérification d'origine. Coût direct nul (offre anonyme MyMemory), mais (1) le quota anonyme MyMemory, de l'ordre de quelques milliers de mots par jour, est partagé par l'IP de sortie Vercel : un abus suffit à couper la traduction pour tous (*hypothèse sur l'ampleur du quota, à vérifier dans leur documentation*) ; (2) chaque appel facture des invocations de fonction Vercel ; (3) le texte des lecteurs part chez un tiers, ce que la page de confidentialité doit mentionner. Appelée par `SelectionApprentissage.tsx:135` et `TranslationBubble.tsx:34`.
- **`/api/series`** : sain. Plafond de 6 pays, lecture seule, `Cache-Control s-maxage=86400`, `null` pour les clés inconnues (vérifié par les tests).
- **`/compte/callback`** (`route.ts:19-25`) : `NextResponse.redirect(`${origin}${suite}`)` avec `suite` venu de la requête. Avec `suite=@evil.example`, l'URL devient `https://datlas.world@evil.example`, donc une **redirection ouverte** après une connexion Google réussie.

### 3.6 Supabase

- **Élévation de privilège (P0)** : la politique `"profil modifiable par son titulaire"` (`supabase/migrations/20260922090108_socle_comptes_et_forum.sql:144`) donne `using/with check (id = auth.uid())`. `information_schema.column_privileges` montre `UPDATE` sur `role` pour `authenticated` (et `anon`). Aucun déclencheur ne protège `profils` (`pg_trigger` : seuls `contacts_limite_debit`, `messages_limite_debit`, `messages_parent_meme_cible`, `votes_maj_score`). Un `PATCH /rest/v1/profils?id=eq.<soi> {"role":"admin"}` avec la clé publiable donne donc `est_moderateur()=true` : suppression de tout message, lecture et traitement de tous les signalements. Aucun abus constaté (3 profils `lecteur`).
- **Contact** : le plafond est **global** (30 messages par minute pour tout le site, `20261126110208_contact.sql`). Un robot peut donc bloquer le formulaire pour tout le monde. Il y a un pot de miel et un délai côté serveur, mais pas de captcha.
- Advisors : sécurité, « Leaked Password Protection » désactivée. Performance : 8 politiques en `auth.uid()` non encapsulé (favoris, carnet, contacts), 3 clés étrangères sans index.
- Les migrations du dépôt sont identiques à la base (13 sur 13). Les tables `actifs_*` (autre application) n'existent plus dans `public`. `db/conflits/001_schema.*.sql` n'est appliqué nulle part : c'est une proposition dormante.
- Clé publiable et URL codées en dur en repli (`src/lib/supabase/config.ts`) : c'est acceptable, elles sont publiques par nature. Aucune clé `service_role` ni aucun secret trouvés dans le dépôt (grep `service_role`, `sk_live`/`sk_test`, `SUPABASE_SECRET`, `eyJhbGciOi` hors `node_modules`, `.git` et `.next` : seulement des mentions dans des rapports de `docs/pilotage/`).
- Sauvegarde : l'offre gratuite n'a ni PITR ni sauvegarde téléchargeable. Les comptes et le forum n'ont **aucune sauvegarde maîtrisée**. Les données statistiques, elles, sont dans git (53 Mo de `.git`).

### 3.7 Vercel, performance, sécurité HTTP

- En-têtes (`next.config.ts:3-10`) : HSTS preload, nosniff, `X-Frame-Options SAMEORIGIN`, Referrer-Policy, Permissions-Policy. **Pas de `Content-Security-Policy`**. `X-XSS-Protection` est obsolète, sans danger. `X-Robots-Tag noindex` est posé sur `*.vercel.app` : bien.
- `src/middleware.ts` : convention renommée `proxy.ts` en Next 16 (dépréciée mais fonctionnelle). Le matcher est limité à `/compte/:path*`, ce qui est bien : le reste du site reste statique.
- Les 3 `opengraph-image` en `force-dynamic` génèrent l'image à chaque requête de robot. C'est un coût, et une exposition à la CVE `next/og` tant que la version n'est pas montée.
- `comparer/[paire]` : `dynamicParams=true` + ISR 30 jours. C'est borné par `paireParSlug` (`notFound` sinon), donc pas d'explosion de cache.
- Images : 1 seul `next/image`, et `public/explorer/relief-16k.jpg` fait 8 Mo (chargé seulement si `maxTex` est suffisant et `gros`). C'est acceptable, mais c'est à surveiller sur mobile.
- JSON-LD : `jsonLdString` échappe `< > &` (vérifié par un test). Les `dangerouslySetInnerHTML` (10 fichiers) passent par ce chemin pour le JSON-LD. *À confirmer fichier par fichier par l'agent sécurité.*

### 3.8 Maintenabilité

- Aucune CI (`.github/` absent). Pas de configuration ESLint, et `npm run lint` échoue (« Invalid project directory provided … /lint ») : `next lint` a été retiré de Next 16.
- Tests : avant cette mission, uniquement des scripts d'assertion ad hoc (`conflits:tester-*`). Aucune commande `npm test`.
- Retour arrière : le code et les données passent par git et les redéploiements Vercel (instant rollback). La base Supabase n'a pas de retour arrière (cf. 3.6).

## 4. Recommandations

### 4.1 Risques classés

| # | Constat | Problème | Recommandation | Justification / sources | Fichiers | Dépendances | Valeur | Complexité | Coût | Risques | Critère de validation | Priorité |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R1 | `role` modifiable par son titulaire | Tout compte devient admin et modère le forum | Migration : `revoke update on public.profils from anon, authenticated; grant update (pseudo, bio, widgets) on public.profils to authenticated;` (ou un déclencheur qui refuse le changement de `role` hors `service_role`) | §3.6, requête `column_privileges` | `supabase/migrations/` (nouvelle) | fondateur (écriture prod interdite aux agents) | très haute | faible | 0 € | casser l'édition de profil si une colonne est oubliée | un `PATCH role` avec un JWT `authenticated` renvoie 401/403 ; l'édition du pseudo marche toujours | **P0** |
| R2 | next 16.2.6 verrouillé | RCE critiques (next/og, optimiseur d'images, `use cache`) | Passer `next` et `eslint-config-next` en 16.5.1, `npm audit fix` pour sharp/postcss/nanoid, rebuild par l'agent 9 | `npm audit --omit=dev` | package.json, package-lock.json | agent 9 (build), fondateur | très haute | faible | 0 € | régressions mineures 16.2 → 16.5 | `npm audit --omit=dev` sans critique ; build et parcours de préservation OK | **P0** |
| R3 | Redirection ouverte `/compte/callback` | Hameçonnage après connexion Google | N'accepter `suite` que s'il commence par `/` et pas par `//` ni `/\` ; sinon `/compte` | §3.5 | `src/app/compte/callback/route.ts` | agent comptes | haute | faible | 0 | aucun | `?suite=@evil.example` redirige vers `/compte` | **P1** |
| R4 | `/api/translate` ouvert | Quota MyMemory épuisable, coûts de fonction, données à un tiers | Liste blanche `langpair` (`fr\|en`, `fr\|es`…), vérifier l'en-tête `Origin`/`Sec-Fetch-Site`, limite de débit (Vercel Firewall ou compteur), mention dans la politique de confidentialité ; à terme, `de=` (e-mail de contact) pour le quota MyMemory étendu | §3.5 | `src/app/api/translate/route.ts`, `/confidentialite` | agents sécurité et juridique | moyenne | faible | 0 € | refuser des usages légitimes | 429 au-delà de N/min/IP ; `langpair=xx\|yy` → 400 | **P1** |
| R5 | Pas de CSP | XSS non contenu ; Clarity et Vercel à autoriser | CSP en `Content-Security-Policy-Report-Only` d'abord (`script-src 'self' 'unsafe-inline' va.vercel-scripts.com *.clarity.ms` ; `connect-src` Supabase, MyMemory, Vercel), puis appliquée | §3.7 | `next.config.ts` | agent sécurité, agent 9 | haute | moyenne | 0 | casser un script tiers | 0 violation sur 7 jours en Report-Only | **P1** |
| R6 | Pas de CI, lint cassé | Régressions non détectées | (a) script `lint: "eslint ."` + `eslint.config.mjs` (flat config Next) ; (b) workflow CI `tsc --noEmit` + `npm test` + `pipeline:schema` sur chaque PR ; (c) protection de `main` | §3.8 | `.github/workflows/`, `package.json` | fondateur (choix CI) | haute | faible | 0 € (minutes Actions gratuites) | faux positifs du lint | PR rouge si un test échoue | **P1** |
| R7 | Aucune sauvegarde Supabase maîtrisée | Perte des comptes, du forum et du carnet | Export hebdomadaire `pg_dump` (schéma + données `public`) via GitHub Action vers un artefact chiffré, ou passage en Pro (PITR) | §3.6 | workflow à créer | fondateur (secret `SUPABASE_DB_URL`) | haute | moyenne | 0 € ou 25 $/mois | fuite de la sauvegarde si mal stockée | restauration testée sur un projet vierge | **P1** |
| R8 | Plafond contact global | Déni de service du formulaire | Plafond par empreinte (IP hachée côté action serveur) + Turnstile | §3.6 | `contact/actions.ts`, migration | agent sécurité | moyenne | moyenne | 0 | — | 31 envois d'un même client n'en bloquent pas un autre | **P2** |
| R9 | ≈ 275 Ko de JSON conflits dans le bundle client | Page /conflits lourde sur mobile | Préparer `dossierFusionne` côté serveur (page) et passer au client le seul dossier ouvert, ou servir `/conflits/dossiers.json` en `force-static` comme les socles | §3.4 | `src/components/conflits/*`, `src/data/conflits/fusion.ts` | agent conflits | moyenne | moyenne | 0 | régression d'interactivité | First Load JS de /conflits en baisse de 200 Ko+ | **P2** |
| R10 | Trois moteurs de globe | Maintenance ×3, poids, incohérences visuelles | Ne rien supprimer ; extraire un module commun `src/lib/geo/` (chargement GeoJSON en cache, projection, détection WebGL) utilisé par les nouveaux développements ; décider plus tard au vu du lab | §3.3 | `src/components/explorer`, `src/components/globe`, `src/app/lab/datlas-home-v2` | agents globe et lab | moyenne | haute | 0 | conflits avec les travaux en cours | un seul chargeur GeoJSON partagé | **P2** |
| R11 | 5 copies d'une même donnée, `cache/` et `lib/donnees` non lus | Désynchronisation silencieuse | Ajouter au verrou une vérification « vues dérivées = data/ » (réutiliser `donnees:controler` et `base:verifier`) ; documenter `cache/` comme non consommé ou le brancher | §3.4 | scripts | agent données | moyenne | faible | 0 | — | le verrou échoue si `socle-economie.json` ≠ `data/` | **P2** |
| R12 | `react-simple-maps` 3 et `legacy-peer-deps` | Dépendance figée, d3-color vulnérable | Remplacer à terme la carte d'article par le GeoJSON déjà présent + SVG maison (d3-geo seul), via `/lab` d'abord | §3.2 | `ArticleWorldMap.tsx`, `.npmrc` | agent visualisation | faible | moyenne | 0 | — | `legacy-peer-deps` retirable | **P3** |
| R13 | 41 Mo de CSV FAOSTAT dans git | Dépôt lourd, clones lents | Garder (règle : rien n'est supprimé), mais ne plus ajouter de brut volumineux : archiver les nouveaux bruts en artefact ou release GitHub avec empreinte SHA-256 consignée dans `data/sources/` | §3.1 | `data/sources/` | fondateur | faible | faible | 0 | — | — | **P3** |
| R14 | `middleware.ts` déprécié, advisors perf | Avertissements, coût RLS | Renommer en `proxy.ts` lors de la montée Next ; `(select auth.uid())` dans 8 politiques ; index sur 3 clés étrangères ; activer « Leaked Password Protection » | §3.6, §3.7 | `src/middleware.ts`, migrations | fondateur, agent 9 | faible | faible | 0 | — | advisors vides | **P3** |
| R15 | 5 fichiers `dette-sur-pib` à source nulle | Règle « toute donnée porte sa source » contournée | Soit porter la série d'`autres_sources` en principale, soit retirer ces 5 fichiers du dossier (décision éditoriale, staging) | rapport `controle-schema-2026-12-16.md` | `data/economie/dette/dette-sur-pib/{EST,LTU,LVA,RWA,UGA}.json` | agent données, fondateur | faible | faible | 0 | — | 0 avertissement « source principale nulle » | **P3** |

### 4.2 Plan du pipeline d'actualisation automatique

**Principe** : le robot **constate et propose**, l'humain **valide**, la fusion **publie**. Aucun push sur `main`, aucune écriture dans `data/` hors d'une PR relue.

```
          ┌─────────────── chaque lundi 05:17 UTC (cron) ou à la demande ───────────────┐
          ▼                                                                               │
 [0] VERROU D'ENTRÉE : pipeline:schema + npm test sur main ─── échec ──► issue « pipeline-donnees »
          │ ok
 [1] DÉTECTION   par source (connecteur) : date de publication
                 · Banque mondiale : /v2/sources/2 et lastupdated de la série     ✅ livré
                 · FMI WEO (avril/octobre), OCDE SDMX (structure/version), Eurostat (lastUpdate du
                   jeu), OMS GHO, OIT, ONU WPP, FAOSTAT (date du bulk), UCDP (version)  ⏳ même interface
                 → comparaison avec docs/pilotage/pipeline/etat-<source>.json (mémoire entre passages)
          │ nouveauté ou révision
 [2] RÉCUPÉRATION  un seul point d'accès par source, pagination complète, contrôle « reçu = annoncé »,
                   3 tentatives, réponse brute gardée en artefact (empreinte SHA-256 + date)  ✅ (BM)
 [3] NORMALISATION  ISO3 via referentiel-pays.json (code inconnu = arrêt), années à 4 chiffres,
                    unité convertie vers l'unité du _indicateur.json (table d'unités déclarée),
                    agrégats (AFE, WLD…) écartés par la jointure locale
 [4] CONTRÔLES
     · forme (controler-schema) : champs, ISO3, unité, null interdits, années futures signalées   ✅
     · valeurs manquantes : année publiée → disparue = « retirée », jamais remplacée par 0         ✅
     · révisions : écart relatif > 1e-9 listé ; > 1 % marqué « forte »                              ✅
     · anomalies : saut d'une année à l'autre > ×3 (niveaux) ou > 25 pts (taux), sur les seules
       années nouvelles ou révisées ; à relire, jamais rejeté automatiquement                       ✅
     · changement méthodologique : empreinte de la note de la série (sourceNote + nom) ;
       changement d'unité ou de libellé à la source = arrêt et décision humaine                     ✅ (empreinte)
     · source composite (WDI + FMI…) : aucune proposition automatique                               ✅ (signalée)
     · stabilisation : une révision n'est proposée que si 2 passages successifs la confirment
       (cf. instabilité constatée §3.4)                                                             ⏳
 [5] PROPOSITION  docs/pilotage/staging/pipeline/<date>/<dossier>.json
                  (ajouts, révisions avant → après, source, URL, lastupdated, recupere_le)          ✅ (--proposition)
 [6] RAPPORT      docs/pilotage/pipeline/fraicheur-*.md / .json + controle-schema-*.md               ✅
 [7] PR DE DONNÉES  branche donnees/hebdo-<date>, PR brouillon étiquetée « donnees »,
                    corps = rapport ; CI rejoue le verrou ; CODEOWNERS data/ = fondateur           ✅ (proposé, inactif)
 [8] APPLICATION (après validation)  script « appliquer » (à écrire) qui lit la proposition
                    validée, écrit data/ + met à jour _indicateur.json (annees, misAJour, sources),
                    puis base:verifier → base:cache → base:socle ; commit dans la même PR           ⏳
 [9] PUBLICATION    fusion de la PR → Vercel redéploie ; tag git donnees-AAAA-MM-JJ ;
                    journal data/JOURNAL.md (ou docs/) : date, source, lastupdated, n ajouts/révisions,
                    décideur                                                                        ⏳
 [10] RETOUR ARRIÈRE  git revert de la PR de données + redéploiement Vercel (instant rollback)
```

- **Historique des versions** : `data/` reste la seule vérité, versionnée dans git. Chaque mise à jour correspond à une PR, un tag et une ligne de journal. La mémoire de fraîcheur (`etat-*.json`) est elle aussi versionnée.
- **Documentation des sources** : chaque proposition porte organisme, jeu, code de série, URL exacte, `lastupdated` de la source et date de récupération (règle 5 de la charte). Le `_indicateur.json` porte `sources` et `misAJour`.
- **Alertes** : une issue GitHub en cas d'échec, une PR en brouillon en cas de nouveauté. Une notification e-mail native passe par l'abonnement au dépôt. Sans changement, rien n'est ouvert : le rapport reste disponible en artefact pendant 90 jours.
- **Verrou de publication** : (1) la PR est en brouillon et étiquetée ; (2) la vérification requise `pipeline:verrou` doit être verte ; (3) CODEOWNERS sur `data/` ; (4) la protection de branche interdit le push direct ; (5) l'étape « Refuser toute écriture dans data/ » du workflow, plus le garde-fou `ecrire()` du script.
- **Ordre de réalisation conseillé** : activer le workflow (décision fondateur), puis ajouter la stabilisation sur 2 passages, le script « appliquer » et le journal, puis les connecteurs FMI et OCDE, puis Eurostat, OMS et OIT, puis FAOSTAT.

## 5. Fichiers

**Analysés** : `docs/pilotage/CHARTE-AGENTS.md`, `data/README.md`, `data/*/_LISEZMOI.md`, `supabase/README.md`, `supabase/migrations/*.sql` (13), `db/conflits/*.sql`, `docs/**`, `package.json`, `package-lock.json`, `.npmrc`, `.env.example`, `.gitignore`, `next.config.ts`, `tsconfig.json`, `src/middleware.ts`, `src/app/**` (routes, pages, `api/*`, `compte/*`, `contact/actions.ts`), `src/lib/supabase/*`, `src/lib/donnees/index.ts`, `src/lib/{montant,schema,carnet}.ts`, `src/data/{neo,conflits,concept,economy,demographie,finance,seo,ressources}/*`, `src/components/{explorer,globe,concept,conflits,analyses,mesure}/*`, `src/app/lab/datlas-home-v2/*`, `scripts/**`, `data/**` (forme), `public/**` (tailles et références).

**Créés** :
- `scripts/pipeline-donnees/commun.mjs`, avec les fonctions pures (codes WDI, comparaison de séries, sauts, validations, Markdown)
- `scripts/pipeline-donnees/fraicheur-banque-mondiale.mjs`
- `scripts/pipeline-donnees/controler-schema.mjs`
- `tests/pipeline-commun.test.mjs` (12 tests), `tests/formatage.test.ts` (6), `tests/series.test.ts` (5), `tests/carnet-conflits.test.ts` (5)
- `docs/pilotage/propositions/github-actions/donnees-hebdo.yml` (**inactif**)
- `docs/pilotage/pipeline/` : `controle-schema-2026-12-16.{md,json}`, `fraicheur-banque-mondiale-2026-12-16.{md,json}`, `etat-banque-mondiale.json`
- `docs/pilotage/agents/07-architecture.md` (ce fichier)

**Modifiés** : `package.json`, **ajouts seuls** de 4 scripts (`test`, `pipeline:fraicheur`, `pipeline:schema`, `pipeline:verrou`). Dépendances inchangées. Aucun fichier de `data/` ni de `src/` modifié. Aucun commit.

## 6. Tests réalisés et résultats

| Commande | Résultat |
|---|---|
| `npm test` (`node --import tsx --test "tests/**/*.test.{ts,mjs}"`) | **28 tests, 28 réussis**, 0 échec (≈ 0,4 s). Couvre : fonctions du pipeline ; `slugDe`, `nf`, `fmtMdCourt`, `fmtHabCourt`, `rangTexte` ; `jsonLdString` (anti `</script>`) ; `convertirMontant`/`convertir` (null sans taux, aller-retour) ; `serie`, `listePays`, `paysParDefaut`, route `GET /api/series` (plafond de 6 pays, null pour une clé inconnue, en-tête de cache) ; `carnet.fusionner`/`reviser`/`aReviser` ; `dossierFusionne` sur tous les conflits (pas de chiffre en double, priorité du local, URL de source valides) |
| `npx tsc --noEmit` | 0 erreur (les tests `.ts` sont inclus dans le `tsconfig`, donc vérifiés aussi par le build) |
| `npm run pipeline:schema` | 1 906 JSON contrôlés (1 672 fichiers pays, 13 descripteurs, 217 fiches `countries`), **0 erreur, 64 avertissements** → code 0 (« publiable ») |
| `npm run pipeline:fraicheur` (2 passages réels) | 4 séries WDI, 17 556 lignes chacune, `lastupdated` 2026-11-11. PIB, PIB/hab et balance : 0 nouveauté, 0 révision. Inflation (composite) : 15 nouvelles valeurs, 981 écarts (60 > 1 %), 29 sauts à relire. Le second passage lit bien la mémoire (« Nouvelle publication ? non »). Aucun fichier de `data/` modifié (`git status data` vide) |
| Validation YAML du workflow (`js-yaml`) | OK (9 étapes, cron + `workflow_dispatch`) |
| `npm run build` | **non lancé** (réservé à l'agent n°9) |

## 7. Besoins envers les autres agents

- **Agent 9 (contrôle qualité)** : relancer `npm run build` après la montée de `next` (R2). Ajouter `npm test` et `npm run pipeline:schema` à sa grille.
- **Agent sécurité / comptes** : R1 (migration `profils`), R3 (callback), R4 (translate), R5 (CSP en Report-Only), R8 (contact).
- **Agent données** : arbitrer la série inflation composite (981 écarts WDI). Traiter les 5 fichiers à source nulle (R15) et l'écart `paysCouverts` de `dette-sur-pib`. Écrire les connecteurs FMI et OCDE sur l'interface de `commun.mjs`.
- **Agent conflits** : R9 (sortir ≈ 275 Ko de JSON du bundle client).
- **Agents globe / lab** : R10, sans toucher aux fichiers en cours de modification.

## 8. Décisions nécessitant le fondateur

1. **Appliquer la migration R1** sur Supabase en production (privilèges de colonne sur `profils`). C'est urgent : faille exploitable avec la seule clé publique.
2. **Autoriser la montée `next` 16.5.1** et `npm audit fix` (R2).
3. **Activer ou non** le workflow `docs/pilotage/propositions/github-actions/donnees-hebdo.yml` (copie dans `.github/workflows/`), avec protection de `main`, CODEOWNERS sur `data/` et vérification requise.
4. **Sauvegarde des comptes** : `pg_dump` hebdomadaire (secret de connexion à créer) ou offre Pro Supabase (R7).
5. **Politique sur les bruts volumineux** dans git (R13) et sur la série inflation composite.
