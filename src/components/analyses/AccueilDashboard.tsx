"use client";

import { ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, CheckCircle2, Database, Globe2, Layers3, Scale, TrendingUp } from "lucide-react";
import { entreeEnPause, rubriqueEnPause } from "@/lib/rubriques-en-pause";
import { SceneAccueil } from "./ScenesAccueil";
import type { CarteUne } from "./Une";
import "./accueil-dashboard.css";

type Repere = { nom: string; valeur: string; note: string };

/** A single editorial ledger, with dated figures rather than apparent live measures. */
export function SceneChiffresCompact({ reperes, annee }: { reperes: Repere[]; annee: number }) {
  const pib = reperes.find(r => r.nom === "PIB mondial");
  const inflation = reperes.find(r => r.nom === "Inflation médiane");
  const balance = reperes.find(r => r.nom === "Balances excédentaires");
  const items = [
    ...(pib ? [{ ...pib, nom: "PIB des pays couverts", href: "/classements/pib", Icon: BarChart3 }] : []),
    ...(inflation ? [{ ...inflation, nom: "Inflation médiane", href: "/classements/inflation", Icon: TrendingUp }] : []),
    ...(balance ? [{ ...balance, nom: "Balances commerciales excédentaires", note: "Pays du socle", href: "/classements/balance-commerciale", Icon: Scale }] : []),
  ];
  return <SceneAccueil id="direct" classe="ax-db-scene">
    <div className="ax-db-header">
      <h2 id="direct-titre">Le monde, en ce moment.</h2>
      <span className="ax-db-meta">Repères datés</span>
    </div>
    <div className="ax-db-monde">
      <div className="ax-db-pop">
        <div className="ax-db-orbite" aria-hidden="true"><i/><i/><i/><b/></div>
        <span className="ax-db-label"><Globe2 size={15} aria-hidden="true"/> Population mondiale</span>
        <div className="ax-db-pop-valeur">8,30 <span>Md</span></div>
        <p>Habitants au 1<sup>er</sup> juillet 2026</p>
        <a href="https://population.un.org/wpp/">Projection ONU · World Population Prospects 2024 <ArrowUpRight size={14} aria-hidden="true"/></a>
      </div>
      <dl className="ax-db-indics">
        {items.map(({ nom, valeur, note, href, Icon }) => <div key={nom}>
          <dt><span className="ax-db-icon"><Icon size={17} aria-hidden="true"/></span><span>{nom}<small>{note} · {annee}</small></span></dt>
          <dd><a href={href} aria-label={`${nom} : ${valeur}, ${annee}. Voir le classement.`}>{valeur}<ArrowUpRight size={14} aria-hidden="true"/></a></dd>
        </div>)}
      </dl>
    </div>
    <div className="ax-db-foot"><span>Des chiffres comparables, pas des mesures à la seconde.</span><a href="/sources">Banque mondiale, FMI et sources Datlas <ArrowUpRight size={13} aria-hidden="true"/></a></div>
  </SceneAccueil>;
}

/** Small, orthogonal dashboard; all original article destinations remain available in preview. */
export function TableauArticles({ cartes, pause = false }: { cartes: CarteUne[]; pause?: boolean }) {
  return <SceneAccueil id="phares" classe="ax-db-scene ax-db-articles-scene">
    <div className="ax-db-header">
      <h2 id="phares-titre">Les articles phares</h2>
      <a className="ax-db-tous" href={pause ? undefined : "/articles"} {...(pause ? entreeEnPause : {})}>{pause ? "En préparation" : <>Tous les articles <ArrowUpRight size={14} aria-hidden="true"/></>}</a>
    </div>
    <ul className="ax-db-articles">
      {cartes.map(c => {
        const gele = pause && rubriqueEnPause(c.href);
        return <li key={c.href}>
          <a className="ax-db-article" href={gele ? undefined : c.href} {...(gele ? entreeEnPause : {})}>
            <span className="ax-db-article-head"><span>{c.rubrique}</span>{gele ? <span className="ax-db-attente">En préparation</span> : <ArrowUpRight size={16} aria-hidden="true"/>}</span>
            <strong className="ax-db-article-chiffre">{c.chiffre}</strong>
            <span className="ax-db-article-legende">{c.legende}</span>
            <h3>{c.titre}</h3>
          </a>
        </li>;
      })}
    </ul>
  </SceneAccueil>;
}

type Dette = { montant: number; ratio: number; deficit: number; periode: string };
const parcours = [
  { n: "01", Icon: Globe2, title: "Observer", text: "Lire la géographie d’un phénomène, du monde à un pays. Où se concentrent les écarts ?", href: "/economie", link: "Explorer les cartes" },
  { n: "02", Icon: Layers3, title: "Comparer", text: "Mettre les pays sur une échelle commune. Un PIB total ne répond pas à la même question qu’un PIB par habitant.", href: "/classements", link: "Voir les classements" },
  { n: "03", Icon: BookOpen, title: "Comprendre", text: "Remonter aux sources, à la période et aux définitions. Distinguer une observation d’une projection.", href: "/methodologie", link: "Notre méthodologie" },
] as const;

/** A reading journey rather than the previous two-column debt example. */
export function PourquoiAtlas(_props: { dette: Dette; rang: { rang: number; n: number } | null; annee: number }) {
  return <section id="position" className="ax-db-pourquoi" aria-labelledby="ax-pourquoi-titre">
    <div className="ax-db-why-intro">
      <span>Pourquoi Datlas ?</span>
      <h2 id="ax-pourquoi-titre">De la donnée<br/>à la <em>compréhension.</em></h2>
      <p>Le monde est complexe. Une statistique seule ne suffit pas pour l’expliquer. Datlas relie les faits, les territoires et les évolutions dans le temps, pour permettre à chacun de se faire sa propre opinion.</p>
    </div>
    <ol className="ax-db-parcours">
      {parcours.map(({ n, Icon, title, text, href, link }) => <li key={n}>
        <div className="ax-db-parcours-illustration" aria-hidden="true"><Icon strokeWidth={1.35} size={34}/><span>{n}</span><ArrowDownRight className="ax-db-parcours-fleche" size={18}/></div>
        <h3>{title}</h3><p>{text}</p>
        <a href={href}>{link} <ArrowUpRight size={14} aria-hidden="true"/></a>
      </li>)}
    </ol>
    <div className="ax-db-charte">
      <div><Database size={18} aria-hidden="true"/><p><strong>Traçabilité.</strong> Une donnée porte une source, une date et une unité.<br/><a href="/sources">Consulter les sources</a></p></div>
      <div><CheckCircle2 size={18} aria-hidden="true"/><p><strong>Neutralité.</strong> Une valeur absente reste absente. Les limites des données comptent autant que les chiffres.<br/><a href="/a-propos">En savoir plus sur Datlas</a></p></div>
    </div>
  </section>;
}
