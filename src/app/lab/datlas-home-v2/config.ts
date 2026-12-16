export const links = {
  countries: "/pays", economy: "/economie", conflicts: "/conflits", compare: "/comparer",
  articles: "/articles", trade: "/classements/balance-commerciale",
};

export const sections = [
  ["Économie", links.economy], ["Pays", links.countries], ["Conflits", links.conflicts],
  ["Démographie", "/demographie"], ["Ressources", "/ressources"], ["Commerce", links.trade],
  ["Articles", links.articles], ["Forum", "/forum"],
];

export type Relief = { asie: boolean; nom: string; fr: string; valeur: number; texte: string; annee: number; href: string };

export const motion = {
  scrollScreens: 7.8, transition: .079, parallax: 4, fps: 30,
};

export const comparables: { nom: string; geo?: string; centre: Point }[] = [
  { nom: "France", centre: [2, 46] },
  { nom: "Brazil", centre: [-53, -12] },
  { nom: "India", centre: [79, 22] },
  { nom: "China", centre: [104, 35] },
  { nom: "Japan", centre: [138, 37] },
  { nom: "Germany", centre: [10, 51] },
  { nom: "United States of America", centre: [-99, 38] },
  { nom: "Indonesia", centre: [118, -4] },
];

export type PaysCompare = Omit<Relief, "asie"> & { geo: string; centre: Point };
export type Comparaison = { selection: string[]; cible: string | null; version: number };
export const couleursPIB = ["#fc697c", "#935bff", "#38bdb1"];

type Step = "intro" | "flow" | "economy" | "figures" | "sea" | "articles" | "compare" | "ranking" | "end";
type Chapter = {
  step: Step;
  start: number;
  name: string;
  title?: string[];
  camera: { lon: number; lat: number; zoom: number; x: number; y: number };
  action?: [string, string];
};

export const chapters: Chapter[] = [
  {
    step: "intro", start: 0, name: "Monde",
    title: ["Le monde", "en chiffres."],
    camera: { lon: 9, lat: 15, zoom: 1.14, x: .716, y: .51 },
  },
  {
    step: "flow", start: .095, name: "Connexions",
    title: ["Routes", "atlantiques."],
    camera: { lon: -27, lat: 24, zoom: 1.21, x: .724, y: .52 },
    action: ["Balance commerciale", links.trade],
  },
  {
    step: "economy", start: .20, name: "Économie",
    title: ["PIB par pays"],
    camera: { lon: 108, lat: 19, zoom: 1.86, x: .736, y: .66 },
    action: ["Économie", links.economy],
  },
  {
    step: "figures", start: .32, name: "Chiffres clés",
    camera: { lon: 66, lat: 20, zoom: 1.08, x: .5, y: .49 },
  },
  {
    step: "sea", start: .45, name: "Géopolitique",
    title: ["Le passage", "de Suez."],
    camera: { lon: 38, lat: 21, zoom: 1.58, x: .746, y: .5 },
    action: ["Conflits", links.conflicts],
  },
  {
    step: "articles", start: .56, name: "Articles",
    camera: { lon: 29, lat: 37, zoom: 1.28, x: .5, y: .55 },
  },
  {
    step: "compare", start: .69, name: "Comparer",
    title: ["Comparer les PIB"],
    camera: { lon: -23, lat: 15, zoom: 1.15, x: .72, y: .505 },
    action: ["Comparer", links.compare],
  },
  {
    step: "ranking", start: .79, name: "Classements",
    camera: { lon: -13, lat: 20, zoom: 1.12, x: .73, y: .49 },
  },
  {
    step: "end", start: .915, name: "Rubriques",
    camera: { lon: 9, lat: 15, zoom: .95, x: .5, y: .5 },
  },
];

export type Point = [longitude: number, latitude: number];
export const cities: Record<string, Point> = {
  Paris: [2.35, 48.86], "New York": [-74, 40.71], Suez: [32.55, 29.97],
  "São Paulo": [-46.63, -23.55], Lagos: [3.39, 6.46], Dakar: [-17.45, 14.72],
  Londres: [-.13, 51.5], Miami: [-80.19, 25.76],
};
export const connections = [
  ["New York", "Paris"], ["São Paulo", "Lagos"], ["Paris", "Suez"],
  ["New York", "Dakar"], ["Dakar", "Paris"], ["Miami", "São Paulo"], ["Londres", "Lagos"],
];
export const straits: Record<string, Point> = {
  "Canal de Suez": [32.35, 30.6], "Mer Rouge": [38.45, 20.25],
  "Bab el-Mandeb": [43.35, 12.6],
};
// Tracé schématique, sans suivi de trafic.
export const passage: Point[] = [
  [-6, 35.95], [-2, 36.3], [9, 37.8], [11.7, 37], [15.1, 35.5], [25, 33.2],
  [32.32, 31.32], [32.35, 30.6], [32.57, 29.91], [33.92, 27.64], [35.4, 25.1],
  [38.45, 20.25], [41.5, 15.5], [43.35, 12.6], [45, 12], [51.8, 13], [60, 14], [73, 8],
];
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function ease(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}
export function stopAt(index: number) {
  return index === 0 ? 0 : (chapters[index].start + (chapters[index + 1]?.start ?? 1)) / 2;
}

export const escales = [
  { id: "chiffres-cles", step: "figures" },
  { id: "articles", step: "articles" },
  { id: "comparer-les-pib", step: "compare" },
  { id: "top-pays", step: "ranking" },
].map(({ id, step }) => {
  const index = chapters.findIndex(c => c.step === step);
  return { id, nom: chapters[index].name, position: stopAt(index) };
});

// Même courbe pour la caméra, le texte et les éléments interactifs.
export function arrivee(p: number, i: number) {
  return i === 0 ? 1 : i >= chapters.length ? 0 : ease((p - chapters[i].start) / motion.transition + .5);
}
export function presence(p: number, i: number) {
  return arrivee(p, i) - arrivee(p, i + 1);
}
