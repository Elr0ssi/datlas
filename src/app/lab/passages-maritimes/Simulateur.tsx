"use client";

import { useId, useState } from "react";
import type { ResumePortWatch } from "./portwatch";
import { SOURCES, type SourceId } from "./sources";
import styles from "./lab.module.css";

/* Simulateur pédagogique : toutes les hypothèses sont visibles et modifiables.
   Il ne prévoit rien : il applique une formule simple à des paramètres sourcés. */

type Cas = {
  id: string;
  passage: string;
  libelle: string;
  alternative: string;
  /** Distance supplémentaire publiée (milles nautiques) ou, à défaut, jours supplémentaires publiés. */
  dMilles?: number;
  dJours?: number;
  vitesse?: number;
  sourceDetour: SourceId;
  detourTexte: string;
  anneeBase: string;
  anneeObservee: string;
};

const CAS: Cas[] = [
  {
    id: "suez", passage: "suez", libelle: "Canal de Suez", alternative: "cap de Bonne-Espérance",
    dMilles: 3200, vitesse: 16, sourceDetour: "pemp",
    detourTexte: "Shanghai–Rotterdam : 13 800 − 10 600 = 3 200 milles nautiques de plus par le Cap, à 16 nœuds",
    anneeBase: "2023", anneeObservee: "2024",
  },
  {
    id: "bab-el-mandeb", passage: "bab-el-mandeb", libelle: "Détroit de Bab el-Mandeb", alternative: "cap de Bonne-Espérance",
    dMilles: 3200, vitesse: 16, sourceDetour: "pemp",
    detourTexte: "même détour que pour Suez (route Asie–Europe), 3 200 milles nautiques à 16 nœuds",
    anneeBase: "2023", anneeObservee: "2024",
  },
  {
    id: "panama", passage: "panama", libelle: "Canal de Panama", alternative: "cap de Bonne-Espérance (méthanier Golfe du Mexique → Japon)",
    dJours: 14, sourceDetour: "eiaPanama2016",
    detourTexte: "34 jours par le Cap contre 20 par Panama ; distance non publiée par la source",
    anneeBase: "2022", anneeObservee: "2024",
  },
];

const nf = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });

export function Simulateur({ portwatch }: { portwatch: Record<string, ResumePortWatch | null> }) {
  const id = useId();
  const [casId, setCasId] = useState(CAS[0].id);
  const cas = CAS.find((c) => c.id === casId)!;
  const pw = portwatch[cas.passage];
  const annees = pw ? Object.entries(pw.parAn).filter(([, v]) => v !== null) : [];
  const [annee, setAnnee] = useState(cas.anneeBase);
  const [part, setPart] = useState(50);
  const [vitesse, setVitesse] = useState(cas.vitesse ?? 16);
  const [milles, setMilles] = useState(cas.dMilles ?? 0);

  const choisirCas = (nouveau: string) => {
    const c = CAS.find((x) => x.id === nouveau)!;
    setCasId(nouveau);
    setAnnee(c.anneeBase);
    setVitesse(c.vitesse ?? 16);
    setMilles(c.dMilles ?? 0);
  };

  const N = pw?.parAn[annee] ?? null;
  const p = part / 100;
  const parDistance = cas.dMilles !== undefined;
  const dJours = parDistance ? milles / (24 * vitesse) : cas.dJours!;
  const deroutes = N === null ? null : N * p;
  const naviresJours = deroutes === null ? null : deroutes * dJours;
  const millesJour = deroutes === null || !parDistance ? null : deroutes * milles;
  const base = pw?.parAn[cas.anneeBase] ?? null, obs = pw?.parAn[cas.anneeObservee] ?? null;
  const baisse = base && obs !== null ? (1 - obs / base) * 100 : null;

  return (
    <section className={styles.bloc} aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>Simulateur pédagogique de perturbation</h2>
      <p className={styles.note}>
        Un exercice de raisonnement, pas une prévision : il ignore les files d&apos;attente, les escales, les changements de vitesse,
        la taille des navires et les reports vers d&apos;autres modes de transport.
      </p>
      <div className={styles.simu}>
        <div className={styles.simuEntrees}>
          <label>Passage perturbé
            <select value={casId} onChange={(e) => choisirCas(e.target.value)}>
              {CAS.map((c) => <option key={c.id} value={c.id}>{c.libelle}</option>)}
            </select>
          </label>
          <label>Trafic de référence (PortWatch, moyenne annuelle)
            <select value={annee} onChange={(e) => setAnnee(e.target.value)}>
              {annees.map(([a, v]) => <option key={a} value={a}>{a} — {nf(v as number)} navires/jour</option>)}
            </select>
          </label>
          <label>Part des navires déroutés : <output>{part} %</output>
            <input type="range" min={0} max={100} step={5} value={part} onChange={(e) => setPart(Number(e.target.value))} />
          </label>
          {parDistance ? (
            <>
              <label>Distance supplémentaire (milles nautiques)
                <input type="number" min={0} max={20000} step={100} value={milles} onChange={(e) => setMilles(Math.max(0, Number(e.target.value)))} />
              </label>
              <label>Vitesse (nœuds)
                <input type="number" min={6} max={25} step={1} value={vitesse} onChange={(e) => setVitesse(Math.min(25, Math.max(6, Number(e.target.value))))} />
              </label>
            </>
          ) : (
            <p className={styles.note}>Jours supplémentaires par navire : <strong>{cas.dJours}</strong> (durées publiées ; la distance n&apos;est pas publiée par la source).</p>
          )}
          <p className={styles.note}>
            Détour vers {cas.alternative} : {cas.detourTexte} — <a href={SOURCES[cas.sourceDetour].url} target="_blank" rel="noopener">{SOURCES[cas.sourceDetour].organisme}</a>.
          </p>
        </div>
        <div className={styles.simuSorties} aria-live="polite">
          <dl>
            <div><dt>Jours supplémentaires par navire dérouté</dt><dd>{nf(dJours)}</dd></div>
            <div><dt>Navires déroutés par jour</dt><dd>{deroutes === null ? "n.d." : nf(deroutes)}</dd></div>
            <div><dt>Navires-jours de mer supplémentaires, chaque jour</dt><dd>{naviresJours === null ? "n.d." : nf(naviresJours, 0)}</dd></div>
            <div><dt>Milles nautiques supplémentaires, chaque jour</dt><dd>{millesJour === null ? "n.d." : nf(millesJour, 0)}</dd></div>
          </dl>
          <p className={styles.formule}>
            {parDistance ? <>Δj = ΔD ÷ (24 × v) = {nf(milles, 0)} ÷ (24 × {vitesse}) = {nf(dJours)} j<br /></> : null}
            n = N × p = {N === null ? "n.d." : nf(N)} × {nf(p, 2)} = {deroutes === null ? "n.d." : nf(deroutes)} navires/jour<br />
            navires-jours = n × Δj{naviresJours === null ? "" : ` = ${nf(naviresJours, 0)}`}
            {parDistance ? <><br />milles/jour = n × ΔD{millesJour === null ? "" : ` = ${nf(millesJour, 0)}`}</> : null}
          </p>
          <p className={styles.note}>
            En régime établi, « navires-jours supplémentaires chaque jour » ≈ nombre de navires qu&apos;il faut mobiliser en plus pour maintenir le même débit
            (loi de Little : stock = débit × durée).
          </p>
          {baisse !== null && (
            <p className={styles.observe}>
              Observé ({cas.libelle}) : le trafic est passé de {nf(base!)} navires/jour en {cas.anneeBase} à {nf(obs!)} en {cas.anneeObservee},
              soit {baisse >= 0 ? "−" : "+"}{nf(Math.abs(baisse), 0)} % (IMF PortWatch).
              <button type="button" onClick={() => setPart(Math.max(0, Math.min(100, Math.round(baisse / 5) * 5)))}>Utiliser cette part</button>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
