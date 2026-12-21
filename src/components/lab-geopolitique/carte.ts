import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";

/* ═══════════════════════════════════════════════════════════════════════════
   PROTOTYPE /lab/geopolitique-v2 — LE FOND DE CARTE, CALCULÉ CÔTÉ SERVEUR

   Géométries : public/geo/ne_50m_countries.simplified.geojson (Natural Earth 1:50m, simplifié),
   le même fichier que la page /conflits, lu ici en lecture seule au moment du rendu.
   Projection : Equal Earth (Šavrič, Patterson, Jenny, 2018), à aires égales, sans dépendance externe.
   Le tracé SVG est produit sur le serveur : la carte s'affiche sans JavaScript, le client
   ne fait que recolorier.

   Convention de frontières (exposée sur la page) :
     Natural Earth suit les lignes de contrôle de fait. Sa géométrie « Russia » contient la Crimée :
     on l'en détache ici en une entité « Crimée » dessinée à part, hachurée, rattachée à aucun État
     sur la carte des organisations. Les autres territoires contestés gardent leur géométrie
     Natural Earth propre (Sahara occidental, Kosovo, Taïwan, Palestine, Somaliland, Nord de Chypre)
     ou, à défaut, la ligne de contrôle (Cachemire : parties indienne, pakistanaise, chinoise).
   ═══════════════════════════════════════════════════════════════════════════ */

export interface Forme {
  /** Clé Natural Earth (ou « Crimée » pour l'entité détachée). */
  nom: string;
  d: string;
}

export const LARGEUR = 1000;
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
const XMAX = Math.PI / (M * A1);
const ECHELLE = LARGEUR / (2 * XMAX);

function equalEarth(lon: number, lat: number): [number, number] {
  const l = (lon * Math.PI) / 180;
  const p = (lat * Math.PI) / 180;
  const t = Math.asin(M * Math.sin(p));
  const t2 = t * t, t6 = t2 * t2 * t2;
  const x = (l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [x * ECHELLE + LARGEUR / 2, -y * ECHELLE];
}

/** Bornes verticales retenues : de 58° S (sous le cap Horn) à 84° N. */
const HAUT = equalEarth(0, 84)[1];
const BAS = equalEarth(0, -58)[1];
export const HAUTEUR = Math.round(BAS - HAUT);

function anneau(r: Position[]): string {
  let s = "";
  let prec = "";
  for (let i = 0; i < r.length; i++) {
    const [x, y] = equalEarth(r[i][0], r[i][1]);
    const pt = `${x.toFixed(1)},${(y - HAUT).toFixed(1)}`;
    if (pt === prec) continue;
    s += (i === 0 ? "M" : "L") + pt;
    prec = pt;
  }
  return s + "Z";
}

const chemin = (polys: Position[][][]) => polys.map((p) => p.map(anneau).join("")).join("");

const dansCrimee = (p: Position[][]) => {
  const xs = p[0].map((c) => c[0]);
  const ys = p[0].map((c) => c[1]);
  return Math.min(...xs) > 32 && Math.max(...xs) < 37 && Math.min(...ys) > 44 && Math.max(...ys) < 46.5;
};

let CACHE: Forme[] | null = null;

export function formesDuMonde(): Forme[] {
  if (CACHE) return CACHE;
  const brut = readFileSync(join(process.cwd(), "public/geo/ne_50m_countries.simplified.geojson"), "utf8");
  const geo = JSON.parse(brut) as FeatureCollection<Polygon | MultiPolygon, { name: string }>;
  const formes: Forme[] = [];
  let crimee: Position[][][] = [];
  for (const f of geo.features as Feature<Polygon | MultiPolygon, { name: string }>[]) {
    const nom = f.properties.name;
    if (nom === "Antarctica" || !f.geometry) continue;
    let polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    if (nom === "Russia") {
      crimee = polys.filter(dansCrimee);
      polys = polys.filter((p) => !dansCrimee(p));
    }
    formes.push({ nom, d: chemin(polys) });
  }
  /* Le Sahara occidental se superpose au polygone du Maroc dans ce fichier : il est dessiné après lui. */
  formes.sort((a, b) => (a.nom === "W. Sahara" ? 1 : 0) - (b.nom === "W. Sahara" ? 1 : 0));
  if (crimee.length) formes.push({ nom: "Crimée", d: chemin(crimee) });
  CACHE = formes;
  return formes;
}
