"use client";

import { ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Database, Globe2, Layers3, Scale, TrendingUp } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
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

/** Decorative editorial symbols; never interpreted as a data chart. */
function MotifArticle({ theme }: { theme: CarteUne["teinte"] }) {
  return <svg className="ax-db-article-motif" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="1.25">
      {theme === "ukraine" ? <g transform="translate(60 60)">
        {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx="0" cy="-35" rx="8" ry="22" transform={`rotate(${i * 22.5})`}/>)}
        <circle r="20"/><circle r="13"/>
      </g> : theme === "vin" ? <g>
        <path d="M56 12Q87 12 88 38M56 12Q62 28 59 37"/>
        {[[42,42],[61,42],[80,42],[51,61],[70,61],[61,80]].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="11"/>)}
      </g> : theme === "alliances" ? <g transform="translate(60 60)">
        <circle r="46"/><ellipse rx="23" ry="46"/><ellipse rx="46" ry="23"/><path d="M-46 0H46M0-46V46"/><ellipse rx="58" ry="16" transform="rotate(-30)"/>
      </g> : theme === "avenir" ? <g>
        <circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="32"/><path d="M24 89L80 34M60 34H80V54M44 76L59 61"/>
      </g> : theme === "dette" ? <g>
        <path d="M14 43L60 13 106 43ZM19 48H101M19 93H101M12 101H108M27 50V91M43 50V91M60 50V91M77 50V91M93 50V91"/>
      </g> : <g>
        {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`translate(${21+(i%3)*39} ${18+Math.floor(i/3)*40})`}><circle r="7"/><path d="M-13 22V15A13 13 0 0 1 13 15V22"/></g>)}
      </g>}
    </g>
  </svg>;
}

/** A circular strip of reading cards. The server and no-script view keep the
 * complete article grid; only the enhanced view rearranges it as a wheel. */
export function TableauArticles({ cartes, pause = false }: { cartes: CarteUne[]; pause?: boolean }) {
  const n = cartes.length;
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ id: number; x: number; y: number; step: number; horizontal: boolean; delta: number } | null>(null);
  const suppressClick = useRef(0);
  const wrap = (index: number) => n ? ((index % n) + n) % n : 0;
  useEffect(() => { setReady(true); }, []);
  const move = (delta: number) => { if (n > 1) setActive(i => wrap(i + delta)); };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || n <= 1 || !e.isPrimary || e.button !== 0) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, step: Math.max(125, Math.min(280, e.currentTarget.clientWidth * .28)), horizontal: false, delta: 0 };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.horizontal) {
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { gesture.current = null; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      g.horizontal = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    g.delta = Math.max(-2.2, Math.min(2.2, -dx / g.step));
    setOffset(g.delta);
  };
  const finish = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (g.horizontal) {
      // A real drag never opens a link, including the synthetic click that
      // a browser can emit after a touch or mouse release.
      suppressClick.current = performance.now() + 350;
      if (!cancelled && Math.abs(g.delta) >= .16) move(Math.sign(g.delta) * Math.max(1, Math.round(Math.abs(g.delta))));
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false); setOffset(0);
    }
  };
  return <SceneAccueil id="phares" classe="ax-db-scene ax-db-articles-scene">
    <div className="ax-db-header">
      <h2 id="phares-titre">Les articles phares</h2>
      <a className="ax-db-tous" href={pause ? undefined : "/articles"} {...(pause ? entreeEnPause : {})}>{pause ? "En préparation" : <>Tous les articles <ArrowUpRight size={14} aria-hidden="true"/></>}</a>
    </div>
    <div className="ax-db-wheel" data-ready={ready ? "oui" : undefined} role="region" aria-roledescription={ready ? "carrousel" : undefined} aria-label="Sélection d’articles phares"
      onKeyDown={e => { if (ready && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1); } }}>
      <div className="ax-db-wheel-stage" data-dragging={dragging ? "oui" : undefined}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={finish} onPointerCancel={e => finish(e, true)}
        onLostPointerCapture={e => { if (e.target === e.currentTarget) finish(e, true); }} onPointerLeave={e => { if (!gesture.current?.horizontal) finish(e, true); }}
        onDragStart={e => e.preventDefault()}
        onClickCapture={e => { if (performance.now() < suppressClick.current) { e.preventDefault(); e.stopPropagation(); } }}>
        <div className="ax-db-wheel-orbit" aria-hidden="true"/>
        <ul className="ax-db-articles">
          {cartes.map((c, i) => {
            const gele = pause && rubriqueEnPause(c.href);
            let distance = i - active - offset;
            if (n) distance = ((distance + n / 2) % n + n) % n - n / 2;
            const d = Math.abs(distance), angle = Math.min(d, 2.45) * .68;
            const centre = i === active;
            const hidden = ready && d > 2.05;
            const style = {
              "--wheel-x": Math.sign(distance) * Math.sin(angle),
              "--wheel-y": `${Math.min(1, 1 - Math.cos(angle)) * 55}px`,
              "--wheel-scale": Math.max(.69, 1 - d * .115),
              "--wheel-tilt": `${distance * 6}deg`,
              "--wheel-depth": `${-Math.sign(distance) * Math.min(d, 2) * 12}deg`,
              "--wheel-alpha": d > 2.05 ? 0 : 1,
              zIndex: Math.max(1, 20 - Math.round(d * 5)),
            } as CSSProperties;
            return <li key={c.href} style={style} data-centre={centre ? "oui" : undefined} data-teinte={c.teinte} aria-hidden={hidden ? true : undefined}>
              <a className="ax-db-article" href={gele ? undefined : c.href} {...(gele ? entreeEnPause : {})} draggable={false}
                tabIndex={hidden || gele ? -1 : undefined}>
                <span className="ax-db-article-head"><span>{c.rubrique}</span>{gele ? <span className="ax-db-attente">En préparation</span> : <ArrowUpRight size={16} aria-hidden="true"/>}</span>
                <div className="ax-db-article-stat"><strong className="ax-db-article-chiffre">{c.chiffre}</strong>
                <span className="ax-db-article-legende">{c.legende}</span></div>
                <h3>{c.titre}</h3>
                <MotifArticle theme={c.teinte}/>
              </a>
            </li>;
          })}
        </ul>
      </div>
      {ready && n > 1 && <div className="ax-db-wheel-controls" role="group" aria-label="Parcourir les articles">
        <button type="button" aria-label="Article précédent" onClick={() => move(-1)}><ChevronLeft size={19} strokeWidth={1.7}/></button>
        <span className="ax-db-wheel-count" aria-live="polite" aria-atomic="true"><strong>{String(wrap(active) + 1).padStart(2, "0")}</strong><span> / {String(n).padStart(2, "0")}</span><span className="sr-only"> — {cartes[wrap(active)]?.titre}</span></span>
        <button type="button" aria-label="Article suivant" onClick={() => move(1)}><ChevronRight size={19} strokeWidth={1.7}/></button>
      </div>}
    </div>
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
