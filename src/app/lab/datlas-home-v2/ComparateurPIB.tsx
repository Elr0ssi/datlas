"use client";

import { ArrowUpRight, Crosshair } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { couleursPIB, type Comparaison, type PaysCompare } from "./config";
import styles from "./home.module.css";
import s from "./comparateur.module.css";

const MAX_PAYS = 3;

export function ComparateurPIB({ index, pays, changer }: {
  index: number;
  pays: PaysCompare[];
  changer: (next: Pick<Comparaison, "selection" | "cible">) => void;
}) {
  const [choix, setChoix] = useState<Pick<Comparaison, "selection" | "cible">>({
    selection: pays.slice(0, 2).map(p => p.nom), cible: null,
  });
  const lignes = choix.selection.flatMap(nom => pays.find(p => p.nom === nom) ?? []);
  const max = Math.max(1, ...lignes.map(p => p.valeur));
  function modifier(selection: string[], cible: string | null) {
    const next = { selection, cible };
    setChoix(next);
    changer(next);
  }
  function toggle(nom: string) {
    if (choix.selection.includes(nom)) {
      if (choix.selection.length <= 1) return;
      const selection = choix.selection.filter(n => n !== nom);
      modifier(selection, choix.cible === nom ? selection[selection.length - 1] : choix.cible);
    } else if (choix.selection.length < MAX_PAYS) {
      modifier([...choix.selection, nom], nom);
    }
  }

  return <article data-chapter={index} data-step="compare" className={`${styles.chapter} ${s.scene}`} inert>
    <h2 className="ax-h1">Comparer les PIB</h2>
    <p id="aide-comparateur" className={s.aide}>Choisis jusqu’à trois pays. Clique sur une ligne pour le voir sur le globe.</p>
    <div role="group" aria-label="Pays à comparer" aria-describedby="aide-comparateur" className={s.choix}>
      {pays.map(p => {
        const rang = choix.selection.indexOf(p.nom);
        const actif = rang >= 0;
        return <button key={p.nom} type="button" aria-pressed={actif} onClick={() => toggle(p.nom)}
          disabled={actif ? choix.selection.length === 1 : choix.selection.length >= MAX_PAYS}
          style={{ "--pays-color": couleursPIB[rang] } as CSSProperties}>{p.fr}</button>;
      })}
    </div>
    <ol className={s.lignes} aria-label="PIB des pays sélectionnés">
      {lignes.map((p, i) => <li key={p.nom} style={{ "--pays-color": couleursPIB[i], "--part": p.valeur / max } as CSSProperties}>
        <button type="button" aria-label={`Voir ${p.fr} sur le globe`} aria-pressed={choix.cible === p.nom}
          onClick={() => modifier(choix.selection, p.nom)}>
          <Crosshair size={15} aria-hidden="true"/><span>{p.fr}</span><b>{p.texte}</b><small>{p.annee}</small>
        </button>
      </li>)}
    </ol>
    <p className={s.source}>PIB nominal · Banque mondiale / FMI
      <Link href="/comparer" prefetch={false}>Comparateur complet <ArrowUpRight size={13} aria-hidden="true"/></Link>
    </p>
    <p className="sr-only" aria-live="polite">{choix.cible ? `Globe centré sur ${pays.find(p => p.nom === choix.cible)?.fr}.` : ""}</p>
  </article>;
}
