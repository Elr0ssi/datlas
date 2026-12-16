import type { SourceId } from "./sources";

/* Fiches des passages maritimes. Chaque chiffre porte sa source (voir sources.ts), sa période et sa nature.
   Les comptages de navires (PortWatch) sont ajoutés côté serveur par portwatch.ts : ils ne sont pas écrits ici.
   Coordonnées : [longitude, latitude] en degrés. */

export type Nature = "observation" | "estimation" | "déclaration" | "calcul" | "réglementation";
export type Chiffre = { v: number; periode: string; source: SourceId; nature: Nature };
export type Fait = { libelle: string; valeur: string; source: SourceId; nature?: Nature };
export type Evenement = { date: string; texte: string; source: SourceId };
export type Sens = "aller" | "double";

export type Passage = {
  id: string;
  nom: string;
  type: "détroit" | "canal" | "cap";
  relie: string;
  riverains: string;
  coord: [number, number];
  /** Zoom de la vue régionale et de la vue détaillée (1 = globe entier). */
  zoomRegion: number;
  zoomDetail: number;
  /** Axe local du flux dominant, du point d'entrée vers le point de sortie. */
  axe: [[number, number], [number, number]];
  sens: Sens;
  sensTexte: string;
  /** Nom du passage dans PortWatch (champ portname), s'il est suivi. */
  portwatch?: string;
  /** Pétrole total (brut + produits), millions de barils par jour (EIA). */
  petrole?: Chiffre[];
  brut?: Chiffre;
  produits?: Chiffre;
  /** GNL, milliards de pieds cubes par jour (EIA). */
  gnl?: Chiffre[];
  eiaPerimetre?: string;
  geographie: Fait[];
  peage: { existe: boolean; texte: string; exemples?: Fait[] };
  transit?: Fait;
  cargaisons: string;
  dependants?: Fait;
  alternatives: string;
  perturbations: Evenement[];
};

const eia = (v: number, periode: string): Chiffre => ({ v, periode, source: "eia", nature: "estimation" });

export const PASSAGES: Passage[] = [
  {
    id: "ormuz",
    nom: "Détroit d'Ormuz",
    type: "détroit",
    relie: "golfe Persique ↔ golfe d'Oman (océan Indien)",
    riverains: "Iran, Oman (Musandam)",
    coord: [56.45, 26.45],
    zoomRegion: 6,
    zoomDetail: 22,
    axe: [[55.2, 26.25], [57.4, 25.55]],
    sens: "aller",
    sensTexte: "sortant du Golfe (exportations de brut, produits et GNL)",
    portwatch: "Strait of Hormuz",
    petrole: [eia(21.8, "2023"), eia(20.7, "2024"), eia(20.9, "S1 2025")],
    brut: eia(14.7, "S1 2025"),
    produits: eia(6.1, "S1 2025"),
    gnl: [eia(10.5, "2024"), eia(11.4, "S1 2025")],
    geographie: [
      { libelle: "Largeur minimale", valeur: "≈ 39 km (21 milles nautiques)", source: "wikipedia" },
      { libelle: "Dispositif de séparation du trafic", valeur: "2 voies de 2 milles nautiques (≈ 3,7 km) chacune, séparées par une zone de 2 milles", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Brut et condensats (14,7 Mb/j au S1 2025), produits pétroliers (6,1 Mb/j), GNL du Qatar et des Émirats (11,4 Gpi³/j).",
    dependants: { libelle: "Destinations du brut (S1 2025)", valeur: "Chine 5,4 Mb/j ; autres Asie-Océanie 2,3 ; Inde 2,1 ; Corée du Sud 1,8 ; Japon 1,7 ; Europe 0,6. Origines : Arabie saoudite 5,6 ; Irak 3,3 ; Émirats 2,1 ; Iran 1,6 ; Koweït 1,5.", source: "eia", nature: "estimation" },
    alternatives: "Aucune route maritime de remplacement. Oléoducs de contournement saoudien (Est-Ouest vers la mer Rouge) et émirien (vers Fujaïrah) : environ 4,7 Mb/j selon l'EIA (mars 2026).",
    perturbations: [
      { date: "28 févr. 2026 →", texte: "Guerre entre les États-Unis, Israël et l'Iran : le passage est largement bloqué par l'Iran (avertissements, attaques de navires, mines). L'OMI signale le 21 avril environ 2 000 navires et 20 000 marins bloqués dans le Golfe. Le Brent dépasse 100 $ le 8 mars (pic à 126 $).", source: "hormuz2026" },
      { date: "2026", texte: "Les comptages AIS de PortWatch (ci-dessus) mesurent l'effondrement des transits ; certains navires naviguent transpondeur coupé, les comptages peuvent donc sous-estimer le trafic.", source: "portwatch" },
    ],
  },
  {
    id: "malacca",
    nom: "Détroit de Malacca",
    type: "détroit",
    relie: "mer d'Andaman (océan Indien) ↔ mer de Chine méridionale",
    riverains: "Malaisie, Indonésie, Singapour",
    coord: [100.6, 3.0],
    zoomRegion: 4.5,
    zoomDetail: 12,
    axe: [[97.6, 5.7], [103.6, 1.3]],
    sens: "aller",
    sensTexte: "vers l'Asie orientale (brut du Golfe vers la Chine, la Corée, le Japon)",
    portwatch: "Malacca Strait",
    petrole: [eia(24.0, "2023"), eia(22.5, "2024"), eia(23.2, "S1 2025")],
    brut: eia(16.6, "S1 2025"),
    produits: eia(6.5, "S1 2025"),
    gnl: [eia(10.1, "2024"), eia(9.2, "S1 2025")],
    geographie: [
      { libelle: "Longueur", valeur: "≈ 900 km", source: "wikipedia" },
      { libelle: "Largeur minimale", valeur: "≈ 2,8 km (1,5 mille nautique) au chenal Phillip, au sud de Singapour", source: "wikipedia" },
      { libelle: "Profondeur minimale", valeur: "25 m", source: "wikipedia" },
      { libelle: "Gabarit « Malaccamax »", valeur: "tirant d'eau 20,5 m, longueur 333 m", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Le premier passage pétrolier du monde selon l'EIA ; conteneurs (hub de Singapour), vrac, GNL.",
    dependants: { libelle: "Destinations du brut (S1 2025)", valeur: "Chine 7,9 Mb/j ; Corée du Sud 2,4 ; Japon 2,1 ; autres Asie-Océanie 1,5 ; Singapour 0,8 ; Taïwan 0,8.", source: "eia", nature: "estimation" },
    alternatives: "Détroits de la Sonde (peu profond) ou de Lombok puis Makassar (navires trop profonds pour Malacca), au prix de plusieurs jours de mer.",
    perturbations: [],
  },
  {
    id: "bab-el-mandeb",
    nom: "Détroit de Bab el-Mandeb",
    type: "détroit",
    relie: "mer Rouge ↔ golfe d'Aden",
    riverains: "Yémen, Djibouti, Érythrée",
    coord: [43.4, 12.6],
    zoomRegion: 5,
    zoomDetail: 18,
    axe: [[42.7, 13.8], [44.2, 12.1]],
    sens: "aller",
    sensTexte: "vers le sud en 2025 (brut russe vers l'Inde) — le sens dominant a changé avec la crise",
    portwatch: "Bab el-Mandeb Strait",
    petrole: [eia(9.3, "2023"), eia(4.1, "2024"), eia(4.2, "S1 2025")],
    brut: eia(2.4, "S1 2025"),
    produits: eia(1.8, "S1 2025"),
    gnl: [eia(4.2, "2023"), eia(0.0, "2024"), eia(0.0, "S1 2025")],
    geographie: [
      { libelle: "Largeur minimale", valeur: "≈ 26 km ; deux chenaux de 2 milles pour le trafic", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Conteneurs Asie–Europe, pétrole et GNL en temps normal ; trafic divisé par plus de deux depuis fin 2023.",
    alternatives: "Contournement par le cap de Bonne-Espérance (voir comparaison d'itinéraires).",
    perturbations: [
      { date: "nov. 2023 →", texte: "Attaques houthies contre la navigation : à la mi-2024, le tonnage transitant par le golfe d'Aden recule de 76 % et les arrivées au cap de Bonne-Espérance augmentent de 89 %.", source: "rmt2024" },
      { date: "2023 → 2024", texte: "Flux pétrolier : 9,3 → 4,1 Mb/j ; GNL : 4,2 Gpi³/j → quasi nul.", source: "eia" },
    ],
  },
  {
    id: "suez",
    nom: "Canal de Suez",
    type: "canal",
    relie: "Méditerranée ↔ mer Rouge",
    riverains: "Égypte",
    coord: [32.35, 30.55],
    zoomRegion: 5,
    zoomDetail: 16,
    axe: [[32.3, 31.25], [32.55, 29.95]],
    sens: "aller",
    sensTexte: "vers le sud en 2025 pour le pétrole (Russie → Inde) ; trafic dans les deux sens",
    portwatch: "Suez Canal",
    petrole: [eia(8.8, "2023"), eia(4.8, "2024"), eia(4.9, "S1 2025")],
    brut: eia(2.8, "S1 2025"),
    produits: eia(2.1, "S1 2025"),
    gnl: [eia(4.1, "2023"), eia(0.5, "2024"), eia(0.9, "S1 2025")],
    eiaPerimetre: "Pétrole : canal + oléoduc SUMED ; GNL : canal seul.",
    geographie: [
      { libelle: "Longueur", valeur: "193,3 km", source: "wikipedia" },
      { libelle: "Profondeur / largeur", valeur: "24 m / 205 m", source: "wikipedia" },
      { libelle: "Gabarit « Suezmax »", valeur: "tirant d'eau maximal 20,1 m (largeur 50 m à ce tirant)", source: "wikipedia" },
    ],
    transit: { libelle: "Durée de traversée", valeur: "11 à 16 heures, à environ 8 nœuds", source: "wikipedia" },
    peage: {
      existe: true,
      texte: "Péage calculé par l'Autorité du canal (SCA) sur le tonnage net de Suez (SCNT) de chaque navire, en DTS, selon le type, l'état (chargé / lège) et des surtaxes. Il n'existe pas de tarif unique.",
      exemples: [
        { libelle: "Grand porte-conteneurs (10 000 – 20 000 EVP), un passage", valeur: "≈ 300 000 à 700 000 $ selon les estimations de tiers", source: "suezTiers", nature: "estimation" },
        { libelle: "Rabais commercial", valeur: "−15 % pour les porte-conteneurs ≥ 130 000 SCNT (circulaire 3/2025, 90 jours à partir du 15 mai 2025)", source: "scaRabais", nature: "réglementation" },
        { libelle: "Recettes annuelles du canal", valeur: "10,25 Md$ (2023) → 3,991 Md$ (2024)", source: "scaRecettes", nature: "déclaration" },
      ],
    },
    cargaisons: "Conteneurs Asie–Europe (premier usage du canal selon la CNUCED), pétrole, GNL, vrac.",
    dependants: { libelle: "Part du commerce mondial", valeur: "12 à 15 % du commerce mondial en 2023 (CNUCED)", source: "unctad2024", nature: "estimation" },
    alternatives: "Cap de Bonne-Espérance : Shanghai–Rotterdam passe de 10 600 à 13 800 milles nautiques (+8 jours à 16 nœuds). Oléoduc SUMED pour une partie du pétrole.",
    perturbations: [
      { date: "23 – 29 mars 2021", texte: "Échouement de l'Ever Given : canal fermé six jours ; Lloyd's List estimait à 9,6 Md$ par jour la valeur des marchandises transitant par le canal (estimation « approximative »).", source: "lloyds2021" },
      { date: "2024", texte: "Crise de la mer Rouge : à la mi-2024 le tonnage transitant par le canal recule de 70 % ; recettes divisées par 2,6 entre 2023 et 2024.", source: "rmt2024" },
    ],
  },
  {
    id: "panama",
    nom: "Canal de Panama",
    type: "canal",
    relie: "mer des Caraïbes (Atlantique) ↔ océan Pacifique",
    riverains: "Panama",
    coord: [-79.7, 9.1],
    zoomRegion: 5,
    zoomDetail: 18,
    axe: [[-79.95, 9.4], [-79.5, 8.85]],
    sens: "aller",
    sensTexte: "pétrole surtout vers le sud (Atlantique → Pacifique : 2,2 Mb/j contre 0,1 vers le nord, exercice 2025)",
    portwatch: "Panama Canal",
    petrole: [
      { v: 2.2, periode: "exercice 2023", source: "eia", nature: "observation" },
      { v: 2.0, periode: "exercice 2024", source: "eia", nature: "observation" },
      { v: 2.3, periode: "exercice 2025", source: "eia", nature: "observation" },
    ],
    eiaPerimetre: "Exercices d'octobre à septembre, données de l'Autorité du canal reprises par l'EIA ; GNL < 0,3 Gpi³/j (non chiffré).",
    geographie: [
      { libelle: "Longueur", valeur: "82 km ; lac Gatún à 26 m au-dessus de la mer", source: "wikipedia" },
      { libelle: "Gabarit « Panamax » (anciennes écluses)", valeur: "289,6 m × 32,31 m, tirant d'eau 12,04 m", source: "wikipedia" },
      { libelle: "Gabarit « Neopanamax » (écluses de 2016)", valeur: "366 m × 51,25 m, tirant d'eau 15,2 m", source: "wikipedia" },
    ],
    peage: {
      existe: true,
      texte: "Barème de l'Autorité du canal (ACP) par segment de navire ; unité de base : la tonne PC/UMS ou, pour les porte-conteneurs, l'EVP (capacité, chargés, vides), plus une part fixe par passage. Il n'existe pas de tarif unique.",
      exemples: [
        { libelle: "Barème 2025, porte-conteneurs Neopanamax ≥ 10 000 EVP", valeur: "300 000 $ fixes + 30 $/EVP de capacité + 45 $/EVP chargé + 6 $/EVP vide", source: "acpTarif", nature: "réglementation" },
        { libelle: "Exemple calculé : 14 000 EVP, 10 000 EVP chargés, 2 000 vides", valeur: "300 000 + 420 000 + 450 000 + 12 000 = 1 182 000 $ par passage (calcul DATLAS d'après le barème, hors services annexes)", source: "acpTarif", nature: "calcul" },
      ],
    },
    transit: { libelle: "Trafic annuel", valeur: "13 404 transits et 489,2 millions de tonnes PC/UMS (exercice 2025) ; 11 240 transits (exercice 2024)", source: "acpRapport", nature: "déclaration" },
    cargaisons: "Conteneurs (premier segment), vrac (céréales américaines), produits pétroliers vers la côte Pacifique de l'Amérique latine, GPL et GNL.",
    dependants: { libelle: "Pays dépendants", valeur: "Environ 26 % des volumes commerciaux de l'Équateur et 22 % de ceux du Chili et du Pérou transitent par le canal (CNUCED).", source: "unctad2024", nature: "estimation" },
    alternatives: "Détroit de Magellan / cap Horn, canal de Suez ou cap de Bonne-Espérance pour l'Asie ; ponts terrestres ferroviaires aux États-Unis. Golfe du Mexique → Japon : 20 jours par Panama, 31 par Suez, 34 par le Cap.",
    perturbations: [
      { date: "2023 – 2024", texte: "Sécheresse et bas niveau du lac Gatún : transits limités jusqu'à 24 par jour au plus fort des restrictions ; retour à 36 transits/jour et 50 pieds de tirant d'eau en août 2024.", source: "panamaSecheresse" },
    ],
  },
  {
    id: "bosphore",
    nom: "Bosphore",
    type: "détroit",
    relie: "mer Noire ↔ mer de Marmara",
    riverains: "Turquie (Istanbul)",
    coord: [29.06, 41.12],
    zoomRegion: 7,
    zoomDetail: 60,
    axe: [[29.12, 41.23], [28.99, 41.02]],
    sens: "aller",
    sensTexte: "vers le sud (brut kazakh et russe sortant de la mer Noire)",
    portwatch: "Bosporus Strait",
    petrole: [eia(3.3, "2024"), eia(3.3, "S1 2025")],
    brut: eia(2.1, "S1 2025"),
    produits: eia(1.3, "S1 2025"),
    geographie: [
      { libelle: "Longueur", valeur: "31 km", source: "wikipedia" },
      { libelle: "Largeur minimale", valeur: "≈ 700 m (entre Kandilli et Aşiyan)", source: "wikipedia" },
      { libelle: "Profondeur moyenne", valeur: "65 m", source: "wikipedia" },
    ],
    peage: {
      existe: false,
      texte: "Convention de Montreux (1936) : liberté de passage des navires de commerce en temps de paix, sans péage de transit au sens strict. La Turquie perçoit des droits sanitaires, de phares et de sauvetage.",
      exemples: [
        { libelle: "Droits de phare et de sauvetage (2022)", valeur: "relevés de 500 %, à environ 4 $ par tonne pour les cargos — première révision depuis 1983", source: "montreux", nature: "réglementation" },
      ],
    },
    cargaisons: "Brut kazakh (CPC) et russe, produits pétroliers, céréales ukrainiennes et russes, vrac.",
    alternatives: "Aucune voie maritime ; oléoducs (Bakou–Tbilissi–Ceyhan) pour une partie du brut caspien.",
    perturbations: [],
  },
  {
    id: "dardanelles",
    nom: "Dardanelles",
    type: "détroit",
    relie: "mer de Marmara ↔ mer Égée",
    riverains: "Turquie",
    coord: [26.4, 40.2],
    zoomRegion: 7,
    zoomDetail: 30,
    axe: [[26.7, 40.42], [26.2, 40.02]],
    sens: "aller",
    sensTexte: "vers le sud (brut kazakh vers l'Inde et l'Europe)",
    petrole: [eia(3.6, "2024"), eia(3.7, "S1 2025")],
    brut: eia(2.2, "S1 2025"),
    produits: eia(1.5, "S1 2025"),
    gnl: [eia(0.5, "2024"), eia(0.6, "S1 2025")],
    eiaPerimetre: "L'EIA retient les Dardanelles pour les « détroits turcs » (incluent le trafic de Marmara).",
    geographie: [
      { libelle: "Longueur", valeur: "61 km", source: "wikipedia" },
      { libelle: "Largeur", valeur: "1,2 à 6 km", source: "wikipedia" },
      { libelle: "Profondeur", valeur: "55 m en moyenne, 103 m au maximum", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Même régime que le Bosphore (Convention de Montreux) : pas de péage de transit, droits sanitaires et de phares." },
    cargaisons: "Brut kazakh (1,5 Mb/j au S1 2025) et russe, produits, céréales.",
    dependants: { libelle: "Destinations du brut (S1 2025)", valeur: "Inde 0,5 Mb/j ; Italie 0,4 ; Pays-Bas 0,2 ; autres Europe 0,2 ; Turquie 0,2 ; France 0,1.", source: "eia", nature: "estimation" },
    alternatives: "Aucune voie maritime.",
    perturbations: [],
  },
  {
    id: "gibraltar",
    nom: "Détroit de Gibraltar",
    type: "détroit",
    relie: "Méditerranée ↔ océan Atlantique",
    riverains: "Espagne, Maroc (Royaume-Uni : Gibraltar)",
    coord: [-5.6, 35.95],
    zoomRegion: 6,
    zoomDetail: 24,
    axe: [[-6.4, 35.9], [-4.8, 36.05]],
    sens: "double",
    sensTexte: "dans les deux sens (aucune série de flux directionnels disponible)",
    portwatch: "Gibraltar Strait",
    geographie: [
      { libelle: "Largeur minimale", valeur: "14,2 km", source: "wikipedia" },
      { libelle: "Profondeur", valeur: "300 à 900 m", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Conteneurs (Tanger Med, Algésiras), pétroliers, vraquiers ; porte d'entrée et de sortie de la route Asie–Europe par Suez.",
    alternatives: "Aucune pour entrer en Méditerranée par l'ouest.",
    perturbations: [],
  },
  {
    id: "douvres",
    nom: "Pas-de-Calais / détroit de Douvres",
    type: "détroit",
    relie: "Manche ↔ mer du Nord",
    riverains: "France, Royaume-Uni",
    coord: [1.45, 51.0],
    zoomRegion: 6,
    zoomDetail: 24,
    axe: [[1.0, 50.8], [1.9, 51.2]],
    sens: "double",
    sensTexte: "dans les deux sens (dispositif de séparation du trafic)",
    portwatch: "Dover Strait",
    geographie: [
      { libelle: "Largeur minimale", valeur: "≈ 33 km (20,5 milles terrestres)", source: "wikipedia" },
      { libelle: "Profondeur", valeur: "≈ 46 m, au plus 68 m", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Accès aux ports de la mer du Nord (Rotterdam, Anvers, Hambourg) : conteneurs, vrac, pétrole ; ferries transmanche.",
    alternatives: "Contournement par le nord de l'Écosse.",
    perturbations: [],
  },
  {
    id: "bonne-esperance",
    nom: "Cap de Bonne-Espérance",
    type: "cap",
    relie: "océan Atlantique ↔ océan Indien (route de contournement)",
    riverains: "Afrique du Sud",
    coord: [18.47, -34.6],
    zoomRegion: 4,
    zoomDetail: 10,
    axe: [[16.0, -34.6], [21.5, -35.4]],
    sens: "aller",
    sensTexte: "vers l'est (brut américain, brésilien, angolais vers la Chine et l'Inde)",
    portwatch: "Cape of Good Hope",
    petrole: [eia(6.2, "2023"), eia(9.3, "2024"), eia(9.1, "S1 2025")],
    brut: eia(6.1, "S1 2025"),
    produits: eia(2.9, "S1 2025"),
    gnl: [eia(2.1, "2023"), eia(7.8, "2024"), eia(5.7, "S1 2025")],
    geographie: [
      { libelle: "Nature", valeur: "Pas un goulet : une route océanique ouverte, plus longue et exposée aux tempêtes australes", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Route en haute mer : aucun péage." },
    cargaisons: "Brut et GNL de l'Atlantique vers l'Asie ; depuis 2024, conteneurs et pétroliers déroutés de la mer Rouge.",
    dependants: { libelle: "Destinations du brut (S1 2025)", valeur: "Chine 2,5 Mb/j ; Inde 0,8 ; Corée du Sud 0,7 ; Europe 0,5 ; Taïwan 0,3.", source: "eia", nature: "estimation" },
    alternatives: "C'est l'alternative à Suez et Bab el-Mandeb : environ +3 000 à +3 500 milles nautiques et +7 à 10 jours sur Asie–Europe.",
    perturbations: [
      { date: "2022 → 2024", texte: "Flux pétrolier : 6,1 → 9,3 Mb/j (+3 Mb/j), reflet des navires évitant Bab el-Mandeb ; GNL : 1,5 → 7,8 Gpi³/j.", source: "eia" },
    ],
  },
  {
    id: "danois",
    nom: "Détroits danois (Øresund, Grand Belt)",
    type: "détroit",
    relie: "mer Baltique ↔ Kattegat et mer du Nord",
    riverains: "Danemark, Suède",
    coord: [12.7, 55.95],
    zoomRegion: 6,
    zoomDetail: 20,
    axe: [[12.95, 55.45], [12.55, 56.25]],
    sens: "aller",
    sensTexte: "sortant de la Baltique (brut russe de Primorsk et Oust-Louga)",
    portwatch: "Oresund Strait",
    petrole: [eia(5.0, "2023"), eia(4.9, "2024"), eia(4.9, "S1 2025")],
    brut: eia(2.7, "S1 2025"),
    produits: eia(2.2, "S1 2025"),
    gnl: [eia(1.4, "2024"), eia(1.6, "S1 2025")],
    eiaPerimetre: "EIA : ensemble des détroits danois (hors canal de Kiel) ; PortWatch : Øresund seulement — les deux séries ne mesurent pas le même périmètre.",
    geographie: [
      { libelle: "Øresund", valeur: "118 km de long, 4 à 28 km de large ; 5 à 6 m de fond au sud hors chenaux", source: "wikipedia" },
      { libelle: "Grand Belt", valeur: "60 km de long, 16 à 32 km de large ; route des navires à fort tirant d'eau", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Aucun péage de transit (le péage du Sund a été aboli en 1857)." },
    cargaisons: "Brut et produits russes, GNL, conteneurs et vrac de la Baltique.",
    dependants: { libelle: "Destinations du brut (S1 2025)", valeur: "Inde 1,1 Mb/j ; Pologne 0,7 ; Turquie 0,2 ; Finlande 0,2.", source: "eia", nature: "estimation" },
    alternatives: "Canal de Kiel (Allemagne) pour les navires de taille moyenne : 0,2 Mb/j de pétrole.",
    perturbations: [],
  },
  {
    id: "taiwan",
    nom: "Détroit de Taïwan",
    type: "détroit",
    relie: "mer de Chine orientale ↔ mer de Chine méridionale",
    riverains: "Chine, Taïwan",
    coord: [119.8, 24.3],
    zoomRegion: 4.5,
    zoomDetail: 9,
    axe: [[118.6, 23.0], [121.0, 25.6]],
    sens: "double",
    sensTexte: "dans les deux sens (aucune série de flux directionnels disponible)",
    portwatch: "Taiwan Strait",
    geographie: [
      { libelle: "Largeur minimale", valeur: "126 km", source: "wikipedia" },
      { libelle: "Profondeur", valeur: "≈ 60 m en moyenne, moins de 150 m", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit international naturel : aucun péage de transit." },
    cargaisons: "Conteneurs entre la Chine du Nord, la Corée, le Japon et l'Asie du Sud-Est ; vrac et énergie.",
    alternatives: "Passage à l'est de Taïwan (mer des Philippines), plus long.",
    perturbations: [],
  },
  {
    id: "lombok",
    nom: "Détroit de Lombok",
    type: "détroit",
    relie: "océan Indien ↔ mer de Bali et détroit de Makassar",
    riverains: "Indonésie (Bali, Lombok)",
    coord: [115.75, -8.6],
    zoomRegion: 5,
    zoomDetail: 16,
    axe: [[115.8, -9.3], [115.7, -8.0]],
    sens: "double",
    sensTexte: "dans les deux sens (aucune série de flux directionnels disponible)",
    portwatch: "Lombok Strait",
    geographie: [
      { libelle: "Largeur minimale", valeur: "≈ 20 km", source: "wikipedia" },
      { libelle: "Profondeur minimale", valeur: "250 m : accessible aux navires trop profonds pour Malacca", source: "wikipedia" },
    ],
    peage: { existe: false, texte: "Détroit archipélagique : aucun péage." },
    cargaisons: "Minerai de fer et charbon australiens vers l'Asie, très grands pétroliers (VLCC/ULCC) trop profonds pour Malacca.",
    alternatives: "Malacca ou la Sonde pour les navires de gabarit inférieur.",
    perturbations: [],
  },
];

export const passageParId = (id: string) => PASSAGES.find((p) => p.id === id);
export const dernier = (serie?: Chiffre[]) => (serie && serie.length ? serie[serie.length - 1] : undefined);
