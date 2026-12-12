"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useGlisser } from "@/lib/useGlisser";
import "./une.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA UNE DE L'ACCUEIL, ET LE CARROUSEL DES GLOBES

   La une : un grand sujet, deux sujets à côté, trois en dessous. Chaque carte
   porte un chiffre calculé côté serveur à partir des données du site.
   Les globes : une file de cartes qu'on fait défiler (au doigt, à la souris
   ou avec les flèches), chacune avec un globe simplifié dessiné en SVG.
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

export function Une({ cartes }: { cartes: CarteUne[] }) {
  return (
    <section className="ax-une" aria-labelledby="ax-une-t">
      <div className="ax-une-tete ax-in">
        <p className="ax-une-sur">À la une</p>
        <h1 id="ax-une-t" className="ax-une-h1">
          Le monde en données, sujet par sujet
        </h1>
      </div>
      <ul className="ax-une-g">
        {cartes.map((c, i) => (
          <li key={c.href} className={`ax-une-c ax-une-c${i} ax-t-${c.teinte} ax-in`} style={{ "--d": `${80 + i * 60}ms` } as React.CSSProperties}>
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

/* ── Un globe simplifié : une sphère, des méridiens qui tournent, quelques points ─────────── */

function MiniGlobe({ points }: { points: [number, number, number][] }) {
  return (
    <svg className="ax-mg" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="ax-mg-s" cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </radialGradient>
        <clipPath id="ax-mg-c">
          <circle cx="100" cy="100" r="86" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="86" className="ax-mg-fond" />
      <g clipPath="url(#ax-mg-c)">
        <g className="ax-mg-par">
          {[-56, -28, 0, 28, 56].map((y) => (
            <ellipse key={y} cx="100" cy={100 + y} rx={Math.sqrt(86 * 86 - y * y)} ry={Math.abs(y) / 9 + 2} />
          ))}
        </g>
        <g className="ax-mg-mer">
          {[0, 1, 2, 3].map((k) => (
            <ellipse key={k} cx="100" cy="100" rx="86" ry="86" style={{ "--k": k } as React.CSSProperties} />
          ))}
        </g>
        <g className="ax-mg-pts">
          {points.map(([x, y, r], k) => (
            <circle key={k} cx={x} cy={y} r={r} style={{ "--k": k } as React.CSSProperties} />
          ))}
        </g>
      </g>
      <circle cx="100" cy="100" r="86" fill="url(#ax-mg-s)" />
      <circle cx="100" cy="100" r="86" className="ax-mg-bord" />
    </svg>
  );
}

export interface CarteGlobe {
  href: string;
  titre: string;
  ligne: string;
  chiffre: string;
  legende: string;
  teinte: Teinte;
  points: [number, number, number][];
}

export function CarrouselGlobes({ globes }: { globes: CarteGlobe[] }) {
  const glisse = useGlisser<HTMLUListElement>();
  const piste = glisse.ref;
  const [actif, setActif] = useState(0);
  const [bords, setBords] = useState({ debut: true, fin: false });
  const cadre = useRef(0);

  useEffect(() => {
    const el = piste.current;
    if (!el) return;
    const lis = () => {
      cadre.current = 0;
      const cartes = Array.from(el.children) as HTMLElement[];
      const centre = el.scrollLeft + el.clientWidth / 2;
      let i = 0;
      let d = Infinity;
      cartes.forEach((c, k) => {
        const e = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centre);
        if (e < d) {
          d = e;
          i = k;
        }
      });
      setActif(el.scrollLeft < 8 ? 0 : el.scrollLeft + el.clientWidth > el.scrollWidth - 8 ? cartes.length - 1 : i);
      setBords({ debut: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    };
    const plan = () => {
      if (!cadre.current) cadre.current = requestAnimationFrame(lis);
    };
    lis();
    el.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    return () => {
      el.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
      cancelAnimationFrame(cadre.current);
    };
  }, [piste]);

  const va = (i: number) => {
    const el = piste.current;
    const c = el?.children[Math.max(0, Math.min(globes.length - 1, i))] as HTMLElement | undefined;
    if (!el || !c) return;
    el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <section className="ax-sec ax-glb" id="globes" aria-labelledby="ax-glb-t">
      <div className="ax-glb-tete">
        <h2 id="ax-glb-t" className="ax-h2">
          Nos globes
        </h2>
        <div className="ax-glb-fl">
          <button type="button" onClick={() => va(actif - 1)} disabled={bords.debut} aria-label="Globe précédent">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => va(actif + 1)} disabled={bords.fin} aria-label="Globe suivant">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul className="ax-glb-p" {...glisse}>
        {globes.map((g, i) => (
          <li key={g.href} className={`ax-glb-c ax-t-${g.teinte}${i === actif ? " ax-glb-on" : ""}`}>
            <a href={g.href} draggable={false}>
              <MiniGlobe points={g.points} />
              <span className="ax-glb-t">{g.titre}</span>
              <span className="ax-glb-n">
                <b>{g.chiffre}</b> {g.legende}
              </span>
              <span className="ax-glb-l">{g.ligne}</span>
              <span className="ax-glb-cta">
                Ouvrir le globe <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="ax-glb-pts" role="tablist" aria-label="Choisir un globe">
        {globes.map((g, i) => (
          <button key={g.href} type="button" role="tab" aria-selected={i === actif} aria-label={g.titre} onClick={() => va(i)} />
        ))}
      </div>
    </section>
  );
}
