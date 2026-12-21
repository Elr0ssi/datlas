import { ArrowRight, MessageCircle } from "lucide-react";
import { entreeEnPause } from "@/lib/rubriques-en-pause";
import "./forum-accueil.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LE FORUM, SUR L'ACCUEIL

   Trois débats réellement ouverts sur le site (le sujet épinglé d'abord) :
   la question, le chiffre qui la déclenche et sa source, les positions
   proposées. Chaque carte ouvre le forum.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface DebatAccueil {
  id: string;
  question: string;
  contexte: string;
  ancre: { valeur: string; libelle: string; source: string };
  positions: { id: string; label: string }[];
  epingle?: boolean;
}

export function ForumAccueil({ debats, pause = false }: { debats: DebatAccueil[]; pause?: boolean }) {
  if (!debats.length) return null;
  return (
    <section className="ax-sec fa" id="forum" aria-labelledby="fa-t">
      <div className="fa-tete">
        <p className="fa-sur">Le forum</p>
        <h2 id="fa-t" className="ax-h2">
          Un chiffre, plusieurs lectures
        </h2>
        <p className="fa-intro">Chaque débat part d’un chiffre publié et de sa source. {pause ? "Le forum est en préparation." : "À vous de trancher, d’argumenter ou de contester."}</p>
      </div>
      <ul className="fa-g">
        {debats.map((d, i) => (
          <li key={d.id} className={`fa-c${i === 0 ? " fa-c-une" : ""}`} data-rev style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
            <a href={pause ? undefined : "/forum"} {...(pause ? entreeEnPause : {})}>
              <span className="fa-ancre">
                <b>{d.ancre.valeur}</b>
                <small>{d.ancre.libelle}</small>
              </span>
              <span className="fa-q">{d.question}</span>
              {i === 0 ? <span className="fa-ctx">{d.contexte}</span> : null}
              <span className="fa-pos">
                {d.positions.map((p) => (
                  <span key={p.id}>{p.label}</span>
                ))}
              </span>
              <span className="fa-pied">
                <span className="fa-src">Source : {d.ancre.source}</span>
                <span className="fa-go">
                  {pause ? "En préparation" : <>Prendre position <ArrowRight size={15} aria-hidden="true" /></>}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a className="fa-tous" href={pause ? undefined : "/forum"} {...(pause ? entreeEnPause : {})}>
        <MessageCircle size={16} aria-hidden="true" /> {pause ? "Forum en préparation" : "Tous les débats du forum"}
      </a>
    </section>
  );
}
