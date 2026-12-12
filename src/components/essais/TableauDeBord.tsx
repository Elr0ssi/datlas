"use client";
import type * as GeoJSON from "geojson";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Banknote, Briefcase, Flame, Landmark, Scale, Users } from "lucide-react";
import { EnTete, Pied } from "@/components/concept/pieces";
import { GlobeCompact, type InfoBulle } from "@/components/explorer/GlobeCompact";
import type { Coloration, GlobeExplorerHandle } from "@/components/explorer/GlobeExplorer";
import { vueDePays } from "@/components/explorer/vues";
import type { FichePays } from "@/data/concept/conceptGeo";
import "@/components/concept/concept.css";
import "./tableau.css";

/* ═══════════════════════════════════════════════════════════════════════════
   ESSAI : LE TABLEAU DE BORD EN ORBITE

   Le globe au centre ; autour, six cartes d'indicateurs qui gravitent
   lentement. Survoler une carte l'arrête et l'agrandit ; la choisir recolore
   le globe. Un pays survolé donne ses chiffres ; choisi, il passe en fiche
   et ses valeurs remplacent celles du monde sur toutes les cartes.
   Données : Banque mondiale et FMI (dernière année publiée), ONU pour la population.
   ═══════════════════════════════════════════════════════════════════════════ */

type Cle = "pib" | "pibHab" | "population" | "dette" | "inflation" | "chomage";

const INDICS: { cle: Cle; label: string; icone: typeof Landmark; unite: (v: number) => string; rampe: string[]; sens: "haut" | "bas" }[] = [
  { cle: "pib", label: "PIB", icone: Landmark, unite: (v) => (v >= 1000 ? `${nf(v / 1000, 1)} T$` : `${nf(v, v >= 10 ? 0 : 1)} Md$`), rampe: ["#ede9fe", "#c4b5fd", "#a78bfa", "#8b5cf6", "#6d28d9", "#4c1d95"], sens: "haut" },
  { cle: "pibHab", label: "PIB par habitant", icone: Banknote, unite: (v) => `${nf(v)} $`, rampe: ["#e0f2fe", "#bae6fd", "#7dd3fc", "#38bdf8", "#0284c7", "#075985"], sens: "haut" },
  { cle: "population", label: "Population", icone: Users, unite: (v) => (v >= 1000 ? `${nf(v / 1000, 2)} Md` : `${nf(v, v >= 10 ? 0 : 1)} M`), rampe: ["#dcfce7", "#a7f3d0", "#6ee7b7", "#34d399", "#10b981", "#047857"], sens: "haut" },
  { cle: "dette", label: "Dette publique", icone: Scale, unite: (v) => `${nf(v, 1)} % du PIB`, rampe: ["#fef3c7", "#fde68a", "#fcd34d", "#f59e0b", "#d97706", "#92400e"], sens: "bas" },
  { cle: "inflation", label: "Inflation", icone: Flame, unite: (v) => `${nf(v, 1)} %`, rampe: ["#ffe4e6", "#fecdd3", "#fda4af", "#fb7185", "#e11d48", "#9f1239"], sens: "bas" },
  { cle: "chomage", label: "Chômage", icone: Briefcase, unite: (v) => `${nf(v, 1)} %`, rampe: ["#f1f5f9", "#cbd5e1", "#94a3b8", "#64748b", "#475569", "#1e293b"], sens: "bas" },
];

function nf(v: number, d = 0) {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
const LOG: Cle[] = ["pib", "population", "pibHab"];

export function TableauDeBord({ donnees, annee }: { donnees: Record<string, FichePays>; annee: number }) {
  const [cle, setCle] = useState<Cle>("pib");
  const [choisi, setChoisi] = useState<string | null>(null);
  const ind = INDICS.find((i) => i.cle === cle)!;

  /* Pour chaque indicateur : le classement, la médiane et le premier. */
  const stats = useMemo(() => {
    const out = {} as Record<Cle, { liste: [string, number][]; mediane: number; min: number; max: number }>;
    for (const i of INDICS) {
      const liste = Object.entries(donnees)
        .map(([n, d]) => [n, d[i.cle]] as [string, number | null | undefined])
        .filter((x): x is [string, number] => typeof x[1] === "number" && Number.isFinite(x[1]))
        .sort((a, b) => b[1] - a[1]);
      const vals = liste.map((x) => x[1]);
      out[i.cle] = { liste, mediane: vals[Math.floor(vals.length / 2)] ?? 0, min: vals[vals.length - 1] ?? 0, max: vals[0] ?? 1 };
    }
    return out;
  }, [donnees]);

  const [geo, setGeo] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => {
    fetch("/geo/ne_50m_countries.simplified.geojson")
      .then((r) => r.json())
      .then(setGeo)
      .catch(() => {});
  }, []);
  const [nuit, setNuit] = useState(false);
  useEffect(() => {
    const lit = () => setNuit(document.documentElement.dataset.concept !== "clair");
    lit();
    const o = new MutationObserver(lit);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-concept"] });
    return () => o.disconnect();
  }, []);

  const colorations = useMemo<Coloration[]>(() => {
    if (!geo) return [];
    const st = stats[cle];
    const t = (v: number) => {
      if (LOG.includes(cle)) return (Math.log10(Math.max(v, 0.01)) - Math.log10(Math.max(st.min, 0.01))) / (Math.log10(st.max) - Math.log10(Math.max(st.min, 0.01)));
      /* Les taux : écrêtés au 95e centile, pour qu'un pays en hyperinflation n'écrase pas les autres. */
      const haut = st.liste[Math.floor(st.liste.length * 0.05)]?.[1] ?? st.max;
      return Math.max(0, v) / Math.max(1e-9, haut);
    };
    return geo.features.map((f) => {
      const nom = (f.properties as { name: string }).name;
      const v = donnees[nom]?.[cle];
      if (typeof v !== "number" || !Number.isFinite(v)) return { nom, couleur: "#8b8fa3", opacite: 0.14 };
      const k = Math.round(Math.max(0, Math.min(1, t(v))) * (ind.rampe.length - 1));
      return { nom, couleur: ind.rampe[k], opacite: choisi ? (nom === choisi ? 0.95 : 0.45) : 0.86 };
    });
  }, [geo, stats, cle, donnees, ind, choisi]);

  const infoBulle = useCallback(
    (nom: string): InfoBulle | null => {
      const d = donnees[nom];
      if (!d) return null;
      const v = d[cle];
      const rang = stats[cle].liste.findIndex((x) => x[0] === nom) + 1;
      return { titre: d.fr, ligne: typeof v === "number" ? `${ind.label} : ${ind.unite(v)}${rang ? ` · ${rang === 1 ? "1er" : `${rang}e`}` : ""}` : `${ind.label} : non publié` };
    },
    [donnees, cle, stats, ind],
  );

  const globe = useRef<GlobeExplorerHandle>(null);
  const vue = useMemo(() => (geo && choisi ? vueDePays(geo, [choisi]) : null), [geo, choisi]);
  const contours = useMemo(() => (choisi ? [choisi] : []), [choisi]);
  const fiche = choisi ? donnees[choisi] : null;

  return (
    <div className="cg tb">
      <EnTete />
      <main className="tb-col">
        <header className="tb-tete">
          <p className="tb-essai">Version d&apos;essai</p>
          <h1>Le monde, en un coup d&apos;œil</h1>
          <p>
            {fiche ? (
              <>
                <b>{fiche.fr}</b> : touchez une carte pour changer d&apos;indicateur, ou{" "}
                <button type="button" className="tb-lien" onClick={() => setChoisi(null)}>
                  revenez au monde
                </button>
                .
              </>
            ) : (
              <>Choisissez un indicateur, survolez un pays, cliquez pour sa fiche. Données {annee}.</>
            )}
          </p>
        </header>

        <div className="tb-systeme">
          <div className="tb-globe">
            <GlobeCompact ref={globe} geo={geo} nuit={nuit} colorations={colorations} contours={contours} vue={vue} infoBulle={infoBulle} onPays={setChoisi} className="tb-gc" />
          </div>

          <ul className="tb-orbite" aria-label="Indicateurs">
            {INDICS.map((i, k) => {
              const Ic = i.icone;
              const st = stats[i.cle];
              const v = fiche ? fiche[i.cle] : null;
              const premier = st.liste[0];
              const rang = fiche ? st.liste.findIndex((x) => x[0] === choisi) + 1 : 0;
              return (
                <li key={i.cle} className={`tb-sat${i.cle === cle ? " tb-sat-on" : ""}`} style={{ "--k": k, "--n": INDICS.length } as React.CSSProperties}>
                  <button type="button" onClick={() => setCle(i.cle)} aria-pressed={i.cle === cle}>
                    <span className="tb-sat-i" style={{ background: i.rampe[4] }}>
                      <Ic size={15} aria-hidden="true" />
                    </span>
                    <span className="tb-sat-l">{i.label}</span>
                    {fiche ? (
                      <>
                        <b>{typeof v === "number" ? i.unite(v) : "n.p."}</b>
                        <small>{rang ? `${rang === 1 ? "1er" : `${rang}e`} sur ${st.liste.length}` : "non classé"}</small>
                      </>
                    ) : (
                      <>
                        <b>{premier ? i.unite(premier[1]) : "n.p."}</b>
                        <small>{premier ? `${donnees[premier[0]]?.fr} en tête · médiane ${i.unite(st.mediane)}` : ""}</small>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <section className="tb-podium" aria-label={`Les cinq premiers : ${ind.label}`}>
          <h2>
            {ind.label} : les cinq premiers <span>{annee}</span>
          </h2>
          <ol>
            {stats[cle].liste.slice(0, 5).map(([n, v], i) => (
              <li key={n}>
                <button type="button" onClick={() => setChoisi(n)} className={n === choisi ? "tb-on" : undefined}>
                  <span>{i + 1}</span>
                  {donnees[n]?.fr}
                  <b>{ind.unite(v)}</b>
                </button>
              </li>
            ))}
          </ol>
          <a className="tb-cta" href={cle === "population" ? "/demographie" : "/economie"}>
            Ouvrir le globe complet <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <p className="tb-source">Banque mondiale (WDI), FMI · ONU pour la population · {annee}</p>
        </section>
      </main>
      <Pied />
    </div>
  );
}
