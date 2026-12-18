import { ACTEURS } from "@/data/ressources/acteurs";
import "./acteurs.css";

export interface ChoixActeurs { pays: string; ressource: string }
export interface OptionActeurs { id: string; nom: string }
const nombres = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const parts = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 });
function options(a: OptionActeurs[], b: OptionActeurs[]): OptionActeurs[] {
  return [...new Map([...a, ...b].map(o => [o.id, o])).values()].sort((x, y) => x.nom.localeCompare(y.nom, "fr"));
}
export function ActeursRessources({ choix, onChoix, pays, ressources }: { choix: ChoixActeurs; onChoix: (v: ChoixActeurs) => void; pays: OptionActeurs[]; ressources: OptionActeurs[] }) {
  const paysTous = options(pays, ACTEURS.map(a => ({ id: a.pays, nom: a.paysNom })));
  const ressourcesToutes = options(ressources, ACTEURS.map(a => ({ id: a.ressource, nom: a.ressourceNom })));
  const fiche = ACTEURS.filter(a => a.pays === choix.pays && a.ressource === choix.ressource).sort((a,b) => b.annee-a.annee)[0];
  const lignes = fiche ? [...fiche.lignes].sort((a,b) => b[1]-a[1]) : [];
  const libellePays = paysTous.find(o => o.id === choix.pays)?.nom;
  const libelleRessource = ressourcesToutes.find(o => o.id === choix.ressource)?.nom;
  return <section id="acteurs" tabIndex={-1} className="cg-section rs-acteurs" aria-labelledby="rs-acteurs-titre">
    <div className="cg-wrap">
      <header className="v2-tete">
        <h2 id="rs-acteurs-titre" className="v2-h2">Acteurs par pays</h2>
        <p className="v2-sous">Quelles entreprises produisent ou transforment cette ressource dans le pays ? La période et le critère sont indiqués pour chaque classement.</p>
      </header>
      <div className="rs-acteurs-filtres">
        <label>Pays<select value={choix.pays} onChange={e => onChoix({ ...choix, pays: e.target.value })}>{paysTous.map(o => <option key={o.id} value={o.id}>{o.nom}</option>)}</select></label>
        <label>Ressource<select value={choix.ressource} onChange={e => onChoix({ ...choix, ressource: e.target.value })}>{ressourcesToutes.map(o => <option key={o.id} value={o.id}>{o.nom}</option>)}</select></label>
      </div>
      <div aria-live="polite">
        {fiche ? <>
          <div className="rs-acteurs-table">
            <table><caption>{fiche.paysNom} · {fiche.ressourceNom} · {fiche.annee}</caption>
              <thead><tr><th scope="col">Rang</th><th scope="col">Entreprise ou opérateur</th><th scope="col">{fiche.mesure} ({fiche.unite})</th>{fiche.total && <th scope="col">Part du total national</th>}</tr></thead>
              <tbody>{lignes.map(([nom, valeur], i) => <tr key={nom}><td>{i + 1}</td><th scope="row">{nom}</th><td>{nombres.format(valeur)}</td>{fiche.total && <td>{parts.format(valeur / fiche.total)}</td>}</tr>)}</tbody>
            </table>
          </div>
          <p className="rs-acteurs-note">{fiche.note} {fiche.total && <>Total national : {nombres.format(fiche.total)} {fiche.unite}. </>}<a href={fiche.url}>Source : {fiche.source}</a></p>
        </> : <p className="rs-acteurs-note">Aucun classement vérifié pour {libellePays || "ce pays"} et « {libelleRessource || "cette ressource"} ». Cela ne signifie pas qu’il n’y a pas d’entreprises dans ce secteur.</p>}
      </div>
      <div className="rs-acteurs-exemples"><p>Classements disponibles</p>{[...new Map(ACTEURS.map(a => [`${a.pays}-${a.ressource}`, a])).values()].map(a => <button key={`${a.pays}-${a.ressource}`} type="button" className="rs-btn" aria-pressed={choix.pays === a.pays && choix.ressource === a.ressource} onClick={() => onChoix({pays:a.pays, ressource:a.ressource})}>{a.paysNom} · {a.ressourceNom}</button>)}</div>
    </div>
  </section>;
}
