import type { SourceId } from "./sources";

/* Routes maritimes SCHÉMATIQUES : quelques points de passage reliés par des arcs de grand cercle.
   Ce ne sont pas des trajectoires AIS ; elles servent à situer les passages les uns par rapport aux autres. */

type Pt = [number, number];
export type Route = { id: string; nom: string; points: Pt[]; passages: string[] };

const P = {
  shanghai: [121.9, 31.0] as Pt,
  taiwan: [119.8, 24.3] as Pt,
  merChineSud: [114, 17] as Pt,
  vietnam: [109.5, 9] as Pt,
  singapour: [104.2, 1.25] as Pt,
  malacca: [100.6, 3.0] as Pt,
  andaman: [95.5, 6.3] as Pt,
  ceylan: [80.6, 5.3] as Pt,
  socotra: [56, 13.5] as Pt,
  aden: [46, 12.2] as Pt,
  babElMandeb: [43.4, 12.6] as Pt,
  merRouge: [38.5, 20.5] as Pt,
  suezSud: [32.55, 29.9] as Pt,
  suezNord: [32.3, 31.3] as Pt,
  crete: [22, 34.2] as Pt,
  sicile: [11.5, 37.3] as Pt,
  gibraltar: [-5.6, 35.95] as Pt,
  portugal: [-10, 38.5] as Pt,
  finistere: [-10, 44] as Pt,
  ouessant: [-5.8, 48.6] as Pt,
  douvres: [1.45, 51.0] as Pt,
  rotterdam: [3.9, 52.0] as Pt,
  ocIndienSud: [60, -15] as Pt,
  madagascarSud: [46, -28.5] as Pt,
  cap: [18.47, -35.2] as Pt,
  namibie: [10, -25] as Pt,
  golfeGuinee: [-2, -2] as Pt,
  senegal: [-20, 14] as Pt,
  canaries: [-17, 28] as Pt,
  rasTanura: [50.4, 26.8] as Pt,
  ormuz: [56.45, 26.45] as Pt,
  ormuzEst: [57.1, 25.9] as Pt,
  golfeOman: [59, 23.5] as Pt,
  arabie: [62, 16] as Pt,
  houston: [-94.5, 28.8] as Pt,
  yucatan: [-86, 22] as Pt,
  caraibes: [-79, 15] as Pt,
  colon: [-79.9, 9.45] as Pt,
  panamaPacifique: [-79.4, 8.6] as Pt,
  pacifiqueEst: [-90, 8] as Pt,
  mexique: [-110, 18] as Pt,
  pacifiqueNord: [-150, 32] as Pt,
  tokyo: [139.9, 34.8] as Pt,
  novorossiysk: [37.7, 44.6] as Pt,
  bosphore: [29.06, 41.12] as Pt,
  marmara: [27.8, 40.7] as Pt,
  dardanelles: [26.4, 40.2] as Pt,
  egee: [25.2, 37.5] as Pt,
  primorsk: [28.5, 60.2] as Pt,
  gotland: [19, 57] as Pt,
  oresund: [12.7, 55.95] as Pt,
  skagen: [10.8, 58] as Pt,
  merNord: [4, 55] as Pt,
  australieOuest: [113, -22] as Pt,
  lombok: [115.75, -8.6] as Pt,
  makassar: [118.5, -2] as Pt,
  celebes: [122, 5] as Pt,
  philippines: [124, 16] as Pt,
  japonSud: [131, 30] as Pt,
};

export const ROUTES: Route[] = [
  {
    id: "asie-europe-suez",
    nom: "Asie – Europe par Suez",
    points: [P.shanghai, P.taiwan, P.merChineSud, P.vietnam, P.singapour, P.malacca, P.andaman, P.ceylan, P.socotra, P.aden, P.babElMandeb, P.merRouge, P.suezSud, P.suezNord, P.crete, P.sicile, P.gibraltar, P.portugal, P.finistere, P.ouessant, P.douvres, P.rotterdam],
    passages: ["taiwan", "malacca", "bab-el-mandeb", "suez", "gibraltar", "douvres"],
  },
  {
    id: "asie-europe-cap",
    nom: "Asie – Europe par le cap de Bonne-Espérance",
    points: [P.shanghai, P.taiwan, P.merChineSud, P.vietnam, P.singapour, P.malacca, P.andaman, P.ceylan, P.ocIndienSud, P.madagascarSud, P.cap, P.namibie, P.golfeGuinee, P.senegal, P.canaries, P.portugal, P.finistere, P.ouessant, P.douvres, P.rotterdam],
    passages: ["taiwan", "malacca", "bonne-esperance", "douvres"],
  },
  {
    id: "golfe-asie",
    nom: "Golfe Persique – Asie orientale (pétrole, GNL)",
    points: [P.rasTanura, P.ormuz, P.ormuzEst, P.golfeOman, P.arabie, P.ceylan, P.andaman, P.malacca, P.singapour, P.vietnam, P.merChineSud, P.taiwan, P.shanghai],
    passages: ["ormuz", "malacca", "taiwan"],
  },
  {
    id: "golfe-mediterranee",
    nom: "Golfe Persique – Méditerranée (pétrole)",
    points: [P.ormuz, P.ormuzEst, P.golfeOman, P.arabie, P.aden, P.babElMandeb, P.merRouge, P.suezSud, P.suezNord, P.crete],
    passages: ["ormuz", "bab-el-mandeb", "suez"],
  },
  {
    id: "golfe-mexique-asie",
    nom: "Golfe du Mexique – Asie par Panama",
    points: [P.houston, P.yucatan, P.caraibes, P.colon, P.panamaPacifique, P.pacifiqueEst, P.mexique, P.pacifiqueNord, P.tokyo],
    passages: ["panama"],
  },
  {
    id: "mer-noire",
    nom: "Mer Noire – Méditerranée",
    points: [P.novorossiysk, P.bosphore, P.marmara, P.dardanelles, P.egee, P.crete],
    passages: ["bosphore", "dardanelles"],
  },
  {
    id: "baltique",
    nom: "Baltique – mer du Nord",
    points: [P.primorsk, P.gotland, P.oresund, P.skagen, P.merNord, P.douvres],
    passages: ["danois", "douvres"],
  },
  {
    id: "australie-asie",
    nom: "Australie – Asie orientale par Lombok",
    points: [P.australieOuest, P.lombok, P.makassar, P.celebes, P.philippines, P.japonSud, P.tokyo],
    passages: ["lombok"],
  },
];

/* Comparaisons d'itinéraires publiées (aucune distance n'est calculée ici). */
export type Option = { libelle: string; route?: string; milles?: number; jours: number };
export type Comparaison = {
  id: string;
  titre: string;
  hypothese: string;
  options: Option[];
  source: SourceId;
  passage: string;
};

export const COMPARAISONS: Comparaison[] = [
  {
    id: "shanghai-rotterdam",
    titre: "Shanghai → Rotterdam",
    hypothese: "16 nœuds, sans escale",
    options: [
      { libelle: "par Suez", route: "asie-europe-suez", milles: 10600, jours: 27 },
      { libelle: "par le cap de Bonne-Espérance", route: "asie-europe-cap", milles: 13800, jours: 35 },
    ],
    source: "pemp",
    passage: "suez",
  },
  {
    id: "golfe-mexique-japon",
    titre: "Côte du golfe du Mexique (États-Unis) → Japon, méthanier",
    hypothese: "durées de voyage publiées ; distances non publiées par la source",
    options: [
      { libelle: "par Panama", route: "golfe-mexique-asie", jours: 20 },
      { libelle: "par Suez", jours: 31 },
      { libelle: "par le cap de Bonne-Espérance", jours: 34 },
    ],
    source: "eiaPanama2016",
    passage: "panama",
  },
];
