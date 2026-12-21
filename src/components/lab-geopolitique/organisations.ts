/* ═══════════════════════════════════════════════════════════════════════════
   PROTOTYPE /lab/geopolitique-v2 — ALLIANCES ET ORGANISATIONS

   Les pays sont désignés par le nom de leur géométrie Natural Earth (la clé des cartes du site),
   le nom français est lu dans src/data/countryNamesFr.ts.

   Méthode de vérification (15 décembre 2026) :
     - la liste et les dates viennent de la source officielle citée (URL de référence) ;
     - les sites officiels n'étant pas joignables depuis l'environnement de travail, la liste a été
       recoupée sur la page Wikipédia de l'organisation (version du 15 décembre 2026) et, pour les
       changements de 2024-2026, sur des dépêches datées (citées en note) ;
     - tout statut ambigu ou contesté est marqué comme tel, jamais tranché.
   À faire avant adoption : recontrôle de chaque liste sur le site officiel (voir le rapport d'agent).
   ═══════════════════════════════════════════════════════════════════════════ */

export type Statut = "membre" | "suspendu" | "participation-gelee" | "statut-ambigu";

export interface Membre {
  /** Nom de la géométrie Natural Earth. */
  ne: string;
  /** Date d'adhésion : AAAA, AAAA-MM ou AAAA-MM-JJ. */
  date: string;
  statut?: Statut;
  note?: string;
}

/** Un territoire qui a sa propre géométrie mais relève d'un membre (ou dont le statut est contesté). */
export interface Territoire {
  ne: string;
  libelle: string;
  note: string;
}

export interface Organisation {
  id: string;
  sigle: string;
  nom: string;
  nature: string;
  fondation: string;
  /** Teinte d'allumage sur la carte. */
  couleur: string;
  source: { libelle: string; url: string };
  recoupement: { libelle: string; url: string; consulte: string }[];
  note?: string;
  membres: Membre[];
  territoires?: Territoire[];
  /** Membres qui ne sont pas des États (UE, UA au G20) : listés, pas cartographiés. */
  autresMembres?: string[];
}

const WP = (titre: string) => `https://en.wikipedia.org/wiki/${titre}`;
const CONSULTE = "2026-12-15";

const otanFondateurs = ["Belgium", "Canada", "Denmark", "France", "Iceland", "Italy", "Luxembourg", "Netherlands", "Norway", "Portugal", "United Kingdom", "United States of America"];

export const ORGANISATIONS: Organisation[] = [
  {
    id: "otan",
    sigle: "OTAN",
    nom: "Organisation du traité de l'Atlantique Nord",
    nature: "Alliance militaire (défense collective, article 5 du traité de Washington)",
    fondation: "1949",
    couleur: "#4f8cff",
    source: { libelle: "OTAN, « Member countries »", url: "https://www.nato.int/cps/en/natohq/topics_52044.htm" },
    recoupement: [{ libelle: "Wikipédia (en), Member states of NATO", url: WP("Member_states_of_NATO"), consulte: CONSULTE }],
    note: "32 États membres. Les membres fondateurs sont datés de 1949 (traité signé le 4 avril, entré en vigueur le 24 août). La France, fondatrice, a quitté le commandement intégré en 1966 et l'a réintégré en 2009 sans cesser d'être membre.",
    membres: [
      ...otanFondateurs.map((ne) => ({ ne, date: "1949" })),
      { ne: "Greece", date: "1952-02-18" },
      { ne: "Turkey", date: "1952-02-18" },
      { ne: "Germany", date: "1955-05-06", note: "République fédérale d'Allemagne en 1955 ; l'Allemagne réunifiée depuis 1990." },
      { ne: "Spain", date: "1982-05-30" },
      { ne: "Czechia", date: "1999-03-12" },
      { ne: "Hungary", date: "1999-03-12" },
      { ne: "Poland", date: "1999-03-12" },
      ...["Bulgaria", "Estonia", "Latvia", "Lithuania", "Romania", "Slovakia", "Slovenia"].map((ne) => ({ ne, date: "2004-03-29" })),
      { ne: "Albania", date: "2009-04-01" },
      { ne: "Croatia", date: "2009-04-01" },
      { ne: "Montenegro", date: "2017-06-05" },
      { ne: "North Macedonia", date: "2020-03-27" },
      { ne: "Finland", date: "2023-04-04" },
      { ne: "Sweden", date: "2024-03-07" },
    ],
    territoires: [
      { ne: "Greenland", libelle: "Groenland (Danemark)", note: "Partie du Royaume de Danemark, couverte par le traité." },
      { ne: "Faeroe Is.", libelle: "Îles Féroé (Danemark)", note: "Partie du Royaume de Danemark." },
      { ne: "Åland", libelle: "Åland (Finlande)", note: "Partie de la Finlande ; statut démilitarisé." },
    ],
  },
  {
    id: "ue",
    sigle: "UE",
    nom: "Union européenne",
    nature: "Union politique et économique (traités de l'UE)",
    fondation: "1958 (CEE), 1993 (UE)",
    couleur: "#ffc83d",
    source: { libelle: "Union européenne, « Pays de l'UE »", url: "https://european-union.europa.eu/principles-countries-history/eu-countries_fr" },
    recoupement: [{ libelle: "Wikipédia (en), Member state of the European Union", url: WP("Member_state_of_the_European_Union"), consulte: CONSULTE }],
    note: "27 États membres. Date d'adhésion aux Communautés européennes (CEE à partir de 1958), reprise par l'UE en 1993. Le Royaume-Uni (membre de 1973 à 2020) n'est plus membre.",
    membres: [
      ...["Belgium", "France", "Germany", "Italy", "Luxembourg", "Netherlands"].map((ne) => ({ ne, date: "1958-01-01" })),
      { ne: "Denmark", date: "1973-01-01", note: "Le Groenland a quitté la CEE en 1985 ; les îles Féroé n'en ont jamais fait partie." },
      { ne: "Ireland", date: "1973-01-01" },
      { ne: "Greece", date: "1981-01-01" },
      { ne: "Spain", date: "1986-01-01" },
      { ne: "Portugal", date: "1986-01-01" },
      { ne: "Austria", date: "1995-01-01" },
      { ne: "Finland", date: "1995-01-01" },
      { ne: "Sweden", date: "1995-01-01" },
      ...["Cyprus", "Czechia", "Estonia", "Hungary", "Latvia", "Lithuania", "Malta", "Poland", "Slovakia", "Slovenia"].map((ne) => ({ ne, date: "2004-05-01" })),
      { ne: "Bulgaria", date: "2007-01-01" },
      { ne: "Romania", date: "2007-01-01" },
      { ne: "Croatia", date: "2013-07-01" },
    ],
    territoires: [
      { ne: "N. Cyprus", libelle: "Nord de Chypre", note: "Territoire de la République de Chypre (membre) au regard du droit international ; l'application du droit de l'UE y est suspendue (protocole n° 10 de l'acte d'adhésion de 2003). La « République turque de Chypre du Nord » n'est reconnue que par la Turquie." },
      { ne: "Åland", libelle: "Åland (Finlande)", note: "Dans l'UE, avec des dérogations fiscales." },
    ],
  },
  {
    id: "otsc",
    sigle: "OTSC",
    nom: "Organisation du traité de sécurité collective",
    nature: "Alliance militaire (traité de Tachkent de 1992, organisation depuis 2002)",
    fondation: "1992 (traité), 2002 (organisation)",
    couleur: "#ff6474",
    source: { libelle: "OTSC, site officiel", url: "https://odkb-csto.org/" },
    recoupement: [
      { libelle: "Wikipédia (en), Collective Security Treaty Organization", url: WP("Collective_Security_Treaty_Organization"), consulte: CONSULTE },
      { libelle: "Anadolu, « CSTO strips Armenia of voting rights… » (11 novembre 2026)", url: "https://www.aa.com.tr/en/asia-pacific/csto-strips-armenia-of-voting-rights-over-failure-to-meet-obligations-kremlin/4120954", consulte: CONSULTE },
    ],
    note: "6 États membres en droit. Date d'adhésion au traité de sécurité collective. Anciens membres : Azerbaïdjan, Géorgie, Ouzbékistan.",
    membres: [
      { ne: "Armenia", date: "1992-05-15", statut: "participation-gelee", note: "Participation « gelée » par Erevan depuis février 2024 ; aucun retrait formel notifié. Droits de vote suspendus le 11 novembre 2026 selon le Kremlin (dépêche Anadolu)." },
      { ne: "Kazakhstan", date: "1992-05-15" },
      { ne: "Kyrgyzstan", date: "1992-05-15" },
      { ne: "Russia", date: "1992-05-15" },
      { ne: "Tajikistan", date: "1992-05-15" },
      { ne: "Belarus", date: "1993" },
    ],
  },
  {
    id: "ocs",
    sigle: "OCS",
    nom: "Organisation de coopération de Shanghai",
    nature: "Organisation régionale de sécurité et de coopération",
    fondation: "2001",
    couleur: "#41c7a5",
    source: { libelle: "OCS, « About SCO » (secrétariat)", url: "https://eng.sectsco.org/about_sco/" },
    recoupement: [{ libelle: "Wikipédia (en), Shanghai Cooperation Organisation", url: WP("Shanghai_Cooperation_Organisation"), consulte: CONSULTE }],
    note: "10 États membres. Observateurs (Afghanistan, Mongolie) et partenaires de dialogue (dont le Laos depuis 2025) ne sont pas membres et ne sont pas allumés.",
    membres: [
      ...["China", "Kazakhstan", "Kyrgyzstan", "Russia", "Tajikistan", "Uzbekistan"].map((ne) => ({ ne, date: "2001-06-15" })),
      { ne: "India", date: "2017-06-09" },
      { ne: "Pakistan", date: "2017-06-09" },
      { ne: "Iran", date: "2023-07-04" },
      { ne: "Belarus", date: "2024-07-04" },
    ],
  },
  {
    id: "brics",
    sigle: "BRICS",
    nom: "BRICS",
    nature: "Forum intergouvernemental (pas de traité constitutif ni de secrétariat)",
    fondation: "2009",
    couleur: "#d6a77a",
    source: { libelle: "Présidence indienne des BRICS 2026, déclaration de New Delhi (12 septembre 2026)", url: "https://www.pmindia.gov.in/en/news_updates/brics-new-delhi-declaration-building-for-resilience-innovation-cooperation-and-sustainability/" },
    recoupement: [
      { libelle: "Wikipédia (en), BRICS", url: WP("BRICS"), consulte: CONSULTE },
      { libelle: "Al Jazeera, « BRICS summit 2026: What are the key takeaways? » (13 septembre 2026)", url: "https://www.aljazeera.com/news/2026/9/13/brics-summit-2026-what-are-the-key-takeaways", consulte: CONSULTE },
    ],
    note: "10 membres confirmés, plus l'Arabie saoudite dont le statut est ambigu. Les « pays partenaires » (Biélorussie, Bolivie, Kazakhstan, Cuba, Malaisie, Nigeria, Thaïlande, Ouganda, Ouzbékistan, Viêt Nam…) ne sont pas membres.",
    membres: [
      ...["Brazil", "Russia", "India", "China"].map((ne) => ({ ne, date: "2009-06-16", note: "Premier sommet du BRIC, Iekaterinbourg." })),
      { ne: "South Africa", date: "2010", note: "Invitée fin 2010, premier sommet comme membre en 2011." },
      ...["Egypt", "Ethiopia", "Iran", "United Arab Emirates"].map((ne) => ({ ne, date: "2024-01-01" })),
      { ne: "Indonesia", date: "2025-01-06" },
      { ne: "Saudi Arabia", date: "2023", statut: "statut-ambigu", note: "Invitée au sommet de Johannesburg (août 2023) ; comptée comme membre par des sources officielles des BRICS, mais Riyad n'a pas confirmé publiquement son adhésion." },
    ],
  },
  {
    id: "asean",
    sigle: "ASEAN",
    nom: "Association des nations de l'Asie du Sud-Est",
    nature: "Organisation régionale politique et économique",
    fondation: "1967",
    couleur: "#9ec7d8",
    source: { libelle: "ASEAN, « Forging a New Era: Timor-Leste Admitted into ASEAN » (26 octobre 2025)", url: "https://asean.org/forging-a-new-era-timor-leste-admitted-into-asean/" },
    recoupement: [{ libelle: "Wikipédia (en), ASEAN", url: WP("ASEAN"), consulte: CONSULTE }],
    note: "11 États membres depuis l'admission du Timor-Leste le 26 octobre 2025.",
    membres: [
      ...["Indonesia", "Malaysia", "Philippines", "Singapore", "Thailand"].map((ne) => ({ ne, date: "1967-08-08" })),
      { ne: "Brunei", date: "1984-01-07" },
      { ne: "Vietnam", date: "1995-07-28" },
      { ne: "Laos", date: "1997-07-23" },
      { ne: "Myanmar", date: "1997-07-23" },
      { ne: "Cambodia", date: "1999-04-30" },
      { ne: "Timor-Leste", date: "2025-10-26" },
    ],
  },
  {
    id: "ua",
    sigle: "UA",
    nom: "Union africaine",
    nature: "Organisation continentale (acte constitutif de 2000)",
    fondation: "2002 (OUA : 1963)",
    couleur: "#b48cff",
    source: { libelle: "Union africaine, état des signatures et ratifications de l'Acte constitutif", url: "https://au.int/sites/default/files/treaties/7758-sl-constitutive_act_of_the_african_union_2.pdf" },
    recoupement: [{ libelle: "Wikipédia (en), Member states of the African Union", url: WP("Member_states_of_the_African_Union"), consulte: CONSULTE }],
    note: "55 États membres. Les 53 membres de l'OUA le sont devenus à la création de l'UA (9 juillet 2002) ; date indiquée : 2002, sauf Soudan du Sud et Maroc. Une suspension (changement anticonstitutionnel de gouvernement) prive de participation sans retirer la qualité de membre : liste des suspensions à confirmer sur les communiqués du Conseil de paix et de sécurité.",
    membres: [
      ...[
        "Algeria", "Angola", "Benin", "Botswana", "Burundi", "Cabo Verde", "Cameroon", "Central African Rep.", "Chad", "Comoros", "Congo",
        "Dem. Rep. Congo", "Côte d'Ivoire", "Djibouti", "Egypt", "Eq. Guinea", "Eritrea", "eSwatini", "Ethiopia", "Gabon", "Gambia", "Ghana",
        "Guinea", "Kenya", "Lesotho", "Liberia", "Libya", "Malawi", "Mauritania", "Mauritius", "Mozambique", "Namibia", "Nigeria", "Rwanda",
        "São Tomé and Principe", "Senegal", "Seychelles", "Sierra Leone", "Somalia", "South Africa", "Tanzania", "Togo", "Tunisia", "Uganda",
        "Zambia", "Zimbabwe",
      ].map((ne) => ({ ne, date: "2002" })),
      ...["Burkina Faso", "Guinea-Bissau", "Madagascar", "Mali", "Niger", "Sudan"].map((ne) => ({ ne, date: "2002", statut: "suspendu" as Statut, note: "Suspendu de participation (coup d'État) ; d'après la liste de Wikipédia au 15 décembre 2026." })),
      { ne: "W. Sahara", date: "2002", note: "République arabe sahraouie démocratique (RASD), membre de l'OUA depuis 1982 puis de l'UA. Le territoire du Sahara occidental est contesté : le Maroc en administre la majeure partie." },
      { ne: "S. Sudan", date: "2011-07-27" },
      { ne: "Morocco", date: "2017-01-31", note: "Retiré de l'OUA en 1984 après l'admission de la RASD ; réadmis dans l'UA en 2017." },
    ],
    territoires: [
      { ne: "Somaliland", libelle: "Somaliland", note: "Autoproclamé indépendant en 1991, non reconnu par l'UA : territoire de la Somalie (membre) au regard du droit international." },
    ],
  },
  {
    id: "g20",
    sigle: "G20",
    nom: "Groupe des vingt",
    nature: "Forum intergouvernemental (pas de traité ni de secrétariat permanent)",
    fondation: "1999",
    couleur: "#ff9f5a",
    source: { libelle: "G20, « G20 Members »", url: "https://g20.org/about-g20/g20-members/g20-world/" },
    recoupement: [{ libelle: "Wikipédia (en), G20", url: WP("G20"), consulte: CONSULTE }],
    note: "19 États, plus l'Union européenne et l'Union africaine (membre depuis le 9 septembre 2023), qui ne sont pas cartographiées comme des pays.",
    membres: [
      "Argentina", "Australia", "Brazil", "Canada", "China", "France", "Germany", "India", "Indonesia", "Italy", "Japan", "Mexico", "Russia",
      "Saudi Arabia", "South Africa", "South Korea", "Turkey", "United Kingdom", "United States of America",
    ].map((ne) => ({ ne, date: "1999" })),
    autresMembres: ["Union européenne (1999)", "Union africaine (2023-09-09)"],
  },
];

export const LIBELLE_STATUT: Record<Statut, string> = {
  membre: "Membre",
  suspendu: "Membre suspendu",
  "participation-gelee": "Participation gelée",
  "statut-ambigu": "Statut ambigu",
};

/** « 2004-03-29 » → « 29 mars 2004 » ; « 1993 » → « 1993 ». */
export function dateFr(d: string): string {
  const [a, m, j] = d.split("-");
  const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  if (j) return `${Number(j) === 1 ? "1er" : Number(j)} ${mois[Number(m) - 1]} ${a}`;
  if (m) return `${mois[Number(m) - 1]} ${a}`;
  return a;
}
