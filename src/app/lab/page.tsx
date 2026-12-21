import type { Metadata } from "next";
import Link from "next/link";
import s from "./atelier.module.css";

export const metadata: Metadata = {
  title: "Atelier de revue | Datlas",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};
const modules = [
  ["Économie · Classements", "Comparer un indicateur sur une même année, chercher un pays et garder la sélection au changement de filtre.", "/lab/economie-classements"],
  ["Histoire · Empire romain", "Feuilleter les contours historiques du fonds cartographique déjà présent dans Datlas.", "/lab/empires"],
  ["Atlas éditorial", "Revoir le principe de Conflits 2 : carte par pays, récits sourcés et index géographique.", "/lab/atlas-editorial"],
  ["Géopolitique · Alliances", "Explorer les organismes internationaux et consulter les statuts de leurs membres.", "/lab/geopolitique-v2"],
  ["Passages maritimes", "Explorer les grands détroits, distinguer les unités et comparer des itinéraires commerciaux.", "/lab/passages-maritimes"],
  ["Accueil Test", "Retrouver la version expérimentale de l’accueil, sans modifier la page de garde.", "/lab/datlas-home-v2"],
  ["Globe 3D ↔ Carte 2D", "Revoir la bascule 3D/2D et ses filtres à partir du globe Économie existant.", "/economie#globe"],
] as const;

export default function Atelier() {
  return <main className={s.frame}>
    <header className={s.head}><Link href="/">Datlas</Link> · Aperçu de travail
      <h1>Atelier Datlas</h1>
      <p>Un seul point d’entrée pour relire les prototypes et les nouveautés. Les versions ci-dessous ne remplacent pas les pages de référence.</p>
    </header>
    <ul className={s.grid}>{modules.map(([title, description, href]) => <li key={href} className={s.card}>
      <h2><Link href={href}>{title}</Link></h2><p>{description}</p>
    </li>)}</ul>
    <section className={s.card}><h2>Bilan des audits</h2>
      <p>Les agents ont exploré la qualité des données, la cartographie, les sources et la visibilité. Les travaux encore à valider ne mettent à jour ni la base ni les pages publiques.</p>
      <p>Priorités de revue : documenter l’année et l’unité des chiffres, distinguer observations et projections, vérifier la lisibilité sans globe, puis décider quels prototypes méritent une publication.</p>
    </section>
  </main>;
}
