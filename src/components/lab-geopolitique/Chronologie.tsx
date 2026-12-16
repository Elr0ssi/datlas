"use client";

import Link from "next/link";
import { useState } from "react";
import { TYPES, type Chronologie as Chrono, type TypeEvenement } from "./chronologies";
import styles from "./geopolitique.module.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA CHRONOLOGIE INTERACTIVE

   Tous les événements sont dans le HTML rendu par le serveur (lisibles et indexables) ;
   le choix du conflit et le filtre par nature ne font que masquer (attribut hidden).
   ═══════════════════════════════════════════════════════════════════════════ */

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function dateLisible(d: string, precision: "jour" | "mois" | "annee") {
  const [a, m, j] = d.split("-");
  if (precision === "jour") return `${Number(j) === 1 ? "1er" : Number(j)} ${MOIS[Number(m) - 1]} ${a}`;
  if (precision === "mois") return `${MOIS[Number(m) - 1]} ${a}`;
  return `année ${a}`;
}

export function Chronologie({ chronologies, fiches }: { chronologies: Chrono[]; fiches: Record<string, string> }) {
  const [id, setId] = useState(chronologies[0].id);
  const [filtre, setFiltre] = useState<TypeEvenement | "tous">("tous");

  return (
    <div className={styles.chrono}>
      <div className={styles.chronoBarre}>
        <div className={styles.orgs} role="tablist" aria-label="Choisir un conflit">
          {chronologies.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`onglet-${c.id}`}
              aria-controls={`chrono-${c.id}`}
              aria-selected={c.id === id}
              className={c.id === id ? `${styles.org} ${styles.orgOn}` : styles.org}
              onClick={() => setId(c.id)}
            >
              {c.nom}
            </button>
          ))}
        </div>
        <div className={styles.filtres} role="group" aria-label="Filtrer par nature de l'information">
          {(["tous", ...Object.keys(TYPES)] as (TypeEvenement | "tous")[]).map((t) => (
            <button key={t} type="button" aria-pressed={filtre === t} className={filtre === t ? `${styles.filtre} ${styles.filtreOn}` : styles.filtre} onClick={() => setFiltre(t)}>
              {t !== "tous" && <i style={{ background: TYPES[t].couleur }} aria-hidden="true" />}
              {t === "tous" ? "Tout" : TYPES[t].court}
            </button>
          ))}
        </div>
      </div>

      {chronologies.map((c) => (
        <section key={c.id} id={`chrono-${c.id}`} role="tabpanel" aria-labelledby={`onglet-${c.id}`} hidden={c.id !== id} className={styles.chronoPanneau}>
          <h3 className={styles.h3}>{c.nom}</h3>
          <p className={styles.note}>
            Fiche correspondante de l&apos;inventaire Datlas : <Link href="/conflits">{c.fiche} · {fiches[c.fiche] ?? "?"}</Link> · conflit UCDP n° {c.ucdp}.
          </p>
          <ol className={styles.frise}>
            {c.evenements.map((e) => (
              <li key={e.date + e.titre} hidden={filtre !== "tous" && filtre !== e.type} className={styles.evt} style={{ ["--teinte" as string]: TYPES[e.type].couleur }}>
                <time dateTime={e.date} className={styles.evtDate}>{dateLisible(e.date, e.precision)}</time>
                <span className={styles.evtType}>{TYPES[e.type].libelle}</span>
                <p className={styles.evtTitre}>{e.titre}</p>
                <p className={styles.evtDetail}>{e.detail}</p>
                <p className={styles.source}>
                  Source : <a href={e.source.url} target="_blank" rel="noopener noreferrer">{e.source.libelle}</a>
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
