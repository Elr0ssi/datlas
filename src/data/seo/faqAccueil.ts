import type { QR } from "./textes";

export const FAQ_ACCUEIL: QR[] = [
  {
    id: "datlas-definition",
    q: "Qu’est-ce que Datlas ?",
    r: "Datlas est l’atlas des données publiques pour comprendre le monde et comparer les pays par PIB, population, dette et autres indicateurs. Ses cartes, classements et articles expliquent ce que les chiffres mesurent et à quelle période ils se rapportent.",
    sources: [{ label: "À propos de Datlas", href: "/a-propos" }],
  },
  {
    id: "datlas-origine-donnees",
    q: "D’où viennent les données de Datlas ?",
    r: "Les sources dépendent de l’indicateur. La Banque mondiale et le FMI alimentent notamment les données économiques, et la Division de la population de l’ONU publie les estimations et projections démographiques. Pour la dette et les finances publiques françaises, les dossiers s’appuient aussi sur l’Insee, l’Agence France Trésor et Eurostat.",
    sources: [
      { label: "Banque mondiale : données et indicateurs", href: "https://data.worldbank.org/" },
      { label: "Nations unies : World Population Prospects", href: "https://population.un.org/wpp/" },
      { label: "Catalogue des sources de Datlas", href: "/sources" },
    ],
  },
  {
    id: "datlas-comparaison",
    q: "Comment comparer les données de deux pays ?",
    r: "Choisissez les pays, puis un indicateur sur le comparateur. Pour interpréter un écart, comparez la même année, la même unité et le même périmètre. Un PIB total, un PIB par habitant et un PIB en parité de pouvoir d’achat répondent à trois questions différentes.",
    sources: [{ label: "Ouvrir le comparateur", href: "/comparer" }, { label: "Méthodologie des données", href: "/methodologie-donnees" }],
  },
  {
    id: "datlas-compteurs",
    q: "Le compteur de PIB mondial est-il une mesure en direct ?",
    r: "Non. Il répartit une valeur annuelle de référence dans le temps pour illustrer un ordre de grandeur. Ce n’est ni une mesure à la seconde ni une prévision de l’activité économique.",
    sources: [{ label: "Méthodologie des données", href: "/methodologie-donnees" }],
  },
  {
    id: "datlas-classements",
    q: "Que veut dire « dernière valeur disponible » dans un classement ?",
    r: "C’est la donnée la plus récente dont Datlas dispose pour chaque pays. La période peut différer d’un pays à l’autre : vérifiez la colonne « Année » avant d’interpréter un écart. Un pays sans donnée n’est pas assimilé à zéro ni classé dernier.",
    sources: [{ label: "Voir les classements par indicateur", href: "/classements" }],
  },
  {
    id: "datlas-corriger",
    q: "Comment signaler une donnée qui semble inexacte ?",
    r: "Indiquez la page, le chiffre concerné et, si possible, la publication qui vous fait douter. Cela permet de vérifier si l’écart vient de la date, de la définition ou d’une erreur.",
    sources: [{ label: "Signaler un chiffre ou une source", href: "/contact?objet=erreur" }, { label: "Méthodologie éditoriale", href: "/methodologie" }],
  },
];
