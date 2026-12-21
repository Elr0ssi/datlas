import type { Metadata } from "next";
import Link from "next/link";
import { PASSAGES, dernier } from "./passages";
import { SOURCES } from "./sources";
import { PassagesLab } from "./PassagesLab";
import styles from "./lab.module.css";

export const metadata: Metadata = {
  title: "Passages maritimes · Atelier Datlas",
  description: "Prototype de visualisation des détroits et canaux et de comparaison des itinéraires commerciaux.",
  robots: { index: false, follow: false },
};
const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const charge = (v: { v: number; periode: string } | null | undefined) => v ? `${nf.format(v.v)} · ${v.periode}` : "n.d.";

export default function Page() {
  return <main className={styles.page}>
    <p className={styles.bandeau} role="note"><strong>Passages maritimes · prototype</strong><Link href="/lab">← Atelier Datlas</Link></p>
    <header className={styles.entete}>
      <h1>Passages maritimes</h1>
      <p className={styles.intro}>Explorez les détroits et les canaux qui structurent le commerce maritime mondial. Les tracés illustrent les itinéraires commerciaux, pas les positions des navires.</p>
      <p className={styles.maj}>Séries historiques d’énergie : <a href={SOURCES.eia.url}>EIA</a>. Les comptages AIS ne sont pas redistribués ici : consultez <a href={SOURCES.portwatch.url}>IMF PortWatch</a>.</p>
    </header>
    <PassagesLab />
    <section aria-labelledby="donnees-t">
      <div className={styles.texte}><h2 id="donnees-t">Les passages, en un coup d’œil</h2><p>Les périodes diffèrent selon les passages. « n.d. » signifie que le chiffre n’est pas affiché, jamais qu’il est nul.</p></div>
      <div className={styles.tableau}><table className={styles.table}>
        <caption>Estimations historiques de l’EIA et caractéristiques des passages</caption>
        <thead><tr><th scope="col">Passage</th><th scope="col">Relie</th><th scope="col">Pétrole (Mb/j)</th><th scope="col">GNL (Gpi³/j)</th><th scope="col">Péage</th></tr></thead>
        <tbody>{PASSAGES.map(p=><tr key={p.id}><th scope="row">{p.nom}</th><td>{p.relie}</td><td>{charge(dernier(p.petrole))}</td><td>{charge(dernier(p.gnl))}</td><td>{p.peage.existe ? "Variable selon le navire" : "Pas de péage de transit"}</td></tr>)}</tbody>
      </table></div>
    </section>
  </main>;
}
