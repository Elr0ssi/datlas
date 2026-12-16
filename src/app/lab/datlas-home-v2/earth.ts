import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import type { Point } from "./config";

export const rad = Math.PI / 180;
export type View = { cx: number; cy: number; r: number; lon: number; lat: number };

// Même perspective que la caméra de InteractiveGlobeIcons.
const ratio = 2.2 / 7.6;
export const diameter = Math.sqrt(1 - ratio ** 2) * Math.tan(19 * rad) * 2 / ratio;
export function project([lon, lat]: number[], v: View, altitude = 1) {
  const x = lon * rad - v.lon, y = lat * rad;
  const z = Math.cos(y) * Math.cos(x);
  const depth = Math.sin(y) * Math.sin(v.lat) + z * Math.cos(v.lat);
  const scale = v.r * altitude * Math.sqrt(1 - ratio ** 2) / (1 - ratio * depth * altitude);
  return {
    x: v.cx + scale * Math.cos(y) * Math.sin(x),
    y: v.cy - scale * (Math.sin(y) * Math.cos(v.lat) - z * Math.sin(v.lat)),
    depth, visible: depth >= ratio,
  };
}

export function geography(geo: FeatureCollection, fallback: boolean) {
  const countries = geo.features.map(({geometry, properties}) => {
    const shape = geometry as Polygon | MultiPolygon;
    const rings = shape.type === "Polygon" ? shape.coordinates : shape.coordinates.flat();
    return { name: properties?.name as string, rings };
  });

  // Sans WebGL, on échantillonne le même fond de carte en points.
  const dots: Point[] = [];
  if (fallback) {
    const mask = document.createElement("canvas");
    mask.width = 1080;
    mask.height = 540;
    const context = mask.getContext("2d")!;
    for (const { rings } of countries) for (const ring of rings) {
      context.beginPath();
      for (const [lon,lat] of ring) context.lineTo((lon+180)*3, (90-lat)*3);
      context.fill();
    }
    const data = context.getImageData(0,0,1080,540).data;
    for (let i=0; i<12500; i++) {
      const lon = (i * 137.507764) % 360 - 180;
      const lat = Math.asin(1 - 2*i/12500) / rad;
      const pixel = Math.floor((90-lat)*3)*1080 + Math.floor((lon+180)*3);
      if (data[pixel*4+3] > 127) dots.push([lon, lat]);
    }
  }

  return (ctx: CanvasRenderingContext2D, view: View, eco: number, compare: number, night: boolean, selection: ReadonlySet<string>) => {
    ctx.save();
    if (fallback) {
      ctx.fillStyle = night ? "#15102c" : "#f6f3ff";
      ctx.beginPath();
      ctx.arc(view.cx, view.cy, view.r, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = "#8b5cff";
      const size = Math.max(1.4, view.r / 70);
      for (const dot of dots) {
        const p = project(dot, view);
        if (p.visible) ctx.fillRect(p.x, p.y, size, size);
      }
    }
    ctx.strokeStyle = ctx.fillStyle = night ? "#b493ff" : "#643be0";
    for (const {name, rings} of countries) {
      const intensity = Math.max(selection.has(name) ? compare : 0, ["China", "Japan", "India"].includes(name) ? eco : 0);
      if (!intensity && !fallback) continue;
      for (const ring of rings) {
        let start = true, whole = true;
        ctx.beginPath();
        for (const coord of ring) {
          const p = project(coord, view);
          if (!p.visible) { start = true; whole = false; continue; }
          if (start) ctx.moveTo(p.x,p.y);
          else ctx.lineTo(p.x,p.y);
          start = false;
        }
        ctx.globalAlpha = intensity * .7;
        if (whole && intensity) ctx.fill();
        ctx.globalAlpha = Math.max(intensity, fallback ? .28 : 0);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
}
