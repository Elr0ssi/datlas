import type { VueGlobe } from "@/components/explorer/GlobeExplorer";

/** Ce sont des repères éditoriaux, pas un jeu de données événementiel ou une carte de contrôle territorial. */
export type Arc = [number, number, number, number];
type Etape = {
  id: string;
  date: string;
  titre: string;
  explication: string;
  type: "Contexte" | "Diplomatie" | "Déplacements civils";
  pays: string[];
  accueil?: string[];
  arcs?: Arc[];
  lien?: string;
  source: { nom: string; url: string };
};
export type Recit = {
  id: string;
  nom: string;
  question: string;
  essentiel: string;
  vue: VueGlobe;
  etapes: Etape[];
};

export const RECITS: Recit[] = [
  {
    id: "VIZ-C-001", nom: "Ukraine", question: "Pourquoi cette guerre a-t-elle changé la politique d’accueil en Europe ?",
    essentiel: "Le conflit ne commence pas en 2022. L’invasion à grande échelle provoque des départs vers les pays voisins, et l’Union européenne active un statut de protection commun.",
    vue: { lat: 48, lon: 27, largeur: 55, hauteur: 38 },
    etapes: [
      {
        id: "crimee", date: "2014", titre: "Le statut de la Crimée est contesté", type: "Contexte",
        explication: "Après le référendum en Crimée, l’Assemblée générale de l’ONU réaffirme l’intégrité territoriale de l’Ukraine et déclare que le scrutin ne change pas le statut de la péninsule.",
        pays: ["Ukraine"], source: { nom: "ONU · Résolution 68/262", url: "https://digitallibrary.un.org/record/767883?ln=fr" },
      },
      {
        id: "departs", date: "Févr. 2022", titre: "Des civils fuient vers les pays voisins", type: "Déplacements civils",
        explication: "Avec l’invasion russe à grande échelle, des personnes quittent l’Ukraine. Le HCR documente notamment des passages vers la Pologne, la Roumanie et la Moldavie. Un passage enregistré n’est pas nécessairement une personne distincte.",
        pays: ["Ukraine", "Russia"], accueil: ["Poland", "Romania", "Moldova"],
        arcs: [[49, 31, 52, 19], [49, 31, 46, 25], [49, 31, 47, 28.5]],
        lien: "Ukraine → Pologne, Roumanie et Moldavie : exemples de pays d’accueil.",
        source: { nom: "HCR · Note méthodologique sur les passages frontaliers", url: "https://data.unhcr.org/en/documents/download/91338" },
      },
      {
        id: "protection", date: "Mars 2022", titre: "L’UE active la protection temporaire", type: "Diplomatie",
        explication: "Le Conseil de l’UE active un mécanisme qui donne aux personnes éligibles un accès à des droits de séjour et à des services sans attendre l’examen individuel d’une demande d’asile.",
        pays: ["Ukraine"], source: { nom: "Conseil de l’Union européenne · Décision de mars 2022", url: "https://www.consilium.europa.eu/fr/press/press-releases/2022/03/04/ukraine-council-introduces-temporary-protection-for-persons-fleeing-the-war/" },
      },
    ],
  },
  {
    id: "VIZ-C-020", nom: "Soudan", question: "Comment la guerre au Soudan devient-elle une crise régionale ?",
    essentiel: "Une guerre entre les forces armées soudanaises et les Forces de soutien rapide pousse des civils à fuir à l’intérieur du pays et au-delà de ses frontières. Les pays voisins doivent organiser leur accueil.",
    vue: { lat: 17, lon: 27, largeur: 59, hauteur: 44 },
    etapes: [
      {
        id: "debut", date: "Avr. 2023", titre: "La guerre éclate au Soudan", type: "Contexte",
        explication: "Le conflit oppose les forces armées soudanaises et les Forces de soutien rapide. Les besoins humanitaires s’étendent à mesure que des civils doivent quitter leur domicile.",
        pays: ["Sudan"], source: { nom: "HCR · Contexte de la crise au Soudan", url: "https://www.unhcr.org/countries/sudan" },
      },
      {
        id: "tchad", date: "Avr. 2023", titre: "Des familles trouvent refuge au Tchad", type: "Déplacements civils",
        explication: "Le HCR signale des arrivées au Tchad dès le début du conflit. Le pays accueille des réfugiés soudanais, mais aussi des personnes tchadiennes revenant dans leur propre pays.",
        pays: ["Sudan"], accueil: ["Chad"], arcs: [[16, 29, 15, 19]],
        lien: "Soudan → Tchad : déplacement transfrontalier documenté.",
        source: { nom: "HCR · Premières arrivées au Tchad", url: "https://www.unhcr.org/news/unhcr-gravely-concerned-refugees-fleeing-fighting-sudan-arrive-chad" },
      },
      {
        id: "region", date: "Avr. 2024", titre: "L’accueil s’étend à plusieurs pays", type: "Déplacements civils",
        explication: "Un an après le début du conflit, le HCR documente des arrivées dans plusieurs pays voisins. Le Tchad, le Soudan du Sud et l’Égypte illustrent comment une crise nationale devient régionale.",
        pays: ["Sudan"], accueil: ["Chad", "S. Sudan", "Egypt"], arcs: [[16, 29, 15, 19], [16, 29, 7, 30], [16, 29, 26, 29]],
        lien: "Soudan → Tchad, Soudan du Sud et Égypte : exemples de pays d’accueil.",
        source: { nom: "HCR · Bilan après un an", url: "https://dataviz.unhcr.org/products/gotm/2024-04/sudan-one-year-spiralling-conflict.html" },
      },
    ],
  },
  {
    id: "colombie-accord", nom: "Colombie", question: "Comment passe-t-on d’un cessez-le-feu à un accord de paix ?",
    essentiel: "Un cessez-le-feu suspend les combats entre les parties. Un accord définit leurs engagements. Une mission peut ensuite vérifier leur mise en œuvre. Cela ne met pas fin à toutes les violences dans le pays.",
    vue: { lat: 12, lon: -77, largeur: 53, hauteur: 43 },
    etapes: [
      {
        id: "havane", date: "Juin 2016", titre: "Un cessez-le-feu est convenu à La Havane", type: "Diplomatie",
        explication: "Le gouvernement colombien et les FARC-EP concluent à Cuba un accord de cessez-le-feu. Cuba accueille les discussions ; cela n’en fait pas une zone de conflit.",
        pays: ["Colombia"], accueil: ["Cuba"], arcs: [[4, -73, 22, -79]],
        lien: "Colombie — Cuba : lieu des négociations, pas un déplacement.",
        source: { nom: "ONU Peacemaker · Accord de cessez-le-feu", url: "https://peacemaker.un.org/en/node/8816" },
      },
      {
        id: "accord", date: "Nov. 2016", titre: "L’accord final révisé est signé à Bogotá", type: "Diplomatie",
        explication: "Les parties signent l’accord final révisé. Il contient des engagements de réintégration et de mise en œuvre qui vont au-delà du cessez-le-feu.",
        pays: ["Colombia"], source: { nom: "ONU Peacemaker · Accord final", url: "https://peacemaker.un.org/en/node/9804" },
      },
      {
        id: "mission", date: "2017", titre: "L’ONU lance une mission de vérification", type: "Diplomatie",
        explication: "La mission suit la mise en œuvre d’engagements de l’accord, notamment la réintégration d’anciens membres des FARC-EP et les garanties de sécurité.",
        pays: ["Colombia"], source: { nom: "ONU · Mission de vérification en Colombie", url: "https://peacekeeping.un.org/en/node/137436" },
      },
    ],
  },
];

export const PAR_ZONE: Record<string, string[]> = {
  Ukraine: ["VIZ-C-001"],
  Russia: ["VIZ-C-001"],
  Poland: ["VIZ-C-001"],
  Romania: ["VIZ-C-001"],
  Moldova: ["VIZ-C-001"],
  Sudan: ["VIZ-C-020"],
  Chad: ["VIZ-C-020"],
  "S. Sudan": ["VIZ-C-020"],
  Egypt: ["VIZ-C-020"],
  Colombia: ["colombie-accord"],
  Cuba: ["colombie-accord"],
};
