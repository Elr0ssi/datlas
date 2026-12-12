"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { FichePays } from "@/data/concept/conceptGeo";
import "./pourquoi.css";

/* ═══════════════════════════════════════════════════════════════════════════
   POURQUOI DATLAS : LA MÊME DONNÉE, AILLEURS ET ICI

   Un comparateur qu'on fait glisser. À gauche, le chiffre tel qu'on le
   croise d'habitude : seul, sans repère. À droite, le même chiffre sur
   Datlas : son poids, son rang, sa date, sa source, et où aller ensuite.
   Le curseur part tout seul une fois à l'entrée dans l'écran, puis se
   manie à la souris, au doigt ou au clavier (flèches).
   Dessous, trois engagements en une ligne chacun. Tous les chiffres sont
   ceux des données du site (dette : INSEE ; classement : FMI).
   ═══════════════════════════════════════════════════════════════════════════ */

const nf = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

export function Pourquoi({
  dette,
  donnees,
  annee,
}: {
  dette: { montant: number; ratio: number; deficit: number; periode: string };
  donnees: Record<string, FichePays>;
  annee: number;
}) {
  const rang = useMemo(() => {
    const l = Object.entries(donnees)
      .filter(([, d]) => typeof d.dette === "number")
      .sort((a, b) => (b[1].dette as number) - (a[1].dette as number));
    const i = l.findIndex(([n]) => n === "France");
    return i >= 0 ? { rang: i + 1, n: l.length } : null;
  }, [donnees]);

  const [p, setP] = useState(88);
  const cadre = useRef<HTMLDivElement>(null);
  const prise = useRef(false);

  /* Le premier passage : le curseur glisse de lui-même jusqu'au milieu, pour montrer qu'il se déplace. */
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setP(50);
        const t0 = performance.now();
        const pas = (t: number) => {
          if (prise.current) return;
          const u = Math.min(1, (t - t0) / 1600);
          setP(88 - 40 * (1 - Math.pow(1 - u, 3)));
          if (u < 1) requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const deplace = (x: number) => {
    const b = cadre.current?.getBoundingClientRect();
    if (!b) return;
    setP(Math.max(6, Math.min(94, ((x - b.left) / b.width) * 100)));
  };

  return (
    <section className="ax-sec pq" id="position" aria-labelledby="pq-t">
      <div className="pq-tete">
        <h2 id="pq-t" className="ax-h2">
          Pourquoi Datlas ?
        </h2>
        <p className="pq-sous">Un chiffre seul ne dit rien. Le même, remis à sa place, dit presque tout.</p>
      </div>

      <div
        ref={cadre}
        className="pq-cadre"
        style={{ "--p": `${p}%` } as React.CSSProperties}
        onPointerDown={(e) => {
          prise.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          deplace(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons) deplace(e.clientX);
        }}
      >
        {/* Ailleurs : le chiffre nu */}
        <div className="pq-face pq-ailleurs">
          <span className="pq-badge">Ailleurs</span>
          <p className="pq-depeche">La dette publique de la France atteint {nf(dette.montant)} milliards d&apos;euros.</p>
          <p className="pq-vide">Et ensuite ? Par rapport à quoi ? Depuis quand ? Selon qui ?</p>
        </div>

        {/* Datlas : le même chiffre, à sa place */}
        <div className="pq-face pq-datlas" aria-hidden={p > 80 ? "true" : undefined}>
          <span className="pq-badge pq-badge-d">Sur Datlas</span>
          <p className="pq-n">
            {nf(dette.montant)} <small>Md€</small>
          </p>
          <ul className="pq-contexte">
            <li>
              <b>{nf(dette.ratio, 1)} %</b> du PIB, {dette.periode}
            </li>
            <li>
              <b>{nf(dette.deficit, 1)} Md€</b> de déficit public en 2025
            </li>
            {rang ? (
              <li>
                <b>{rang.rang === 1 ? "1re" : `${rang.rang}e`}</b> dette la plus lourde sur {rang.n} pays (en % du PIB, {annee})
              </li>
            ) : null}
            <li className="pq-src">Sources : INSEE, comptes trimestriels ; FMI pour le classement</li>
          </ul>
          <a className="pq-cta" href="/pays/france/dette-publique" onPointerDown={(e) => e.stopPropagation()}>
            Lire l&apos;analyse complète <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>

        <div className="pq-poignee" aria-hidden="true">
          <span />
        </div>
        <input
          className="pq-range"
          type="range"
          min={6}
          max={94}
          value={Math.round(p)}
          aria-label="Comparer le chiffre seul et le chiffre sur Datlas"
          onChange={(e) => {
            prise.current = true;
            setP(Number(e.target.value));
          }}
        />
      </div>

      <ol className="pq-engagements">
        <li>
          <b>Sourcé</b>
          <span>Chaque chiffre porte sa source et sa date. Une année non publiée reste vide, jamais estimée en douce.</span>
        </li>
        <li>
          <b>Comparable</b>
          <span>Plus de 200 pays sur la même échelle, de 1960 à aujourd&apos;hui, à mettre côte à côte en deux gestes.</span>
        </li>
        <li>
          <b>Expliqué</b>
          <span>Le contexte d&apos;abord, l&apos;interprétation ensuite : ce que le chiffre dit, et ce qu&apos;il ne dit pas.</span>
        </li>
      </ol>
    </section>
  );
}
