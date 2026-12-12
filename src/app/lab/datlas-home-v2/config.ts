export const links = {
  countries: "/pays", economy: "/economie", conflicts: "/conflits", compare: "/comparer",
  articles: "/articles", trade: "/classements/balance-commerciale",
};

export const sections = [
  ["Économie", "Comprendre les grandes tendances et comparer les indicateurs.", links.economy],
  ["Géopolitique", "Explorer les rapports de force et les territoires.", links.conflicts],
  ["Commerce mondial", "Visualiser les flux et les routes stratégiques.", links.trade],
  ["Articles & analyses", "Approfondir les sujets au-delà des chiffres.", links.articles],
];

export const motion = {
  scrollScreens: 4.5, transition: .038, degreesPerSecond: 1.15, parallax: 4, fps: 30,
};

type Chapter = {
  start: number;
  name: string;
  label: string;
  title: string[];
  text: string;
  camera: { lon: number; lat: number; zoom: number; x: number; y: number };
  action?: [string, string];
};

export const chapters: Chapter[] = [
  {
    start: 0, name: "Introduction", label: "DATLAS — LE MONDE EN PERSPECTIVE",
    title: ["Le monde est", "complexe.", "Comprenons-le."],
    text: "Économie, géopolitique, conflits, échanges : explorez les données qui façonnent notre monde.",
    camera: { lon: 9, lat: 15, zoom: 1, x: .737, y: .509 },
  },
  {
    start: .15, name: "Les connexions", label: "01 / LES CONNEXIONS",
    title: ["Rien ne se passe", "isolément."],
    text: "Une décision politique, une route commerciale, une variation des prix : les événements se répondent, parfois à des milliers de kilomètres.",
    camera: { lon: -27, lat: 24, zoom: 1.08, x: .733, y: .52 },
  },
  {
    start: .35, name: "Économie", label: "02 / ÉCONOMIE",
    title: ["Derrière les chiffres,", "des réalités."],
    text: "Croissance, dette, inflation, pouvoir d'achat : comparez les pays, explorez les indicateurs et comprenez ce qu'ils mesurent réellement.",
    camera: { lon: 16, lat: 23, zoom: 1.02, x: .74, y: .52 },
    action: ["Explorer l'économie", links.economy],
  },
  {
    start: .55, name: "Géopolitique", label: "03 / GÉOPOLITIQUE",
    title: ["Chaque événement", "a sa géographie."],
    text: "Territoires, ressources, frontières et routes stratégiques : replacez les tensions internationales dans leur contexte.",
    camera: { lon: 38, lat: 21, zoom: 1.58, x: .746, y: .5 },
    action: ["Comprendre les conflits", links.conflicts],
  },
  {
    start: .75, name: "Comparer", label: "04 / COMPARER",
    title: ["Changer d'échelle.", "Changer de perspective."],
    text: "Comparer les pays, suivre les évolutions, confronter les indicateurs : les données prennent du sens lorsqu'on les met en perspective.",
    camera: { lon: -24, lat: 16, zoom: .95, x: .731, y: .51 },
    action: ["Comparer des pays", links.compare],
  },
  {
    start: .9, name: "Explorer", label: "DATLAS",
    title: ["Le monde ne se résume pas", "à un chiffre."],
    text: "Explorez les faits. Comparez les perspectives. Faites-vous votre propre idée.",
    camera: { lon: 8, lat: 27, zoom: .82, x: .5, y: .5 },
    action: ["Explorer DATLAS", links.countries],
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
export const indicators = ["PIB", "Dette publique", "Inflation"];
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function ease(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}
export function stopAt(index: number) {
  return index === 0 ? 0 : (chapters[index].start + (chapters[index + 1]?.start ?? 1)) / 2;
}

export const escales = [
  { id: "chiffres-cles", nom: "Chiffres clés", position: .04 },
  { id: "articles", nom: "Articles", position: .56 },
  { id: "top-pays", nom: "Classements", position: .95 },
];
