# DATLAS · Onglet Test

Sur la branche `feature/datlas-home-immersive`, lancer `npm ci` puis `npm run dev`.
Choisir **Test** dans la barre des rubriques ou dans le menu du bas sur téléphone. Le lien interne Next.js mène à `/lab/datlas-home-v2` dans le même onglet. La racine `/` conserve son accueil.

## Intégration dans l’accueil

- `page.tsx` fournit à `PageAccueil` une ouverture expérimentale avec neuf chapitres et quatre entrées éditoriales. Le menu, les thèmes, les fonctionnalités, les articles, le carrousel de globes, les classements, le forum et le pied de page sont ceux du site. La variante est exclue de l’indexation.
- `src/components/analyses/PageAccueil.tsx` et `AnalysesPage.tsx` acceptent l’ouverture facultative. Sans cette propriété, ils affichent l’ouverture habituelle.
- `src/components/concept/pieces.tsx` et `concept.css` ajoutent l’onglet aux deux menus. Les liens ne préchargent pas le parcours de test.
- `src/components/globe/InteractiveGlobeIcons.tsx` sert les deux accueils. Le paramètre facultatif `vue` synchronise le globe en points avec le défilement dans Test. Les autres pages conservent leur rotation normale.
- `src/components/globe/webgl.ts` vérifie la disponibilité de WebGL 2 avant de charger le moteur du globe. Le carrousel garde ses chiffres et ses liens lorsque le navigateur ne prend pas en charge WebGL.

## Réglages du parcours

- `Exploration.tsx` fournit au parcours du globe six repères interactifs, trois articles illustrés et trois classements. Les données proviennent de l’accueil et de `classementDe()`. Les raccourcis sont définis dans `escales`. Les trois scènes utilisent la même caméra, la même zone fixe et les mêmes commandes que les autres chapitres.
- `config.ts` regroupe textes, liens, seuils, cadrages, vitesse, villes et passage maritime. Les coordonnées sont en degrés, longitude puis latitude.
- `DatlasScrollDirector.tsx` mesure la progression dans la section sticky. Les neuf boutons permettent de choisir un chapitre au clavier. Le défilement est natif et la préférence de réduction des animations affiche le point central de chaque chapitre sans interpolation.
- `DatlasGlobeScene.ts` et `earth.ts` projettent les repères et les trajectoires. Sans WebGL 2, le canevas 2D dessine une vue du globe par chapitre à partir du même fichier Natural Earth du site.
- `home.module.css` utilise les couleurs définies par les feuilles de style de l’accueil. Les ressources graphiques de la première proposition restent dans le dépôt et ne sont plus chargées.

Les chiffres d’ouverture proviennent de `pibMonde()` et `compteurDemo()`. Les mini-courbes et les barres sont illustratives. Les liaisons et le passage maritime ne représentent aucun trafic observé. Commerce mondial mène au classement de la balance commerciale, et Explorer DATLAS aux fiches pays.
