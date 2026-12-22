"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Odometre } from "@/components/concept/Roulement";
import { Lettres } from "@/components/concept/Lettres";
import "./donnees-cles.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LES DONNÉES CLÉS EN TEMPS RÉEL : TROIS PROPOSITIONS

   Les mêmes cinq compteurs (PIB mondial, dépenses militaires, médicales,
   éducatives, population), trois façons de les montrer. Dans les trois, le
   chiffre est presque invisible tant qu'on ne passe pas dessus :
     A · « Révélées » : des tuiles ; le chiffre fantôme se précise au survol.
     B · « Registre » : un grand livre ; un cache glisse et découvre le chiffre.
     C · « Lampe » : la section est dans la pénombre, une lampe suit le
         curseur et éclaire ce qu'elle touche.
   Sur un écran tactile, le survol est remplacé par la position : la tuile ou
   la ligne qui passe au milieu de l'écran se révèle.
   ═══════════════════════════════════════════════════════════════════════════ */

const AN_SECONDES = 365.2425 * 24 * 3600;
const EPOQUE_DEPENSES = Date.UTC(2026, 0, 1);

export type Variante = "A" | "B" | "C" | "D";

export interface Compteur {
  id: string;
  nom: string;
  note: string;
  base: number;
  parSeconde: number;
  depuis: number;
  dec: number;
  unite: string;
  mot: "dollars" | "habitants" | "personnes";
  lettresParSeconde: number;
  /** La phrase en toutes lettres, autour du montant (« Il y a … dans le monde »). */
  phrase: (montant: string) => string;
}

export function useCompteurs(pib: { total: number }, population: { total: number; parSeconde: number }): Compteur[] {
  const departAnnee = useMemo(() => {
    const t = new Date(new Date().getFullYear(), 0, 1).getTime();
    return typeof performance === "undefined" ? 0 : performance.now() - (Date.now() - t);
  }, []);
  const departDepenses = useMemo(() => (typeof performance === "undefined" ? 0 : performance.now() - (Date.now() - EPOQUE_DEPENSES)), []);
  return useMemo(() => {
  const rPib = pib.total / AN_SECONDES;
  return [
    { id: "pib", nom: "PIB mondial", note: "Produit intérieur brut du monde, depuis le 1er janvier", base: 0, parSeconde: rPib, depuis: departAnnee, dec: 3, unite: " Md $", mot: "dollars", lettresParSeconde: rPib * 1e9, phrase: (m) => `${m} produits dans le monde depuis le 1er janvier` },
    { id: "pop", nom: "Population mondiale", note: "Au rythme des naissances et des décès de l'année", base: population.total, parSeconde: population.parSeconde, depuis: departAnnee, dec: 0, unite: "", mot: "habitants", lettresParSeconde: population.parSeconde, phrase: (m) => `Il y a ${m} dans le monde` },
    { id: "mil", nom: "Dépenses militaires", note: "Dans le monde, depuis le 1er janvier 2026", base: 0, parSeconde: 55_160, depuis: departDepenses, dec: 0, unite: " $", mot: "dollars", lettresParSeconde: 55_160, phrase: (m) => `${m} dépensés pour les armées depuis le 1er janvier` },
    { id: "med", nom: "Dépenses médicales", note: "Dans le monde, depuis le 1er janvier 2026", base: 0, parSeconde: 200_130, depuis: departDepenses, dec: 0, unite: " $", mot: "dollars", lettresParSeconde: 200_130, phrase: (m) => `${m} dépensés pour la santé depuis le 1er janvier` },
    { id: "edu", nom: "Dépenses éducatives", note: "Dans le monde, depuis le 1er janvier 2026", base: 0, parSeconde: 132_610, depuis: departDepenses, dec: 0, unite: " $", mot: "dollars", lettresParSeconde: 132_610, phrase: (m) => `${m} dépensés pour l'éducation depuis le 1er janvier` },
  ];
  }, [pib.total, population.total, population.parSeconde, departAnnee, departDepenses]);
}

/** Sur un écran tactile : l'élément qui passe dans la bande du milieu de l'écran reçoit data-on. */
function useMilieu(racine: React.RefObject<HTMLElement | null>, selecteur: string) {
  useEffect(() => {
    const r = racine.current;
    if (!r || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => (e.target as HTMLElement).toggleAttribute("data-on", e.isIntersecting)),
      { rootMargin: "-38% 0px -38% 0px" },
    );
    r.querySelectorAll(selecteur).forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [racine, selecteur]);
}

/** « 8,36 milliards d'habitants » : deux décimales sous dix, une sous cent, aucune au-delà. */
function enMots(v: number, mot: string): string {
  const de = (m: string) => (/^[aeiouyh]/i.test(m) ? `d'${m}` : `de ${m}`);
  for (const [seuil, nom] of [[1e9, "milliards"], [1e6, "millions"]] as const) {
    if (Math.abs(v) >= seuil) {
      const x = v / seuil;
      const d = x < 10 ? 2 : x < 100 ? 1 : 0;
      return `${x.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d })} ${nom} ${de(mot)}`;
    }
  }
  return `${Math.round(v).toLocaleString("fr-FR")} ${mot}`;
}

/** La phrase suit le compteur à son rythme : une fois par seconde, sans repasser par React. */
export function Phrase({ c, className }: { c: Compteur; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const tic = () => {
      const v = c.base + c.lettresParSeconde * ((performance.now() - c.depuis) / 1000);
      el.textContent = c.phrase(enMots(v, c.mot));
      t = window.setTimeout(tic, 1000);
    };
    tic();
    return () => window.clearTimeout(t);
  }, [c]);
  return <span className={className} ref={ref} />;
}

export function Valeur({ c }: { c: Compteur }) {
  return <Odometre valeur={c.base} parSeconde={c.parSeconde} depuis={c.depuis} dec={c.dec} unite={c.unite} />;
}

/* ── A · Révélées ───────────────────────────────────────────────────────── */

function Revelees({ cs }: { cs: Compteur[] }) {
  const r = useRef<HTMLDivElement>(null);
  useMilieu(r, ".cle-a-t");
  return (
    <div className="cle-a" ref={r}>
      {cs.map((c, i) => (
        <div key={c.id} className={`cle-a-t${i < 2 ? " cle-a-grand" : ""}`} tabIndex={0}>
          <span className="cle-nom">{c.nom}</span>
          <span className="cle-a-v">
            <Valeur c={c} />
          </span>
          <Lettres className="cle-a-l" base={c.base} parSeconde={c.lettresParSeconde} depuis={c.depuis} mot={c.mot} />
          <span className="cle-note">{c.note}</span>
        </div>
      ))}
    </div>
  );
}

/* ── B · Registre ───────────────────────────────────────────────────────── */

function Registre({ cs }: { cs: Compteur[] }) {
  const r = useRef<HTMLOListElement>(null);
  useMilieu(r, ".cle-b-l");
  return (
    <ol className="cle-b" ref={r}>
      {cs.map((c, i) => (
        <li key={c.id} className="cle-b-l" tabIndex={0}>
          <span className="cle-b-i">{String(i + 1).padStart(2, "0")}</span>
          <span className="cle-b-n">
            <span className="cle-nom">{c.nom}</span>
            <span className="cle-note">{c.note}</span>
          </span>
          <span className="cle-b-v">
            <Valeur c={c} />
            <i className="cle-b-cache" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ── C · Lampe ──────────────────────────────────────────────────────────── */

function Lampe({ cs }: { cs: Compteur[] }) {
  const r = useRef<HTMLDivElement>(null);
  const [tactile, setTactile] = useState(false);
  useEffect(() => {
    const el = r.current;
    if (!el) return;
    if (window.matchMedia("(hover: none)").matches) {
      setTactile(true);
      return;
    }
    /* Chaque chiffre porte sa position dans la section : la lampe, définie pour toute la section, tombe au bon endroit sur chacun. */
    const place = () =>
      el.querySelectorAll<HTMLElement>(".cle-c-v").forEach((v) => {
        const b = el.getBoundingClientRect();
        const r = v.getBoundingClientRect();
        v.style.setProperty("--ox", `${r.left - b.left}px`);
        v.style.setProperty("--oy", `${r.top - b.top}px`);
      });
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    let f = 0;
    const bouge = (e: PointerEvent) => {
      cancelAnimationFrame(f);
      f = requestAnimationFrame(() => {
        const b = el.getBoundingClientRect();
        el.style.setProperty("--x", `${e.clientX - b.left}px`);
        el.style.setProperty("--y", `${e.clientY - b.top}px`);
        el.setAttribute("data-lampe", "1");
      });
    };
    const sort = () => el.removeAttribute("data-lampe");
    el.addEventListener("pointermove", bouge);
    el.addEventListener("pointerleave", sort);
    return () => {
      el.removeEventListener("pointermove", bouge);
      el.removeEventListener("pointerleave", sort);
      ro.disconnect();
      cancelAnimationFrame(f);
    };
  }, []);
  useMilieu(r, ".cle-c-t");
  return (
    <div className={`cle-c${tactile ? " cle-c-tactile" : ""}`} ref={r}>
      {cs.map((c) => (
        <div key={c.id} className="cle-c-t">
          <span className="cle-c-v">
            <Valeur c={c} />
          </span>
          <span className="cle-nom">{c.nom}</span>
          <Phrase c={c} className="cle-c-p" />
        </div>
      ))}
    </div>
  );
}

/** Chiffres lisibles en permanence : la révélation est décorative, pas une condition d'accès. */
function Cartes({ cs }: { cs: Compteur[] }) {
  return (
    <div className="cle-c">
      {cs.map(c => <div key={c.id} className="cle-c-t">
        <span className="cle-c-v"><Valeur c={c} /></span>
        <span className="cle-nom">{c.nom}</span>
        <Phrase c={c} className="cle-c-p" />
      </div>)}
    </div>
  );
}

/* ── D · Cadran ─────────────────────────────────────────────────────────────
   Un panneau nuit : à gauche, le cadran de l'année qui s'écoule (calculé sur
   la date du lecteur) ; à droite, les compteurs, leur rythme par seconde et
   leur montant en toutes lettres. */

const fr0 = (v: number) => Math.round(v).toLocaleString("fr-FR");

export function Annee() {
  const [t, setT] = useState<{ jour: number; part: number; an: number } | null>(null);
  useEffect(() => {
    const calc = () => {
      const n = new Date();
      const d = new Date(n.getFullYear(), 0, 1).getTime();
      const f = new Date(n.getFullYear() + 1, 0, 1).getTime();
      setT({ jour: Math.floor((n.getTime() - d) / 864e5) + 1, part: (n.getTime() - d) / (f - d), an: n.getFullYear() });
    };
    calc();
    const i = window.setInterval(calc, 60_000);
    return () => window.clearInterval(i);
  }, []);
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="cle-d-cadran">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="cle-d-piste" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="60" y1="8" x2="60" y2="12" transform={`rotate(${i * 30} 60 60)`} className="cle-d-mois" />
        ))}
        <circle cx="60" cy="60" r={r} className="cle-d-arc" style={{ strokeDasharray: c, strokeDashoffset: t ? c * (1 - t.part) : c }} />
      </svg>
      <div className="cle-d-centre">
        <b>{t ? `Jour ${t.jour}` : "\u00a0"}</b>
        <span>{t ? `${(t.part * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % de l'année ${t.an} écoulée` : "\u00a0"}</span>
      </div>
    </div>
  );
}

function Cadran({ cs }: { cs: Compteur[] }) {
  return (
    <div className="cle-d">
      <div className="cle-d-g">
        <p className="cle-d-intro">Chaque compteur avance au rythme mesuré pour l&apos;année, depuis le 1er janvier à minuit.</p>
        <Annee />
      </div>
      <ul className="cle-d-l">
        {cs.map((c, i) => (
          <li key={c.id} className="cle-d-t" style={{ "--i": i } as React.CSSProperties}>
            <div className="cle-d-h">
              <span className="cle-nom">{c.nom}</span>
              <span className="cle-d-rythme">
                <i aria-hidden="true" /> +{c.mot === "habitants" ? fr0(c.parSeconde) : fr0(c.lettresParSeconde)} {c.mot === "habitants" ? "hab." : "$"} / s
              </span>
            </div>
            <span className="cle-d-v">
              <Valeur c={c} />
            </span>
            <Phrase c={c} className="cle-d-p" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DonneesCles({
  pib,
  population,
  variante = "A",
  lisibles = false,
  titre = "Le monde, en ce moment",
  id = "direct",
}: {
  pib: { total: number };
  population: { total: number; parSeconde: number };
  variante?: Variante;
  lisibles?: boolean;
  titre?: string;
  id?: string;
}) {
  const cs = useCompteurs(pib, population);
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sec.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.setAttribute("data-vu", "1");
        io.disconnect();
      }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={sec} className={`ax-sec cle cle-${variante}`} id={id} aria-labelledby={`${id}-t`}>
      <div className="cle-tete">
        <p className="cle-sur">
          <i className="cle-pt" aria-hidden="true" /> En temps réel
        </p>
        <h2 id={`${id}-t`} className="ax-h2">
          {titre}
        </h2>
      </div>
      {variante === "A" ? <Revelees cs={cs} /> : variante === "B" ? <Registre cs={cs} /> : variante === "D" ? <Cadran cs={cs} /> : lisibles ? <Cartes cs={cs} /> : <Lampe cs={cs} />}
    </section>
  );
}
