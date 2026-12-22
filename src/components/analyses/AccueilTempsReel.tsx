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

type Repere = { nom: string; valeur: string; note: string };

const unités = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const dizaines = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
function sousCent(n: number, final = true): string {
  if (n <= 16) return unités[n];
  if (n < 20) return "dix-" + unités[n - 10];
  if (n < 70) {
    const reste = n % 10, d = dizaines[Math.floor(n / 10)];
    return d + (reste === 0 ? "" : reste === 1 ? " et un" : "-" + unités[reste]);
  }
  if (n < 80) return "soixante" + (n === 71 ? " et onze" : "-" + sousCent(n - 60, final));
  if (n === 80) return final ? "quatre-vingts" : "quatre-vingt";
  return "quatre-vingt-" + sousCent(n - 80, final);
}
function sousMille(n: number, final = true): string {
  if (n < 100) return sousCent(n, final);
  const c = Math.floor(n / 100), r = n % 100;
  const cent = c === 1 ? "cent" : unités[c] + " cent" + (r === 0 && final ? "s" : "");
  return cent + (r ? " " + sousCent(r, final) : "");
}
function sousMillion(n: number, final = true): string {
  if (n < 1000) return sousMille(n, final);
  const m = Math.floor(n / 1000), r = n % 1000;
  return (m === 1 ? "mille" : sousMille(m, false) + " mille") + (r ? " " + sousMille(r, final) : "");
}
function entierEnLettres(n: number): string {
  if (n === 0) return "zéro";
  const parts: string[] = [];
  for (const [seuil, échelle] of [[1e9, "milliard"], [1e6, "million"]] as const) {
    const q = Math.floor(n / seuil);
    if (!q) continue;
    parts.push(sousMillion(q) + " " + échelle + (q > 1 ? "s" : ""));
    n %= seuil;
  }
  if (n) parts.push(sousMillion(n));
  return parts.join(" ");
}
/** Trois chiffres significatifs au maximum : il s’agit d'une lecture
 *  arrondie, pas d'une précision nouvelle ajoutée à la projection. */
function lecture(n: number | null, mot: string) {
  if (n === null) return "—";
  const entier = Math.floor(n);
  const pas = Math.max(1, Math.pow(10, Math.floor(Math.log10(Math.max(1, entier))) - 2));
  const arrondi = Math.round(entier / pas) * pas;
  const texte = entierEnLettres(arrondi);
  const de = /(?:milliards?|millions?)$/.test(texte) ? (/^h/i.test(mot) ? " d’" : " de ") : " ";
  const pre = arrondi !== entier ? "Environ " : "";
  return pre + (pre ? texte : texte.charAt(0).toUpperCase() + texte.slice(1)) + de + mot;
}

export function SceneTempsReel({ pib, reperes = [], annee }: { pib?: { total: number; n: number; annee: number }; reperes?: Repere[]; annee?: number }) {
  const contenu = useRef<HTMLDivElement>(null);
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
      <dl className={`ax-live-grid${pibValide ? " ax-live-grid-quatre" : ""}`}>
        <div className="ax-live-tile ax-live-population">
          <dt>Population mondiale</dt>
          <dd>{nombre(population)}</dd>
          <span className="ax-live-lettres">{lecture(population, "habitants")}</span>
          <small>{anime ? "Estimation à cet instant" : projection?.annee ? `Projection au 1er juillet ${projection.annee}` : "Estimation ONU"}</small>
        </div>
        {pibValide && pib && <div className="ax-live-tile ax-live-pib">
          <dt>PIB cumulé · simulation</dt>
          <dd>{pibCumule === null ? "—" : (Math.floor(pibCumule * 1e3) / 1e3).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} <span>Md $</span></dd>
          <span className="ax-live-lettres">{lecture(pibCumule === null ? null : pibCumule*1e9, "dollars")}</span>
          <small>{anneeCourante === null ? "Depuis le 1er janvier (UTC)" : `Depuis le 1er janvier ${anneeCourante} (UTC)`}</small>
          <small>Rythme nominal {pib.annee} · {pib.n} pays couverts</small>
        </div>}
        <div className="ax-live-tile">
          <dt>Naissances</dt>
          <dd>{nombre(naissances)}</dd>
          <span className="ax-live-lettres">{lecture(naissances, "naissances")}</span>
          <small>{depuis}</small>
        </div>
        <div className="ax-live-tile">
          <dt>Décès</dt>
          <dd>{nombre(deces)}</dd>
          <span className="ax-live-lettres">{lecture(deces, "décès")}</span>
          <small>{depuis}</small>
        </div>
      </dl>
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
