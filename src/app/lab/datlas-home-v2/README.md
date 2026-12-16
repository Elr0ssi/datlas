# DATLAS · Onglet Test

Lancer `npm ci` puis `npm run dev`.
Choisir **Test** dans la barre des rubriques ou dans le menu du bas sur téléphone. Le lien interne Next.js mène à `/lab/datlas-home-v2` dans le même onglet. La racine `/` conserve son accueil.

## Intégration dans l’accueil

- `page.tsx` fournit à `PageAccueil` un parcours continu de neuf vues. Le menu de Test est ancré en haut et les destinations, thèmes, articles et données sont ceux du site. Les rubriques apparaissent autour du globe et donnent accès aux autres pages sans répéter le contenu de l’accueil classique. La variante est exclue de l’indexation.
- `src/components/analyses/PageAccueil.tsx` accepte le parcours facultatif. Sans cette propriété, il affiche l’accueil habituel.
- `src/components/concept/pieces.tsx` et `concept.css` ajoutent l’onglet aux deux menus. Les liens ne préchargent pas le parcours de test.
- `src/components/globe/InteractiveGlobeIcons.tsx` sert les deux accueils. Le paramètre facultatif `vue` synchronise le globe en points avec le défilement dans Test. Les autres pages conservent leur rotation normale.
- `src/components/globe/webgl.ts` vérifie la disponibilité de WebGL 2 avant de charger le moteur du globe. Le carrousel garde ses chiffres et ses liens lorsque le navigateur ne prend pas en charge WebGL.

## Réglages du parcours

- `Exploration.tsx` fournit au parcours du globe six repères interactifs, trois articles illustrés et cinq classements. Les données proviennent de l’accueil et de `classementDe()`. Les ancres des chapitres sont définies dans `escales`. Les trois scènes utilisent la même caméra, la même zone fixe et les mêmes commandes que les autres chapitres.
- `config.ts` regroupe textes, liens, seuils, cadrages, vitesse, villes et passage maritime. Les coordonnées sont en degrés, longitude puis latitude.
- `DatlasScrollDirector.tsx` mesure la progression dans la section sticky. Le bouton Explorer ouvre le récit. Dans les chapitres suivants, la flèche avance d’une étape. L’ouverture et son globe ne comportent pas d’autres éléments interactifs. Le déploiement du relief PIB se joue à l’entrée dans le chapitre, sans lecture automatique en boucle. Le défilement est natif et la préférence de réduction des animations affiche le point central de chaque chapitre sans interpolation.
- `DatlasGlobeScene.ts` et `earth.ts` projettent les repères et les trajectoires. Sans WebGL 2, le canevas 2D dessine une vue du globe par chapitre à partir du même fichier Natural Earth du site.
- `home.module.css` utilise les couleurs définies par les feuilles de style de l’accueil. Les ressources graphiques de la première proposition restent dans le dépôt et ne sont plus chargées.

Les chiffres d’ouverture proviennent de `pibMonde()` et `compteurDemo()`. Le fichier `relief.ts` projette des colonnes à la surface du globe. La hauteur est proportionnelle au PIB national dans chaque groupe de pays, selon les mêmes données que les fiches pays. Les points ne représentent pas des valeurs locales. Les liaisons et le passage maritime sont schématiques.

Le comparateur de PIB conserve jusqu’à trois pays dans le tableau. La sélection focalise le globe et déploie le nouveau pays ; un clic sur une ligne recentre ou rejoue son relief. La hauteur encode le PIB nominal national, pas une mesure locale.

L’orbite SVG utilise le même rayon que le globe : un masque circulaire cache le segment arrière, distinct de l’arc qui passe devant.
