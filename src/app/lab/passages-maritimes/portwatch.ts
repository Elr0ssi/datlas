import brut from "./donnees/portwatch-mensuel.json";

/* Résumés PortWatch calculés au rendu serveur (le JSON mensuel complet n'est pas envoyé au navigateur).
   Moyenne journalière d'une année = somme des transits / nombre de jours publiés (observations AIS). */

type Mois = {
  periode: string; jours: number; n_total: number | null; n_tanker: number | null; n_container: number | null;
  n_dry_bulk: number | null; capacity: number | null; navires_par_jour: number | null; dernier_jour: string | null;
};
type Fichier = { recupere_le: string; derniere_modification_jeu: string | null; url_service: string; passages: { portid: string; nom: string; mois: Mois[] }[] };
const DONNEES = brut as unknown as Fichier;

export const PORTWATCH_META = {
  recupereLe: DONNEES.recupere_le.slice(0, 10),
  modifieLe: DONNEES.derniere_modification_jeu?.slice(0, 10) ?? null,
  url: DONNEES.url_service,
};

export type ResumePortWatch = {
  nom: string;
  parAn: Record<string, number | null>;
  /** Moyennes journalières 2025 par type de navire. */
  annee: string;
  total: number | null;
  petroliers: number | null;
  conteneurs: number | null;
  vrac: number | null;
  capaciteKt: number | null;
  dernierMois: { periode: string; parJour: number | null; jours: number; dernierJour: string | null } | null;
  serie: { periode: string; v: number | null }[];
};

const arrondi = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

function moyenne(mois: Mois[], champ: keyof Mois): number | null {
  let s = 0, j = 0;
  for (const m of mois) {
    const x = m[champ];
    if (typeof x !== "number") continue;
    s += x; j += m.jours;
  }
  return j ? s / j : null;
}

export function resumePortWatch(nom: string, anneeRef = "2025"): ResumePortWatch | null {
  const p = DONNEES.passages.find((x) => x.nom === nom);
  if (!p) return null;
  const parAn: Record<string, number | null> = {};
  for (const an of ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"]) {
    const v = moyenne(p.mois.filter((m) => m.periode.startsWith(an)), "n_total");
    parAn[an] = v === null ? null : arrondi(v);
  }
  const ref = p.mois.filter((m) => m.periode.startsWith(anneeRef));
  const m = (c: keyof Mois) => { const v = moyenne(ref, c); return v === null ? null : arrondi(v); };
  const cap = moyenne(ref, "capacity");
  const d = p.mois[p.mois.length - 1];
  return {
    nom,
    parAn,
    annee: anneeRef,
    total: m("n_total"),
    petroliers: m("n_tanker"),
    conteneurs: m("n_container"),
    vrac: m("n_dry_bulk"),
    capaciteKt: cap === null ? null : Math.round(cap / 1000),
    dernierMois: d ? { periode: d.periode, parJour: d.navires_par_jour, jours: d.jours, dernierJour: d.dernier_jour } : null,
    serie: p.mois.map((x) => ({ periode: x.periode, v: x.navires_par_jour })),
  };
}
