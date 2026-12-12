import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ECONOMY_YEARS } from "@/data/economy/economy";
import { DEMOGRAPHY_YEARS } from "@/data/demographie/demographie";
import { countryFr } from "@/data/countryNamesFr";
import { paysParNom } from "@/data/seo/pays";
import { classement, obs, totalMonde } from "@/data/ressources/calc";
import type { JeuRessource } from "@/data/ressources/types";

/* ═══════════════════════════════════════════════════════════════════════════
   LES CHIFFRES DES ARTICLES À LA UNE

   Aucun chiffre n'est écrit à la main : tout est lu dans les fichiers du site
   au moment de la construction.
     - PIB : Banque mondiale, WDI (NY.GDP.MKTP.CD), dollars courants ;
     - population : ONU, World Population Prospects 2024 ;
     - productions agricoles : FAOSTAT.
   Les seules opérations sont des sommes, des parts et des taux moyens.
   ═══════════════════════════════════════════════════════════════════════════ */

export const SOURCE_PIB = { source: "Banque mondiale · WDI (NY.GDP.MKTP.CD), dollars courants", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD" };
export const SOURCE_POP = { source: "ONU · World Population Prospects 2024", url: "https://population.un.org/wpp/" };

type Eco = { gdp?: number; gdp_per_capita?: number; debt_ratio?: number; inflation?: number; trade_balance?: number };
const ANNEES_ECO = ECONOMY_YEARS.map((y) => y.year);
export const DERNIERE_ECO = ANNEES_ECO[ANNEES_ECO.length - 1];
const eco = (an: number) => (ECONOMY_YEARS.find((y) => y.year === an)?.countries ?? {}) as Record<string, Eco>;
const demo = (an: number) => (DEMOGRAPHY_YEARS.find((y) => y.year === an)?.countries ?? {}) as Record<string, { population?: number; natural_change?: number; net_migration?: number }>;

/** Le PIB d'un pays (Md$) : l'année demandée, ou la plus récente avant elle, avec l'année réellement lue. */
export function pibDe(nom: string, an = DERNIERE_ECO): { v: number; annee: number } | null {
  for (let a = an; a >= an - 3; a--) {
    const v = eco(a)[nom]?.gdp;
    if (typeof v === "number" && Number.isFinite(v)) return { v, annee: a };
  }
  return null;
}
export const popDe = (nom: string, an: number) => {
  const v = demo(an)[nom]?.population;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};
const lienDe = (nom: string) => {
  const p = paysParNom(nom);
  return p ? `/pays/${p.slug}` : null;
};

/** Le PIB mondial d'une année : la somme des pays publiés cette année-là. */
export function pibMondial(an = DERNIERE_ECO): { v: number; n: number } {
  const l = Object.values(eco(an)).map((d) => d.gdp).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  return { v: l.reduce((s, v) => s + v, 0), n: l.length };
}

export const ANNEE_POP = 2025;
export function popMondiale(an = ANNEE_POP): number {
  return Object.values(demo(an)).reduce((s, d) => s + (d.population ?? 0), 0);
}

/* ── Les alliances économiques ──────────────────────────────────────────── */

export interface Bloc {
  id: string;
  nom: string;
  long: string;
  nature: string;
  depuis: string;
  /** Les noms des membres, tels que dans les fichiers (Natural Earth). */
  membres: string[];
  note?: string;
}

/* Les compositions à la fin de 2025. */
export const BLOCS: Bloc[] = [
  {
    id: "g7",
    nom: "G7",
    long: "Groupe des Sept",
    nature: "Club de concertation des grandes démocraties industrialisées, sans traité commercial.",
    depuis: "1975",
    membres: ["United States of America", "Japan", "Germany", "United Kingdom", "France", "Italy", "Canada"],
    note: "L'Union européenne participe aux sommets sans être comptée comme membre.",
  },
  {
    id: "aceum",
    nom: "ACEUM",
    long: "Accord Canada–États-Unis–Mexique",
    nature: "Zone de libre-échange nord-américaine, qui a succédé à l'ALENA.",
    depuis: "2020 (ALENA : 1994)",
    membres: ["United States of America", "Canada", "Mexico"],
  },
  {
    id: "rcep",
    nom: "RCEP",
    long: "Partenariat économique régional global",
    nature: "Zone de libre-échange d'Asie-Pacifique : l'ASEAN et cinq partenaires, dont la Chine et le Japon.",
    depuis: "2022",
    membres: ["Brunei", "Cambodia", "Indonesia", "Laos", "Malaysia", "Myanmar", "Philippines", "Singapore", "Thailand", "Vietnam", "China", "Japan", "South Korea", "Australia", "New Zealand"],
  },
  {
    id: "brics",
    nom: "BRICS",
    long: "Brésil, Russie, Inde, Chine, Afrique du Sud et nouveaux membres",
    nature: "Groupe de concertation de grandes économies émergentes, sans zone de libre-échange.",
    depuis: "2009 (élargi en 2024 et 2025)",
    membres: ["Brazil", "Russia", "India", "China", "South Africa", "Egypt", "Ethiopia", "Iran", "United Arab Emirates", "Indonesia"],
    note: "L'Arabie saoudite, invitée en 2024, n'a pas confirmé son adhésion : elle n'est pas comptée.",
  },
  {
    id: "ue",
    nom: "Union européenne",
    long: "Union européenne (27 États)",
    nature: "Marché unique et union douanière, avec une monnaie commune pour vingt de ses membres.",
    depuis: "1957 (CEE)",
    membres: ["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"],
  },
  {
    id: "cptpp",
    nom: "CPTPP",
    long: "Accord de partenariat transpacifique global et progressiste",
    nature: "Zone de libre-échange autour du Pacifique, rejointe par le Royaume-Uni en 2024.",
    depuis: "2018",
    membres: ["Australia", "Brunei", "Canada", "Chile", "Japan", "Malaysia", "Mexico", "New Zealand", "Peru", "Singapore", "Vietnam", "United Kingdom"],
  },
  {
    id: "asean",
    nom: "ASEAN",
    long: "Association des nations de l'Asie du Sud-Est",
    nature: "Communauté économique d'Asie du Sud-Est, avec sa propre zone de libre-échange.",
    depuis: "1967",
    membres: ["Brunei", "Cambodia", "Indonesia", "Laos", "Malaysia", "Myanmar", "Philippines", "Singapore", "Thailand", "Vietnam", "Timor-Leste"],
    note: "Le Timor oriental en est devenu le 11e membre en octobre 2025.",
  },
  {
    id: "mercosur",
    nom: "Mercosur",
    long: "Marché commun du Sud",
    nature: "Union douanière d'Amérique du Sud.",
    depuis: "1991",
    membres: ["Argentina", "Brazil", "Paraguay", "Uruguay", "Bolivia"],
    note: "La Bolivie est membre de plein droit depuis 2024 ; le Venezuela, suspendu depuis 2016, n'est pas compté.",
  },
];

export interface LigneBloc extends Bloc {
  pib: number;
  pib0: number;
  part: number;
  part0: number;
  population: number;
  partPop: number;
  pibHab: number;
  /** Les membres et leur PIB, du plus grand au plus petit. */
  detail: { nom: string; fr: string; lien: string | null; pib: number | null; annee: number | null }[];
  /** Les membres dont le PIB de l'année n'est pas publié et dont on a pris l'année précédente. */
  anterieurs: { fr: string; annee: number }[];
  absents: string[];
}

export const ANNEE_REF = DERNIERE_ECO - 10;

export function blocs(): { lignes: LigneBloc[]; annee: number; annee0: number; monde: number; monde0: number; popMonde: number } {
  const annee = DERNIERE_ECO;
  const monde = pibMondial(annee).v;
  const monde0 = pibMondial(ANNEE_REF).v;
  const popMonde = popMondiale();
  const lignes = BLOCS.map((b) => {
    const detail = b.membres
      .map((nom) => {
        const p = pibDe(nom, annee);
        return { nom, fr: countryFr(nom), lien: lienDe(nom), pib: p?.v ?? null, annee: p?.annee ?? null };
      })
      .sort((x, y) => (y.pib ?? -1) - (x.pib ?? -1));
    const pib = detail.reduce((s, d) => s + (d.pib ?? 0), 0);
    const pib0 = b.membres.reduce((s, n) => s + (eco(ANNEE_REF)[n]?.gdp ?? 0), 0);
    const population = b.membres.reduce((s, n) => s + (popDe(n, ANNEE_POP) ?? 0), 0);
    return {
      ...b,
      pib,
      pib0,
      part: (100 * pib) / monde,
      part0: (100 * pib0) / monde0,
      population,
      partPop: (100 * population) / popMonde,
      pibHab: (pib * 1e9) / population,
      detail,
      anterieurs: detail.filter((d) => d.annee !== null && d.annee !== annee).map((d) => ({ fr: d.fr, annee: d.annee! })),
      absents: detail.filter((d) => d.pib === null).map((d) => d.fr),
    };
  }).sort((a, b) => b.pib - a.pib);
  return { lignes, annee, annee0: ANNEE_REF, monde, monde0, popMonde };
}

/* ── Dans vingt ans ─────────────────────────────────────────────────────── */

export interface LigneAvenir {
  nom: string;
  fr: string;
  lien: string | null;
  pib: number;
  pib0: number;
  /** Le taux de croissance annuel moyen du PIB en dollars courants sur dix ans, en %. */
  taux: number;
  /** Le PIB si ce taux se prolongeait vingt ans. */
  projete: number;
  rang: number;
  rangProjete: number;
  serie: { annee: number; v: number }[];
}

export const HORIZON = 20;

export function avenir(): { lignes: LigneAvenir[]; annee: number; annee0: number; cible: number; croisements: { qui: string; devant: string; annee: number }[] } {
  const annee = DERNIERE_ECO;
  const d = eco(annee);
  const d0 = eco(ANNEE_REF);
  /* Les économies de plus de 1 000 milliards de dollars : en dessous, une variation de change suffit à bouleverser le classement. */
  const base = Object.entries(d)
    .filter(([n, x]) => (x.gdp ?? 0) >= 1000 && (d0[n]?.gdp ?? 0) > 0)
    .map(([nom, x]) => {
      const pib = x.gdp!;
      const pib0 = d0[nom].gdp!;
      const taux = (Math.pow(pib / pib0, 1 / 10) - 1) * 100;
      const serie = ANNEES_ECO.filter((a) => a >= 2000)
        .map((a) => ({ annee: a, v: eco(a)[nom]?.gdp }))
        .filter((p): p is { annee: number; v: number } => typeof p.v === "number");
      return { nom, fr: countryFr(nom), lien: lienDe(nom), pib, pib0, taux, projete: pib * Math.pow(1 + taux / 100, HORIZON), serie };
    });
  const parPib = [...base].sort((a, b) => b.pib - a.pib);
  const parProj = [...base].sort((a, b) => b.projete - a.projete);
  const lignes = parProj.map((l) => ({ ...l, rang: parPib.indexOf(l) + 1, rangProjete: parProj.indexOf(l) + 1 }));

  /* Les dépassements : l'année où un pays en rattraperait un autre plus grand aujourd'hui, si chacun gardait son rythme. */
  const croisements: { qui: string; devant: string; annee: number }[] = [];
  for (const a of base) for (const b of base) {
    if (a.pib >= b.pib || a.taux <= b.taux) continue;
    const t = Math.log(b.pib / a.pib) / Math.log((1 + a.taux / 100) / (1 + b.taux / 100));
    if (t <= HORIZON) croisements.push({ qui: a.fr, devant: b.fr, annee: Math.ceil(annee + t) });
  }
  croisements.sort((x, y) => x.annee - y.annee);
  return { lignes, annee, annee0: ANNEE_REF, cible: annee + HORIZON, croisements };
}

/** Les pays les plus peuplés, aujourd'hui et il y a dix ans, avec leur accroissement naturel et leur solde migratoire. */
export function peuples(n = 10) {
  const an = ANNEE_POP;
  const d = demo(an);
  return Object.entries(d)
    .filter(([, x]) => typeof x.population === "number")
    .sort((a, b) => b[1].population! - a[1].population!)
    .slice(0, n)
    .map(([nom, x]) => ({ nom, fr: countryFr(nom), lien: lienDe(nom), pop: x.population!, pop0: popDe(nom, an - 10), naturel: x.natural_change ?? null, migration: x.net_migration ?? null }));
}

/* ── L'Ukraine ──────────────────────────────────────────────────────────── */

const lireJeu = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public/ressources", `${id}.json`), "utf8")) as JeuRessource;
const UKR = "804";

export interface PlaceUkraine {
  id: string;
  nom: string;
  slug: string;
  annee: number;
  rang: number;
  n: number;
  valeur: number;
  part: number;
  devant: { fr: string; part: number }[];
  /** Le rang et la part avant la guerre (2021). */
  avant: { annee: number; rang: number; part: number } | null;
  serie: { annee: number; v: number }[];
}

const RESSOURCES_UKR = [
  { id: "qcl-sunflower-seed-oil-crude", nom: "Huile de tournesol", slug: "huile-de-tournesol-brute" },
  { id: "qcl-potatoes", nom: "Pommes de terre", slug: "pommes-de-terre" },
  { id: "qcl-wheat", nom: "Blé", slug: "ble" },
];

function place(id: string, an: number) {
  const j = lireJeu(id);
  const c = classement(j, "production", an);
  const t = totalMonde(j, "production", an);
  const i = c.findIndex((l) => l.m49 === UKR);
  if (!t || i < 0) return null;
  return { j, c, t, i };
}

export function ukraineRessources(): PlaceUkraine[] {
  return RESSOURCES_UKR.map((r) => {
    const j0 = lireJeu(r.id);
    let an = j0.annees[1];
    while (an > j0.annees[0] && !place(r.id, an)) an--;
    const p = place(r.id, an)!;
    const avant = place(r.id, 2021);
    const nomZ = (m49: string) => {
      const z = p.j.zones.find((x) => x.m49 === m49);
      return z ? countryFr(z.ne ?? z.nom) : m49;
    };
    const serie = Array.from({ length: an - 1991 + 1 }, (_, k) => 1991 + k)
      .map((a) => ({ annee: a, v: obs(p.j, UKR, "production", a)?.valeur }))
      .filter((x): x is { annee: number; v: number } => typeof x.v === "number");
    return {
      ...r,
      annee: an,
      rang: p.i + 1,
      n: p.c.length,
      valeur: p.c[p.i].valeur,
      part: (100 * p.c[p.i].valeur) / p.t.valeur,
      devant: p.c.slice(0, p.i).map((l) => ({ fr: nomZ(l.m49), part: (100 * l.valeur) / p.t.valeur })),
      avant: avant ? { annee: 2021, rang: avant.i + 1, part: (100 * avant.c[avant.i].valeur) / avant.t.valeur } : null,
      serie,
    };
  });
}

export function ukraineEconomie() {
  const serie = ANNEES_ECO.filter((a) => a >= 2000)
    .map((a) => ({ annee: a, v: eco(a)["Ukraine"]?.gdp }))
    .filter((p): p is { annee: number; v: number } => typeof p.v === "number");
  const v = (a: number) => serie.find((p) => p.annee === a)?.v ?? null;
  const der = eco(DERNIERE_ECO)["Ukraine"] ?? {};
  const pop = popDe("Ukraine", ANNEE_POP);
  const pop0 = popDe("Ukraine", 2021);
  const pop00 = popDe("Ukraine", 1991) ;
  const mig = DEMOGRAPHY_YEARS.filter((y) => y.year >= 2022 && y.year <= ANNEE_POP).reduce((s, y) => s + ((y.countries as Record<string, { net_migration?: number }>)["Ukraine"]?.net_migration ?? 0), 0);
  const rangPib = Object.entries(eco(DERNIERE_ECO)).filter(([, x]) => typeof x.gdp === "number").sort((a, b) => b[1].gdp! - a[1].gdp!).findIndex(([n]) => n === "Ukraine") + 1;
  return {
    serie,
    pib: der.gdp ?? null,
    pib2013: v(2013),
    pib2015: v(2015),
    pib2021: v(2021),
    pib2022: v(2022),
    rangPib,
    nPib: pibMondial().n,
    pibHab: der.gdp_per_capita ?? null,
    dette: der.debt_ratio ?? null,
    inflation: der.inflation ?? null,
    balance: der.trade_balance ?? null,
    annee: DERNIERE_ECO,
    pop,
    pop2021: pop0,
    pop1991: pop00,
    migration: mig,
  };
}
