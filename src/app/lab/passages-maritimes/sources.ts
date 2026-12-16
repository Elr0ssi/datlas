/* Registre des sources du prototype « Passages maritimes — Lab ».
   « acces » dit comment la donnée a été lue depuis l'environnement de développement :
   - direct : fichier ou API interrogés directement (script reproductible) ;
   - miroir : copie fidèle d'un fichier officiel (le site d'origine n'était pas joignable) ;
   - recherche : chiffre lu dans un extrait de moteur de recherche, page d'origine non ouverte (À RECOUPER). */

export type Acces = "direct" | "miroir" | "recherche";
export type Source = {
  organisme: string;
  titre: string;
  url: string;
  publie?: string;
  consulte: string;
  acces: Acces;
  note?: string;
};

export const SOURCES = {
  eia: {
    organisme: "U.S. Energy Information Administration (EIA)",
    titre: "World Oil Transit Chokepoints — tableaux 1 à 8 (estimations EIA d'après le suivi de pétroliers Vortexa)",
    url: "https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints",
    publie: "2026-03-03",
    consulte: "2026-12-15",
    acces: "miroir",
    note: "eia.gov non joignable depuis l'environnement : tableaux lus dans le miroir public github.com/datasets/oil-chokepoints (instantané du 29/11/2026, sommes de contrôle publiées). Données 2020 – 1er semestre 2025 : elles ne décrivent pas la crise d'Ormuz de 2026.",
  },
  portwatch: {
    organisme: "FMI (IMF) PortWatch",
    titre: "Daily Chokepoint Transit Calls and Trade Volume Estimates (comptages AIS)",
    url: "https://portwatch.imf.org/pages/cb5856222a5b4105adc6ee7e880a1730",
    consulte: "2026-12-15",
    acces: "direct",
    note: "Service ArcGIS public interrogé par scripts/flux/importer-portwatch.mjs (agrégation mensuelle).",
  },
  wikipedia: {
    organisme: "Wikipédia (anglais)",
    titre: "Articles Strait of Hormuz, Strait of Malacca, Bab al-Mandab Strait, Suez Canal, Panama Canal, Panamax, Suezmax, Malaccamax, Bosporus, Dardanelles, Strait of Gibraltar, Strait of Dover, Øresund, Taiwan Strait, Lombok Strait, Ever Given",
    url: "https://en.wikipedia.org/wiki/Strait_of_Hormuz",
    consulte: "2026-12-15",
    acces: "direct",
    note: "Utilisé uniquement pour la géographie physique (largeur, profondeur, gabarits), à recouper avec les autorités hydrographiques.",
  },
  hormuz2026: {
    organisme: "Wikipédia (anglais)",
    titre: "2026 Strait of Hormuz crisis",
    url: "https://en.wikipedia.org/wiki/2026_Strait_of_Hormuz_crisis",
    consulte: "2026-12-15",
    acces: "direct",
    note: "Source secondaire ; les comptages de navires utilisés dans le prototype viennent de PortWatch.",
  },
  rmt2024: {
    organisme: "CNUCED (UNCTAD)",
    titre: "Review of Maritime Transport 2024 — Navigating maritime chokepoints",
    url: "https://unctad.org/publication/review-maritime-transport-2024",
    publie: "2024-10-22",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  unctad2024: {
    organisme: "CNUCED (UNCTAD)",
    titre: "Navigating troubled waters: impact to global trade of disruption of shipping routes in the Red Sea, Black Sea and Panama Canal",
    url: "https://unctad.org/system/files/official-document/osginf2024d2_en.pdf",
    publie: "2024-02",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  pemp: {
    organisme: "J.-P. Rodrigue, T. Notteboom — Port Economics, Management and Policy",
    titre: "Routing Options between Shanghai, Rotterdam and New York (16 nœuds, sans escale)",
    url: "https://porteconomicsmanagement.org/routing-options-shanghai-rotterdam/",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  eiaPanama2016: {
    organisme: "U.S. Energy Information Administration (EIA)",
    titre: "Today in Energy — Panama Canal expansion and U.S. LNG exports (durées Golfe du Mexique – Japon)",
    url: "https://www.eia.gov/todayinenergy/detail.php?id=26892",
    publie: "2016",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  acpTarif: {
    organisme: "Autoridad del Canal de Panamá (ACP)",
    titre: "Official Tariff — Item 1010 Tolls, en vigueur au 1er janvier 2025",
    url: "https://pancanal.com/wp-content/uploads/2024/01/Nuevas-tarifas-serie-1010-INGLES_efectivas-1Ene2025-V2.pdf",
    publie: "2024",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  acpRapport: {
    organisme: "Autoridad del Canal de Panamá (ACP)",
    titre: "Annual Report 2025 (exercice clos le 30 septembre 2025)",
    url: "https://pancanal.com/wp-content/uploads/2026/02/Informe-2025Eng.pdf",
    publie: "2026-02",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  panamaSecheresse: {
    organisme: "Bloomberg, repris par SupplyChainBrain",
    titre: "Panama Canal Eases Limits That Caused Global Shipping Bottleneck",
    url: "https://www.supplychainbrain.com/logistics/global-gateways/article/15878522/panama-canal-eases-limits-that-caused-global-shipping-bottleneck",
    publie: "2024-08",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  scaRecettes: {
    organisme: "Autorité du canal de Suez (SCA), déclarations reprises par Ahram Online",
    titre: "Recettes annuelles du canal (2023 : 10,25 Md$ ; 2024 : 3,991 Md$)",
    url: "https://english.ahram.org.eg/NewsContent/1/1235/571808/Egypt/Urban--Transport/Suez-Canal-revenue-rises--to--billion-in-FY--Chair.aspx",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  scaRabais: {
    organisme: "Autorité du canal de Suez (SCA), circulaire 3/2025, reprise par PortNews",
    titre: "Rabais de 15 % pour les porte-conteneurs ≥ 130 000 SCNT (à partir du 15 mai 2025, 90 jours)",
    url: "https://en.portnews.ru/news/376884/",
    publie: "2025-05",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  suezTiers: {
    organisme: "Estimations de tiers (Lexcouncil, Ballast Markets)",
    titre: "Ordres de grandeur du péage de Suez pour un grand porte-conteneurs",
    url: "https://lexcouncil.com/en/insights/suez-canal-transit-fees-2026",
    consulte: "2026-12-15",
    acces: "recherche",
    note: "Pas un barème officiel : le péage dépend du SCNT de chaque navire, des surtaxes et du DTS.",
  },
  lloyds2021: {
    organisme: "Lloyd's List, repris par Al Jazeera",
    titre: "Suez blockage seen halting $9.6bn a day of ship traffic",
    url: "https://www.aljazeera.com/economy/2021/3/25/suez-blockage-seen-halting-9-6-billion-a-day-of-ship-traffic",
    publie: "2021-03-25",
    consulte: "2026-12-15",
    acces: "recherche",
  },
  montreux: {
    organisme: "Convention de Montreux (1936), annexe I ; Wikipédia « Bosporus »",
    titre: "Liberté de passage des navires de commerce ; droits sanitaires, de phares et de sauvetage",
    url: "https://en.wikipedia.org/wiki/Montreux_Convention_Regarding_the_Regime_of_the_Straits",
    consulte: "2026-12-15",
    acces: "direct",
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;
