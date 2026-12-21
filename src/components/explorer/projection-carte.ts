/** Projection équirectangulaire commune au maillage, au SVG et aux gestes. */
export const LARGEUR_CARTE = 720;
export const HAUTEUR_CARTE = 360;
export const CENTRE_CARTE = { x: 360, y: 180, zoom: 1 };

export interface CameraCarte { x: number; y: number; zoom: number }
export interface TailleCarte { w: number; h: number }

export const borne = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const modulo = (v: number, m: number) => ((v % m) + m) % m;
export const lonVersX = (lon: number) => (lon + 180) * 2;
export const latVersY = (lat: number) => (90 - lat) * 2;
export const xVersLon = (x: number) => x / 2 - 180;
export const yVersLat = (y: number) => 90 - y / 2;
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

export const paletteCarte = (nuit: boolean) => nuit
  ? { mer: "#211b38", terre: "#47415e", frontiere: "#656080", grille: "#38304f", choix: "#c5afff" }
  : { mer: "#e9e5f3", terre: "#c9c3d6", frontiere: "#a9a0bb", grille: "#ded7ec", choix: "#5b3df0" };
