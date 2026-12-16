/* ═══════════════════════════════════════════════════════════════════════════
   PROTOTYPE /lab/geopolitique-v2 — CHRONOLOGIES

   Chaque événement est daté (précision explicite), typé et sourcé.
   Types :
     - fait      : fait établi, documenté par plusieurs sources indépendantes ;
     - estimation: chiffre produit par une méthode (ici UCDP), avec sa fourchette ;
     - revendication : affirmation d'une partie, non confirmée de façon indépendante ;
     - conteste  : fait matériel établi dont l'attribution ou l'interprétation est disputée.
   Les sources sont des pages vérifiées le 15 décembre 2026. Les articles Wikipédia servent de relais
   (ils citent les sources primaires) : à remplacer par la source primaire avant toute mise en production.
   ═══════════════════════════════════════════════════════════════════════════ */

export type TypeEvenement = "fait" | "estimation" | "revendication" | "conteste";

export interface EvenementChrono {
  date: string;
  precision: "jour" | "mois" | "annee";
  titre: string;
  detail: string;
  type: TypeEvenement;
  source: { libelle: string; url: string };
}

export interface Chronologie {
  id: string;
  nom: string;
  /** Rapprochement avec une fiche de l'inventaire /conflits (lecture seule). */
  fiche: string;
  ucdp: number;
  evenements: EvenementChrono[];
}

export const TYPES: Record<TypeEvenement, { libelle: string; court: string; couleur: string }> = {
  fait: { libelle: "Fait établi", court: "Fait", couleur: "#41c7a5" },
  estimation: { libelle: "Estimation", court: "Estimation", couleur: "#9ec7d8" },
  revendication: { libelle: "Revendication d'une partie", court: "Revendication", couleur: "#ffc83d" },
  conteste: { libelle: "Attribution contestée", court: "Contesté", couleur: "#ff6474" },
};

const WP = (t: string) => `https://en.wikipedia.org/wiki/${t}`;
const UCDP = (id: number) => ({ libelle: `UCDP, conflit n° ${id} (Battle-Related Deaths 26.1)`, url: `https://ucdp.uu.se/conflict/${id}` });

export const CHRONOLOGIES: Chronologie[] = [
  {
    id: "russie-ukraine",
    nom: "Russie – Ukraine",
    fiche: "VIZ-C-001",
    ucdp: 13243,
    evenements: [
      {
        date: "2014-02-27", precision: "jour", type: "fait",
        titre: "Prise du Parlement de Crimée par des hommes armés",
        detail: "Des hommes armés sans insignes occupent le Parlement et le gouvernement de Crimée à Simferopol.",
        source: { libelle: "Wikipédia (en), 2014 Russian annexation of Crimea", url: WP("2014_Russian_annexation_of_Crimea") },
      },
      {
        date: "2014-03-18", precision: "jour", type: "revendication",
        titre: "La Russie proclame l'annexion de la Crimée",
        detail: "Signature à Moscou d'un « traité » d'intégration de la Crimée et de Sébastopol à la Russie. L'Ukraine et la majorité des États ne le reconnaissent pas.",
        source: { libelle: "Wikipédia (en), 2014 Russian annexation of Crimea", url: WP("2014_Russian_annexation_of_Crimea") },
      },
      {
        date: "2014-03-27", precision: "jour", type: "fait",
        titre: "Résolution 68/262 de l'Assemblée générale de l'ONU",
        detail: "L'Assemblée générale affirme l'intégrité territoriale de l'Ukraine et déclare le référendum de Crimée sans validité (100 voix pour, 11 contre, 58 abstentions).",
        source: { libelle: "Wikipédia (en), Résolution 68/262", url: WP("United_Nations_General_Assembly_Resolution_68/262") },
      },
      {
        date: "2014-04", precision: "mois", type: "fait",
        titre: "Début de la guerre du Donbass",
        detail: "Affrontements armés entre forces ukrainiennes et groupes séparatistes soutenus par la Russie dans les régions de Donetsk et Louhansk.",
        source: { libelle: "Wikipédia (en), War in Donbas", url: WP("War_in_Donbas") },
      },
      {
        date: "2015-02-12", precision: "jour", type: "fait",
        titre: "Accords de Minsk II",
        detail: "Ensemble de mesures de cessez-le-feu et de règlement politique, négocié au format Normandie ; jamais pleinement appliqué.",
        source: { libelle: "Wikipédia (en), Minsk agreements", url: WP("Minsk_agreements") },
      },
      {
        date: "2022-02-24", precision: "jour", type: "fait",
        titre: "Invasion à grande échelle de l'Ukraine",
        detail: "Les forces russes entrent en Ukraine par le nord, l'est et le sud.",
        source: { libelle: "Wikipédia (en), Russo-Ukrainian war (2022–present)", url: WP("Russo-Ukrainian_war_(2022–present)") },
      },
      {
        date: "2022-03-02", precision: "jour", type: "fait",
        titre: "Résolution ES-11/1 de l'Assemblée générale",
        detail: "L'Assemblée générale exige le retrait des forces russes (141 voix pour, 5 contre, 35 abstentions).",
        source: { libelle: "Wikipédia (en), Résolution ES-11/1", url: WP("United_Nations_General_Assembly_Resolution_ES-11/1") },
      },
      {
        date: "2022-09-30", precision: "jour", type: "revendication",
        titre: "Annexion proclamée de quatre régions ukrainiennes",
        detail: "Moscou proclame l'annexion des régions de Donetsk, Louhansk, Zaporijjia et Kherson, qu'elle ne contrôle que partiellement. Rejetée par la résolution ES-11/4 de l'Assemblée générale le 12 octobre 2022 (143 voix pour, 5 contre, 35 abstentions).",
        source: { libelle: "Wikipédia (en), Russian annexation of Donetsk, Kherson, Luhansk and Zaporizhzhia oblasts", url: WP("Russian_annexation_of_Donetsk,_Kherson,_Luhansk_and_Zaporizhzhia_oblasts") },
      },
      {
        date: "2022-11-11", precision: "jour", type: "fait",
        titre: "Les forces ukrainiennes reprennent Kherson",
        detail: "Retrait russe de la rive droite du Dniepr, au terme de la contre-offensive ukrainienne.",
        source: { libelle: "Wikipédia (en), 2022 Kherson counteroffensive", url: WP("2022_Kherson_counteroffensive") },
      },
      {
        date: "2023-03-17", precision: "jour", type: "fait",
        titre: "Mandat d'arrêt de la CPI contre Vladimir Poutine",
        detail: "La Cour pénale internationale émet un mandat d'arrêt pour la déportation illégale d'enfants ukrainiens. La Russie ne reconnaît pas la compétence de la Cour.",
        source: { libelle: "Wikipédia (en), ICC arrest warrant for Vladimir Putin", url: WP("International_Criminal_Court_arrest_warrant_for_Vladimir_Putin") },
      },
      {
        date: "2023-06-06", precision: "jour", type: "conteste",
        titre: "Destruction du barrage de Kakhovka",
        detail: "La rupture du barrage, alors sous contrôle russe, provoque des inondations massives en aval. L'Ukraine en attribue la responsabilité à la Russie, qui accuse l'Ukraine.",
        source: { libelle: "Wikipédia (en), Destruction of the Kakhovka Dam", url: WP("Destruction_of_the_Kakhovka_Dam") },
      },
      {
        date: "2024-08-06", precision: "jour", type: "fait",
        titre: "Incursion ukrainienne dans la région de Koursk",
        detail: "Première offensive terrestre ukrainienne en territoire russe.",
        source: { libelle: "Wikipédia (en), Kursk campaign", url: WP("Kursk_campaign") },
      },
      {
        date: "2025-04-26", precision: "jour", type: "revendication",
        titre: "Moscou affirme avoir repris toute la région de Koursk",
        detail: "L'état-major russe annonce la « libération » complète de la région ; Kiev affirme alors que les combats continuent.",
        source: { libelle: "CNN, « Russia claims recapture of Kursk border region but Ukraine says fighting continues » (26 avril 2025)", url: "https://edition.cnn.com/2025/04/26/europe/russia-regains-kursk-claim-intl/index.html" },
      },
      {
        date: "2025", precision: "annee", type: "estimation",
        titre: "94 741 morts au combat en 2025 (estimation UCDP)",
        detail: "Estimation centrale UCDP 26.1 pour le conflit interétatique Russie – Ukraine, fourchette 87 321 à 140 889. Morts au combat seulement (militaires et civils tués dans les combats), pas le total des victimes.",
        source: UCDP(13243),
      },
    ],
  },
  {
    id: "soudan",
    nom: "Soudan : SAF – RSF",
    fiche: "VIZ-C-020",
    ucdp: 309,
    evenements: [
      {
        date: "2019-04-11", precision: "jour", type: "fait",
        titre: "Renversement d'Omar el-Béchir",
        detail: "L'armée destitue le président après des mois de manifestations ; s'ouvre une transition partagée entre militaires et civils.",
        source: { libelle: "Wikipédia (en), 2019 Sudanese coup d'état", url: WP("2019_Sudanese_coup_d'état") },
      },
      {
        date: "2021-10-25", precision: "jour", type: "fait",
        titre: "Coup d'État militaire",
        detail: "L'armée (SAF) et les Forces de soutien rapide (RSF) écartent les civils du pouvoir de transition.",
        source: { libelle: "Wikipédia (en), 2021 Sudanese coup d'état", url: WP("2021_Sudanese_coup_d'état") },
      },
      {
        date: "2023-04-15", precision: "jour", type: "fait",
        titre: "Début de la guerre entre SAF et RSF",
        detail: "Les combats éclatent à Khartoum entre l'armée du général al-Burhan et les RSF du général Hemedti, puis s'étendent au Darfour et au Kordofan.",
        source: { libelle: "Wikipédia (en), Sudanese civil war (2023–present)", url: WP("Sudanese_civil_war_(2023–present)") },
      },
      {
        date: "2024-04", precision: "mois", type: "fait",
        titre: "Début du siège d'El Fasher",
        detail: "Les RSF assiègent El Fasher, dernier bastion de l'armée au Darfour.",
        source: { libelle: "Wikipédia (en), Siege of El Fasher", url: WP("Siege_of_El_Fasher") },
      },
      {
        date: "2025-02", precision: "mois", type: "fait",
        titre: "Charte de l'alliance Tasis menée par les RSF",
        detail: "Les RSF et des alliés, dont le SPLM-N (al-Hilu), signent une charte fondatrice en vue d'un gouvernement rival, non reconnu internationalement.",
        source: { libelle: "Wikipédia (en), Sudan Founding Alliance", url: WP("Sudan_Founding_Alliance") },
      },
      {
        date: "2025-03-21", precision: "jour", type: "fait",
        titre: "L'armée reprend le palais présidentiel de Khartoum",
        detail: "Première reprise d'un site symbolique de la capitale depuis avril 2023.",
        source: { libelle: "Wikipédia (en), Sudanese civil war (2023–present), citant la BBC (21 mars 2025)", url: WP("Sudanese_civil_war_(2023–present)") },
      },
      {
        date: "2025-04-13", precision: "jour", type: "revendication",
        titre: "Les RSF affirment contrôler le camp de Zamzam",
        detail: "Annonce des RSF après une offensive sur ce camp de déplacés frappé par la famine, près d'El Fasher.",
        source: { libelle: "Wikipédia (en), Sudanese civil war (2023–present)", url: WP("Sudanese_civil_war_(2023–present)") },
      },
      {
        date: "2025-10-26", precision: "jour", type: "fait",
        titre: "Chute d'El Fasher",
        detail: "Les RSF prennent le contrôle de la ville après le retrait de la 6e division d'infanterie ; de nombreuses exactions contre les civils sont rapportées.",
        source: { libelle: "Wikipédia (en), Siege of El Fasher", url: WP("Siege_of_El_Fasher") },
      },
      {
        date: "2025", precision: "annee", type: "estimation",
        titre: "12 269 morts au combat en 2025 (estimation UCDP)",
        detail: "Estimation centrale UCDP 26.1, fourchette 11 718 à 12 661, pour le conflit Gouvernement du Soudan contre RSF et alliés. Les tueries de civils hors combat (violence « unilatérale ») sont comptées à part par UCDP et ne figurent pas dans ce chiffre.",
        source: UCDP(309),
      },
      {
        date: "2026-02", precision: "mois", type: "fait",
        titre: "L'Union africaine maintient la suspension du Soudan",
        detail: "Le Conseil de paix et de sécurité refuse de lever la suspension prononcée après le coup d'État de 2021.",
        source: { libelle: "JURIST, « African Union condemns ongoing violence and maintains Sudan membership suspension » (février 2026)", url: "https://www.jurist.org/news/2026/02/african-union-condemns-ongoing-violence-and-maintains-sudan-membership-suspension/" },
      },
    ],
  },
];
