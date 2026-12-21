"use client";
import { useMemo, useState } from "react";
import type { SocleEco } from "@/data/concept/conceptEconomie";
import s from "../atelier.module.css";
const metrics = [
  ["gdp","PIB","Md$ US"], ["gdp_per_capita","PIB par habitant","$ US"], ["trade_balance","Balance commerciale","Md$ US"],
  ["debt_ratio","Dette publique","% du PIB"], ["unemployment","Taux de chômage","%"], ["companies","Nombre d’entreprises (estimation)","milliers"],
] as const;
const normalise = (str:string) => str.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
export function Rankings({ socle }: { socle: SocleEco }) {
  const [indice,setIndice] = useState(0);
  const [desiredYear,setYear] = useState(socle.annees.at(-1) ?? 0);
  const [q,setQ] = useState("");
  const [country,setCountry] = useState<number|null>(null);
  const [key,label,unit] = metrics[indice];
  const years = useMemo(() => socle.annees.filter(a=>socle.cols[a]?.[key] != null).slice().reverse(),[socle,key]);
  const year = years.includes(desiredYear) ? desiredYear : (years[0] ?? 0);
  const column = socle.cols[year]?.[key];
  const rows = useMemo(() => (column == null ? [] : (socle.lignes[year] ?? []).flatMap(row => {
    const [id] = row; const value = row[column];
    return typeof id === "number" && typeof value === "number" && Number.isFinite(value) ? [{id,value,nom:socle.pays[id].fr}] : [];
  })).sort((a,b)=>b.value-a.value || a.nom.localeCompare(b.nom,"fr")).map((row,idx)=>({...row,rang:idx+1})),[column,socle,year]);
  const selected = rows.find(row=>row.id === country);
  const rowsShown = rows.filter(row=>normalise(row.nom).includes(normalise(q)));
  return <>
    <div className={s.tools}>
      <label>Indicateur<select value={indice} onChange={e=>setIndice(Number(e.target.value))}>{metrics.map((m,i)=><option key={m[0]} value={i}>{m[1]}</option>)}</select></label>
      <label>Année<select value={year} onChange={e=>setYear(Number(e.target.value))}>{years.map(a=><option key={a}>{a}</option>)}</select></label>
      <label>Rechercher un pays<input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="France, Inde…" /></label>
    </div>
    {country !== null && <p className={s.card} aria-live="polite"><strong>{socle.pays[country].fr}</strong> · {selected ? `${nf.format(selected.value)} ${unit} · rang ${selected.rang}/${rows.length}` : "Pas de valeur pour cet indicateur et cette année."}</p>}
    <p className={s.caption} aria-live="polite">{rowsShown.length} sur {rows.length} pays et territoires renseignés · {year}</p>
    <div className={s.tableWrap}><table className={s.table}>
      <thead><tr><th scope="col">Rang</th><th scope="col">Pays ou territoire</th><th scope="col">{label} ({unit})</th></tr></thead>
      <tbody>{rowsShown.map(row=><tr key={row.id}><td>{row.rang}</td><th scope="row"><button type="button" aria-pressed={country===row.id} onClick={()=>setCountry(row.id)}>{row.nom}</button></th><td>{nf.format(row.value)}</td></tr>)}</tbody>
    </table></div>
  </>;
}
