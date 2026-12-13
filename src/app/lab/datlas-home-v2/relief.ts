import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { ease, type Relief } from "./config";
import { project, rad, type View } from "./earth";

// Grille géographique échantillonnée une seule fois dans les frontières Natural Earth.
// Chaque prisme porte le PIB national, sans supposer de répartition locale.
export function carteRelief(geo: FeatureCollection, values: Relief[]) {
  const mask = document.createElement("canvas");
  mask.width = 1080;
  mask.height = 540;
  const g = mask.getContext("2d", { willReadFrequently: true })!;
  const tiles = values.map(({ nom, valeur, asie }) => {
    const group = values.filter(d => d.asie === asie);
    const index = group.findIndex(d => d.nom === nom);
    const shape = geo.features.find(f => f.properties?.name === nom)?.geometry as Polygon | MultiPolygon | undefined;
    const points: { lon: number; lat: number; delay: number }[] = [];
    if (!shape) return { points, asie, index, height: 0 };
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
    const step = asie ? .85 : 1.2;
    for (let lat = -35; lat <= 55; lat += step) {
      const dx = step / Math.cos(lat*rad);
      for (let lon = -75; lon < 150; lon += dx) {
        if (pixels[4*(Math.floor((90-lat)*3)*1080 + Math.floor((lon+180)*3))+3] < 128) continue;
        const delay = asie ? (lon - 66)/84 : (lat + 35)/90;
        points.push({lon, lat, delay});
      }
    }
    return { points, index, asie, height: .108 * valeur / Math.max(...group.map(d => d.valeur)) };
  });

  return (ctx: CanvasRenderingContext2D, v: View, asia: number, comparison: number, night: boolean) => {
    const amount = Math.max(asia, comparison);
    if (!amount) return;
    ctx.save();
    const palette = ["#fc697c", "#935bff", "#38bdb1"];
    const sides = ["#982560", "#5227b1", "#127e8a"];
    const rows = tiles.flatMap(({points,height,index,asie}) => {
      const wave = asie ? asia : comparison;
      if (!wave) return [];
      return points.map(({lon,lat,delay}) => {
        const rise = ease((wave - .16 - delay*.38) / .46);
        const base = project([lon,lat],v);
        const cap = project([lon,lat],v,1 + height*rise);
        return { base, cap, rise, index };
      });
    }).filter(t => t.base.visible && t.rise > 0).sort((a,b) => a.base.depth - b.base.depth);

    const width = v.r * rad * (asia ? .85 : 1.2);
    ctx.globalAlpha = amount;
    for (const { base, cap, rise, index } of rows) {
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
      ctx.fillStyle = palette[index];
      ctx.beginPath();
      ctx.ellipse(cap.x,cap.y,half,half*Math.max(.28,base.depth), Math.atan2(dy,dx)+Math.PI/2,0,2*Math.PI);
      ctx.fill();
      ctx.fillStyle = night ? "#fff9" : "#fffc";
      ctx.fillRect(cap.x-half*.45,cap.y-half*.6,half*.62,half*.42);
    }
    ctx.restore();
  };
}
