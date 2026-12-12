import "./une.css";

/* Les petites briques communes aux articles à la une, rendues côté serveur. */

export const nf = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
/** Un PIB en milliards de dollars : « 30,8 T$ » au-delà de mille milliards, « 214 Md$ » en dessous. */
export const md = (v: number) => (Math.abs(v) >= 1000 ? `${nf(v / 1000, 1)} T$` : `${nf(v, 0)} Md$`);
export const millions = (v: number, d = 1) => `${nf(v / 1e6, d)} M`;
export const milliards = (v: number, d = 2) => `${nf(v / 1e9, d)} Md`;
export const pct = (v: number, d = 1) => `${nf(v, d)} %`;
export const rangTxt = (r: number, f = false) => (r === 1 ? (f ? "1re" : "1er") : `${r}e`);
export const signe = (v: number, d = 1) => `${v > 0 ? "+" : ""}${nf(v, d)}`;

export interface Barre {
  nom: string;
  lien?: string | null;
  sous?: string;
  /** La valeur qui donne la longueur de la barre. */
  v: number;
  /** Une valeur de référence, en fond (l'année de comparaison). */
  ref?: number;
  texte: string;
  detail?: string;
}

export function Barres({ lignes, max }: { lignes: Barre[]; max?: number }) {
  const m = max ?? Math.max(...lignes.map((l) => Math.max(l.v, l.ref ?? 0)));
  return (
    <ul className="une-barres">
      {lignes.map((l) => (
        <li key={l.nom}>
          <span className="une-b-n">
            {l.lien ? <a href={l.lien}>{l.nom}</a> : l.nom}
            {l.sous ? <small>{l.sous}</small> : null}
          </span>
          <span className="une-b-p" aria-hidden="true">
            {l.ref !== undefined && <i className="une-b-ref" style={{ width: `${(100 * l.ref) / m}%` }} />}
            <i style={{ width: `${Math.max(1.5, (100 * l.v) / m)}%` }} />
          </span>
          <span className="une-b-v">
            {l.texte}
            {l.detail ? <small>{l.detail}</small> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
