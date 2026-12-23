"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Odometre } from "@/components/concept/Roulement";
import { projectionCompteurDemo } from "@/data/demographie/compteurMonde";
import { Annee, Phrase, Valeur, useCompteurs, type Compteur } from "./DonneesCles";
import "./temps-reel.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LE MONDE, EN CE MOMENT (accueil)

   Un seul écran. À gauche, le cadran de l'année. À droite, trois compteurs à
   la fois : le PIB, la population et les décès ; puis, au défilement, ils
   tournent comme les feuilles d'un calendrier et laissent la place aux
   dépenses militaires, médicales et éducatives. La section reste épinglée le
   temps de ce changement de page.
   Décès : ONU, World Population Prospects 2024 (variante médiane).
   ═══════════════════════════════════════════════════════════════════════════ */

const fr = (v: number, d = 0) => v.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });

/** Les décès de l'année et ceux du jour, au rythme annuel publié par l'ONU. */
function useDeces() {
  const [d, setD] = useState<{ parSeconde: number; annee: number; jour: number } | null>(null);
  useEffect(() => {
    const p = projectionCompteurDemo(Date.now());
    if (!p.anime) return;
    const minuit = new Date();
    minuit.setHours(0, 0, 0, 0);
    const vers = (t: number) => performance.now() - (Date.now() - t);
    setD({ parSeconde: p.decesParSeconde, annee: vers(p.debut), jour: vers(minuit.getTime()) });
  }, []);
  return d;
}

function Ligne({ c, i, rythme, children }: { c: Compteur; i: number; rythme: string; children?: React.ReactNode }) {
  return (
    <li className="tr-l" style={{ "--i": i } as React.CSSProperties}>
      <div className="tr-h">
        <span className="tr-nom">{c.nom}</span>
        <span className="tr-rythme">{rythme}</span>
      </div>
      <div className="tr-vs">
        <span className="tr-v">
          <Valeur c={c} />
        </span>
        {children}
      </div>
      <Phrase c={c} className="tr-p" />
    </li>
  );
}

export function TempsReel({ pib, population }: { pib: { total: number }; population: { total: number; parSeconde: number } }) {
  const cs = useCompteurs(pib, population);
  const deces = useDeces();
  const piste = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);

  const decesC: Compteur | null = useMemo(
    () =>
      deces && {
        id: "deces",
        nom: "Décès",
        note: "Depuis le 1er janvier",
        base: 0,
        parSeconde: deces.parSeconde,
        depuis: deces.annee,
        dec: 0,
        unite: "",
        mot: "personnes",
        lettresParSeconde: deces.parSeconde,
        phrase: (m) => `${m} décédées dans le monde depuis le 1er janvier`,
      },
    [deces],
  );

  /* La page tourne à mi-course de la piste épinglée. */
  useEffect(() => {
    const el = piste.current;
    if (!el) return;
    let raf = 0;
    const lire = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const course = r.height - window.innerHeight;
      const p = course > 0 ? -r.top / course : 0;
      setPage(p > 0.45 ? 1 : 0);
    };
    const surScroll = () => {
      if (!raf) raf = requestAnimationFrame(lire);
    };
    lire();
    window.addEventListener("scroll", surScroll, { passive: true });
    window.addEventListener("resize", surScroll);
    return () => {
      window.removeEventListener("scroll", surScroll);
      window.removeEventListener("resize", surScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const [cPib, cPop, cMil, cMed, cEdu] = cs;
  const dollars = (c: Compteur) => `+${fr(c.lettresParSeconde)} $ / s`;

  return (
    <div className="tr-piste" ref={piste}>
      <section className="ax-sec tr" id="temps-reel-accueil" aria-labelledby="temps-reel-t" data-page={page}>
        <div className="tr-panneau">
          <div className="tr-g">
            <h2 id="temps-reel-t" className="ax-h2">
              Le monde en temps réel
            </h2>
            <p className="tr-intro">Chaque compteur avance au rythme mesuré pour l&apos;année, depuis le 1er janvier à minuit.</p>
            <Annee />
            <ol className="tr-onglets" aria-hidden="true">
              <li data-on={page === 0 || undefined}>Le monde</li>
              <li data-on={page === 1 || undefined}>Les dépenses</li>
            </ol>
          </div>
          <div className="tr-scene">
            <ul className="tr-page tr-p0" aria-label="Le monde">
              <Ligne c={cPib} i={0} rythme={dollars(cPib)} />
              <Ligne c={cPop} i={1} rythme={`+${fr(cPop.parSeconde)} hab. / s`} />
              {decesC && deces && (
                <Ligne c={decesC} i={2} rythme={`${fr(deces.parSeconde, 1)} / s`}>
                  <span className="tr-jour">
                    <small>Aujourd&apos;hui</small>
                    <Odometre valeur={0} parSeconde={deces.parSeconde} depuis={deces.jour} dec={0} unite="" />
                  </span>
                </Ligne>
              )}
            </ul>
            <ul className="tr-page tr-p1" aria-label="Les dépenses">
              <Ligne c={cMil} i={0} rythme={dollars(cMil)} />
              <Ligne c={cMed} i={1} rythme={dollars(cMed)} />
              <Ligne c={cEdu} i={2} rythme={dollars(cEdu)} />
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
