# Ligne de base de préservation — DATLAS

Établie par l'agent n°9 (contrôle qualité) le 15 décembre 2026, **avant** les modifications des autres agents de la vague 1.

- Commit de référence : `3c4e17696da992a3c7e638b2229ba4dc71078107` (branche `claude/sweet-planck-qpenjr`).
- À l'instant de la photographie, deux fichiers suivis étaient déjà modifiés dans l'arbre de travail par un autre agent (`src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts`) ; l'empreinte git mémorise la version **de l'index** (donc du commit), si bien que ces deux fichiers apparaissent comme « modifiés » dès la première comparaison. C'est attendu.
- Empreinte complète : [`empreinte-reference.json`](empreinte-reference.json) (2 Mio), produite par `node scripts/controle-preservation/empreinte.mjs`.

## Comment vérifier qu'aucune régression n'a eu lieu

```bash
node scripts/controle-preservation/empreinte.mjs --comparer docs/pilotage/qa/empreinte-reference.json
#   --rapport docs/pilotage/qa/ecarts.json   détail complet des écarts
#   --strict                                  une modification compte aussi comme échec
# code 0 : rien n'a disparu · code 1 : au moins une suppression · code 2 : erreur d'usage
```

Le script ne dépend de rien d'autre que Node et `git`. Il signale : route, onglet de menu (avec son nombre d'occurrences bureau/mobile), lien de pied de page, lien interne écrit en dur, redirection, fichier suivi par git, fichier de données, série, paire (pays, année) et entité (fiche de conflit, pays, source…) disparus ; et les modifications (fichiers, valeurs de paires avec ancienne → nouvelle valeur, grâce à l'empreinte de blob git qui permet de relire l'ancienne version). Il a été testé sur un dépôt factice : suppression d'une page, d'un onglet mobile, d'une redirection, d'un fichier, d'une série « autres sources », d'une année, d'une ligne FAOSTAT, d'une fiche de conflit, et changement d'une valeur → les 11 suppressions et la modification de valeur sont détectées, code de sortie 1.

Comparaison immédiate après génération (11 h 04) : **0 suppression**, 2 modifications (les deux fichiers `llms*.txt` ci-dessus), code 0.

## 1. Routes

**40 pages** (`page.tsx`), dont 11 dynamiques :
`/` · `/a-propos` · `/accessibilite` · `/articles` · `/articles/[slug]` · `/carnet` · `/cgu` · `/classements` · `/classements/[indicateur]` · `/comparer` · `/comparer/[paire]` · `/compte` · `/compte/connexion` · `/confidentialite` · `/conflits` · `/contact` · `/cookies` · `/demographie` · `/dette-publique` · `/dette-publique/[slug]` · `/dette-publique/analyses/[slug]` · `/economie` · `/essais/accueil-b` · `/essais/donnees-cles` · `/essais/tableau-de-bord` · `/forum` · `/lab/datlas-home-v2` · `/lecture/[slug]` · `/mentions-legales` · `/methodologie` · `/methodologie-donnees` · `/moderation` · `/pays` · `/pays/[slug]` · `/pays/[slug]/dette-publique` · `/pays/[slug]/ressources` · `/plan-du-site` · `/ressources` · `/ressources/[produit]` · `/sources`

**7 routes de type `route.ts`** : `/api/series` · `/api/translate` · `/compte/callback` · `/demographie/socle.json` · `/economie/socle.json` · `/llms-full.txt` · `/llms.txt`

**Fichiers spéciaux (13)** : `layout`, `template`, `not-found`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `opengraph-image` (racine, `/comparer/[paire]`, `/pays/[slug]`, `/pays/[slug]/dette-publique`), `icon.svg`, `apple-icon.png`, `favicon.ico`. Plus `src/middleware.ts` (rafraîchissement de session Supabase).

**Pages générées au build : 727** (dont 207 fiches pays, 187 pages ressources par pays, 91 comparaisons, 84 dettes publiques, 38 articles…). Le sitemap publie **2 578 URL** (`<loc>`), sans `/lab`, `/essais`, `/compte`, `/carnet`.

### Onglets et menus (`src/components/concept/pieces.tsx`)

| Barre | Onglets |
|---|---|
| Bureau (`NAV`, l. 226-233) | Économie, Démographie, Conflits, Ressources, Forum, Comparer, Articles, Test (`/lab/datlas-home-v2`) |
| Mobile (`BAS`, l. 437-442) | Économie, Démographie, Conflits, Ressources, Articles, Test |
| Pied de page (`PIED`, l. 462-467) | 22 liens : Explorer (6), Apprendre (5), Datlas (5), Informations légales (6) |
| Carnet | bouton `/carnet` dans la barre |

55 liens internes écrits en dur dans `src/` (tous répondent 200 ou 307 sauf `/pays/pays-modele`, qui n'existe que dans le gabarit `src/articles/dette/_modele/`, non rendu).

### Redirections (`next.config.ts`) — 22

Temporaire : `/explorer → /`. Permanentes : `/analyses → /`, `/france → /pays/france`, `/france/economie → /pays/france`, `/france/economie/dette-publique(-v2) → /pays/france/dette-publique`, `/articles/dette-publique-france-2025-enjeux → /pays/france/dette-publique`, `/comparaison → /comparer`, `/methodology → /methodologie`, `/mentions → /mentions-legales`, `/politique-de-confidentialite → /confidentialite`, `/plan → /plan-du-site`, `/soutenance-:n`, `/presentation`, `/preview`, `/concept-globe`, `/accueil-v1`, `/test-article`, `/map/:chemin* → /`, `/v2-eco`, `/concept-globe/economie`, `/map/economy/:chemin* → /economie`.

## 2. Données

### Par dossier (nombre de fichiers, empreinte sha256 globale du sous-arbre)

| Dossier | Fichiers | Octets | sha256 (16 premiers caractères) |
|---|---:|---:|---|
| data (total) | 1 931 | 50 270 122 | `44ba44f9d5db5a93` |
| data/countries | 217 | 1 590 363 | `16ff58e202723a17` |
| data/demographie/population/nombre-habitants | 100 | 33 015 | `4fa5fa68f602b098` |
| data/economie (total) | 1 585 | 1 763 879 | `549ed643e767bd88` |
| data/economie/dette/dette-montant | 89 | 23 658 | `b04cab430012a197` |
| data/economie/dette/dette-sur-pib | 105 | 53 816 | `8b817faa7541c450` |
| data/economie/dette/inflation | 194 | 335 423 | `396a421f23da36ed` |
| data/economie/emploi/age-retraite | 125 | 45 773 | `df3aa8e41a70b373` |
| data/economie/emploi/population-active | 125 | 46 919 | `3805f20cc85d89e3` |
| data/economie/emploi/taux-chomage | 100 | 32 722 | `0738231f669deacc` |
| data/economie/entreprises/nombre-entreprises | 100 | 33 255 | `42a2bf28572f82ac` |
| data/economie/pib/balance-commerciale | 195 | 340 941 | `3f15036865ee8d8e` |
| data/economie/pib/exportations | 61 | 22 317 | `65a393527e2b6714` |
| data/economie/pib/importations | 61 | 22 318 | `3d844c1827f14358` |
| data/economie/pib/pib-par-habitant | 215 | 391 708 | `cabea6383090f051` |
| data/economie/pib/pib-total | 215 | 415 029 | `13bedde5672163f3` |
| data/politique | 1 (`_LISEZMOI.md`) | 394 | `71743101e6754546` |
| data/ressources | 1 (`_LISEZMOI.md`) | 446 | `0d922ab325bd0811` |
| data/sources/conflits | 4 | 510 602 | `00c8e6f2b4a3edd4` |
| data/sources/faostat | 18 CSV | 46 343 650 | `ae78ee853d1d5d43` |
| *Compléments :* src/data | 91 | 3 355 054 | `2b2aa2751360540f` |
| public/ressources | 19 | 3 078 824 | `ea8fe7343f15a242` |
| public/data-generated | 264 | 1 238 722 | `c653bce4fecc7e64` |
| cache/globe | 300 | 989 700 | `ab00e497862cb36c` |

Les empreintes complètes (64 caractères) sont dans `empreinte-reference.json` → `donnees.dossiers`.

### Paires (pays, année) non nulles par indicateur

Chaque dossier d'indicateur de `data/economie` et `data/demographie` contient N fichiers pays + 1 `_indicateur.json`.

| Indicateur | Séries (pays) | Séries non vides | Paires non nulles |
|---|---:|---:|---:|
| economie/pib/pib-total | 214 | 214 | 11 764 |
| — autres sources (saisie manuelle, 7 dates repères) | 99 | 99 | 667 |
| economie/pib/pib-par-habitant | 214 | 214 | 11 764 |
| economie/pib/balance-commerciale | 194 | 194 | 9 045 |
| — autres sources | 111 | 111 | 417 |
| economie/pib/exportations | 60 | 60 | 60 |
| economie/pib/importations | 60 | 60 | 60 |
| economie/dette/inflation | 193 | 193 | 9 136 |
| — autres sources | 88 | 88 | 88 |
| economie/dette/dette-sur-pib | 104 | 99 | 667 |
| — autres sources | 88 | 88 | 264 |
| economie/dette/dette-montant | 88 | 88 | 264 |
| economie/emploi/taux-chomage | 99 | 99 | 667 |
| economie/emploi/population-active | 124 | 124 | 124 |
| economie/emploi/age-retraite | 124 | 124 | 124 |
| economie/entreprises/nombre-entreprises | 99 | 99 | 667 |
| demographie/population/nombre-habitants | 99 | 99 | 693 |
| countries : pib | 217 | 214 | 11 764 |
| countries : pib_par_habitant | 217 | 214 | 11 764 |
| countries : balance_commerciale | 217 | 194 | 9 045 |
| countries : inflation | 217 | 193 | 9 136 |
| FAOSTAT (18 CSV, 43 couples élément × produit, paires zone M49 × année) | — | — | 279 764 |
| Conflits : `Audit_couverture_Vizualize_68.csv` | 1 | 1 | 68 lignes |

**Total : 2 970 séries, 368 012 paires non nulles** (dont 279 764 FAOSTAT). Entités suivies : 68 fiches de conflit, 88 sources, 250 entrées pays (fichier Vizualize), 218 pays du référentiel, 210 entrées du pont Natural Earth, etc.

`data/politique` et `data/ressources` ne contiennent qu'un `_LISEZMOI.md` (vides par construction, voir `data/README.md`).

## 3. Build, lint, types

| Contrôle | Durée | Résultat |
|---|---:|---|
| `npm run lint` | 0,3 s | **ÉCHEC** : `next lint` n'existe plus dans Next 16 (« Invalid project directory provided, no such directory: …/lint »). Aucun `eslint.config.*` dans le dépôt. |
| ESLint lancé à part (config temporaire hors dépôt : `eslint-config-next` core-web-vitals + typescript, sur `src` et `scripts`) | 32,7 s | 322 fichiers, **159 erreurs, 46 avertissements** dans 64 fichiers. Principales règles : `react/no-unescaped-entities` 58, `react-hooks/set-state-in-effect` 44, `no-unused-vars` 35 (avert.), `react-hooks/refs` 25, `react-hooks/purity` 15, `@next/next/no-html-link-for-pages` 6. Fichiers les plus touchés : `src/articles/dette/italie/Article.tsx` (20), `allemagne` (15), `espagne` (15), `src/components/concept/Roulement.tsx` (12), `EconomiePage.tsx` (8 + 9 avert.). |
| `npx tsc --noEmit` | 15,4 s | **0 erreur** |
| `npm run build` (Next 16.2.6, Turbopack) | 41,9 s | **Succès.** Compilation 16,1 s, TypeScript 14,8 s, 727 pages statiques en 9,0 s. Aucune variable Supabase requise (valeurs de repli publiques dans `src/lib/supabase/config.ts`). |

Avertissements du build : convention `middleware` dépréciée (renommer en `proxy`) ; « Using edge runtime on a page currently disables static generation for that page » ; données `caniuse-lite` vieilles de 7 mois.

Taille : Next 16 n'affiche plus le poids par page. `.next/static` = 4,5 Mio ; plus gros fragments JS : 542 Kio (`0h4~2cyu7a3hm.js`, vraisemblablement Three.js) et 353 Kio. HTML servi (non compressé) : `/` 165 Kio, `/economie` 158 Kio, `/demographie` 126 Kio, `/articles` 298 Kio, `/dette-publique` 167 Kio, `/plan-du-site` 335 Kio, `/pays/france` 83 Kio, `/lab/datlas-home-v2` 80 Kio. Le JS transféré par page est mesuré dans la visite ci-dessous.

## 4. Scripts de contrôle existants

Lus avant exécution. Les fichiers que certains réécrivent ont été sauvegardés octet par octet puis comparés.

| Script | Durée | Résultat |
|---|---:|---|
| `donnees:controler` | 0,3 s | OK : 4 indicateurs, concordance exacte stock ↔ fichiers générés (9 045 / 9 136 / 11 764 / 11 764 valeurs). |
| `base:verifier` (lecture seule, local) | 0,3 s | OK : 46 411 valeurs contrôlées, aucune modifiée, aucun pays ni année perdus. |
| `ressources:valider` sans argument | 0,1 s | Échec d'usage (« Indique le CSV source. ») : le script exige les CSV en argument. |
| `ressources:valider data/sources/faostat/*.csv` | 34,6 s | OK : 153 contrôles passent, « Tous les contrôles passent ». |
| `conflits:valider` | 0,2 s | **ÉCHEC** à « Idempotence de l'import » : il relance `importer-enrichissement.mjs`, dont la source par défaut est `data/sources/conflits/Datlas_Conflits_Enrichis_2026-10-31.json` (l. 22), alors que le fichier présent s'appelle `Vizualize_Conflits_Enrichis_2026-10-31.json`. Renommage fait dans le code au commit `951a103` mais pas dans `data/`. Les 27 contrôles précédents passent. `src/data/conflits/enrichi.json` et `pays-iso.json` inchangés. |
| `conflits:tester-connecteurs` | 0,2 s | OK : 6 vérifications (fixtures). |
| `conflits:tester-fusion` | 0,4 s | OK : 8 vérifications. |
| `conflits:couverture` | 0,1 s | OK, mais réécrit `docs/conflits/COUVERTURE.md` avec une différence (ligne 19 : « 29 — à remplacer » → « 29, à remplacer ») : le fichier versionné n'a pas été régénéré après le retrait des tirets cadratins. **Fichier restauré** à l'identique depuis la sauvegarde. |
| Non lancés | — | `donnees:importer`, `donnees:pont`, `donnees:socle`, `base:migrer`, `base:cache`, `base:socle`, `ressources:importer`, `conflits:importer`, `conflits:ucdp`, `conflits:tout` (écrivent dans `data/`, `src/data`, `public` ou `cache`). `conflits:tester-navigation` remplacé par la visite ci-dessous. |

## 5. Visite des routes (serveur de production local, port 3100)

Script : `node scripts/controle-preservation/visite.mjs http://localhost:3100` (Playwright Chromium, WebGL logiciel SwiftShader). Résultats bruts : [`visite.json`](visite.json). Serveur lancé par `npx next start -p 3100` après le build, arrêté en fin de contrôle par ses PID (6921, 6936, 6937).

**41 adresses × 2 profils = 82 visites** — bureau 1440×900 et mobile iPhone 13 (390×664 utiles), `deviceScaleFactor` 1.

| Constat | Bureau | Mobile |
|---|---|---|
| Pages en 200 | 39 / 39 attendues | 39 / 39 |
| 404 attendue (`/page-inexistante-qa`) | 404, `noindex` | 404, `noindex` |
| `/lecture/ukraine-pourquoi-strategique-economiquement` | 404 (voir note) | 404 |
| Erreurs JavaScript (`pageerror`) | **0** | **0** |
| Erreurs console | 4 par page, toutes dues à `/_vercel/insights/script.js` et `/_vercel/speed-insights/script.js` (404 hors Vercel, attendu en local) | idem |
| Requêtes en échec | 2 par page, les mêmes scripts Vercel | idem |
| `<h1>` | exactement 1 partout, **sauf `/essais/donnees-cles` : 0** | idem |
| `<title>` | présent partout, unique par page | idem |
| meta description | présente partout (52 à 183 caractères ; description par défaut du layout, 286 car., sur `/lab`, `/essais/*`, 404) | idem |
| canonical | présent sur toutes les pages indexables ; absent (normal) sur `/lab`, `/essais`, 404 | idem |
| robots | `index, follow` sur les pages publiques ; `noindex, nofollow` sur `/lab/datlas-home-v2`, `/essais/*`, `/carnet` ; `noindex, follow` sur `/compte*` | idem |
| `lang` | `fr` partout | idem |
| Débordement horizontal | **0 px sur toutes les pages** | **0 px sur toutes les pages** |
| Images sans `alt` | 0 | 0 |
| Délai `load` (serveur local) | 98 à 447 ms | 105 à 345 ms |
| JS transféré par page (non compressé) | 434 Kio (`/dette-publique/belgique`) à 1 635 Kio (`/articles`) ; accueil 1 414 Kio | 493 à 1 548 Kio ; accueil 989 Kio |

Note : `/lecture/[slug]` ne connaît que les 35 articles de `src/data/articles.ts` (ex. `/lecture/pib-par-pays-2025-classement-complet` → 200), pas ceux du catalogue éditorial de `/articles` ; le slug testé n'en fait pas partie. Ce n'est pas une régression.

Canonicals et `robots.txt` pointent vers `http://localhost:3000` : en local, `SITE_URL` retombe sur cette valeur faute de `NEXT_PUBLIC_SITE_URL` ou de variable Vercel (`src/lib/site.ts:16`). Attendu hors production.

Routes techniques (sans suivre les redirections) : `/explorer` 307 → `/` ; `/france` 308 → `/pays/france` ; `/comparaison`, `/methodology`, `/map/economy/x`, `/soutenance-1` en 308 vers leur cible ; `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `manifest.webmanifest`, `economie/socle.json`, `demographie/socle.json`, `opengraph-image` (PNG), `/api/series` : 200.

**État mobile** : barre basse à 6 onglets (Économie, Démographie, Conflits, Ressources, Articles, Test) présente et active sur la rubrique courante ; en-tête réduit (marque, carnet, Compte) ; aucun débordement horizontal ; globes rendus. Forum et Comparer ne sont pas dans la barre basse (accessibles par le pied de page) — état constaté, pas une régression.

Captures (20, JPEG qualité 55, 656 Kio au total) dans [`captures/`](captures/) : accueil, économie, démographie, conflits, ressources, forum, comparer, articles, `lab/datlas-home-v2`, `pays/france`, chacune en `-bureau` et `-mobile`. (Le dossier `captures-ux/` appartient à un autre agent.)

## 6. Sécurité

| Contrôle | Résultat |
|---|---|
| Motifs de secrets dans les 2 994 fichiers suivis (clés `sk_`, `sb_secret_`, `service_role`, JWT, AWS, GitHub, Slack, Google, clés privées PEM, `sk-ant-`, mots de passe littéraux) | **Aucun.** `git log -S "sb_secret_"` et `-S "service_role"` sur tout l'historique (128 commits) : aucun ajout. |
| Valeurs Supabase en dur | `src/lib/supabase/config.ts:20-22` : URL du projet et clé **publiable** (`sb_publishable_…`) en valeurs de repli. Publiques par nature ; la sécurité repose sur les règles RLS (`supabase/migrations/*rls*`). Pas un secret. |
| `.env*` versionnés | seul `.env.example` (vide de valeurs). `.env*` ignorés. |
| En-têtes HTTP (`next.config.ts`) | HSTS (2 ans, preload), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` : présents. **Absents** : `Content-Security-Policy`. `X-XSS-Protection` est obsolète. `X-Powered-By: Next.js` exposé (`poweredByHeader` non désactivé). `X-Robots-Tag: noindex` sur `*.vercel.app` : bien configuré. |
| `npm audit --omit=dev` (lecture seule) | **7 vulnérabilités : 1 critique, 5 hautes, 1 modérée.** Critique : `next@16.2.6` (direct ; plage vulnérable jusqu'à 16.4.4), dont RCE dans `next/og` `ImageResponse` (utilisé par les 4 `opengraph-image.tsx`), RCE dans l'optimisation d'images (AVIF/SVG), contournement du middleware/proxy sous Turbopack, SSRF, empoisonnement de cache ISR. Hautes (transitives) : `d3-color` (ReDoS, via `react-simple-maps`), `nanoid`, `postcss`, `sharp`, `source-map-js`. Modérée : `baseline-browser-mapping`. Correctif disponible pour toutes (`fixAvailable: true`). |
| `/api/translate` | relais public sans limitation de débit vers `api.mymemory.translated.net` (texte ≤ 500 caractères). Risque d'abus de quota tiers, pas de fuite. |
| Middleware | convention `middleware` dépréciée dans Next 16 ; voir l'avis « Middleware / Proxy bypass » ci-dessus. |
