import "server-only";
import { serieDe, type FichePays, type Mesure } from "./pays";
import { LIGNES } from "./textes";

type Indicateur = "pib" | "population";
const series = new Map<string, Mesure[]>();

function historique(fiche: FichePays, indicateur: Indicateur): Mesure[] {
  const cle = `${indicateur}:${fiche.slug}`;
  let serie = series.get(cle);
  if (!serie) {
    serie = serieDe(fiche, indicateur);
    series.set(cle, serie);
  }
  return serie;
}

/** Dernière année disponible dans les deux séries, sans interpolation. */
export function derniereAnneeCommune(a: readonly Mesure[], b: readonly Mesure[]): [Mesure, Mesure] | undefined {
  const parAnnee = new Map(b.map((m) => [m.annee, m]));
  let resultat: [Mesure, Mesure] | undefined;
  for (const va of a) {
    const vb = parAnnee.get(va.annee);
    if (vb && (!resultat || va.annee > resultat[0].annee)) resultat = [va, vb];
  }
  return resultat;
}

export function lireComparaison(a: FichePays, b: FichePays) {
  const pib = derniereAnneeCommune(historique(a, "pib"), historique(b, "pib"));
  const population = derniereAnneeCommune(historique(a, "population"), historique(b, "population"));
  // Les fiches pays d’origine gardent leurs dernières observations propres.
  const gauche = { ...a, pib: pib?.[0] ?? a.pib, population: population?.[0] ?? a.population };
  const droite = { ...b, pib: pib?.[1] ?? b.pib, population: population?.[1] ?? b.population };
  // Une superficie statique ne suffit pas à justifier une page de comparaison annuelle.
  const aDonneeCommune = LIGNES.some((l) => {
    // Ces indicateurs dérivés conservent leurs propres millésimes, indépendants
    // du recalage du stock démographique.
    const va = l.get(l.id === "population" || l.id === "pib" ? gauche : a);
    const vb = l.get(l.id === "population" || l.id === "pib" ? droite : b);
    return va && vb && va.annee > 0 && va.annee === vb.annee;
  });
  const sujet = pib && population ? "comparaison du PIB et de la population"
    : pib ? "comparaison du PIB"
    : population ? "comparaison de la population"
    : aDonneeCommune ? "comparaison des indicateurs disponibles"
    : "données disponibles et années de référence";
  const titre = `${a.fr} ou ${b.fr} : ${sujet} | Datlas`;
  return { gauche, droite, aDonneeCommune, titre, pib, population };
}
