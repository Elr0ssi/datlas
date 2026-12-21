"use client";
import type { FeatureCollection, Position } from "geojson";
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { countryFr } from "@/data/countryNamesFr";
import { COUCHE, type Repere } from "@/data/explorer/couches";
import type { Coloration, GlobeExplorerHandle, VueGlobe } from "./GlobeExplorer";
import { lirePays, paysEn } from "./geo-pays";
import { CENTRE_CARTE, HAUTEUR_CARTE as H, LARGEUR_CARTE as W, LATITUDES_GRILLE, borne, cadreCarte, deltaHorizontal, encadrerCarte, latVersY, lonVersX, modulo, projeterAnneau, xVersLon, yVersLat, zoomCarte, type CameraCarte } from "./projection-carte";

const arrondi = (n: number) => Number(n.toFixed(2));
const projeter = (lon: number, lat: number) => [lonVersX(lon), latVersY(lat)] as const;
const chemin = (anneau: Position[]) => projeterAnneau(anneau).map(([x, y], i) =>
  `${i ? "L" : "M"}${arrondi(x)},${arrondi(y)}`
).join("") + "Z";
const aucune: Repere[] = [];
const TUILES = [-W, 0, W];

type Props = {
  geo: FeatureCollection;
  cameraInitiale: CameraCarte | null;
  colorations: Coloration[];
  contours: string[];
  vue: VueGlobe | null;
  reperes?: Repere[];
  arcsLL?: [number, number, number, number][];
  survol?: string | null;
  choisi?: string | null;
  cartes?: string[];
  onPays: (nom: string | null) => void;
  onPaysSurvol: (info: { nom: string; x: number; y: number } | null) => void;
  onSurvol?: (id: string | null) => void;
  onChoix?: (id: string) => void;
};
export interface CartePlaneHandle extends GlobeExplorerHandle { lireCamera: () => CameraCarte }

export const CartePlane = forwardRef<CartePlaneHandle, Props>(function CartePlane(p, ref) {
  const [camera, setCamera] = useState(p.cameraInitiale ?? CENTRE_CARTE);
  const cameraCourante = useRef(camera);
  const [taille, setTaille] = useState({ w: 720, h: 360 });
  const dimensions = useRef(taille);
  const [focus, setFocus] = useState(0);
  const [survole, setSurvole] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pref = useId();
  const courants = useRef(p);
  courants.current = p;
  const changer = useCallback((v: CameraCarte) => {
    const encadree = encadrerCarte(v, dimensions.current);
    cameraCourante.current = encadree;
    setCamera(encadree);
  }, []);

  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const mesure = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      dimensions.current = { w: el.clientWidth, h: el.clientHeight };
      setTaille(dimensions.current);
      changer(cameraCourante.current);
    };
    mesure();
    const observer = new ResizeObserver(mesure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [changer]);

  const paysGeo = useMemo(() => lirePays(p.geo), [p.geo]);
  const chemins = useMemo(() => paysGeo.map(({ nom, polys, boites }) => {
    const principal = boites.reduce((a,b) => (b[2]-b[0])*(b[3]-b[1])>(a[2]-a[0])*(a[3]-a[1]) ? b : a);
    return { nom, detail: polys.flatMap(poly => poly.map(chemin)).join(""),
      x: lonVersX((principal[0]+principal[2])/2), y: latVersY((principal[1]+principal[3])/2),
    };
  }), [paysGeo]);
  const couleurs = useMemo(() => new Map(p.colorations.map((c) => [c.nom, c])), [p.colorations]);
  const selections = useMemo(() => new Set(p.contours), [p.contours]);
  const gesture = useRef<{ id: number; cx: number; cy: number; point: CameraCarte; deplace: boolean } | null>(null);
  const pinch = useRef<{ distance: number; x: number; y: number; debut: CameraCarte } | null>(null);
  const ignoreClic = useRef(false);

  const monde = () => ({ ...CENTRE_CARTE, zoom: cadreCarte(dimensions.current, 1).zoomMin });
  useImperativeHandle(ref, () => ({
    zoomer: (facteur) => changer(zoomCarte(cameraCourante.current, dimensions.current, facteur)),
    recentrer: () => changer(monde()),
    lireCamera: () => cameraCourante.current,
  }), [changer]);

  useLayoutEffect(() => { if (p.cameraInitiale) changer(p.cameraInitiale); }, [p.cameraInitiale, changer]);
  const { lat, lon, largeur, hauteur } = p.vue ?? {};
  const prem = useRef(true);
  useEffect(() => {
    const skip = prem.current && !!courants.current.cameraInitiale;
    prem.current = false;
    if (skip || lat === undefined || lon === undefined) return;
    const [x, y] = projeter(lon, lat);
    const { w, h } = cadreCarte(dimensions.current, 1);
    const encadrementLat = latVersY(lat - (hauteur ?? 1)) - latVersY(lat + (hauteur ?? 1));
    const zoom = borne(Math.min(w / Math.max(12, (largeur ?? 1) * 4), h / Math.max(12, encadrementLat)), 1.15, 4.5);
    changer({ x, y, zoom });
  }, [lat, lon, largeur, hauteur, changer]);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const position = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return { x: (x - r.left) / r.width, y: (y - r.top) / r.height };
    };
    const roue = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const origine = cameraCourante.current;
      const { x, y } = position(e.clientX, e.clientY);
      const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? dimensions.current.h : 1;
      const cible = zoomCarte(origine, dimensions.current, Math.exp(borne(e.deltaY * unite * .00145, -.48, .48)), x, y);
      // Once the map cannot zoom farther in that direction, return the wheel to the page.
      if (Math.abs(cible.zoom - origine.zoom) < .00001) return;
      e.preventDefault();
      setSurvole(null);
      courants.current.onPaysSurvol(null);
      changer(cible);
    };
    const milieu = (t: TouchList) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2,
      distance: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) });
    const toucher = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      gesture.current = null;
      ignoreClic.current = true;
      setSurvole(null);
      courants.current.onPaysSurvol(null);
      pinch.current = { ...milieu(e.touches), debut: cameraCourante.current };
    };
    const pincer = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      if (e.cancelable) e.preventDefault();
      const p0 = pinch.current;
      const p1 = milieu(e.touches);
      const a = position(p0.x, p0.y), b = position(p1.x, p1.y);
      const g = zoomCarte(p0.debut, dimensions.current, Math.max(1, p0.distance) / Math.max(1, p1.distance), a.x, a.y);
      const v = cadreCarte(dimensions.current, g.zoom);
      changer({ ...g, x: g.x - (b.x - a.x) * v.w, y: g.y - (b.y - a.y) * v.h });
    };
    const finToucher = () => { pinch.current = null; };
    el.addEventListener("wheel", roue, { passive: false });
    el.addEventListener("touchstart", toucher, { passive: false });
    el.addEventListener("touchmove", pincer, { passive: false });
    el.addEventListener("touchend", finToucher);
    el.addEventListener("touchcancel", finToucher);
    return () => {
      el.removeEventListener("wheel", roue);
      el.removeEventListener("touchstart", toucher);
      el.removeEventListener("touchmove", pincer);
      el.removeEventListener("touchend", finToucher);
      el.removeEventListener("touchcancel", finToucher);
    };
  }, [changer]);

  const { w, h } = cadreCarte(taille, camera.zoom);
  const estRepere = (target: EventTarget | null) => target instanceof Element && !!target.closest(".gc-plan-repere");
  function paysAuPoint(cx: number, cy: number) {
    const el = svg.current, transform = el?.getScreenCTM();
    if (!el || !transform) return null;
    const point = el.createSVGPoint();
    point.x = cx;
    point.y = cy;
    const plan = point.matrixTransform(transform.inverse());
    // Hors de la bande terrestre (vue mondiale zoomée au plus large) : océan.
    if (plan.y < 0 || plan.y > H) return null;
    return paysEn(paysGeo, yVersLat(plan.y), xVersLon(modulo(plan.x,W)));
  }
  function viderSurvol() {
    setSurvole(null);
    p.onPaysSurvol(null);
  }
  function lireSurvol(e: React.PointerEvent) {
    if (e.pointerType === "touch" || gesture.current?.deplace || pinch.current) return;
    if (estRepere(e.target)) { viderSurvol(); return; }
    const nom = paysAuPoint(e.clientX, e.clientY);
    if (!nom) { viderSurvol(); return; }
    const r = svg.current?.closest(".gc-scene")?.getBoundingClientRect();
    if (r) {
      setSurvole(nom);
      p.onPaysSurvol({ nom, x: e.clientX-r.left, y: e.clientY-r.top });
    }
  }

  return <svg ref={svg} className="gc-plan-svg" role="group"
    aria-label="Carte du monde à surfaces proportionnelles. Molette ou plus et moins pour zoomer, flèches entre pays, Échap pour la vue mondiale."
    viewBox={`${camera.x - w / 2} ${camera.y - h / 2} ${w} ${h}`}
    data-zoome={h < H - .1 || undefined} data-zoom={camera.zoom.toFixed(5)}
    onKeyDown={(e) => {
      if (e.key === "+" || e.key === "=" || e.key === "-") {
        e.preventDefault();
        changer(zoomCarte(cameraCourante.current, dimensions.current, e.key === "-" ? 1.28 : .78));
      } else if (e.key === "Escape") { e.preventDefault(); changer(monde()); }
    }}
    onPointerDown={(e) => {
      if (e.button !== 0 || !e.isPrimary || pinch.current) return;
      ignoreClic.current = false;
      gesture.current = { id: e.pointerId, cx: e.clientX, cy: e.clientY, point: cameraCourante.current, deplace: false };
    }}
    onPointerMove={(e) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId) { lireSurvol(e); return; }
      if (pinch.current) return;
      const dx = e.clientX - g.cx, dy = e.clientY - g.cy;
      if (!g.deplace && Math.hypot(dx, dy) < 6) return;
      if (!g.deplace) { e.currentTarget.setPointerCapture(e.pointerId); viderSurvol(); }
      g.deplace = true;
      ignoreClic.current = true;
      const r = e.currentTarget.getBoundingClientRect();
      const viewport = cadreCarte(dimensions.current, g.point.zoom);
      if (r.width > 0 && r.height > 0) changer({ ...g.point, x: g.point.x - dx / r.width * viewport.w, y: g.point.y - dy / r.height * viewport.h });
    }}
    onPointerUp={() => { gesture.current = null; }}
    onLostPointerCapture={() => { gesture.current = null; }}
    onPointerCancel={() => { gesture.current = null; }}
    onPointerLeave={() => { viderSurvol(); if (!gesture.current?.deplace) gesture.current = null; }}
    onClick={(e) => { if (!estRepere(e.target) && e.detail) p.onPays(paysAuPoint(e.clientX,e.clientY)); }}
    onClickCapture={(e) => { if (ignoreClic.current && e.detail) { ignoreClic.current = false; e.stopPropagation(); } }}
  >
    <defs>{chemins.map(({ nom, detail }, i) => <path key={nom+i} id={`${pref}p${i}`} d={detail} vectorEffect="non-scaling-stroke" />)}</defs>
    {TUILES.map(offset => <g key={offset} transform={`translate(${offset} 0)`} aria-hidden={offset !== 0 || undefined}>
      <g className="gc-plan-grille" aria-hidden="true">
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${(i + 1) * W / 12},0V${H}`} />)}
        {LATITUDES_GRILLE.map(lat => <path key={lat} d={`M0,${latVersY(lat)}H${W}`} />)}
      </g>
      {chemins.map(({ nom, x, y }, i) => {
        const c = couleurs.get(nom);
        const clavier = offset === 0;
        return <g key={nom+i} data-selection={selections.has(nom) || undefined} className="gc-plan-pays"
          role={clavier ? "button" : undefined} aria-label={clavier ? countryFr(nom) : undefined}
          tabIndex={clavier && i === focus ? 0 : -1} data-pays-2d={clavier ? i : undefined}
          onFocus={clavier ? e => {
            setFocus(i);
            if (!e.currentTarget.matches(":focus-visible")) return;
            const c = cameraCourante.current, v = cadreCarte(dimensions.current, c.zoom);
            if (Math.abs(deltaHorizontal(x, c.x)) > v.w * .43 || Math.abs(y - c.y) > v.h * .43) changer({ ...c, x, y });
          } : undefined}
          onClick={clavier ? e => { if (!e.detail) p.onPays(nom); } : undefined}
          onKeyDown={clavier ? e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onPays(nom); }
            if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              const pas = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
              svg.current?.querySelector<SVGElement>(`[data-pays-2d="${(i + pas + chemins.length) % chemins.length}"]`)?.focus();
            }
          } : undefined}>
          <use href={`#${pref}p${i}`} className="gc-plan-terre" />
          {c && <use href={`#${pref}p${i}`} fill={c.couleur} fillOpacity={c.opacite ?? .9} className="gc-plan-couleur" />}
          <use href={`#${pref}p${i}`} className="gc-plan-frontiere" />
        </g>;
      })}
      <g className="gc-plan-contours" aria-hidden="true">
        {chemins.map(({ nom }, i) => selections.has(nom) || survole===nom
          ? <use key={nom+i} href={`#${pref}p${i}`} className={selections.has(nom) ? "gc-plan-selection" : "gc-plan-survol"} />
          : null)}
      </g>
      <g aria-hidden="true" className="gc-plan-arcs">
        {p.arcsLL?.flatMap(([latA, lonA, latB, lonB], i) => {
          const [a, y] = projeter(lonA, latA), [b, z] = projeter(lonB, latB);
          const delta = Math.abs(b - a) > W / 2 ? (b > a ? -W : W) : 0;
          return (delta ? [0, -delta] : [0]).map((shift) => {
            const x1 = a + shift, x2 = b + delta + shift;
            return <path key={`${i}-${shift}`} d={`M${x1},${y}Q${(x1+x2)/2},${(y+z)/2 - Math.min(20, Math.abs(x2-x1)*.14)} ${x2},${z}`} />;
          });
        })}
      </g>
      {(p.reperes ?? aucune).map(rep => {
        const [x, y] = projeter(rep.lon, rep.lat);
        const ratio = w / taille.w;
        return <circle key={rep.id} className="gc-plan-repere" role={offset === 0 ? "button" : undefined} tabIndex={offset === 0 ? 0 : -1} aria-label={rep.nom}
          cx={x} cy={y} r={((rep.id === p.choisi || rep.id === p.survol) ? 6 : 4) * ratio}
          fill={rep.couleur ?? COUCHE[rep.couche].couleur} onPointerEnter={() => { viderSurvol(); p.onSurvol?.(rep.id); }}
          onPointerLeave={() => p.onSurvol?.(null)} onClick={() => p.onChoix?.(rep.id)} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onChoix?.(rep.id); }
          }}><title>{rep.nom} · {rep.detail}</title></circle>;
      })}
    </g>)}
    {(p.reperes ?? aucune).filter(rep => p.cartes?.includes(rep.id)).map(rep => {
      const [x, y] = projeter(rep.lon, rep.lat);
      const dx=deltaHorizontal(x,camera.x);
      if(Math.abs(dx)>w*.45 || Math.abs(y-camera.y)>h*.43) return null;
      const ratio=w/taille.w;
      return <foreignObject className="gc-plan-etiquette" key={rep.id} x={camera.x+dx-75*ratio} y={y-54*ratio} width={150*ratio} height={44*ratio}>
        <div style={{fontSize:12*ratio}}><b>{rep.nom}</b><span>{rep.detail}</span></div>
      </foreignObject>;
    })}
  </svg>;
});
