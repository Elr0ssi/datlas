"use client";

import type { FeatureCollection, Position } from "geojson";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { countryFr } from "@/data/countryNamesFr";
import { COUCHE, type Repere } from "@/data/explorer/couches";
import type { Coloration, GlobeExplorerHandle, VueGlobe } from "./GlobeExplorer";

const W = 720;
const H = 360;
const MONDE = { x: W / 2, y: H / 2, zoom: 1 };
const ARRONDI = (n: number) => Number(n.toFixed(2));
const projeter = (lon: number, lat: number) => [W * ((lon + 180) / 360), H * ((90 - lat) / 180)] as const;
const borner = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const chemin = (anneau: Position[]) => anneau.map(([lon, lat], i) => {
  const [x, y] = projeter(lon, lat);
  return `${i ? "L" : "M"}${ARRONDI(x)},${ARRONDI(y)}`;
}).join("") + "Z";
const aucun: Repere[] = [];

type Props = {
  geo: FeatureCollection;
  colorations: Coloration[];
  contours: string[];
  vue: VueGlobe | null;
  reperes?: Repere[];
  arcsLL?: [number, number, number, number][];
  survol?: string | null;
  choisi?: string | null;
  onPays: (nom: string | null) => void;
  onPaysSurvol: (info: { nom: string; x: number; y: number } | null) => void;
  onSurvol?: (id: string | null) => void;
  onChoix?: (id: string) => void;
};

/** Même données que le globe, sans texture ni WebGL. */
export const CartePlane = forwardRef<GlobeExplorerHandle, Props>(function CartePlane(p, ref) {
  const [camera, setCamera] = useState(MONDE);
  const [focus, setFocus] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const chemins = useMemo(() => p.geo.features.flatMap((f) => {
    const nom = f.properties?.name;
    if (typeof nom !== "string" || !f.geometry) return [];
    const g = f.geometry;
    const polygones = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    return polygones.length ? [{ nom, detail: polygones.flatMap((poly) => poly.map(chemin)).join("") }] : [];
  }), [p.geo]);
  const couleurs = useMemo(() => new Map(p.colorations.map((c) => [c.nom, c])), [p.colorations]);
  const selections = useMemo(() => new Set(p.contours), [p.contours]);
  const gesture = useRef<{ id: number; cx: number; cy: number; x: number; y: number; deplace: boolean } | null>(null);
  const ignoreClic = useRef(false);

  const cadrer = (x: number, y: number, zoom: number) => ({
    x: borner(x, W / (2 * zoom), W - W / (2 * zoom)),
    y: borner(y, H / (2 * zoom), H - H / (2 * zoom)),
    zoom,
  });
  useImperativeHandle(ref, () => ({
    zoomer: (facteur) => setCamera((c) => cadrer(c.x, c.y, borner(c.zoom / facteur, 1, 6))),
    recentrer: () => setCamera(MONDE),
  }), []);
  const lat = p.vue?.lat;
  const lon = p.vue?.lon;
  const largeur = p.vue?.largeur;
  const hauteur = p.vue?.hauteur;
  useEffect(() => {
    if (lat === undefined || lon === undefined) { setCamera(MONDE); return; }
    const [x, y] = projeter(lon, lat);
    setCamera(cadrer(x, y, borner(90 / Math.max(largeur ?? 1, hauteur ?? 1), 1.15, 3.2)));
  }, [lat, lon, largeur, hauteur]);
  const largeurVue = W / camera.zoom;
  const hauteurVue = H / camera.zoom;

  function pointer(nom: string, e: React.PointerEvent) {
    if (e.pointerType === "touch" || gesture.current?.deplace) return;
    const r = svg.current?.closest(".gc-scene")?.getBoundingClientRect();
    if (r) p.onPaysSurvol({ nom, x: e.clientX - r.left, y: e.clientY - r.top });
  }

  return (
    <svg
      ref={svg}
      className="gc-plan-svg"
      role="group"
      aria-label="Carte du monde. Dans la carte, utilisez les flèches pour passer d’un pays à l’autre."
      viewBox={`${camera.x - largeurVue / 2} ${camera.y - hauteurVue / 2} ${largeurVue} ${hauteurVue}`}
      data-zoome={camera.zoom > 1 || undefined}
      onPointerDown={(e) => {
        ignoreClic.current = false;
        if (e.button !== 0 || camera.zoom === 1) return;
        gesture.current = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: camera.x, y: camera.y, deplace: false };
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.cx;
        const dy = e.clientY - g.cy;
        if (!g.deplace && Math.hypot(dx, dy) < 6) return;
        if (!g.deplace) { e.currentTarget.setPointerCapture(e.pointerId); p.onPaysSurvol(null); }
        g.deplace = true;
        ignoreClic.current = true;
        const r = e.currentTarget.getBoundingClientRect();
        const scale = Math.min(r.width / largeurVue, r.height / hauteurVue);
        if (scale > 0) setCamera(cadrer(g.x - dx / scale, g.y - dy / scale, camera.zoom));
      }}
      onPointerUp={() => { gesture.current = null; }}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerLeave={() => { p.onPaysSurvol(null); if (!gesture.current?.deplace) gesture.current = null; }}
      onClickCapture={(e) => { if (ignoreClic.current) { ignoreClic.current = false; e.stopPropagation(); } }}
    >
      <rect x="0" y="0" width={W} height={H} className="gc-plan-mer" />
      <g className="gc-plan-grille" aria-hidden="true">
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${(i + 1) * W / 12},0V${H}`} />)}
        {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M0,${(i + 1) * H / 6}H${W}`} />)}
      </g>
      <g>
        {chemins.map(({ nom, detail }, i) => {
          const c = couleurs.get(nom);
          return <path
            key={`${nom}-${i}`}
            d={detail}
            role="button"
            aria-label={countryFr(nom)}
            tabIndex={i === focus ? 0 : -1}
            data-pays-2d={i}
            data-selection={selections.has(nom) || undefined}
            className="gc-plan-pays"
            style={c ? { fill: c.couleur, fillOpacity: c.opacite ?? 0.9 } : undefined}
            onPointerMove={(e) => pointer(nom, e)}
            onClick={() => p.onPays(nom)}
            onFocus={() => setFocus(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onPays(nom); }
              if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                const pas = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
                svg.current?.querySelector<SVGElement>(`[data-pays-2d="${(i + pas + chemins.length) % chemins.length}"]`)?.focus();
              }
            }}
          />;
        })}
      </g>
      <g aria-hidden="true" className="gc-plan-arcs">
        {p.arcsLL?.flatMap(([latA, lonA, latB, lonB], i) => {
          const [a, y] = projeter(lonA, latA);
          const [b, z] = projeter(lonB, latB);
          const delta = Math.abs(b - a) > W / 2 ? (b > a ? -W : W) : 0;
          return (delta ? [0, -delta] : [0]).map((offset) => {
            const x1 = a + offset, x2 = b + delta + offset;
            return <path key={`${i}-${offset}`} d={`M${x1},${y}Q${(x1+x2)/2},${(y+z)/2 - Math.min(20, Math.abs(x2-x1)*.14)} ${x2},${z}`} />;
          });
        })}
      </g>
      <g>
        {(p.reperes ?? aucun).map((rep) => {
          const [x, y] = projeter(rep.lon, rep.lat);
          return <circle key={rep.id} className="gc-plan-repere" role="button" tabIndex={0} aria-label={rep.nom}
            cx={x} cy={y} r={((rep.id === p.choisi || rep.id === p.survol) ? 5 : 3.5) / camera.zoom}
            fill={rep.couleur ?? COUCHE[rep.couche].couleur} onPointerEnter={() => { p.onPaysSurvol(null); p.onSurvol?.(rep.id); }}
            onPointerLeave={() => p.onSurvol?.(null)} onClick={() => p.onChoix?.(rep.id)} onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onChoix?.(rep.id); }
            }}
          ><title>{rep.nom}</title></circle>;
        })}
      </g>
    </svg>
  );
});
