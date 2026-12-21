import type * as GeoJSON from "geojson";

/** Même géométrie Natural Earth, mêmes frontières, trous et géographies pour les deux vues. */
type Anneau = number[][];
export interface PaysGeo { nom: string; polys: Anneau[][]; boites: [number, number, number, number][] }

export function lirePays(geo: GeoJSON.FeatureCollection): PaysGeo[] {
  return geo.features.flatMap((f) => {
    const g = f.geometry, nom = f.properties?.name;
    if (!g || typeof nom !== "string" || (g.type !== "Polygon" && g.type !== "MultiPolygon")) return [];
    const polys = (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]).filter(p=>p[0]?.length) as Anneau[][];
    const boites = polys.map((p) => {
      const xs = p[0].map((c) => c[0]);
      const ys = p[0].map((c) => c[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as [number, number, number, number];
    });
    return polys.length ? [{ nom, polys, boites }] : [];
  });
}

function dansAnneau(x: number, y: number, ring: Anneau) {
  let dedans = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi) dedans = !dedans;
  }
  return dedans;
}

export function paysEn(pays: PaysGeo[], lat: number, lon: number): string | null {
  for (const p of pays)
    for (let i = 0; i < p.polys.length; i++) {
      const b = p.boites[i];
      if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
      const poly = p.polys[i];
      if (dansAnneau(lon, lat, poly[0]) && !poly.slice(1).some((t) => dansAnneau(lon, lat, t))) return p.nom;
    }
  return null;
}

/** Le centre et l'envergure d'un pays (en degrés), pour y amener la caméra. */
export function cadrage(geo: GeoJSON.FeatureCollection, nom: string): { lat: number; lon: number; envergure: number; largeur: number; hauteur: number } | null {
  const p = lirePays(geo).find((x) => x.nom === nom);
  if (!p) return null;
  let k = 0;
  let max = -1;
  p.boites.forEach((b, i) => {
    const a = (b[2] - b[0]) * (b[3] - b[1]);
    if (a > max) {
      max = a;
      k = i;
    }
  });
  const b = p.boites[k];
  return { lat: (b[1] + b[3]) / 2, lon: (b[0] + b[2]) / 2, envergure: Math.max(b[2] - b[0], (b[3] - b[1]) * 1.2), largeur: b[2] - b[0], hauteur: b[3] - b[1] };
}
