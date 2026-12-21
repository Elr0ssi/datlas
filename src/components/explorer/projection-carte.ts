/** Lambert cylindrique équivalente, parallèles standards à ±30°.
 * Une même surface sur Terre occupe la même surface sur la carte, sans
 * démesure aux hautes latitudes. Le cylindre permet le panoramique
 * horizontal continu. Le maillage et la carte partagent cette projection.
 */
export const LARGEUR_CARTE = 720;
export const HAUTEUR_CARTE = LARGEUR_CARTE / (Math.PI * .75);
export const CENTRE_CARTE = { x: LARGEUR_CARTE / 2, y: HAUTEUR_CARTE / 2, zoom: 1 };

export interface CameraCarte { x: number; y: number; zoom: number }
export interface TailleCarte { w: number; h: number }

export const borne = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const modulo = (v: number, m: number) => ((v % m) + m) % m;
export const lonVersX = (lon: number) => (lon + 180) * 2;
export const latVersY = (lat: number) => (1 - Math.sin(borne(lat, -90, 90) * Math.PI / 180)) * HAUTEUR_CARTE / 2;
export const xVersLon = (x: number) => x / 2 - 180;
export const yVersLat = (y: number) => Math.asin(borne(1 - 2 * y / HAUTEUR_CARTE, -1, 1)) * 180 / Math.PI;
export const deltaHorizontal = (x: number, centre: number) => modulo(x - centre + LARGEUR_CARTE / 2, LARGEUR_CARTE) - LARGEUR_CARTE / 2;

export function cadreCarte({ w, h }: TailleCarte, zoom: number) {
  const ratio = Math.max(1, w) / Math.max(1, h);
  const largeur = Math.min(LARGEUR_CARTE, HAUTEUR_CARTE * ratio);
  const hauteur = largeur / ratio;
  return { w: largeur / zoom, h: hauteur / zoom, zoomMin: Math.max(0.12, Math.min(largeur / LARGEUR_CARTE, hauteur / HAUTEUR_CARTE)) };
}

export function encadrerCarte(camera: CameraCarte, taille: TailleCarte): CameraCarte {
  const { zoomMin } = cadreCarte(taille, 1);
  const zoom = borne(camera.zoom, zoomMin, 6);
  const { h } = cadreCarte(taille, zoom);
  const y = h >= HAUTEUR_CARTE ? HAUTEUR_CARTE / 2 : borne(camera.y, h / 2, HAUTEUR_CARTE - h / 2);
  return { x: modulo(camera.x, LARGEUR_CARTE), y, zoom };
}

export function zoomCarte(camera: CameraCarte, taille: TailleCarte, facteur: number, px = 0.5, py = 0.5): CameraCarte {
  const avant = cadreCarte(taille, camera.zoom);
  const cible = encadrerCarte({ ...camera, zoom: camera.zoom / facteur }, taille);
  const apres = cadreCarte(taille, cible.zoom);
  return encadrerCarte({
    x: camera.x + (px - 0.5) * (avant.w - apres.w),
    y: camera.y + (py - 0.5) * (avant.h - apres.h),
    zoom: cible.zoom,
  }, taille);
}

/** Suit la même arête lon/lat que le hit-test, y compris les diagonales
 * que la projection non linéaire en latitude déforme légèrement. */
export function projeterAnneau(anneau: readonly number[][]): [number, number][] {
  const points: [number, number][] = [];
  for (let i=0; i<anneau.length; ++i) {
    const [lon,lat] = anneau[i];
    if (i > 0) {
      const [x0,y0] = anneau[i-1];
      const n = Math.ceil(Math.abs(lat-y0) / 2);
      for (let j=1; j<n; ++j) points.push([lonVersX(x0+(lon-x0)*j/n),latVersY(y0+(lat-y0)*j/n)]);
    }
    points.push([lonVersX(lon),latVersY(lat)]);
  }
  return points;
}

export const LATITUDES_GRILLE = [-60, -30, 0, 30, 60] as const;

export const paletteCarte = (nuit: boolean) => nuit
  ? { mer: "#211b38", terre: "#47415e", frontiere: "#656080", grille: "#38304f", choix: "#c5afff" }
  : { mer: "#e9e5f3", terre: "#c9c3d6", frontiere: "#a9a0bb", grille: "#ded7ec", choix: "#5b3df0" };
