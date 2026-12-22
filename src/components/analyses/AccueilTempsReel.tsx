"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Globe2, ChartNoAxesCombined, Baby, HeartPulse } from "lucide-react";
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

type Repere = { nom: string; valeur: string; note: string };

const formatArrondi = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 3 });

/** La lecture abrégée ne donne pas une précision supplémentaire à la projection. */
function lecture(n: number | null, mot: string) {
  if (n === null) return "—";
  const seuil = n >= 1e9 ? 1e9 : n >= 1e6 ? 1e6 : n >= 1e3 ? 1e3 : 1;
  const valeur = formatArrondi.format(n / seuil);
  const echelle = seuil === 1e9 ? (valeur === "1" ? "milliard" : "milliards") : seuil === 1e6 ? (valeur === "1" ? "million" : "millions") : seuil === 1e3 ? (valeur === "1" ? "millier" : "milliers") : "";
  return `≈ ${valeur}${echelle ? ` ${echelle} ${mot.startsWith("h") ? "d’" : "de "}` : " "}${mot}`;
}

export function SceneTempsReel({ pib, reperes = [], annee }: { pib?: { total: number; n: number; annee: number }; reperes?: Repere[]; annee?: number }) {
  const contenu = useRef<HTMLDivElement>(null);
  const piste = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const [temps, setTemps] = useState<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let visible = true;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    const actualiser = () => setTemps(Date.now());
    const synchroniser = () => {
      clearInterval(timer);
      timer = undefined;
      if (visible && !document.hidden) {
        actualiser();
        timer = setInterval(actualiser, reduit.matches ? 1000 : 66);
      }
    };
    actualiser();
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entree]) => {
      visible = entree.isIntersecting;
      synchroniser();
    }) : null;
    if (contenu.current) observer?.observe(contenu.current);
    document.addEventListener("visibilitychange", synchroniser);
    reduit.addEventListener("change", synchroniser);
    synchroniser();
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", synchroniser);
      reduit.removeEventListener("change", synchroniser);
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

  const repereInflation = reperes.find(r => r.nom === "Inflation médiane");
  const repereBalance = reperes.find(r => r.nom === "Balances excédentaires");
  const reperePIB = reperes.find(r => r.nom === "PIB mondial");

  const metriques = [
    { id: "population", satellite: population === null ? "—" : `≈ ${formatArrondi.format(population / 1e9)} Md`, titre: "Population mondiale", chiffre: nombre(population), unite: "", lecture: lecture(population, "habitants"), note: anime ? "Estimation à cet instant" : projection?.annee ? `Projection au 1er juillet ${projection.annee}` : "Estimation ONU", Icon: Globe2 },
    ...(pibValide && pib ? [{ id: "pib", satellite: pibCumule === null ? "—" : `≈ ${formatArrondi.format(pibCumule / 1e3)} T$`, titre: "PIB cumulé · simulation", chiffre: pibCumule === null ? "—" : (Math.floor(pibCumule * 1e3) / 1e3).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 }), unite: "Md $", lecture: lecture(pibCumule === null ? null : pibCumule * 1e9, "dollars"), note: anneeCourante === null ? "Depuis le 1er janvier (UTC)" : `Depuis le 1er janvier ${anneeCourante} (UTC)`, detail: `Rythme nominal ${pib.annee} · ${pib.n} pays couverts`, Icon: ChartNoAxesCombined }] : []),
    { id: "naissances", satellite: naissances === null ? "—" : `≈ ${formatArrondi.format(naissances / 1e6)} M`, titre: "Naissances", chiffre: nombre(naissances), unite: "", lecture: lecture(naissances, "naissances"), note: depuis, Icon: Baby },
    { id: "deces", satellite: deces === null ? "—" : `≈ ${formatArrondi.format(deces / 1e6)} M`, titre: "Décès", chiffre: nombre(deces), unite: "", lecture: lecture(deces, "décès"), note: depuis, Icon: HeartPulse },
  ];
  const total = metriques.length;
  const focus = metriques[Math.min(actif, total - 1)];

  // Le défilement natif entraîne l'orbite, sans capter ni bloquer la molette.
  useEffect(() => {
    let image = 0;
    const actualiser = () => {
      image = 0;
      const rail = piste.current, panneau = scene.current;
      if (!rail || !panneau || getComputedStyle(panneau).position !== "sticky") return;
      const top = parseFloat(getComputedStyle(panneau).top) || 0;
      const course = rail.offsetHeight - panneau.offsetHeight;
      if (course <= 0) return;
      const progression = Math.min(1, Math.max(0, (top - rail.getBoundingClientRect().top) / course));
      panneau.style.setProperty("--phase", String(progression));
      setActif(Math.round(progression * (total - 1)));
    };
    const planifier = () => { if (!image) image = requestAnimationFrame(actualiser); };
    actualiser();
    window.addEventListener("scroll", planifier, { passive: true });
    window.addEventListener("resize", planifier);
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener("scroll", planifier);
      window.removeEventListener("resize", planifier);
    };
  }, [total]);

  function choisir(index: number) {
    setActif(index);
    const rail = piste.current, panneau = scene.current;
    if (!rail || !panneau || getComputedStyle(panneau).position !== "sticky") return;
    const top = parseFloat(getComputedStyle(panneau).top) || 0;
    const course = rail.offsetHeight - panneau.offsetHeight;
    window.scrollTo({ top: window.scrollY + rail.getBoundingClientRect().top - top + course * index / (total - 1), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <SceneAccueil id="temps-reel-accueil" classe="ax-live-scene">
    <div className="ax-live-inner" ref={contenu} id="direct">
      <div className="ax-live-heading">
        <div>
          <div className="ax-live-kicker">Chiffres clés</div>
          <h2 id="temps-reel-accueil-titre" className="ax-h2">Le monde, en ce moment.</h2>
          <p>Une lecture animée de la croissance démographique et de l’activité économique mondiale.</p>
        </div>
        <span className="ax-live-status"><i aria-hidden="true"/>{anime ? "Projection en cours" : "Projection ONU"}</span>
      </div>
      <div className="ax-live-rail" ref={piste} style={{ "--nombre": total } as CSSProperties}>
        <div className="ax-live-orbite" ref={scene}>
          <div className="ax-live-systeme">
            <div className="ax-live-trajectoires" aria-hidden="true"><i/><i/><i/></div>
            <div className="ax-live-focus">
              <dl className="ax-live-figure" key={focus.id}>
                <dt>{focus.titre}</dt>
                <dd>{focus.chiffre}{focus.unite && <span> {focus.unite}</span>}</dd>
                <dd className="ax-live-arrondi">{focus.lecture}</dd>
                <dd className="ax-live-periode">{focus.note}{"detail" in focus && <><br/>{focus.detail}</>}</dd>
              </dl>
            </div>
            <div className="ax-live-satellites">
              {metriques.map(({ id, titre, lecture: courte, satellite, note, Icon }, i) => <button
                key={id} type="button" className="ax-live-satellite"
                aria-pressed={i === actif} aria-label={`${titre}, ${courte}, ${note}`}
                onClick={() => choisir(i)}
                style={{ "--angle": `${i * 360 / total - 40}deg` } as CSSProperties}
              >
                <Icon size={20} aria-hidden="true"/><span><span>{titre}</span><strong>{satellite}</strong></span>
              </button>)}
            </div>
          </div>
          <div className="ax-live-progress" aria-hidden="true">
            <span>{String(actif + 1).padStart(2, "0")}</span>
            <span className="ax-live-progress-trait"><i style={{width: `${(actif + 1) * 100 / total}%`}}/></span>
            <span>{String(total).padStart(2, "0")}</span>
          </div>
        </div>
      </div>
      <div className="ax-live-reduit">
        {metriques.map(m => <dl key={m.id} className="ax-live-figure">
          <dt>{m.titre}</dt>
          <dd>{m.chiffre}{m.unite && <span> {m.unite}</span>}</dd>
          <dd className="ax-live-arrondi">{m.lecture}</dd>
          <dd className="ax-live-periode">{m.note}{"detail" in m && <><br/>{m.detail}</>}</dd>
        </dl>)}
      </div>
      {(reperePIB || repereInflation || repereBalance) && <div className="ax-live-reperes">
        {reperePIB && <a href="/classements/pib"><span>PIB annuel couvert <small>{reperePIB.note} · {annee}</small></span><strong>{reperePIB.valeur}</strong><ArrowUpRight size={13} aria-hidden="true"/></a>}
        {repereInflation && <a href="/classements/inflation"><span>Inflation médiane <small>{repereInflation.note} · {annee}</small></span><strong>{repereInflation.valeur}</strong><ArrowUpRight size={13} aria-hidden="true"/></a>}
        {repereBalance && <a href="/classements/balance-commerciale"><span>Balances excédentaires <small>Pays du socle · {annee}</small></span><strong>{repereBalance.valeur}</strong><ArrowUpRight size={13} aria-hidden="true"/></a>}
      </div>}
      <footer className="ax-live-source">
        <p>Projections démographiques ONU interpolées (scénario médian).
          {pibValide && <> PIB simulé au rythme nominal annuel des pays couverts (Banque mondiale / FMI).</>}
          {" "}Estimations et simulations, pas des observations à la seconde.
          {anime && temps !== null && <> · {formatDate.format(temps)}</>}
        </p>
        <div className="ax-live-liens"><a href={SOURCE_COMPTEUR_DEMO}>ONU · WPP 2024 <ArrowUpRight size={14} aria-hidden="true"/></a>
          {pibValide&&<a href="/sources">Sources économiques <ArrowUpRight size={14} aria-hidden="true"/></a>}</div>
      </footer>
    </div>
  </SceneAccueil>;
}
