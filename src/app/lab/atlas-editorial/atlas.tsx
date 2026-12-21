"use client";
import { useMemo, useState } from "react";
import { countryFr } from "@/data/countryNamesFr";
import { CATEGORIES, REGIONS, norm, type Conflit } from "@/data/conflits";
import type { Forme } from "@/components/lab-geopolitique/carte";
import s from "../atelier.module.css";
type Fiche = Pick<Conflit,"id"|"nom"|"region"|"categorie"|"pays"|"zonesNonPositionnees">;
const colors:Record<Conflit["categorie"],string> = { "Conflit armé":"#ca684e","Violences armées":"#c89a59","Tension géopolitique":"#558f81" };
export function Atlas({fiches,formes,date,largeur,hauteur}:{fiches:Fiche[];formes:Forme[];date:string;largeur:number;hauteur:number}) {
  const [region,setRegion]=useState("Monde"); const [cat,setCat]=useState(""); const [q,setQ]=useState(""); const [pays,setPays]=useState("");
  const filtrages = useMemo(() => fiches.filter(f=>(region==="Monde"||f.region===region)&&(!cat||f.categorie===cat)
    &&(!q||norm([f.nom,...f.pays.map(countryFr),...f.zonesNonPositionnees].join(" ")).includes(norm(q)))),[fiches,region,cat,q]);
  const paysActifs = useMemo(()=>new Map(filtrages.flatMap(f=>f.pays.map(p=>[p,colors[f.categorie]] as const))),[filtrages]);
  const shown=filtrages.filter(f=>!pays||f.pays.includes(pays));
  const [cadrer,setCadrer]=useState(false);
  const cadres: Record<string, [number,number,number,number]> = {
    "Europe":[.38,.05,.30,.34], "Moyen-Orient et Afrique du Nord":[.40,.24,.31,.32],
    "Afrique subsaharienne":[.41,.36,.25,.48], "Asie et Pacifique":[.56,.12,.43,.75],
    "Amériques":[.01,.07,.45,.90],
  };
  const zoom = cadrer ? cadres[region] : undefined;
  const cadre = (zoom ? [zoom[0]*largeur,zoom[1]*hauteur,zoom[2]*largeur,zoom[3]*hauteur] : [0,0,largeur,hauteur]).join(" ");
  return <section><h2>Index géographique</h2>
  <p className={s.caption}>Inventaire Datlas : {date}. Les couleurs indiquent une association à une fiche, pas un front, une intensité ou une situation militaire. Tracé indicatif, sans prise de position territoriale.</p>
  <div className={s.tools}>
   <label>Région<select value={region} onChange={e=>{setRegion(e.target.value);setPays("");}}>{REGIONS.map(r=><option key={r.id} value={r.id}>{r.court}</option>)}</select></label>
   <label>Catégorie<select value={cat} onChange={e=>{setCat(e.target.value);setPays("");}}><option value="">Toutes</option>{CATEGORIES.map(c=><option key={c.id}>{c.id}</option>)}</select></label>
   <label>Pays<select value={pays} onChange={e=>setPays(e.target.value)}><option value="">Tous les pays</option>{[...paysActifs.keys()].sort((a,b)=>countryFr(a).localeCompare(countryFr(b),"fr")).map(p=><option value={p} key={p}>{countryFr(p)}</option>)}</select></label>
   <label>Rechercher<input type="search" value={q} onChange={e=>{setQ(e.target.value);setPays("");}} /></label>
   {region!=="Monde" && <button type="button" aria-pressed={cadrer} onClick={()=>setCadrer(x=>!x)}>Cadrer la région</button>}
  </div>
  <figure className={s.figure}><svg viewBox={cadre} style={{aspectRatio:`${largeur}/${hauteur}`}} role="img" aria-label="Pays liés aux fiches filtrées">
   {formes.map(f=><path key={f.nom} d={f.d} fill={pays===f.nom?"#6f45f0":paysActifs.get(f.nom)||"#d8d2e3"} fillRule="evenodd" stroke="#f6f3fb" strokeWidth=".55"
     onClick={paysActifs.has(f.nom)?()=>setPays(pays===f.nom?"":f.nom):undefined}
     style={paysActifs.has(f.nom)?{cursor:"pointer"}:undefined}><title>{countryFr(f.nom)}</title></path>)}
  </svg></figure>
  <p aria-live="polite">{shown.length} fiche{shown.length===1?"":"s"} dans la sélection</p>
  <ul className={s.grid}>{shown.map(f=><li key={f.id} className={s.card}><strong>{f.nom}</strong><p className={s.caption}>{f.categorie} · {f.region}<br/>{[...f.pays.map(countryFr),...f.zonesNonPositionnees].join(" · ")}</p></li>)}</ul>
  </section>;
}
