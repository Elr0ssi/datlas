import type { LangueDossier } from "./types";

type Localise = [fr: string, en: string];
type SourceGraphique = { nom: string; url: string };
export type GraphiqueDossier = {
  id: string;
  type: "lignes" | "colonnes" | "barres";
  titre: Localise;
  constat: Localise;
  repere: Localise;
  note: Localise;
  unite: Localise;
  lignes: { nom: Localise; valeurs: number[] }[];
  series: Localise[];
  sources: SourceGraphique[];
  decimales: number;
};

const ligne = (fr: string, en: string, ...valeurs: number[]) => ({ nom: [fr, en] as Localise, valeurs });
const rdna = "https://documents1.worldbank.org/curated/en/099022026094036395/pdf/P51449922f93f3a-4278-42bc-b907-db9553d12069.pdf#page=24";
const milliards: Localise = ["Md$ US nominaux", "Nominal US$bn"];

export const GRAPHIQUES_DOSSIERS: Record<"ukraine" | "wwii", GraphiqueDossier[]> = {
  ukraine: [
    {
      id: "besoins-reconstruction", type: "colonnes", decimales: 1,
      titre: ["Reconstruction de l’Ukraine : cinq évaluations successives", "Ukraine’s reconstruction: five successive assessments"],
      constat: ["La dernière estimation atteint 587,7 Md$, soit 64,1 Md$ de plus que l’évaluation précédente.", "The latest estimate reached US$587.7bn, US$64.1bn more than the previous assessment."],
      repere: ["Évaluations arrêtées entre juin 2022 et décembre 2025", "Assessments with cutoffs from June 2022 to December 2025"],
      note: ["Chaque édition réestime les besoins des dix années suivantes. Les dates ne sont pas espacées régulièrement ; ce ne sont ni des dépenses par année, ni des montants à additionner. Les valeurs ne sont pas corrigées de l’inflation.", "Each edition reassesses needs over the following ten years. Cutoffs are not evenly spaced; the figures are neither annual spending nor amounts to add. Values are not adjusted for inflation."],
      unite: milliards, series: [["Besoins estimés", "Estimated needs"]],
      lignes: [ligne("Juin 22","Jun 22",348.5),ligne("Fév. 23","Feb 23",410.6),ligne("Déc. 23","Dec 23",486.2),ligne("Déc. 24","Dec 24",523.6),ligne("Déc. 25","Dec 25",587.7)],
      sources: [{nom:"Banque mondiale / World Bank · RDNA5, fig. 7",url:rdna}],
    },
    {
      id: "reconstruction-par-secteur", type: "barres", decimales: 1,
      titre: ["Quels secteurs concentrent les besoins ?", "Which sectors account for the most needs?"],
      constat: ["Transport, énergie et logement représentent à eux seuls environ 47 % du total estimé.", "Transport, energy and housing account for about 47% of total estimated needs."],
      repere: ["Cinq premiers secteurs par besoins estimés pour 2026–2035", "Five largest sectors by estimated needs for 2026–2035"],
      note: ["Évaluation arrêtée au 31 décembre 2025. Les besoins déjà couverts sont déduits lorsqu’ils sont documentés. Les autres secteurs ne sont pas représentés.", "Assessment as of 31 December 2025. Needs already met are deducted where documented. Other sectors are not shown."],
      unite: milliards, series: [["Besoins estimés", "Estimated needs"]],
      lignes: [ligne("Transport","Transport",96.3),ligne("Énergie et industries extractives","Energy and extractives",90.6),ligne("Logement","Housing",89.8),ligne("Commerce et industrie","Commerce and industry",63.3),ligne("Agriculture","Agriculture",55.3)],
      sources: [{nom:"Banque mondiale / World Bank · RDNA5, fig. 8",url:rdna}],
    },
  ],
  wwii: [
    {
      id: "pib-consommation-etats-unis", type: "lignes", decimales: 1,
      titre: ["Aux États-Unis, le PIB et la consommation ne progressent pas au même rythme", "US output and consumption did not move together"],
      constat: ["De 1939 à 1944, le PIB réel augmente d’environ 92 %, contre 16 % pour la consommation des ménages.", "From 1939 to 1944, real GDP rose about 92%, while household consumption rose about 16%."],
      repere: ["États-Unis · 1939–1946 · séries corrigées de l’inflation", "United States · 1939–1946 · inflation-adjusted series"],
      note: ["Chaque série est ramenée à 100 en 1939, puis arrondie à un dixième. La consommation est un agrégat national, pas un montant par personne. L’écart entre les courbes ne mesure pas à lui seul l’effet de la guerre.", "Each series is rebased to 100 in 1939, then rounded to one decimal place. Consumption is a national aggregate, not a per-person amount. The gap between the lines does not isolate the effect of the war."],
      unite: ["Indice (1939 = 100)", "Index (1939 = 100)"], series: [["PIB réel","Real GDP"],["Consommation réelle","Real consumption"]],
      lignes: [
        [100,100],[108.8,105.2],[128.1,112.6],[152.3,109.9],[178.2,113],[192.4,116.2],[190.5,123.4],[168.4,138.7],
      ].map((v,i)=>ligne(String(1939+i),String(1939+i),...v)),
      sources: [
        {nom:"BEA / FRED · PIB réel / Real GDP",url:"https://fred.stlouisfed.org/series/GDPCA"},
        {nom:"BEA / FRED · Consommation réelle / Real consumption",url:"https://fred.stlouisfed.org/series/PCECCA"},
      ],
    },
    {
      id: "pret-bail-beneficiaires", type: "barres", decimales: 2,
      titre: ["Qui a reçu l’aide américaine du prêt-bail ?", "Who received US Lend-Lease aid?"],
      constat: ["L’Empire britannique et l’URSS concentrent environ 93 % des montants imputés à des bénéficiaires.", "The British Empire and the Soviet Union account for about 93% of amounts assigned to recipients."],
      repere: ["Mars 1941 au 1er octobre 1945 · catégories du rapport américain", "March 1941 to 1 October 1945 · categories used in the US report"],
      note: ["Le rapport comptabilise des biens et des services imputés aux gouvernements bénéficiaires. Il ne s’agit pas de versements en espèces. Les montants non imputés sont exclus ; « autres » agrège les autres bénéficiaires.", "The report counts goods and services charged to recipient governments, not cash payments. Unallocated amounts are excluded; ‘other’ groups the remaining recipients."],
      unite: milliards, series: [["Montants imputés", "Allocated amounts"]],
      lignes: [ligne("Empire britannique","British Empire",30.27),ligne("URSS","Soviet Union",10.80),ligne("France","France",1.41),ligne("Chine","China",.63),ligne("Autres bénéficiaires","Other recipients",.84)],
      sources: [{nom:"U.S. Government · Rapport au Congrès / Report to Congress, table 2",url:"https://www.govinfo.gov/content/pkg/SERIALSET-11066_00_00-002-0432-0000/pdf/SERIALSET-11066_00_00-002-0432-0000.pdf#page=14"}],
    },
  ],
};

export const texteGraph = (value: Localise, langue: LangueDossier) => value[langue === "fr" ? 0 : 1];
