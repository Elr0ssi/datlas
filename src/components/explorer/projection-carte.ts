/** Equal Earth: une même surface terrestre occupe la même surface sur la
 * carte. Les méridiens courbes évitent l'étirement du cylindre aux pôles.
 * Le SVG, le hit-test et le maillage animé utilisent le même repère. */
export const LARGEUR_CARTE = 720;
export const K_EGAL = Math.sqrt(3) / 2;
export const POLY_EGAL = [1.340264, -.081106, .000893, .003796] as const;
const [A, B, C, D] = POLY_EGAL;
const DEG = Math.PI / 180;
const thetaP = Math.asin(K_EGAL);
const polynome = (t: number) => t * (A + B * t ** 2 + t ** 6 * (C + D * t ** 2));
const derivee = (t: number) => A + 3 * B * t ** 2 + t ** 6 * (7 * C + 9 * D * t ** 2);
export const ECHELLE_EGAL = LARGEUR_CARTE * A * K_EGAL / (2 * Math.PI);
export const HAUTEUR_CARTE = 2 * polynome(thetaP) * ECHELLE_EGAL;
export const CENTRE_CARTE = { x: LARGEUR_CARTE / 2, y: HAUTEUR_CARTE / 2, zoom: 1 };

export interface CameraCarte { x: number; y: number; zoom: number }
export interface TailleCarte { w: number; h: number }

export const borne = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const theta = (lat: number) => Math.asin(K_EGAL * Math.sin(borne(lat, -90, 90) * DEG));
export const latVersY = (lat: number) => HAUTEUR_CARTE / 2 - ECHELLE_EGAL * polynome(theta(lat));
export function projeter(lon: number, lat: number): [number, number] {
  const t = theta(lat);
  return [LARGEUR_CARTE / 2 + ECHELLE_EGAL * lon * DEG * Math.cos(t) / (K_EGAL * derivee(t)),
          HAUTEUR_CARTE / 2 - ECHELLE_EGAL * polynome(t)];
}
function inverseTheta(y: number) {
  const m = (HAUTEUR_CARTE / 2 - borne(y, 0, HAUTEUR_CARTE)) / ECHELLE_EGAL;
  let t = m / A;
  for (let i=0; i<5; ++i) t -= (polynome(t) - m) / derivee(t);
  return t;
}
export function inverser(x: number, y: number) {
  const t = inverseTheta(y);
  return { lon: (x - LARGEUR_CARTE / 2) * K_EGAL * derivee(t) / (ECHELLE_EGAL * Math.cos(t) * DEG),
    lat: Math.asin(borne(Math.sin(t) / K_EGAL, -1, 1)) / DEG };
}

export function cadreCarte({ w, h }: TailleCarte, zoom: number) {
  const ratio = Math.max(1, w) / Math.max(1, h);
  const largeur = Math.max(LARGEUR_CARTE, HAUTEUR_CARTE * ratio) * 1.035;
  return { w: largeur / zoom, h: largeur / ratio / zoom };
}

export function encadrerCarte(camera: CameraCarte, taille: TailleCarte): CameraCarte {
  const zoom = borne(camera.zoom, 1, 6);
  const { w, h } = cadreCarte(taille, zoom);
  const limiter = (v: number, dimension: number, vue: number) =>
    vue >= dimension ? dimension / 2 : borne(v, vue / 2, dimension - vue / 2);
  return { x: limiter(camera.x, LARGEUR_CARTE, w), y: limiter(camera.y, HAUTEUR_CARTE, h), zoom };
}

export function zoomCarte(camera: CameraCarte, taille: TailleCarte, facteur: number, px = 0.5, py = 0.5): CameraCarte {
  const avant = cadreCarte(taille, camera.zoom);
  const zoom = borne(camera.zoom / facteur, 1, 6);
  const apres = cadreCarte(taille, zoom);
  return encadrerCarte({
    x: camera.x + (px - 0.5) * (avant.w - apres.w),
    y: camera.y + (py - 0.5) * (avant.h - apres.h),
    zoom,
  }, taille);
}

/** Suit la même arête lon/lat que le hit-test. Natural Earth fournit les
 * pays déjà découpés à l'antiméridien (l'Antarctique inclut le bord du pôle). */
export function projeterAnneau(anneau: readonly number[][]): [number, number][] {
  const points: [number, number][] = [];
  for (let i=0; i<anneau.length; ++i) {
    const [lon,lat] = anneau[i];
    if (i > 0) {
      const [x0,y0] = anneau[i-1];
      const n = Math.ceil(Math.max(Math.abs(lat-y0), Math.abs(lon-x0)) / 2);
      for (let j=1; j<n; ++j) points.push(projeter(x0+(lon-x0)*j/n,y0+(lat-y0)*j/n));
    }
    points.push(projeter(lon,lat));
  }
  return points;
}

export const LATITUDES_GRILLE = [-60, -30, 0, 30, 60] as const;
export const LIGNES_GRILLE = [
  ...Array.from({ length: 11 }, (_, i) => projeterAnneau([[i*30 - 150, -90], [i*30 - 150, 90]])),
  ...LATITUDES_GRILLE.map(lat => projeterAnneau([[-180, lat], [180, lat]])),
];
export const PERIMETRE_CARTE = projeterAnneau([[-180,-90],[180,-90],[180,90],[-180,90],[-180,-90]]);

export const paletteCarte = (nuit: boolean) => nuit
  ? { mer: "#211b38", terre: "#47415e", frontiere: "#656080", grille: "#38304f", choix: "#c5afff" }
  : { mer: "#e9e5f3", terre: "#c9c3d6", frontiere: "#a9a0bb", grille: "#ded7ec", choix: "#5b3df0" };

/** Liens éditoriaux symboliques (pas des itinéraires). Scinde précisément
 * à ±180° pour préserver la continuité sur la sphère et éviter un trait
 * transcontinental sur la carte statique. */
export function segmentsLien(latA: number, lonA: number, latB: number, lonB: number) {
  const delta = ((lonB-lonA+540)%360)-180;
  const courbe = Math.min(12, Math.abs(delta)*.09);
  const point = (t: number, tour: number): [number, number, number] =>
    [lonA+delta*t-tour*360, borne(latA + (latB-latA)*t + 4*courbe*t*(1-t),-90,90), .012 + .13 * Math.sin(Math.PI * t)];
  const travers = lonA + delta > 180 ? 1 : lonA + delta < -180 ? -1 : 0;
  const coupe = travers ? (180*travers - lonA)/delta : 1;
  const canon = (a: number,b: number,tour: number) => {
    const n = Math.max(1, Math.ceil(44*(b-a)));
    return Array.from({length:n+1},(_,i)=>point(a+(b-a)*i/n,tour));
  };
  return travers ? [canon(0,coupe,0),canon(coupe,1,travers)] : [canon(0,1,0)];
}
