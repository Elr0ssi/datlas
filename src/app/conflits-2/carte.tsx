"use client";
import { useEffect, useMemo, useState } from "react";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { countryFr } from "@/data/countryNamesFr";
import type { Arc } from "@/data/conflits/recits";
import s from "./atlas.module.css";

type Cadre = [number, number, number, number];
export const MONDE: Cadre = [0, 0, 960, 406];
export const PROJ = (lon: number, lat: number) => [(lon + 180) * 8 / 3, (85 - lat) * 8 / 3];
const convertir = (anneaux: number[][][]) => anneaux.map(a => a.map(([lon, lat], i) => {
  const [x,y] = PROJ(lon,lat);
  return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
}).join("") + "Z").join("");

export function Carte({ cadre, couleurs, principal, associes, arcs, choisi, onChoix, guide }:{
  cadre: Cadre; couleurs: Record<string,string>; principal: string[]; associes: string[]; arcs: Arc[];
  choisi: string | null; onChoix: (nom: string) => void; guide: boolean;
}) {
  const [geo, setGeo] = useState<FeatureCollection<Polygon | MultiPolygon> | null>(null);
  const [echec, setEchec] = useState(false);
  const [survol, setSurvol] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    fetch("/geo/ne_50m_countries.simplified.geojson", { signal: c.signal }).then(r => {
      if (!r.ok) throw new Error("Fond indisponible");
      return r.json();
    }).then(setGeo).catch(() => { if (!c.signal.aborted) setEchec(true); });
    return () => c.abort();
  }, []);
  const pays = useMemo(() => (geo?.features ?? []).flatMap(f => {
    const nom = f.properties?.name;
    if (typeof nom !== "string" || nom === "Antarctica") return [];
    const g = f.geometry;
    return [{ nom, d: (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map(convertir).join("") }];
  }), [geo]);
  return <div className={s.carte}>
    {echec ? <p className={s.carteNote}>La carte ne charge pas. Les récits et l’index restent accessibles.</p> :
    <svg viewBox={cadre.join(" ")} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Carte interactive des pays" className={s.svg}>
      <defs><pattern id="atlas-grille" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#adbfba" strokeWidth=".55" /></pattern></defs>
      <rect x="0" y="0" width="960" height="440" fill="url(#atlas-grille)" />
      {pays.map(p => {
        const color = principal.includes(p.nom) ? "#c9523a" : associes.includes(p.nom) ? "#448b80" : (!guide ? couleurs[p.nom] : undefined);
        const estInteractif = guide ? principal.includes(p.nom) || associes.includes(p.nom) : !!color;
        return <path key={p.nom} d={p.d} fill={color || "#dce2d7"} fillRule="evenodd" vectorEffect="non-scaling-stroke"
          className={s.pays} data-active={choisi === p.nom ? true : undefined}
          aria-label={estInteractif ? countryFr(p.nom) : undefined} onPointerEnter={() => setSurvol(p.nom)} onPointerLeave={() => setSurvol(null)}
          onClick={() => onChoix(p.nom)}
        ><title>{countryFr(p.nom)}</title></path>;
      })}
      <g aria-hidden="true" pointerEvents="none">{arcs.map(([lat1, lon1, lat2, lon2],i) => {
        const [x1,y1] = PROJ(lon1,lat1), [x2,y2] = PROJ(lon2,lat2);
        return <g key={i} fill="#205348" stroke="#205348">
          <path d={`M${x1} ${y1}Q${(x1+x2)/2} ${Math.min(y1,y2)-8} ${x2} ${y2}`} fill="none" strokeWidth="1.6" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          <circle cx={x1} cy={y1} r="1.25" /><circle cx={x2} cy={y2} r="1.25" />
        </g>;
      })}</g>
    </svg>}
    <span className={s.mapTag}>{survol ? countryFr(survol) : geo ? "NATURAL EARTH · CARTE SCHÉMATIQUE" : "Chargement du fond de carte…"}</span>
  </div>;
}
