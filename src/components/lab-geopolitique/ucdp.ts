import donnees from "./donnees/ucdp-261-actifs.json";

/* ═══════════════════════════════════════════════════════════════════════════
   PROTOTYPE /lab/geopolitique-v2 — LES CONFLITS ACTIFS SELON UCDP

   Données : donnees/ucdp-261-actifs.json, produit par scripts/lab-geopolitique/extraire-ucdp.mjs
   depuis les CSV officiels UCDP 26.1 (ACD + Battle-Related Deaths). Le dépôt ne contenait aucune
   donnée UCDP (public/conflits/historique/ est vide) : rien n'a pu être réutilisé.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface ConflitUcdp {
  id: number;
  lieu: string;
  campA: string;
  campB: string;
  incompatibilite: number;
  territoire: string | null;
  type: number;
  intensite: number;
  debut: string;
  region: string;
  deces: Record<string, number | null>;
  fourchette: { basse: number | null; haute: number | null } | null;
}

export const UCDP = donnees as unknown as {
  source: {
    organisme: string;
    jeux: { nom: string; version: string; fichier: string; sha256: string; url: string }[];
    licence: string;
    attribution: string;
    references: string[];
    date_recuperation: string;
  };
  version: string;
  annees: number[];
  derniere_annee: number;
  conflits: ConflitUcdp[];
};

/** Codebook UCDP/PRIO ACD : type_of_conflict. */
export const TYPE_CONFLIT: Record<number, string> = {
  1: "Extra-systémique",
  2: "Interétatique",
  3: "Intra-étatique",
  4: "Intra-étatique internationalisé",
};

/** Codebook : incompatibility. */
export const INCOMPATIBILITE: Record<number, string> = {
  1: "Territoire",
  2: "Gouvernement",
  3: "Territoire et gouvernement",
};

/** Codebook : intensity_level. */
export const INTENSITE: Record<number, string> = {
  1: "Mineur (25 à 999 morts)",
  2: "Guerre (1 000 morts ou plus)",
};

/* Rapprochement conflit UCDP → fiche de l'inventaire /conflits. Proposition éditoriale de l'agent n° 4,
   limitée aux cas sans ambiguïté (mêmes belligérants, même zone) : À RELIRE avant tout usage hors du lab.
   Une fiche absente n'est pas une erreur : le périmètre des deux sources diffère. */
export const CORRESPONDANCES: Record<number, string> = {
  13243: "VIZ-C-001",
  14609: "VIZ-C-005",
  234: "VIZ-C-006",
  426: "VIZ-C-008",
  16099: "VIZ-C-010",
  13809: "VIZ-C-012",
  302: "VIZ-C-014",
  259: "VIZ-C-015",
  354: "VIZ-C-016",
  338: "VIZ-C-019",
  309: "VIZ-C-020",
  11345: "VIZ-C-021",
  16069: "VIZ-C-023",
  413: "VIZ-C-024",
  337: "VIZ-C-026",
  283: "VIZ-C-028",
  14692: "VIZ-C-029",
  416: "VIZ-C-031",
  14845: "VIZ-C-041",
  15256: "VIZ-C-042",
  358: "VIZ-C-043",
  223: "VIZ-C-045",
  11639: "VIZ-C-046",
  13637: "VIZ-C-047",
  404: "VIZ-C-048",
  325: "VIZ-C-049",
  218: "VIZ-C-050",
  423: "VIZ-C-052",
  294: "VIZ-C-053",
  291: "VIZ-C-054",
  209: "VIZ-C-055",
  381: "VIZ-C-063",
  289: "VIZ-C-065",
  14129: "VIZ-C-038",
  360: "VIZ-C-033",
  13840: "VIZ-C-033",
  13641: "VIZ-C-035",
  297: "VIZ-C-035",
  222: "VIZ-C-044",
  231: "VIZ-C-044",
  221: "VIZ-C-044",
  253: "VIZ-C-044",
  11347: "VIZ-C-032",
  14113: "VIZ-C-032",
  16038: "VIZ-C-032",
  13639: "VIZ-C-034",
  430: "VIZ-C-034",
  299: "VIZ-C-011",
  230: "VIZ-C-009",
  14197: "VIZ-C-027",
  13638: "VIZ-C-039",
  353: "VIZ-C-039",
};
