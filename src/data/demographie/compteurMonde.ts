// UN DESA, World Population Prospects 2024, demographic indicators, medium variant.
// World aggregate (LocID 900), not the sum of countries displayed on the globe.
// TPopulation1Jan, TPopulation1July, Births, Deaths: source thousands × 1,000.
// https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz
const MONDE = [
  [2024, 8126964296, 8161972572, 132405927, 62389498],
  [2025, 8196980849, 8231613070, 132399173, 63135984],
  [2026, 8266245291, 8300678396, 132503469, 63637314],
  [2027, 8335111500, 8369094344, 132590971, 64625684],
  [2028, 8403077189, 8436618886, 132761183, 65677933],
  [2029, 8470160584, 8503285323, 132988654, 66739327],
  [2030, 8536410062, 8569124911, 133256397, 67826883],
  [2031, 8601839760, 8634119333, 133513402, 68954190],
] as const;

export const SOURCE_COMPTEUR_DEMO = "https://population.un.org/wpp/";

export function projectionCompteurDemo(temps: number) {
  const annee = new Date(temps).getUTCFullYear();
  const debut = Date.UTC(annee, 0, 1);
  const milieu = Date.UTC(annee, 6, 1);
  const fin = Date.UTC(annee + 1, 0, 1);
  const courant = MONDE.find((ligne) => ligne[0] === annee);
  const suivant = MONDE.find((ligne) => ligne[0] === annee + 1);
  const premierSemestre = temps < milieu;
  const populationSuivante = premierSemestre ? courant?.[2] : suivant?.[1];
  if (!courant || populationSuivante === undefined) {
    const ligne = [...MONDE].reverse().find(([an]) => Date.UTC(an, 6, 1) <= temps);
    return {
      anime: false as const,
      annee: ligne?.[0] ?? null,
      population: ligne?.[2] ?? null,
    };
  }
  const departPopulation = premierSemestre ? debut : milieu;
  const prochainRepere = premierSemestre ? milieu : fin;
  const population = courant[premierSemestre ? 1 : 2];
  const secondesAnnee = (fin - debut) / 1000;
  return {
    anime: true as const,
    annee,
    debut,
    prochainRepere,
    departPopulation,
    population,
    populationParSeconde: (populationSuivante - population) / ((prochainRepere - departPopulation) / 1000),
    naissancesParSeconde: courant[3] / secondesAnnee,
    decesParSeconde: courant[4] / secondesAnnee,
  };
}
