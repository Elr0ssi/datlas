# Agent n°9 — Contrôle qualité, vérification et validation (vague 1 : ligne de base)

## 1. Synthèse

- Ligne de base figée sur le commit `3c4e176` : **40 pages, 7 routes `route.ts`, 13 fichiers spéciaux, 8 onglets (bureau + mobile), 22 liens de pied, 22 redirections, 2 994 fichiers suivis, 2 605 fichiers de données, 2 970 séries, 368 012 paires (pays, année) non nulles**.
- Nouvel outil sans dépendance `scripts/controle-preservation/empreinte.mjs` : photographie + comparaison, code 1 dès qu'une route, un onglet, une redirection, un fichier, une série, une paire ou une entité disparaît. Testé sur un dépôt factice (11 suppressions et 1 changement de valeur détectés).
- `npx tsc --noEmit` : 0 erreur (15 s). `npm run build` : **succès** en 42 s, 727 pages, sans variable d'environnement.
- `npm run lint` : **cassé** (`next lint` n'existe plus dans Next 16, aucun `eslint.config`). ESLint lancé à part : 159 erreurs, 46 avertissements.
- 82 visites Playwright (41 adresses, bureau et mobile) : 0 erreur JavaScript, 0 débordement horizontal, 1 `<h1>` partout sauf `/essais/donnees-cles`.
- **Sécurité : `next@16.2.6` touché par des avis critiques** (RCE dans `next/og`, optimisation d'images, contournement du middleware). Aucun secret dans le dépôt.
- `conflits:valider` échoue (chemin de fichier source renommé dans le code, pas dans `data/`).

## 2. Travaux réellement effectués

1. Lecture de la charte, inventaire de `src/app`, `pieces.tsx`, `next.config.ts`, `data/`, `src/data`, `public/ressources`, `public/data-generated`, `cache/`.
2. Écriture de `scripts/controle-preservation/empreinte.mjs`, génération de `docs/pilotage/qa/empreinte-reference.json` à 11 h 03 (avant les commits `1cf8fcc` et `9435f84` des autres agents), test sur un dépôt factice, puis comparaison réelle : 0 suppression.
3. `npm run lint`, ESLint avec une configuration temporaire **hors dépôt** (scratchpad), `npx tsc --noEmit`, `npm run build`.
4. Lecture puis exécution de 7 scripts de contrôle, avec sauvegarde octet par octet des fichiers qu'ils réécrivent.
5. Écriture de `scripts/controle-preservation/visite.mjs`, serveur `next start -p 3100`, 82 visites, 20 captures, arrêt du serveur par ses PID.
6. Recherche de secrets (fichiers suivis et historique), en-têtes, `npm audit --omit=dev`.

Détail chiffré complet : [`docs/pilotage/qa/ligne-de-base.md`](../qa/ligne-de-base.md).

## 3. Constats vérifiés

### Tableau des anomalies

| id | gravité | constat | preuve | agent probablement responsable | correction proposée |
|---|---|---|---|---|---|
| QA-01 | **bloquante** (sécurité) | `next@16.2.6` est dans la plage vulnérable (≤ 16.4.4) d'avis critiques : RCE dans `next/og` `ImageResponse` (utilisé par 4 `opengraph-image.tsx`), RCE dans l'optimisation d'images AVIF/SVG, RCE `use cache`, contournement du middleware/proxy sous Turbopack, SSRF, empoisonnement de cache ISR. | `npm audit --omit=dev` : 1 critique, 5 hautes, 1 modérée ; `node_modules/next/package.json` 16.2.6 ; `src/app/opengraph-image.tsx`, `src/app/pays/[slug]/opengraph-image.tsx`… | Direction technique (dépendances) | Monter `next` et `eslint-config-next` à la dernière 16.x corrigée (≥ 16.4.5, à confirmer sur l'avis GitHub), dans un worktree ; puis build + `empreinte.mjs --comparer` + visite. Ne pas faire `npm audit fix --force`. |
| QA-02 | majeure | `npm run lint` échoue immédiatement : `next lint` a été retiré de Next 16 et le dépôt n'a pas d'`eslint.config.*`. La qualité du code n'est donc contrôlée par rien. | `package.json` (`"lint": "next lint"`) ; sortie : « Invalid project directory provided, no such directory: /home/user/datlas/lint ». | Direction technique | Ajouter `eslint.config.mjs` (flat config `eslint-config-next/core-web-vitals` + `typescript`) et `"lint": "eslint ."`. |
| QA-03 | majeure | 159 erreurs ESLint (58 `react/no-unescaped-entities`, 44 `react-hooks/set-state-in-effect`, 25 `react-hooks/refs`, 15 `react-hooks/purity`, 6 `no-html-link-for-pages`) et 46 avertissements, dans 64 fichiers. | ESLint avec config temporaire ; plus touchés : `src/articles/dette/italie/Article.tsx` (20), `allemagne` (15), `espagne` (15), `src/components/concept/Roulement.tsx` (12), `EconomiePage.tsx` (8+9). | Agents des pages concernées (rubriques, articles) | Corriger progressivement, fichier par fichier, une fois QA-02 réglé ; priorité aux règles `react-hooks/*` (bogues de rendu possibles). |
| QA-04 | majeure | `conflits:valider` (donc `conflits:tout`) échoue : `importer-enrichissement.mjs` cherche `data/sources/conflits/Datlas_Conflits_Enrichis_2026-10-31.json`, le fichier s'appelle `Vizualize_Conflits_Enrichis_2026-10-31.json`. | `scripts/conflits/importer-enrichissement.mjs:22` ; renommage introduit au commit `951a103` ; les 27 contrôles précédents passent. | Agent conflits | Corriger le chemin par défaut dans le script (ne pas renommer le fichier de `data/` sans validation du fondateur). |
| QA-05 | majeure (charte) | `/lab/datlas-home-v2` est exposé comme onglet « Test » dans les deux barres de navigation, **sans bandeau « Expérimental »** (règle 3 de la charte). `robots` est bien `noindex, nofollow`. | `src/components/concept/pieces.tsx:233` et `:442` ; aucune occurrence d'« Expérimental » dans `src/app/lab` ; capture `captures/lab_datlas-home-v2-bureau.jpg`. | Agent accueil / design | Ajouter le bandeau dans la page lab (additif). Ne pas retirer l'onglet sans décision du fondateur. |
| QA-06 | mineure | `/essais/donnees-cles` n'a aucun `<h1>`. | `visite.json` : `h1: 0` en bureau et mobile. | Agent accueil / design | Ajouter un `<h1>` (même visuellement masqué). Page `noindex`. |
| QA-07 | mineure | `conflits:couverture` produit un `docs/conflits/COUVERTURE.md` différent de la version suivie (ligne 19 : « 29 — à remplacer » contre « 29, à remplacer ») : le rapport n'a pas été régénéré après le retrait des tirets cadratins. Fichier **restauré** à l'identique après exécution. | `diff` entre sauvegarde et sortie. | Agent conflits | Régénérer et committer le rapport. |
| QA-08 | mineure | Avertissements de build : convention `middleware` dépréciée (→ `proxy`) ; une page en runtime edge perd la génération statique ; `caniuse-lite` vieux de 7 mois. | Log de build. | Direction technique | Renommer `src/middleware.ts` en `src/proxy.ts` (à faire dans un worktree, build obligatoire) ; `npx update-browserslist-db`. |
| QA-09 | mineure | Pas de `Content-Security-Policy` ; `X-Powered-By: Next.js` exposé ; `X-XSS-Protection` obsolète. | `curl -I /`, `next.config.ts:3-10`. | Direction technique | `poweredByHeader: false` ; CSP d'abord en `Report-Only` (globes Three.js, Vercel Analytics, Clarity). |
| QA-10 | mineure | `/api/translate` relaie sans limitation de débit vers `api.mymemory.translated.net`. | `src/app/api/translate/route.ts:17-18`. | Direction technique | Limitation par IP ou cache plus long ; vérifier le quota MyMemory. |
| QA-11 | mineure (information) | `ressources:valider` sans argument échoue (« Indique le CSV source. ») : le script de `package.json` n'est pas autonome. Avec les 18 CSV : 153 contrôles passent. | `scripts/ressources/valider.mjs:15`. | Agent ressources | Prendre par défaut `data/sources/faostat/*.csv`. |

Aucune anomalie de **préservation** : la comparaison à la référence donne 0 suppression.

### Autres faits vérifiés

- `donnees:controler` : concordance exacte stock ↔ fichiers générés ; `base:verifier` : 46 411 valeurs, aucune modifiée ni perdue ; `conflits:tester-connecteurs` 6/6 ; `conflits:tester-fusion` 8/8.
- Les erreurs console (4 par page) et les requêtes en échec (2 par page) viennent toutes de `/_vercel/insights` et `/_vercel/speed-insights` qui n'existent qu'une fois déployé : attendu en local.
- Aucun secret dans les fichiers suivis ni dans l'historique. La clé Supabase en dur (`src/lib/supabase/config.ts:22`) est la clé **publiable**.
- Le sitemap publie 2 578 URL et exclut `/lab`, `/essais`, `/compte`, `/carnet`.

### Hypothèses (non vérifiées)

- Le fragment JS de 542 Kio (`.next/static/chunks/0h4~2cyu7a3hm.js`) est vraisemblablement Three.js.
- Sur Vercel, une partie des avis Next.js (serveur Windows, auto-hébergement) ne s'applique pas ; ceux sur `next/og`, le middleware et le cache s'appliquent probablement.

## 4. Recommandations

| constat | recommandation | justification | fichiers | dépendances | valeur | complexité | risques | critères de validation | priorité |
|---|---|---|---|---|---|---|---|---|---|
| QA-01 | Mettre à jour Next.js dans un worktree | avis critiques, correctif disponible | `package.json`, `package-lock.json` | aucune | très haute | faible à moyenne | changements de comportement mineurs entre versions 16.x | `npm audit --omit=dev` sans critique ; build OK ; `empreinte.mjs --comparer` code 0 ; visite sans nouvelle erreur | **P0** |
| QA-02/03 | Rétablir un lint qui fonctionne, puis traiter les erreurs | aucun garde-fou de qualité aujourd'hui | `eslint.config.mjs`, `package.json` | QA-01 (même version d'`eslint-config-next`) | haute | faible (config), moyenne (corrections) | aucun pour la config | `npm run lint` s'exécute ; nombre d'erreurs décroissant | P1 |
| QA-04 | Corriger le chemin par défaut de l'import conflits | `conflits:tout` cassé | `scripts/conflits/importer-enrichissement.mjs` | agent conflits | moyenne | très faible | aucun | `npm run conflits:valider` → « Tous les contrôles passent » sans modifier `src/data/conflits/enrichi.json` | P1 |
| QA-05 | Bandeau « Expérimental » sur `/lab/*` | règle 3 de la charte | `src/app/lab/datlas-home-v2/page.tsx` | agent accueil | moyenne | faible | aucun | bandeau visible en bureau et mobile | P1 |
| Préservation | Lancer `empreinte.mjs --comparer` avant **chaque** consolidation de l'agent principal | prouver qu'aucune suppression n'a lieu | — | — | très haute | nulle | faux positifs si une donnée est volontairement remplacée (à valider par le fondateur) | code 0 | **P0** |
| QA-06 à QA-11 | Corrections mineures listées ci-dessus | qualité, SEO, sécurité | voir tableau | — | faible à moyenne | faible | faible | voir tableau | P2/P3 |

## 5. Fichiers

- **Analysés** : `docs/pilotage/CHARTE-AGENTS.md`, `package.json`, `next.config.ts`, `src/app/**`, `src/components/concept/pieces.tsx`, `src/lib/supabase/config.ts`, `src/lib/site.ts`, `src/middleware.ts`, `src/app/api/*/route.ts`, `data/**`, `scripts/importer-donnees/controler.mjs`, `scripts/base/verifier.mjs`, `scripts/ressources/valider.mjs`, `scripts/ressources/importer-faostat.mjs`, `scripts/conflits/{valider,commun,importer-enrichissement,importer-ucdp,tester-connecteurs,tester-fusion,rapport-couverture,test-navigation}.*`.
- **Créés** : `scripts/controle-preservation/empreinte.mjs`, `scripts/controle-preservation/visite.mjs`, `docs/pilotage/qa/empreinte-reference.json`, `docs/pilotage/qa/visite.json`, `docs/pilotage/qa/ligne-de-base.md`, `docs/pilotage/qa/captures/*.jpg` (20), ce rapport.
- **Modifiés** : aucun. `docs/conflits/COUVERTURE.md`, réécrit par `conflits:couverture`, a été restauré octet pour octet (vérifié par `cmp` et `git status`). Le répertoire `.next/` a été régénéré par le build (ignoré par git).

## 6. Tests réalisés et résultats

| Test | Résultat |
|---|---|
| `empreinte.mjs` sur dépôt factice (11 suppressions + 1 changement de valeur injectés) | toutes détectées, code 1 |
| `empreinte.mjs --comparer` sur le dépôt réel (11 h 04, puis après les commits `1cf8fcc` et `9435f84`) | 0 suppression, 2 modifications (`llms.txt`, `llms-full.txt`), code 0 |
| `npx tsc --noEmit` | 0 erreur, 15,4 s |
| `npm run build` | succès, 41,9 s, 727 pages |
| `npm run lint` | échec d'outil (QA-02) |
| ESLint (config temporaire) | 159 erreurs, 46 avertissements ; les deux scripts créés ici sont sans erreur |
| Scripts de contrôle | 5 OK, `conflits:valider` en échec (QA-04), `ressources:valider` OK avec les CSV en argument |
| Visite Playwright | 82 visites : 78 en 200, 4 en 404 (2 attendues, 2 sur un slug hors liste de `/lecture`), 0 erreur JS, 0 débordement |
| `npm audit --omit=dev` | 1 critique, 5 hautes, 1 modérée |

## 7. Besoins envers les autres agents

- **Tous** : avant de rendre la main, lancer `node scripts/controle-preservation/empreinte.mjs --comparer docs/pilotage/qa/empreinte-reference.json` dans son worktree. Code 1 = suppression à justifier.
- **Agent conflits** : QA-04, QA-07.
- **Agent accueil / design** : QA-05, QA-06.
- **Agent ressources** : QA-11.
- **Agent principal** : QA-01, QA-02, QA-08 à QA-10 ; me redonner la main après consolidation pour un nouveau build et une nouvelle comparaison.

## 8. Décisions nécessitant le fondateur

1. Mettre à jour Next.js (QA-01) : recommandé sans délai. Cela touche les dépendances de production.
2. L'onglet « Test » doit-il rester dans la navigation publique (QA-05) ? Ce rapport propose seulement d'ajouter le bandeau, sans rien retirer.
3. Toute suppression ou tout remplacement de données signalé plus tard par `empreinte.mjs` devra être validé explicitement (règle 6 de la charte). Il faudra ensuite régénérer la référence avec `node scripts/controle-preservation/empreinte.mjs`.

---

# Vague 2 — contrôle de la branche consolidée

Contrôle du 16 décembre 2026 sur `claude/sweet-planck-qpenjr`, HEAD `5aae1e0`, après `npm ci` (Next.js 16.5.1 installé). Arbre principal propre au départ. Rien n'a été commité.

## Synthèse

- **Préservation : 0 suppression.** Aucune route, aucun onglet, aucune redirection, aucun fichier suivi, aucune série et aucune paire (pays, année) n'a disparu. Données (`data/`) : 0 fichier modifié, 0 paire modifiée.
- **13 fichiers existants modifiés, tous attendus** : `package.json`, `package-lock.json` (Next 16.5.1), `src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts` (agent 8), et les 9 fichiers annoncés pour l'agent 6 (`ArticleWorldMap`, `GlobeDemographie`, `GlobeEco`, `ConflitsPage`, `GlobeCompact`, `GlobeExplorer`, `globe-compact.css`, `InteractiveGlobeIcons`, `economyColors`). Aucun fichier hors de cette liste n'a été touché.
- Ajouts : 3 pages (`/lab`, `/lab/geopolitique-v2`, `/lab/passages-maritimes`), 2 231 fichiers suivis (dont 2 123 de staging sous `docs/pilotage/staging/`, 50 sous `docs/pilotage/qa/`, 12 sous `src/app/lab/`, 9 sous `src/components/lab-geopolitique/`, 4 tests, 11 scripts).
- `tsc` : 0 erreur. `npm test` : 28/28. Build : succès, 730 pages. `npm audit --omit=dev` : 0 critique (contre 1 critique et 5 hautes en vague 1), il reste 1 vulnérabilité haute (`d3-color`).
- Visite : 90 visites (45 adresses × bureau/mobile). Sur les 82 visites communes avec la ligne de base, **aucun écart** de code HTTP, `<h1>`, title, description, canonical, robots, débordement ou erreur JS. Sans WebGL : les 4 rubriques à globe affichent le message de repli, sans erreur JavaScript.
- Données des prototypes : les 12 chiffres vérifiés à la source primaire (3 relevés PortWatch, 2 mois d'Ormuz, 7 chiffres UCDP) sont **exacts**, ainsi que 4 dates d'adhésion recoupées. Aucune donnée inventée n'a été trouvée. Réserves : chiffres EIA et récit de la crise d'Ormuz 2026 non vérifiables depuis cet environnement.

## Verdict par lot

| Lot | Verdict | Motif |
|---|---|---|
| Sécurité Next.js 16.5.1 (agent principal) | **Validé** | Critique levée (`npm audit` : 0 critique), build et 82 visites sans écart. Reste `d3-color` (haute, transitive via `react-simple-maps`, sans risque d'exécution côté serveur). |
| Prototype `/lab/geopolitique-v2` (agent 4) | **Validé avec réserves** | `noindex, nofollow`, absent du sitemap, bandeau « Géopolitique V2 — Test (expérimental) ». Chiffres UCDP exacts. Les listes d'organisations reposent sur un recoupement Wikipédia (le fichier le dit lui-même), et les suspensions de l'UA et l'adhésion de la Biélorussie à l'OCS n'ont pas pu être recontrôlées ici. |
| Prototype `/lab/passages-maritimes` (agent 5) | **Validé avec réserves** | `noindex`, absent du sitemap, bandeau « Lab (expérimental) ». PortWatch exact au navire près. Chiffres EIA non vérifiables (eia.gov bloqué par le réseau) ; la guerre d'Ormuz de 2026 n'est sourcée que par Wikipédia (source secondaire, signalée comme telle) ; décembre 2026 est un mois partiel (13 jours) présenté sans le dire dans le chapeau. |
| Page `/lab` (index) | **Validé** | `noindex, nofollow`, titre « Lab — versions expérimentales », absente des menus et du sitemap. |
| Corrections de l'agent 6 (globes et cartes) | **Validé avec réserves** | Correctifs justes et vérifiés (repli sans WebGL, 0 traité comme une mesure, cartes d'articles enfin colorées). Ajoute 1 erreur ESLint (`set-state-in-effect`, `GlobeCompact.tsx:68`), et le repli ne couvre pas l'accueil. |
| SEO de l'agent 8 (`llms*.txt`, `seo/Citable`, `seo/Schemas`) | **Validé** | Les deux routes répondent 200 en `text/plain` ; les composants ne sont pas branchés, donc aucun effet sur les pages. |
| Tests et pipeline (agent 7) | **Validé** | `npm test` : 28 tests, 28 réussis (0,5 s). |
| Audit des données et staging (agents 2 et 3) | **Validé** | Rien n'est écrit dans `data/` (empreinte identique) ; tout est sous `docs/pilotage/staging/`. |

## Résultats chiffrés

| Contrôle | Résultat |
|---|---|
| `empreinte.mjs --comparer` | code 0 ; 0 suppression ; 13 modifications (liste ci-dessus) ; 2 236 ajouts |
| `npx tsc --noEmit` | 0 erreur, 14,5 s |
| `npm test` | 28/28, 0,5 s |
| `npm run build` | succès, 36,7 s (compilation 8,1 s, TypeScript 15,3 s), 730 pages (727 + 3 pages lab) |
| Avertissements de build | `middleware` déprécié (→ `proxy`) ; **nouveau avec 16.5 : « The Edge Runtime is deprecated »** ; une page en edge sans génération statique |
| `npm audit --omit=dev` | 1 haute (`d3-color` < 3.1.0, ReDoS), `fixAvailable: true` |
| ESLint (config temporaire hors dépôt) | 160 erreurs, 50 avertissements, 354 fichiers (vague 1 : 159 erreurs, 46 avertissements, 322 fichiers). Les fichiers des prototypes sont sans erreur. `npm run lint` est toujours cassé (QA-02). |
| Visite avec WebGL (`visite-vague2.json`) | 90 visites, 88 en 200, 2 en 404 attendues ; 0 erreur JS ; 0 débordement ; seules erreurs console : scripts `/_vercel/*`, absents en local. JS transféré moyen : 681 Kio (945 Kio en vague 1). |
| Visite sans WebGL | `/conflits`, `/ressources`, `/economie`, `/demographie` : 200, 0 erreur JS, message « Le globe nécessite WebGL… » présent, fiches et listes affichées. `/lab/geopolitique-v2` et `/lab/passages-maritimes` : 0 erreur. `/` : 0 erreur mais zone du globe vide, sans message. |
| Pages `/lab` | 3/3 en `noindex, nofollow` ; 0 URL `/lab` dans le sitemap (2 578 URL) ; mention « expérimental » présente sur les 3 |

Le serveur a été lancé par `exec -a qa9-agent9-next-3100 node node_modules/next/dist/bin/next start -p 3100` (Next renomme ensuite le processus en `next-server`), PID 15242. Il a été arrêté par `kill 15242` après vérification de son PID, et aucun autre processus n'a été touché.

## Revue de code (agent 6, `git diff 0a5bc9d..HEAD -- src/components src/lib`)

| Fichier | Constat | Avis |
|---|---|---|
| `src/lib/economyColors.ts:44` | `v === 0 → null` devient `!Number.isFinite(v) → null`. J'ai vérifié que les 0 du socle (`socle-economie.json` : 33 en inflation, 131 en balance) sont de vraies mesures arrondies (par ex. Bénin 2017 : 0,043 % dans `data/economie/dette/inflation/BEN.json`). Un `null` éventuel, qui donnait auparavant une intensité de 0, est maintenant traité comme absent. | Correct, et c'est une amélioration. |
| `GlobeCompact.tsx:66-68` | Détection WebGL dans un `useEffect` : l'état `null` affiche l'attente, `false` affiche le message et masque les boutons de zoom. | Correct. ESLint signale `setState` synchrone dans l'effet (règle `set-state-in-effect`) : un rendu de plus, sans conséquence fonctionnelle. Une lecture paresseuse dans `useState(() => …)` est impossible côté serveur, donc le choix est défendable. |
| `GlobeExplorer.tsx:328-339` | `try/catch` autour de `new THREE.WebGLRenderer`, puis `return` anticipé. | Correct : `zoomer` passe par `scene.current?.`, donc pas de plantage. Cas limite : si WebGL est annoncé disponible mais que le contexte échoue, la zone reste vide (`data-sans-webgl` est posé, mais aucun message n'est affiché). |
| `ArticleWorldMap.tsx` | Jointure de secours par nom ou code ISO2 sur `world-110m.json`, dont les `id` sont numériques. | Vérifié par script : **451 des 454 clés de pays** des blocs `map-highlight` de 35 articles trouvent leur forme (avant : 0, car la jointure alpha-3 ne pouvait jamais correspondre). Les 3 restantes sont Singapour, absente du fond 110m. `tabIndex={-1}` compensé par la liste `sr-only`. |
| `GlobeEco`, `GlobeDemographie`, `ConflitsPage` | Légendes `sr-only` ; mention « échelle log. » pour le PIB. | Correct, purement additif. |
| `InteractiveGlobeIcons.tsx` | Écoute `touchcancel`, retirée au nettoyage. | Correct. |
| `globe-compact.css` | Focus visible, cibles tactiles de 44 px (`pointer: coarse`), styles du repli. | Correct. |

## Contrôle des données des prototypes

| # | Prototype | Donnée affichée | Source consultée | Résultat |
|---|---|---|---|---|
| 1 | passages-maritimes | Canal de Panama, mars 2025 : 970 transits, port en lourd 27 969 083 t, 31 jours | API ArcGIS PortWatch `Daily_Chokepoints_Data` (somme sur `portid='chokepoint2'`) | **exact** |
| 2 | passages-maritimes | Passage du Vent, mars 2024 : 453 transits, 6 052 978 t | idem (`chokepoint23`) | **exact** |
| 3 | passages-maritimes | Détroit de Torres, mai 2025 : 295 transits, 5 893 562 t | idem (`chokepoint18`) | **exact** |
| 4 | passages-maritimes | Ormuz, mars 2026 : 99 transits ; décembre 2026 : 38 transits sur 13 jours (2,9 par jour, chiffre repris dans le chapeau) | idem (`portname='Strait of Hormuz'`) | **exact**. Mois partiel non signalé dans le chapeau. |
| 5 | passages-maritimes | Pétrole : Ormuz 20,9 Mb/j, Malacca 23,2 Mb/j (S1 2025, EIA) | eia.gov refusé par le proxy (403) | **non vérifié** |
| 6 | passages-maritimes | Crise d'Ormuz 2026 (blocage, 2 000 navires bloqués, Brent à 126 $) | source citée : Wikipédia « 2026 Strait of Hormuz crisis » ; API Wikipédia en limitation de débit (429) | **non vérifié** ; seule la chute des transits est confirmée par PortWatch (#4) |
| 7 | geopolitique-v2 | Suède à l'OTAN, 7 mars 2024 ; Finlande, 2023 | Wikipédia (en) « Member states of NATO » : « Since the accession of Sweden on 7 March 2024 », « Finland (2023) » | **exact** |
| 8 | geopolitique-v2 | Indonésie aux BRICS, 6 janvier 2025 ; Arabie saoudite au statut ambigu | Wikipédia (en) « BRICS » : « On 6 January 2025, Indonesia joined BRICS officially as a full member » ; « has not publicly confirmed its membership » | **exact** |
| 9 | geopolitique-v2 | Timor-Leste à l'ASEAN, 26 octobre 2025 (11e membre) | Wikipédia (en) « ASEAN » : « Timor-Leste joined ASEAN on 26 October 2025 during the 47th ASEAN Summit as its 11th member » | **exact** |
| 10 | geopolitique-v2 | Russie–Ukraine (conflit 13243) : 76 254 / 102 120 / 94 741 morts au combat (2023 / 2024 / 2025) | UCDP BRD 26.1 téléchargé (`ucdp-brd-conf-261-csv.zip`, sha256 identique à celui déclaré) | **exact** |
| 11 | geopolitique-v2 | Israël–Syrie (302) : 35 en 2025, absent en 2023-2024 ; Cameroun (13638) : 53 en 2023, 62 en 2025, absent en 2024 | idem | **exact** ; les absences restent `null`, pas 0 |
| 12 | geopolitique-v2 | Chiffres clés 2025 : 65 conflits actifs, 13 guerres (≥ 1 000 morts), 153 643 morts au combat | recalcul sur le CSV UCDP | **exact** |
| 13 | geopolitique-v2 | Suspensions UA (Burkina Faso, Guinée-Bissau, Madagascar, Mali, Niger, Soudan) ; Biélorussie à l'OCS le 4 juillet 2024 | Wikipédia en limitation de débit (429) | **non vérifié en ligne** ; cohérent avec ce que je sais à mi-2026, à recontrôler (Guinée et Gabon notamment) |

Les dates des chronologies (Crimée 2014, Minsk II, 24 février 2022, ES-11/1, Kherson, mandat de la CPI, Kakhovka, Koursk, coups d'État au Soudan en 2019 et 2021, guerre du 15 avril 2023) correspondent à ce que je sais, sans recontrôle en ligne. Elles sont correctement typées (fait / revendication / contesté).

## Anomalies de la vague 2

| id | gravité | constat | preuve | agent responsable | correction |
|---|---|---|---|---|---|
| V2-01 | majeure (charte) | `/lab/datlas-home-v2`, toujours dans les deux barres de navigation sous le nom « Test », n'a toujours pas de mention « expérimental » (QA-05 non traité). Les 3 nouvelles pages lab sont conformes. | Aucune occurrence d'« expérimental » dans le HTML servi de `/lab/datlas-home-v2`, contrairement aux 3 autres. | Agent accueil / agent principal | Ajouter le même bandeau que `/lab/geopolitique-v2`. |
| V2-02 | majeure (outillage) | `npm run lint` est toujours `next lint`, une commande inexistante (QA-02). ESLint relève 160 erreurs. | `package.json:9`, aucun `eslint.config.*` | Agent principal | Voir QA-02. |
| V2-03 | mineure (données) | Chiffres EIA et récit de la crise d'Ormuz 2026 invérifiables ici ; la crise n'est sourcée que par Wikipédia. | eia.gov : 403 au proxy ; Wikipédia : 429 | Agent 5 | Recontrôle humain sur eia.gov et sur une source primaire (OMI, EIA) avant toute sortie du lab. |
| V2-04 | mineure | Décembre 2026 (13 jours) présenté comme un mois entier dans le chapeau (« 2,9 navires par jour en 2026-12 »). | `portwatch-mensuel.json` : `jours: 13` | Agent 5 | Ajouter « (1er-13 décembre) » ou utiliser le dernier mois complet. |
| V2-05 | mineure (données) | Listes UA et OCS non recontrôlées en ligne ; leur seule source de recoupement est Wikipédia. | `organisations.ts:219`, en-tête du fichier | Agent 4 | Recontrôle sur au.int et sectsco.org (déjà prévu par l'agent). |
| V2-06 | mineure | Sans WebGL, l'accueil laisse la zone du globe vide, sans message (les rubriques, elles, affichent le repli). | `glcheck` : `/` → 0 canvas, 0 `.gc-sans-webgl` | Agent 6 / accueil | Réutiliser le message de `GlobeCompact` sur `InteractiveGlobeIcons` et sur la scène de l'accueil. |
| V2-07 | mineure | 1 erreur ESLint ajoutée (`react-hooks/set-state-in-effect`, `GlobeCompact.tsx:68`). | ESLint | Agent 6 | `useSyncExternalStore`, ou tolérer explicitement la règle avec une justification. |
| V2-08 | mineure | `d3-color` < 3.1.0 (ReDoS, haute) via `react-simple-maps`. | `npm audit --omit=dev` | Agent principal | `overrides` de `d3-color` vers ^3.1.0, puis tester les cartes d'articles. |
| V2-09 | mineure | Next 16.5 déprécie l'Edge Runtime ; `middleware` reste déprécié. | log de build | Agent principal | Passer la page edge en runtime Node, renommer `middleware.ts` en `proxy.ts` (avec build et visite). |
| V2-10 | mineure (persistante) | `/essais/donnees-cles` n'a toujours pas de `<h1>` (QA-06). | `visite-vague2.json` | Agent accueil | Voir QA-06. |

**Aucune anomalie bloquante.**

## Fichiers

- Créés : `docs/pilotage/qa/visite-vague2.json`, `docs/pilotage/qa/captures-vague2/` (16 captures JPEG, 660 Kio, dont 4 sans WebGL).
- Modifiés : `scripts/controle-preservation/visite.mjs` (ajout des 3 routes `/lab` et d'un slug `/lecture` valide, nouvelles options `--routes`, `--sans-webgl` et `--suffixe`) ; ce rapport.
- Inchangés : la référence `empreinte-reference.json`, qui reste celle du commit `3c4e176`.
