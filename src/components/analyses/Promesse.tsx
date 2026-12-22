"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import "./promesse.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PROMESSE DE DATLAS (fin de l'accueil)

   Trois affiches, dans le style de « À la une » : des données gratuites,
   officielles, interactives. Elles montent une à une à l'entrée dans l'écran,
   et chaque illustration a son geste au survol. Puis deux portes d'entrée.
   ═══════════════════════════════════════════════════════════════════════════ */

function Cadenas() {
  return (
    <svg viewBox="0 0 160 120" className="pm-ill" aria-hidden="true">
      <circle cx="80" cy="64" r="50" fill="#ffffff22" />
      <path className="pm-anse" d="M58 58 V40 a22 22 0 0 1 44 0 V46" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <rect x="48" y="56" width="64" height="48" rx="12" fill="#fff" />
      <circle cx="80" cy="76" r="6" fill="#5b2de0" />
      <rect x="77" y="78" width="6" height="14" rx="3" fill="#5b2de0" />
    </svg>
  );
}

function Sceau() {
  const dents = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI * 2) / 24;
    const r = i % 2 ? 40 : 46;
    return `${80 + r * Math.cos(a)},${62 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 160 120" className="pm-ill" aria-hidden="true">
      <g className="pm-sceau">
        <polygon points={dents} fill="#fff" />
        <circle cx="80" cy="62" r="32" fill="none" stroke="#0f5c8c" strokeWidth="2" strokeDasharray="3 4" />
      </g>
      <path className="pm-coche" d="M66 63 l10 10 l20 -22" fill="none" stroke="#0f5c8c" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}

function GlobeMain() {
  return (
    <svg viewBox="0 0 160 120" className="pm-ill" aria-hidden="true">
      <g className="pm-globe">
        <circle cx="80" cy="60" r="44" fill="#ffffff26" stroke="#fff" strokeWidth="2" />
        <g fill="none" stroke="#fff" strokeWidth="1.4" opacity="0.8">
          <ellipse cx="80" cy="60" rx="18" ry="44" />
          <ellipse cx="80" cy="60" rx="34" ry="44" />
          <path d="M36 60 H124 M42 38 H118 M42 82 H118" />
        </g>
      </g>
      <g className="pm-curseur">
        <path d="M112 72 l0 30 l8 -8 l6 13 l6 -3 l-6 -13 l11 0 Z" fill="#fff" stroke="#0b6f59" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

const AFFICHES = [
  { cle: "gratuit", titre: "Gratuites", texte: "Tout Datlas se consulte gratuitement, sans publicité.", Ill: Cadenas },
  { cle: "officiel", titre: "Officielles", texte: "Banque mondiale, FMI, Nations Unies, FAO, INSEE, Eurostat : chaque chiffre porte sa source et sa date.", Ill: Sceau },
  { cle: "interactif", titre: "Interactives", texte: "Des globes à faire tourner, des pays à comparer, des classements à parcourir.", Ill: GlobeMain },
];

export function Promesse() {
  const ref = useRef<HTMLElement>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setVu(true);
        io.disconnect();
      }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={`ax-sec pm${vu ? " pm-vu" : ""}`} id="promesse" aria-labelledby="promesse-t">
      <div className="pm-tete">
        <h2 id="promesse-t" className="ax-h2">
          Les données du monde, <em>ouvertes à tous.</em>
        </h2>
      </div>
      <ul className="pm-l">
        {AFFICHES.map(({ cle, titre, texte, Ill }, i) => (
          <li key={cle} className={`pm-c pm-${cle}`} style={{ "--i": i } as React.CSSProperties}>
            <Ill />
            <b>{titre}</b>
            <span>{texte}</span>
          </li>
        ))}
      </ul>
      <div className="pm-actions">
        <a className="ax-bouton pm-plein" href="/economie">
          Explorer le globe <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a className="ax-bouton" href="/comparer">
          Comparer des pays <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
