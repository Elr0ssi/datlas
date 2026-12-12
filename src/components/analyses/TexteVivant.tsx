"use client";

import { useEffect, useState } from "react";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PHRASE QUI S'ÉCRIT (essai « accueil B »)

   « Toutes les données » s'écrit lettre par lettre ; à côté, un mot arrive,
   puis pivote sur lui-même pour laisser place au suivant :
   expliquées → interactives → comparables, et ainsi de suite.
   La phrase entière est lisible par les lecteurs d'écran dès le départ.
   ═══════════════════════════════════════════════════════════════════════════ */

const DEBUT = "Toutes les données";
const MOTS = ["expliquées", "interactives", "comparables"];

export function TexteVivant() {
  const [n, setN] = useState(0);
  const [mot, setMot] = useState(-1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(DEBUT.length);
      setMot(0);
      const t = window.setInterval(() => setMot((m) => (m + 1) % MOTS.length), 2600);
      return () => window.clearInterval(t);
    }
    let i = 0;
    let t = 0;
    const frappe = () => {
      i += 1;
      setN(i);
      if (i < DEBUT.length) t = window.setTimeout(frappe, 70 + Math.random() * 60);
      else t = window.setTimeout(() => setMot(0), 380);
    };
    t = window.setTimeout(frappe, 450);
    return () => window.clearTimeout(t);
  }, []);

  /* Une fois le premier mot posé, le suivant vient toutes les 2,4 secondes. */
  useEffect(() => {
    if (mot < 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setMot((m) => (m + 1) % MOTS.length), 2400);
    return () => window.clearTimeout(t);
  }, [mot]);

  return (
    <>
      <span className="ax-tv-lu">
        {DEBUT} {MOTS.join(", ")}
      </span>
      <span className="ax-tv" aria-hidden="true">
        <span className="ax-tv-debut">
          {DEBUT.slice(0, n)}
          <i className={`ax-tv-curseur${mot >= 0 ? " ax-tv-fini" : ""}`} />
        </span>{" "}
        <span className="ax-tv-mots">
          {/* Tous les mots occupent la même case : la largeur est celle du plus long, la phrase ne saute pas. */}
          {MOTS.map((m, i) => (
            <span key={m} className={`ax-tv-mot${i === mot ? " ax-tv-on" : ""}`}>
              {m}
            </span>
          ))}
        </span>
      </span>
    </>
  );
}
