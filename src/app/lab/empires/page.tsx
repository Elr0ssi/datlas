import type { Metadata } from "next";
import Link from "next/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { Empires } from "./empires";
import s from "../atelier.module.css";
export const metadata:Metadata={title:"Cartes historiques · Atelier Datlas",robots:{index:false,follow:false}};
const dates = [["500bc","500 av. J.-C."],["264bc","264 av. J.-C."],["44bc","44 av. J.-C."],["117ad","117 ap. J.-C."],["395ad","395 ap. J.-C."],["476ad","476 ap. J.-C."],["1453ad","1453 ap. J.-C."]] as const;
const shape = (g:Polygon|MultiPolygon) => (g.type==="Polygon"?[g.coordinates]:g.coordinates).flatMap(p=>p.map(r=>r.map(([x,y],i)=>`${i?"L":"M"}${x.toFixed(2)} ${(-y).toFixed(2)}`).join("")+"Z")).join("");
function geometries(path:string) {
  const json=JSON.parse(readFileSync(join(process.cwd(),"public",path),"utf8")) as FeatureCollection;
  return json.features.map(f=>f.geometry).filter((g):g is Polygon|MultiPolygon=>g.type==="Polygon"||g.type==="MultiPolygon");
}
export default function Page() {
 const fond=geometries("geo/ne_50m_countries.simplified.geojson").map(shape);
 const couches=dates.map(([id,label])=>({label,formes:geometries(`geojson/roman-empire-${id}.json`).map(shape)}));
 return <main className={s.frame}><header className={s.head}><Link href="/lab">← Atelier Datlas</Link><h1>De Rome à Byzance</h1>
 <p>Sept instantanés cartographiques disponibles dans Datlas. Les contours historiques sont indicatifs ; le fond représente les terres, pas les frontières de l’époque.</p></header>
 <Empires fond={fond} couches={couches}/></main>;
}
