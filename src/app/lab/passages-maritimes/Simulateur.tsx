"use client";
import { useId, useState } from "react";
import styles from "./lab.module.css";

const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export function Simulateur() {
  const id = useId();
  const [distance, setDistance] = useState(3200);
  const [vitesse, setVitesse] = useState(16);
  const jours = distance / (24 * vitesse);
  return <section className={styles.bloc} aria-labelledby={`${id}-titre`}>
    <h2 id={`${id}-titre`}>Simuler la durée d’un détour commercial</h2>
    <p className={styles.note}>Exemple pédagogique, pas une prévision. Le calcul ignore les escales, la météo et les files d’attente.</p>
    <div className={styles.simu}><div className={styles.simuEntrees}>
      <label>Distance supplémentaire (milles nautiques)<input type="number" min={0} max={20000} step={100} value={distance} onChange={e=>setDistance(Math.min(20000,Math.max(0,Number(e.target.value))))}/></label>
      <label>Vitesse (nœuds)<input type="number" min={6} max={25} step={1} value={vitesse} onChange={e=>setVitesse(Math.min(25,Math.max(6,Number(e.target.value))))}/></label>
    </div><p aria-live="polite"><strong>{nf.format(jours)} jour{jours>=2?"s":""}</strong> de navigation supplémentaire par navire.</p></div>
  </section>;
}
