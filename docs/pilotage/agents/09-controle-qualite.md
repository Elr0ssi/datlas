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
