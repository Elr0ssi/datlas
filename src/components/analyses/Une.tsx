"use client";

import { ArrowRight } from "lucide-react";
import "./une.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LES ARTICLES PHARES DE L'ACCUEIL

   Un grand sujet, deux à côté, trois en dessous. Chaque carte porte un
   chiffre calculé côté serveur à partir des données du site. Les cartes se
   lèvent à l'entrée dans l'écran (attribut data-rev, lu par la page).
   ═══════════════════════════════════════════════════════════════════════════ */

export type Teinte = "violet" | "rose" | "menthe" | "ambre" | "bleu" | "corail";

export interface CarteUne {
  href: string;
  rubrique: string;
  titre: string;
  chiffre: string;
  legende: string;
  accroche?: string;
  teinte: Teinte;
}

export function Phares({ cartes }: { cartes: CarteUne[] }) {
  return (
    <section className="ax-sec ax-une" id="phares" aria-labelledby="ax-une-t">
      <div className="ax-une-tete" data-rev="">
        <p className="ax-une-sur">En ce moment</p>
        <h2 id="ax-une-t" className="ax-h2">
          Les articles phares
        </h2>
      </div>
      <ul className="ax-une-g">
        {cartes.map((c, i) => (
          <li key={c.href} className={`ax-une-c ax-une-c${i} ax-t-${c.teinte}`} data-rev="" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
            <a href={c.href}>
              <span className="ax-une-r">{c.rubrique}</span>
              <span className="ax-une-n">
                <b>{c.chiffre}</b>
                <small>{c.legende}</small>
              </span>
              <span className="ax-une-t">{c.titre}</span>
              {c.accroche && i === 0 ? <span className="ax-une-a">{c.accroche}</span> : null}
              <span className="ax-une-l">
                Lire <ArrowRight size={15} aria-hidden="true" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
