/* Dessin du globe des passages, sur un canevas 2D (aucun WebGL requis).
   Pas de nouveau moteur : la projection est celle du Canvas 2D du lab (src/app/lab/datlas-home-v2/earth.ts),
   importée sans modification. Ce fichier n'ajoute que le dessin propre au module (terres, routes, flux).
   La même projection sert la vue mondiale, régionale et détaillée : seule l'échelle change, la transition est continue.
   Coordonnées en degrés [longitude, latitude]. */
import { project, rad, type View } from "../datlas-home-v2/earth";

export type Vue = { lon: number; lat: number; zoom: number };
type Anneau = { pts: number[][]; centre: [number, number, number]; rayon: number };
export type Fond = { anneaux: Anneau[] };

function vecteur(lon: number, lat: number): [number, number, number] {
  return [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
}

function anneau(pts: number[][]): Anneau {
  let cx = 0, cy = 0, cz = 0;
  const vs = pts.map(([lon, lat]) => vecteur(lon, lat));
  for (const [x, y, z] of vs) { cx += x; cy += y; cz += z; }
  const n = Math.hypot(cx, cy, cz) || 1;
  const centre: [number, number, number] = [cx / n, cy / n, cz / n];
  let rayon = 0;
  for (const [x, y, z] of vs) rayon = Math.max(rayon, Math.acos(Math.max(-1, Math.min(1, x * centre[0] + y * centre[1] + z * centre[2]))));
  return { pts, centre, rayon };
}

type Geo = { features: { geometry: { type: string; coordinates: unknown } | null }[] };
export function preparerFond(geo: Geo): Fond {
  const anneaux: Anneau[] = [];
  for (const f of geo.features) {
    const g = f.geometry;
    if (!g) continue;
    const polygones = (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as number[][][][];
    for (const poly of polygones) for (const r of poly) if (r.length > 2) anneaux.push(anneau(r));
  }
  return { anneaux };
}

/** Points [lon, lat] densifiés le long des arcs de grand cercle entre des points de passage. */
export function densifier(points: [number, number][], pasDeg = 1.5): number[][] {
  const sortie: number[][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = vecteur(...points[i]), b = vecteur(...points[i + 1]);
    const omega = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const n = Math.max(1, Math.ceil(omega / (pasDeg * rad)));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n, s = Math.sin(omega);
      const ka = s ? Math.sin((1 - t) * omega) / s : 1 - t;
      const kb = s ? Math.sin(t * omega) / s : t;
      const x = a[0] * ka + b[0] * kb, y = a[1] * ka + b[1] * kb, z = a[2] * ka + b[2] * kb;
      sortie.push([Math.atan2(y, x) / rad, Math.asin(Math.max(-1, Math.min(1, z / Math.hypot(x, y, z)))) / rad]);
    }
  }
  return sortie;
}

/** La « vue » d'earth.ts (radians) à partir d'une vue en degrés et de la taille du canevas. */
export function vueEcran(vue: Vue, w: number, h: number): View {
  return { cx: w / 2, cy: h / 2, r: Math.min(w, h) * 0.4 * vue.zoom, lon: vue.lon * rad, lat: vue.lat * rad };
}

export function projeter(v: View, lon: number, lat: number) {
  return project([lon, lat], v);
}

export const COULEURS = {
  ocean: "#EEF1F3",
  oceanBord: "#D9DEE2",
  terre: "#FFFFFF",
  terreBord: "#C3C9CF",
  graticule: "rgba(10,10,10,0.07)",
  route: "rgba(58,58,58,0.5)",
  routeActive: "#0A0A0A",
};

/** Projection d'un point de la terre ; sur la face cachée, il est ramené sur le bord du disque
    (le remplissage des pays qui franchissent l'horizon reste ainsi correct). */
function surBord(v: View, p: number[]) {
  const q = project(p, v);
  if (q.visible) return q;
  const dx = q.x - v.cx, dy = q.y - v.cy, m = Math.hypot(dx, dy) || 1;
  return { x: v.cx + (dx / m) * v.r, y: v.cy + (dy / m) * v.r, depth: q.depth, visible: false };
}

export function dessinerFond(ctx: CanvasRenderingContext2D, v: View, w: number, h: number, fond: Fond | null) {
  ctx.fillStyle = COULEURS.ocean;
  ctx.beginPath();
  ctx.arc(v.cx, v.cy, v.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COULEURS.oceanBord;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = COULEURS.graticule;
  ctx.beginPath();
  for (let lon = -180; lon < 180; lon += 30) ligne(ctx, v, Array.from({ length: 37 }, (_, i) => [lon, -90 + i * 5]));
  for (let lat = -60; lat <= 60; lat += 30) ligne(ctx, v, Array.from({ length: 73 }, (_, i) => [-180 + i * 5, lat]));
  ctx.stroke();

  if (!fond) return;
  // On ne projette pas les anneaux hors du champ (vues régionale et détaillée).
  const centre = vecteur(v.lon / rad, v.lat / rad);
  const demi = Math.hypot(w, h) / 2 / v.r;
  const champ = demi >= 1 ? Math.PI / 2 : Math.asin(demi) + 0.03;
  ctx.fillStyle = COULEURS.terre;
  ctx.strokeStyle = COULEURS.terreBord;
  ctx.lineWidth = 0.8;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const a of fond.anneaux) {
    const d = a.centre[0] * centre[0] + a.centre[1] * centre[1] + a.centre[2] * centre[2];
    if (Math.acos(Math.max(-1, Math.min(1, d))) - a.rayon > champ) continue;
    a.pts.forEach((p, i) => {
      const q = surBord(v, p);
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    });
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
}

function ligne(ctx: CanvasRenderingContext2D, v: View, pts: number[][]) {
  let leve = true;
  for (const p of pts) {
    const q = project(p, v);
    if (!q.visible) { leve = true; continue; }
    if (leve) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
    leve = false;
  }
}

export function dessinerRoute(ctx: CanvasRenderingContext2D, v: View, pts: number[][]) {
  ctx.beginPath();
  ligne(ctx, v, pts);
  ctx.stroke();
}

/** Glyphe de flux centré sur un passage : épaisseur en pixels, sens, tirets animés (phase). */
export function dessinerFlux(
  ctx: CanvasRenderingContext2D, v: View,
  axe: [[number, number], [number, number]], centre: [number, number],
  epaisseur: number, double: boolean, phase: number, couleur: string,
) {
  const m = project(centre, v);
  if (!m.visible) return;
  const a = project(axe[0], v), b = project(axe[1], v);
  let dx = b.x - a.x, dy = b.y - a.y;
  const L0 = Math.hypot(dx, dy) || 1;
  dx /= L0; dy /= L0;
  const L = Math.max(46, Math.min(L0, 220));
  const nx = -dy, ny = dx;
  const ecart = epaisseur * 0.6 + 2;
  const voies = double ? [{ s: 1, o: ecart }, { s: -1, o: -ecart }] : [{ s: 1, o: 0 }];
  ctx.save();
  for (const { s, o } of voies) {
    const ox = nx * o, oy = ny * o;
    const x0 = m.x - (dx * L) / 2 * s + ox, y0 = m.y - (dy * L) / 2 * s + oy;
    const x1 = m.x + (dx * L) / 2 * s + ox, y1 = m.y + (dy * L) / 2 * s + oy;
    ctx.strokeStyle = "rgba(10,10,10,0.22)";
    ctx.lineWidth = epaisseur + 3;
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -phase;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const t = Math.max(6, epaisseur * 0.9);
    const ux = dx * s, uy = dy * s;
    ctx.setLineDash([]);
    ctx.fillStyle = couleur;
    ctx.strokeStyle = "rgba(10,10,10,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 + ux * t, y1 + uy * t);
    ctx.lineTo(x1 - ux * t * 0.2 + nx * t * 0.9, y1 - uy * t * 0.2 + ny * t * 0.9);
    ctx.lineTo(x1 - ux * t * 0.2 - nx * t * 0.9, y1 - uy * t * 0.2 - ny * t * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

const adoucir = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Interpolation de caméra : chemin le plus court en longitude, zoom interpolé en logarithme,
    avec un léger recul au milieu quand on traverse le globe. */
export function interpoler(a: Vue, b: Vue, t: number): Vue {
  let dl = b.lon - a.lon;
  if (dl > 180) dl -= 360;
  if (dl < -180) dl += 360;
  const k = adoucir(t);
  const recul = Math.sin(Math.PI * k) * Math.min(1, Math.hypot(dl, b.lat - a.lat) / 120) * 0.7;
  const z = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k - recul);
  return { lon: a.lon + dl * k, lat: a.lat + (b.lat - a.lat) * k, zoom: Math.max(0.6, z) };
}
