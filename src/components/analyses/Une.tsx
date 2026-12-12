"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import "./une.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LES ARTICLES PHARES DE L'ACCUEIL

   Une page de journal : le sujet principal à gauche, avec son grand chiffre,
   les cinq autres en liste numérotée à droite, séparés par des filets.
   Pas de dégradé ni de couleur de fond : l'encre du site, une seule couleur
   d'accent pour les numéros.

   À l'entrée dans l'écran, le filet du haut se trace, le grand chiffre monte
   jusqu'à sa valeur, les titres se lèvent ligne à ligne et la liste se pose
   une ligne après l'autre. Chaque chiffre est calculé côté serveur.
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

/** Un nombre qui monte de zéro à sa valeur, en gardant le texte autour (« 26,7 % »). */
function Monte({ texte, actif }: { texte: string; actif: boolean }) {
  const m = texte.match(/^([^\d]*)(\d[\d\s  ]*(?:,\d+)?)(.*)$/);
  const cible = m ? parseFloat(m[2].replace(/[\s  ]/g, "").replace(",", ".")) : NaN;
  const dec = m && m[2].includes(",") ? m[2].split(",")[1].length : 0;
  const [v, setV] = useState<number | null>(null);
  useEffect(() => {
    if (!actif || !Number.isFinite(cible) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let f = 0;
    const t0 = performance.now();
    const pas = (t: number) => {
      const u = Math.min(1, (t - t0) / 1400);
      setV(cible * (1 - Math.pow(1 - u, 4)));
      if (u < 1) f = requestAnimationFrame(pas);
      else setV(null);
    };
    f = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(f);
  }, [actif, cible]);
  if (!m || !Number.isFinite(cible) || v === null) return <>{texte}</>;
  return (
    <>
      {m[1]}
      {v.toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec })}
      {m[3]}
    </>
  );
}

export function Phares({ cartes }: { cartes: CarteUne[] }) {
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
      { threshold: 0.18 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const [une, ...autres] = cartes;
  if (!une) return null;

  return (
    <section ref={zone} className="ph" id="phares" aria-labelledby="ph-t" data-vu={vu ? "1" : undefined}>
      <header className="ph-tete">
        <p className="ph-sur">En ce moment</p>
        <h2 id="ph-t" className="ph-h2">
          <span className="ph-masque">
            <span>Les articles phares</span>
          </span>
        </h2>
        <span className="ph-filet" aria-hidden="true" />
      </header>

      <div className="ph-g">
        <a className="ph-une" href={une.href}>
          <span className="ph-une-r">
            <b>01</b> {une.rubrique}
          </span>
          <span className="ph-une-n">
            <Monte texte={une.chiffre} actif={vu} />
          </span>
          <span className="ph-une-l">{une.legende}</span>
          <span className="ph-une-t">
            <span className="ph-masque">
              <span>{une.titre}</span>
            </span>
          </span>
          {une.accroche ? <span className="ph-une-a">{une.accroche}</span> : null}
          <span className="ph-lire">
            Lire l&apos;article <ArrowRight size={16} aria-hidden="true" />
          </span>
        </a>

        <ol className="ph-liste">
          {autres.map((c, i) => (
            <li key={c.href} style={{ "--i": i } as React.CSSProperties}>
              <a href={c.href}>
                <span className="ph-i">{String(i + 2).padStart(2, "0")}</span>
                <span className="ph-c">
                  <span className="ph-r">{c.rubrique}</span>
                  <span className="ph-t">{c.titre}</span>
                </span>
                <span className="ph-v">
                  <b>{c.chiffre}</b>
                  <small>{c.legende}</small>
                </span>
                <ArrowUpRight className="ph-f" size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
