"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, FileCheck2, Lightbulb, Scale } from "lucide-react";
import type { FichePays } from "@/data/concept/conceptGeo";
import "./pourquoi.css";

/* ═══════════════════════════════════════════════════════════════════════════
   POURQUOI DATLAS : L'ANATOMIE D'UN CHIFFRE

   Au centre, le chiffre tel qu'on le croise : seul. À l'entrée dans l'écran,
   quatre fils se tracent vers ce qui lui donne du sens : son poids, son rang,
   sa mise en perspective, sa source. Dessous, trois engagements illustrés.
   Tous les chiffres viennent des données du site (dette : INSEE ;
   classement : FMI).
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

  const zone = useRef<HTMLDivElement>(null);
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
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const notes = [
    { k: "Rapporté", v: `${nf(dette.ratio, 1)} % du PIB`, d: dette.periode },
    rang ? { k: "Comparé", v: `${rang.rang === 1 ? "1re" : `${rang.rang}e`} sur ${rang.n} pays`, d: `dette en % du PIB, ${annee}` } : null,
    { k: "Mis en perspective", v: `${nf(dette.deficit, 1)} Md€`, d: "de déficit public en 2025" },
    { k: "Sourcé", v: "INSEE", d: "comptes trimestriels ; FMI pour le classement" },
  ].filter((x): x is { k: string; v: string; d: string } => !!x);

  return (
    <section className="ax-sec pq" id="position" aria-labelledby="pq-t">
      <div className="pq-g">
        <div className="pq-texte">
          <p className="pq-sur">Pourquoi Datlas ?</p>
          <h2 id="pq-t" className="ax-h2">
            Un chiffre seul ne dit rien.
          </h2>
          <p className="pq-sous">Remis à sa place, il dit presque tout : son poids, son rang, sa date, sa source.</p>
          <a className="pq-cta" href="/pays/france/dette-publique">
            Lire l&apos;analyse complète <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>

        <div className={`pq-ana${vu ? " pq-vu" : ""}`} ref={zone}>
          <svg className="pq-fils" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {notes.map((_, i) => {
              const x = i % 2 ? 84 : 16;
              const y = i < 2 ? 14 : 86;
              return <path key={i} d={`M50 50 Q${(50 + x) / 2} ${y < 50 ? 50 : 50} ${x} ${y}`} pathLength={1} style={{ "--i": i } as React.CSSProperties} />;
            })}
          </svg>
          <div className="pq-coeur">
            <span className="pq-coeur-l">Dette publique de la France</span>
            <b>
              {nf(dette.montant)} <small>Md€</small>
            </b>
          </div>
          <ul className="pq-notes">
            {notes.map((n, i) => (
              <li key={n.k} className={`pq-note pq-note-${i}`} style={{ "--i": i } as React.CSSProperties}>
                <span className="pq-note-k">{n.k}</span>
                <b>{n.v}</b>
                <span className="pq-note-d">{n.d}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ol className="pq-engagements">
        <li>
          <span className="pq-ic"><FileCheck2 size={22} aria-hidden="true" /></span>
          <b>Sourcé</b>
          <span>Chaque chiffre porte sa source et sa date. Une année non publiée reste vide, jamais estimée en douce.</span>
        </li>
        <li>
          <span className="pq-ic"><Scale size={22} aria-hidden="true" /></span>
          <b>Comparable</b>
          <span>Plus de 200 pays sur la même échelle, de 1960 à aujourd&apos;hui, à mettre côte à côte en deux gestes.</span>
        </li>
        <li>
          <span className="pq-ic"><Lightbulb size={22} aria-hidden="true" /></span>
          <b>Expliqué</b>
          <span>Le contexte d&apos;abord, l&apos;interprétation ensuite : ce que le chiffre dit, et ce qu&apos;il ne dit pas.</span>
        </li>
      </ol>
    </section>
  );
}
