import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { CSSProperties } from "react";
import { texteGraph, type GraphiqueDossier } from "@/data/dossiers/graphiques";
import type { LangueDossier } from "@/data/dossiers/types";
import { AnimerGraphique } from "./AnimerGraphique";
import "./graphiques-dossier.css";

const axe = [200, 150, 100, 80];
const y = (v: number) => 180 * (200 - v) / 120;

export function GraphiquesDossier({ graphiques, langue }: { graphiques: GraphiqueDossier[]; langue: LangueDossier }) {
  const lexique = langue === "fr"
    ? { source:"Sources", table:"Voir les valeurs exactes", repere:"Année", note:"Comment lire" }
    : { source:"Sources", table:"See exact values", repere:"Year", note:"How to read" };
  const t = (value: Parameters<typeof texteGraph>[0]) => texteGraph(value, langue);
  return <div className="dch">
    {graphiques.map((g) => {
      const format = new Intl.NumberFormat(langue === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: g.decimales });
      const max = g.type === "colonnes" ? Math.ceil(Math.max(...g.lignes.map((l)=>l.valeurs[0])) / 100) * 100
        : Math.ceil(Math.max(...g.lignes.map((l)=>l.valeurs[0])) / 10) * 10;
      const x = (i: number) => 10 + (580 * i) / (g.lignes.length - 1);
      const style = (v: number, i: number) => ({ "--dch-size": `${100*v/max}%`, "--dch-delay": `${Math.min(i*65,320)}ms` }) as CSSProperties;
      return <figure className="dch-figure" id={g.id} key={g.id} aria-labelledby={g.id+"-titre"}>
        <figcaption className="dch-head">
          <p className="dch-repere">{t(g.repere)}</p>
          <h3 id={g.id+"-titre"}>{t(g.titre)}</h3>
          <p className="dch-constat">{t(g.constat)}</p>
        </figcaption>
        <div className="dch-unit">{t(g.unite)}</div>
        <AnimerGraphique>
          {g.type === "lignes" ? <>
            <ul className="dch-legend">
              {g.series.map((s, i)=><li className={i===1?"dch-secondary":undefined} key={t(s)}><span aria-hidden="true" />{t(s)}</li>)}
            </ul>
            <div className="dch-lines" aria-hidden="true">
              <div className="dch-axis">
                {axe.map((a)=><span key={a} style={{top:`${(y(a)/180)*100}%`}}>{a}</span>)}
              </div>
              <svg role="presentation" viewBox="0 0 600 180" preserveAspectRatio="none">
                {axe.map((a)=><line key={a} className="dch-grid" x1="0" x2="600" y1={y(a)} y2={y(a)} />)}
                {g.series.map((_, j)=><path key={j} className={j===0?"dch-line":"dch-line dch-secondary"} pathLength="100" d={g.lignes.map((l,i)=>`${i===0?"M":"L"} ${x(i)} ${y(l.valeurs[j])}`).join(" ")} />)}
              </svg>
              <div className="dch-years">
                {g.lignes.map((l,i)=><span style={{left:`${x(i)/6}%`}} key={t(l.nom)}>{t(l.nom)}</span>)}
              </div>
            </div>
          </> : g.type === "colonnes" ? (
            <ol className="dch-colonnes" aria-label={t(g.unite)}>
              {g.lignes.map((l,i)=><li key={t(l.nom)} style={style(l.valeurs[0],i)}>
                <span className="dch-rail"><span className="dch-barre" aria-hidden="true"/><strong>{format.format(l.valeurs[0])}</strong></span>
                <span className="dch-date">{t(l.nom)}</span>
              </li>)}
            </ol>
          ) : (
            <ol className="dch-barres" aria-label={t(g.unite)}>
              {g.lignes.map((l,i)=><li key={t(l.nom)} style={style(l.valeurs[0],i)}>
                <div><span>{t(l.nom)}</span><strong>{format.format(l.valeurs[0])}</strong></div>
                <span className="dch-rail"><span className="dch-barre" aria-hidden="true"/></span>
              </li>)}
            </ol>
          )}
        </AnimerGraphique>

        {g.type === "lignes" && <details className="dch-table">
          <summary>{lexique.table}<ChevronDown size={16} aria-hidden="true"/></summary>
          <table aria-label={t(g.titre)}>
            <thead><tr><th scope="col">{lexique.repere}</th>{g.series.map((s)=><th key={t(s)} scope="col">{t(s)}</th>)}</tr></thead>
            <tbody>{g.lignes.map((l)=><tr key={t(l.nom)}><th scope="row">{t(l.nom)}</th>{l.valeurs.map((v,i)=><td key={i}>{format.format(v)}</td>)}</tr>)}</tbody>
          </table>
        </details>}
        <p className="dch-note"><strong>{lexique.note} :</strong> {t(g.note)}</p>
        <ul className="dch-sources" aria-label={lexique.source}>
          {g.sources.map((s)=><li key={s.url}><a href={s.url}>{s.nom}<ArrowUpRight size={14} aria-hidden="true"/></a></li>)}
        </ul>
      </figure>;
    })}
  </div>;
}
