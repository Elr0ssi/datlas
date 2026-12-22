"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { projectionCompteurDemo, SOURCE_COMPTEUR_DEMO } from "@/data/demographie/compteurMonde";
import { SceneAccueil } from "./ScenesAccueil";
import "./accueil-temps-reel.css";

const formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const formatDate = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

function nombre(n: number | null) {
  return n === null ? "—" : formatNombre.format(Math.floor(n));
}

export function SceneTempsReel({ pib }: { pib?: { total: number; n: number; annee: number } }) {
  const contenu = useRef<HTMLDivElement>(null);
  const [temps, setTemps] = useState<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let visible = true;
    const actualiser = () => setTemps(Date.now());
    const synchroniser = () => {
      clearInterval(timer);
      timer = undefined;
      if (visible && !document.hidden) {
        actualiser();
        timer = setInterval(actualiser, 1000);
      }
    };
    actualiser();
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entree]) => {
      visible = entree.isIntersecting;
      synchroniser();
    }) : null;
    if (contenu.current) observer?.observe(contenu.current);
    document.addEventListener("visibilitychange", synchroniser);
    synchroniser();
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", synchroniser);
    };
  }, []);

  const projection = temps === null ? null : projectionCompteurDemo(temps);
  const anime = projection?.anime === true && temps !== null;
  const population = anime
    ? projection.population + projection.populationParSeconde * (temps - projection.departPopulation) / 1000
    : projection?.population ?? null;
  const naissances = anime ? projection.naissancesParSeconde * (temps - projection.debut) / 1000 : null;
  const deces = anime ? projection.decesParSeconde * (temps - projection.debut) / 1000 : null;
  const pibValide = !!pib && pib.total > 0 && Number.isFinite(pib.total) && pib.n > 0;
  const anneeCourante = temps === null ? null : new Date(temps).getUTCFullYear();
  const debutAnnee = anneeCourante === null ? 0 : Date.UTC(anneeCourante, 0, 1);
  const finAnnee = anneeCourante === null ? 0 : Date.UTC(anneeCourante + 1, 0, 1);
  const pibCumule = pibValide && temps !== null && pib
    ? pib.total * (temps - debutAnnee) / (finAnnee - debutAnnee)
    : null;
  const depuis = anime ? `Depuis le 1er janvier ${projection.annee} (UTC)` : "Période non disponible";

  return <SceneAccueil id="temps-reel-accueil" classe="ax-live-scene">
    <div className="ax-live-inner" ref={contenu}>
      <div className="ax-live-heading">
        <div>
          <h2 id="temps-reel-accueil-titre" className="ax-h2">Données en temps réel.</h2>
          <p>Population et activité économique : des ordres de grandeur qui évoluent à chaque instant.</p>
        </div>
        <span className="ax-live-status"><i aria-hidden="true"/>{anime ? "Projection en cours" : "Projection ONU"}</span>
      </div>
      <dl className={`ax-live-grid${pibValide ? " ax-live-grid-quatre" : ""}`}>
        <div className="ax-live-tile ax-live-population">
          <dt>Population mondiale</dt>
          <dd>{nombre(population)}</dd>
          <small>{anime ? "Estimation à cet instant" : projection?.annee ? `Projection au 1er juillet ${projection.annee}` : "Estimation ONU"}</small>
        </div>
        {pibValide && pib && <div className="ax-live-tile ax-live-pib">
          <dt>PIB cumulé · simulation</dt>
          <dd>{pibCumule === null ? "—" : (Math.floor(pibCumule * 1e3) / 1e3).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} <span>Md $</span></dd>
          <small>{anneeCourante === null ? "Depuis le 1er janvier (UTC)" : `Depuis le 1er janvier ${anneeCourante} (UTC)`}</small>
          <small>Rythme nominal {pib.annee} · {pib.n} pays couverts</small>
        </div>}
        <div className="ax-live-tile">
          <dt>Naissances</dt>
          <dd>{nombre(naissances)}</dd>
          <small>{depuis}</small>
        </div>
        <div className="ax-live-tile">
          <dt>Décès</dt>
          <dd>{nombre(deces)}</dd>
          <small>{depuis}</small>
        </div>
      </dl>
      <footer className="ax-live-source">
        <p>Projections démographiques ONU interpolées (scénario médian).
          {pibValide && <> PIB simulé au rythme nominal annuel des pays couverts (Banque mondiale / FMI).</>}
          {" "}Ni mesure en direct ni prévision.
          {anime && temps !== null && <> · {formatDate.format(temps)}</>}
        </p>
        <div className="ax-live-liens"><a href={SOURCE_COMPTEUR_DEMO}>ONU · WPP 2024 <ArrowUpRight size={14} aria-hidden="true"/></a>
          {pibValide&&<a href="/sources">Sources économiques <ArrowUpRight size={14} aria-hidden="true"/></a>}</div>
      </footer>
    </div>
  </SceneAccueil>;
}
