"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { entreeEnPause, rubriqueEnPause } from "@/lib/rubriques-en-pause";
import "./une.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LES ARTICLES PHARES DE L'ACCUEIL

   Des couvertures de magazine : chaque article a sa couleur franche (le bleu
   et le jaune pour l'Ukraine, le bordeaux pour le vin…), son grand chiffre et
   un petit graphique tiré de ses vraies données. À l'arrivée, les cartes se
   lèvent l'une après l'autre et les graphiques se dessinent ; au survol, la
   carte se soulève et son graphique se rejoue.
   Tous les chiffres sont calculés côté serveur, à partir des données du site.
   ═══════════════════════════════════════════════════════════════════════════ */

export type Teinte = "ukraine" | "vin" | "alliances" | "avenir" | "dette" | "peuple" | "lecture";

export type Visuel =
  | { type: "anneau"; part: number; legende: string }
  | { type: "barres"; titre?: string; items: { nom: string; v: number; texte: string }[] }
  | { type: "bulles"; items: { nom: string; v: number; texte: string }[] }
  | { type: "avant-apres"; avant: string; apres: string; items: { nom: string; a: number; b: number; texte: string }[] }
  | { type: "jauge"; v: number; texte: string };

export interface CarteUne {
  href: string;
  rubrique: string;
  titre: string;
  chiffre: string;
  legende: string;
  accroche?: string;
  teinte: Teinte;
  visuel?: Visuel;
}

function Anneau({ part, legende }: { part: number; legende: string }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ar-anneau" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r={r} className="ar-anneau-fond" />
      <circle cx="60" cy="60" r={r} className="ar-anneau-part" style={{ "--c": c, "--p": (c * (100 - part)) / 100 } as React.CSSProperties} />
      <text x="60" y="58" textAnchor="middle" className="ar-anneau-t">
        {part.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %
      </text>
      <text x="60" y="76" textAnchor="middle" className="ar-anneau-l">
        {legende}
      </text>
    </svg>
  );
}

function Visuel({ v }: { v: Visuel }) {
  if (v.type === "anneau") return <Anneau part={v.part} legende={v.legende} />;
  if (v.type === "jauge")
    return (
      <div className="ar-jauge" aria-hidden="true">
        <div className="ar-jauge-p">
          <i style={{ "--w": `${Math.min(100, (v.v / 150) * 100)}%` } as React.CSSProperties} />
          <b style={{ left: `${(100 / 150) * 100}%` }} />
        </div>
        <div className="ar-jauge-l">
          <span>0</span>
          <span style={{ left: `${(100 / 150) * 100}%` }}>100 % du PIB</span>
          <span>150</span>
        </div>
      </div>
    );
  if (v.type === "bulles") {
    const max = Math.max(...v.items.map((x) => x.v));
    return (
      <div className="ar-bulles" aria-hidden="true">
        {v.items.map((x, i) => (
          <span key={x.nom} className="ar-bulle" style={{ "--t": `${Math.sqrt(x.v / max) * 100}%`, "--i": i } as React.CSSProperties}>
            <b>{x.texte}</b>
            <small>{x.nom}</small>
          </span>
        ))}
      </div>
    );
  }
  if (v.type === "avant-apres") {
    const max = Math.max(...v.items.map((x) => x.b));
    return (
      <div className="ar-aa" aria-hidden="true">
        {v.items.map((x, i) => (
          <div key={x.nom} className="ar-aa-l" style={{ "--i": i } as React.CSSProperties}>
            <span className="ar-aa-n">{x.nom}</span>
            <span className="ar-aa-b">
              <i className="ar-aa-avant" style={{ "--w": `${(x.a / max) * 100}%` } as React.CSSProperties} />
              <i className="ar-aa-apres" style={{ "--w": `${(x.b / max) * 100}%` } as React.CSSProperties} />
            </span>
            <span className="ar-aa-t">{x.texte}</span>
          </div>
        ))}
        <div className="ar-aa-leg">
          <span><i className="ar-aa-avant" /> {v.avant}</span>
          <span><i className="ar-aa-apres" /> {v.apres}</span>
        </div>
      </div>
    );
  }
  const max = Math.max(...v.items.map((x) => x.v));
  return (
    <>
    {v.titre ? <span className="ar-v-t">{v.titre}</span> : null}
    <ol className="ar-barres" aria-hidden="true">
      {v.items.map((x, i) => (
        <li key={x.nom} style={{ "--w": `${(x.v / max) * 100}%`, "--i": i } as React.CSSProperties}>
          <span>{x.nom}</span>
          <i />
          <b>{x.texte}</b>
        </li>
      ))}
    </ol>
    </>
  );
}

export function Phares({ cartes, pause = false }: { cartes: CarteUne[]; pause?: boolean }) {
  const zone = useRef<HTMLElement>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = zone.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVu(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={zone} className="ax-sec ar" id="phares" aria-labelledby="ar-t" data-vu={vu ? "1" : undefined}>
      <div className="ar-tete">
        <p className="ar-sur">En ce moment</p>
        <h2 id="ar-t" className="ax-h2">
          Les articles phares
        </h2>
        <a className="ar-tous" href={pause ? undefined : "/articles"} {...(pause ? entreeEnPause : {})}>
          {pause ? "Articles en préparation" : <>Tous les articles <ArrowRight size={15} aria-hidden="true" /></>}
        </a>
      </div>
      <ul className="ar-g">
        {cartes.map((c, i) => {
          const gele = pause && rubriqueEnPause(c.href);
          return (
          <li key={c.href} className={`ar-c ar-c${i} ar-${c.teinte}`} style={{ "--i": i } as React.CSSProperties}>
            <a href={gele ? undefined : c.href} {...(gele ? entreeEnPause : {})}>
              <span className="ar-r">{c.rubrique}</span>
              <span className="ar-n">{c.chiffre}</span>
              <span className="ar-l">{c.legende}</span>
              <span className="ar-t">{c.titre}</span>
              {c.accroche && i === 0 ? <span className="ar-a">{c.accroche}</span> : null}
              {c.visuel ? (
                <span className="ar-v">
                  <Visuel v={c.visuel} />
                </span>
              ) : null}
              <span className="ar-lire">
                {gele ? "En préparation" : <>Lire <ArrowRight size={15} aria-hidden="true" /></>}
              </span>
            </a>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
