import type { Metadata } from "next";
import Link from "next/link";
import { conflitsDuFichier } from "@/data/conflits";
import { HAUTEUR, LARGEUR, formesDuMonde } from "@/components/lab-geopolitique/carte";
import { Atlas } from "./atlas";
import s from "../atelier.module.css";
export const metadata: Metadata = { title:"Atlas éditorial · Atelier Datlas", robots:{index:false,follow:false} };

const lectures = [
  ["Ukraine · Le statut de protection temporaire","Comment la protection temporaire européenne change les droits de séjour, de travail et d’accès aux services.","https://www.consilium.europa.eu/fr/press/press-releases/2022/03/04/ukraine-council-introduces-temporary-protection-for-persons-fleeing-the-war/"],
  ["Soudan · La différence entre déplacement et exil","Pourquoi le HCR distingue les déplacements à l’intérieur du pays des arrivées dans les pays voisins.","https://dataviz.unhcr.org/products/gotm/2024-04/sudan-one-year-spiralling-conflict.html"],
  ["Colombie · Qu’est-ce qui suit un accord de paix ?","Le rôle de la réintégration et du suivi international dans la mise en œuvre d’un accord.","https://colombia.unmissions.org/en/node/16863"],
] as const;
export default function Page() {
  const { conflits, inventaire } = conflitsDuFichier();
  const fiches = conflits.map(({ id, nom, region, categorie, pays, paysRattaches, zonesNonPositionnees }) => ({ id,nom,region,categorie,pays:pays.length?pays:paysRattaches,zonesNonPositionnees }));
  return <main className={s.frame}><header className={s.head}><Link href="/lab">← Atelier Datlas</Link><h1>Atlas éditorial</h1>
    <p>Un aperçu de l’ancienne piste Conflits 2 : d’abord comprendre le contexte, puis retrouver une situation par région ou par pays. Ce laboratoire ne remplace pas <Link href="/conflits">la rubrique Conflits</Link>.</p>
  </header>
  <div className={s.grid}>{lectures.map(([titre,texte,url])=><article key={titre} className={s.card}><h2>{titre}</h2><p>{texte}</p><a href={url}>Lire la source</a></article>)}</div>
  <Atlas fiches={fiches} formes={formesDuMonde()} date={inventaire.date_inventaire} largeur={LARGEUR} hauteur={HAUTEUR} />
  </main>;
}
