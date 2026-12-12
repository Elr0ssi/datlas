# DATLAS V2 · Essai d’accueil

Sur la branche `feature/datlas-home-immersive`, lancer `npm ci` puis `npm run dev`.
Ouvrir `/lab/datlas-home-v2` ou choisir **Test ↗** dans le menu Datlas.
Sur mobile, toucher d’abord la marque Datlas en haut de l’accueil.
Le lien du menu ouvre un onglet indépendant. La racine `/` conserve son accueil.

## Réglages

- `config.ts` regroupe les textes, les liens, les seuils, la caméra, la vitesse, les villes et le passage maritime. Les coordonnées sont exprimées en degrés, longitude puis latitude.
- `page.tsx` sert la page non indexable et les quatre entrées éditoriales. Le lien du commerce mène au classement de la balance commerciale. Le bouton « Explorer DATLAS » ouvre les fiches pays.
- `DatlasScrollDirector.tsx` mesure la progression dans la section sticky. Les six boutons du bas permettent aussi de choisir un chapitre au clavier. Le scroll de la page reste natif.
- `DatlasGlobeScene.ts` projette les repères, les courbes et la route de Suez. Sans WebGL 2, le canevas 2D calcule une vue fixe par chapitre. La préférence de réduction des animations désactive le mouvement continu et les interpolations de caméra.
- `earth.ts` charge Three.js à la demande et applique les textures sur une seule sphère. Les couleurs du globe sont réglées dans le shader. Celles de la page sont dans `home.module.css`.
- Les deux ajouts hors de la route et de ses ressources concernent le lien dans `src/components/concept/pieces.tsx` et la place du menu dans `src/components/concept/concept.css`.

## Ressources locales

Le dossier `public/lab/datlas-home-v2` contient les fichiers suivants.

- `terre.webp` (6 144 × 3 072) et `terre-mobile.webp` (3 072 × 1 536) combinent le relief Datlas de `public/explorer/relief-8k.jpg`, les frontières [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) du dépôt (`public/geo/ne_50m_countries.geojson`) et les [lumières nocturnes Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) de la NASA, carte mondiale monochrome à 3 km. Les couleurs et la luminosité ont été adaptées. Ces lumières ne représentent pas une mesure en direct.
- `zones.png` reprend les mêmes contours. Le canal rouge repère les pays du chapitre économique et le vert la France et le Brésil pour la comparaison.
- `stars.svg` est le fond étoilé de la scène.
- `newsreader-italic.woff` contient le sous-ensemble latin de Newsreader Italic, distribué sous licence SIL Open Font License 1.1 (`OFL.txt`).

Les courbes et les barres sont illustratives. Les liaisons et le tracé maritime schématique ne décrivent aucun trafic observé.
