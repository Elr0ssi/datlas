import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { couleursPIB, ease, type Relief, type Comparaison, type PaysCompare } from "./config";
import { project, rad, type View } from "./earth";

// Grille géographique échantillonnée une seule fois dans les frontières Natural Earth.
// Chaque prisme porte le PIB national, sans supposer de répartition locale.
export function carteRelief(geo: FeatureCollection, values: Relief[], comparables: PaysCompare[]) {
  const mask = document.createElement("canvas");
  mask.width = 1080;
  mask.height = 540;
  const g = mask.getContext("2d", { willReadFrequently: true })!;
  const origines: Record<string, [number, number]> = { China: [104, 35], India: [79, 23], Japan: [138, 37] };
  const pas = .9;
  const tiles = new Map([...values.map(p => ({ nom: p.nom, geo: p.nom, centre: origines[p.nom] ?? [0, 0] })),
    ...comparables].map(p => [p.nom, p]));
  const formes = new Map(Array.from(tiles, ([nom, {geo: nomGeo, centre}]) => {
    const shape = geo.features.find(f => f.properties?.name === nomGeo)?.geometry as Polygon | MultiPolygon | undefined;
    const points: { lon: number; lat: number; delay: number }[] = [];
    if (!shape) return [nom, points] as const;
    g.clearRect(0,0,1080,540);
    for (const polygon of shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates) {
      g.beginPath();
      for (const ring of polygon) {
        ring.forEach(([lon,lat],i) => {
          const x = (lon+180)*3, y = (90-lat)*3;
          if (!i) g.moveTo(x,y); else g.lineTo(x,y);
        });
        g.closePath();
      }
      g.fill("evenodd");
    }
    const pixels = g.getImageData(0,0,1080,540).data;
    for (let lat = -60; lat <= 74; lat += pas) {
      const dx = pas / Math.cos(lat * rad);
      for (let lon = -178; lon < 179; lon += dx) {
        if (pixels[4*(Math.floor((90-lat)*3)*1080 + Math.floor((lon+180)*3))+3] < 128) continue;
        const dl = ((lon - centre[0] + 540) % 360) - 180;
        const delay = Math.min(1, Math.hypot(dl * .72, lat - centre[1]) / 24);
        points.push({lon, lat, delay});
      }
    }
    return [nom, points] as const;
  }));
  const comparaison = new Map(comparables.map(p => [p.nom, p]));

  // La silhouette n'encode pas la répartition infranationale du PIB.
  return (ctx: CanvasRenderingContext2D, v: View, asia: number, compare: number, night: boolean,
    reveal: number, choix: Comparaison, deploiement: number) => {
    const amount = Math.max(asia, compare);
    if (!amount) return;
    ctx.save();
    const sides = ["#982560", "#5227b1", "#127e8a"];
    const couches = [
      { liste: values, onde: reveal, alpha: asia, cible: null },
      { liste: choix.selection.flatMap(nom => comparaison.get(nom) ?? []), onde: deploiement, alpha: compare, cible: choix.cible },
    ];
    const rows = couches.flatMap(({liste, onde, alpha, cible}) => {
      if (!alpha || !liste.length) return [];
      const max = Math.max(...liste.map(p => p.valeur));
      return liste.flatMap(({nom,valeur},index) => (formes.get(nom) ?? []).map(({lon,lat,delay}) => {
        // Au clic le pays ciblé se déploie; les autres restent des points de repère.
        const ondePays = cible && cible !== nom ? 1 : onde;
        const rise = ease((ondePays - (.07 + (cible ? 0 : index * .085) + delay * .33)) / .37);
        const base = project([lon,lat],v);
        const hauteur = .107 * valeur / max;
        const cap = project([lon,lat],v,1 + hauteur * rise * (.74 + .26 * alpha));
        return { base, cap, rise, index, alpha };
      }));
    }).filter(t => t.base.visible && t.rise > 0).sort((a,b) => a.base.depth - b.base.depth);

    const width = v.r * rad * pas;
    for (const { base, cap, rise, index, alpha } of rows) {
      ctx.globalAlpha = alpha;
      const dx = cap.x-base.x, dy = cap.y-base.y;
      const length = Math.hypot(dx,dy) || 1;
      const half = width * .52 * rise * (.6 + .4 * base.depth);
      const ox = half*dy/length, oy = -half*dx/length;
      ctx.fillStyle = sides[index];
      ctx.beginPath();
      ctx.moveTo(base.x-ox,base.y-oy);
      ctx.lineTo(cap.x-ox,cap.y-oy);
      ctx.lineTo(cap.x+ox,cap.y+oy);
      ctx.lineTo(base.x+ox,base.y+oy);
      ctx.fill();
      ctx.fillStyle = couleursPIB[index];
      ctx.beginPath();
      ctx.ellipse(cap.x,cap.y,half,half*Math.max(.28,base.depth), Math.atan2(dy,dx)+Math.PI/2,0,2*Math.PI);
      ctx.fill();
      ctx.fillStyle = night ? "#fff9" : "#fffc";
      ctx.fillRect(cap.x-half*.45,cap.y-half*.6,half*.62,half*.42);
    }
    ctx.restore();
  };
}
