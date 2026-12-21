import { avec, cap, deNom, fmtHab, fmtHabCourt, fmtMd, fmtMdCourt, nf, rangTexte } from "./francais";
import type { FichePays, Mesure } from "./pays";
import { statutDemographie } from "@/data/demographie/meta";

/* Tous les textes sont tirés de la fiche : chaque phrase cite sa source et son année,
   et une grandeur absente ne produit aucune phrase. */

export interface QR {
  q: string;
  r: string;
  id?: string;
  sources?: { label: string; href: string }[];
}

const SRC_ECO = "Banque mondiale (WDI), FMI";
const SRC_DEMO = "Nations Unies (World Population Prospects 2024)";

export const URL_WPP = "https://population.un.org/wpp/";
export const phrasePopulation = (f: FichePays, m: Mesure) =>
  `Au milieu de l’année ${m.annee}, la population ${deNom(f.fr)} est de ${fmtHab(m.v)} selon les Nations Unies (${statutDemographie("population", m.annee)}, révision 2024).`;
const an = (m: Mesure) => m.annee;
const libelleDemo = (m: Mesure) => `${m.annee}, ${statutDemographie("population", m.annee)} ONU`;
const resumePopulation = (m: Mesure) => `${fmtHab(m.v)} en ${m.annee} (${statutDemographie("population", m.annee)} ONU)`;

/** Une ligne par indicateur comparable : le libellé, la valeur lisible et la valeur brute. */
export interface Ligne {
  id: string;
  label: string;
  fmt: (v: number) => string;
  get: (f: FichePays) => Mesure | undefined;
  /** « plus » = valeur élevée ; sert à écrire « le plus peuplé », « la plus grande ». */
  qui: string;
  source: string;
  /** Une valeur plus élevée est-elle un fait neutre (population) ou notable ? Sert aux phrases. */
  ratioOk: boolean;
}
export const LIGNES: Ligne[] = [
  { id: "population", label: "Population", fmt: fmtHabCourt, get: (f) => f.population, qui: "le plus peuplé", source: SRC_DEMO, ratioOk: true },
  { id: "pib", label: "PIB", fmt: fmtMdCourt, get: (f) => f.pib, qui: "la plus grande économie", source: SRC_ECO, ratioOk: true },
  { id: "pibHab", label: "PIB par habitant", fmt: (v) => `${nf(v)} $`, get: (f) => f.pibHab, qui: "celui dont le PIB nominal par habitant est le plus élevé", source: SRC_ECO, ratioOk: true },
  { id: "superficie", label: "Superficie", fmt: (v) => `${nf(v)} km²`, get: (f) => (f.superficie ? { v: f.superficie, annee: 0 } : undefined), qui: "le plus étendu", source: "Fond de carte Natural Earth (valeur approchée)", ratioOk: true },
  { id: "densite", label: "Densité", fmt: (v) => `${nf(v, v < 10 ? 1 : 0)} hab./km²`, get: (f) => (f.densite ? { v: f.densite, annee: f.population?.annee ?? 0 } : undefined), qui: "le plus dense", source: "Calcul : population / superficie", ratioOk: true },
  { id: "dette", label: "Dette publique / PIB", fmt: (v) => `${nf(v, 1)} %`, get: (f) => f.dette, qui: "le plus endetté", source: SRC_ECO, ratioOk: false },
  { id: "inflation", label: "Inflation", fmt: (v) => `${nf(v, 1)} %`, get: (f) => f.inflation, qui: "celui où l'inflation est la plus forte", source: SRC_ECO, ratioOk: false },
  { id: "chomage", label: "Chômage", fmt: (v) => `${nf(v, 1)} %`, get: (f) => f.chomage, qui: "celui où le chômage est le plus élevé", source: SRC_ECO, ratioOk: false },
  { id: "natalite", label: "Natalité", fmt: (v) => `${nf(v, 1)} pour 1 000`, get: (f) => f.natalite, qui: "celui où la natalité est la plus forte", source: SRC_DEMO, ratioOk: false },
  { id: "mortalite", label: "Mortalité", fmt: (v) => `${nf(v, 1)} pour 1 000`, get: (f) => f.mortalite, qui: "celui où la mortalité est la plus forte", source: SRC_DEMO, ratioOk: false },
  { id: "balance", label: "Balance commerciale", fmt: fmtMdCourt, get: (f) => f.balance, qui: "le plus excédentaire", source: SRC_ECO, ratioOk: false },
];

const sup = (n: number | undefined) => (n ? nf(n) : "");

/* ═══════════════════════════════════════════════════════════════════════════
   UN PAYS
   ═══════════════════════════════════════════════════════════════════════════ */

export function titrePays(f: FichePays): string {
  const sujets = [f.population && "population", f.pib && "PIB", (f.detteNationale || f.dette) && "dette publique", f.inflation && "inflation"].filter(Boolean).slice(0, 3);
  return `${sujets.length ? `${f.fr} : ${sujets.join(", ")}` : `${f.fr} en chiffres`} | Datlas`;
}

export function descriptionPays(f: FichePays): string {
  const b: string[] = [];
  if (f.population) b.push(resumePopulation(f.population));
  if (f.pib) b.push(`PIB de ${fmtMdCourt(f.pib.v)} en ${f.pib.annee}`);
  if (f.pibHab) b.push(`${nf(f.pibHab.v)} $ par habitant en ${f.pibHab.annee}`);
  if (f.detteNationale) b.push(`dette de Maastricht de ${nf(f.detteNationale.v, 1)} % du PIB à fin ${f.detteNationale.annee}`);
  else if (f.dette) b.push(`dette de ${nf(f.dette.v, 1)} % du PIB en ${f.dette.annee}`);
  return b.length ? `${f.fr} en chiffres : ${b.join(", ")}.` : `Fiche et indicateurs disponibles pour ${avec(f.fr)}, sur Datlas.`;
}

export function introPays(f: FichePays): string {
  const p: string[] = [];
  if (f.population) p.push(`Population ${deNom(f.fr)} : environ ${resumePopulation(f.population)}.`);
  if (f.pib) p.push(`Son produit intérieur brut atteint ${fmtMd(f.pib.v)} en ${an(f.pib)}${f.rangs.pib ? ` (${rangTexte(f.rangs.pib.r)} rang mondial)` : ""}${f.pibHab ? `, et ${nf(f.pibHab.v)} dollars par habitant` : ""}.`);
  if (f.pib && f.pib1960 && f.pib1960.annee < an(f.pib)) {
    const x = f.pib.v / f.pib1960.v;
    if (x > 1.2 || x < 0.8) p.push(`Depuis ${f.pib1960.annee}, ce PIB a été multiplié par ${nf(x, x >= 10 ? 0 : 1)} en dollars courants.`);
  }
  return p.join(" ");
}

export function faqPays(f: FichePays): QR[] {
  const de = deNom(f.fr);
  const q: QR[] = [];
  if (f.population)
    q.push({
      id: "population-au-milieu-de-lannee",
      q: `Quelle est la population ${de} en ${f.population.annee} ?`,
      r: phrasePopulation(f, f.population),
      sources: [{ label: SRC_DEMO, href: URL_WPP }],
    });
  if (f.pib)
    q.push({
      q: `Quel est le PIB ${de} ?`,
      r: `Le PIB ${de} s'élève à environ ${fmtMd(f.pib.v)} en ${an(f.pib)} (${SRC_ECO}).${f.rangs.pib ? ` C'est la ${rangTexte(f.rangs.pib.r)} économie du monde sur ${f.rangs.pib.n} pays.` : ""}`,
    });
  if (f.pibHab)
    q.push({
      q: `Quel est le PIB par habitant ${de} ?`,
      r: `Le PIB par habitant ${de} est d'environ ${nf(f.pibHab.v)} dollars en ${an(f.pibHab)}${f.rangs.pibHab ? ` (${rangTexte(f.rangs.pibHab.r)} rang mondial)` : ""} (${SRC_ECO}).`,
    });
  if (f.detteNationale) {
    const m = f.detteNationale;
    q.push({ q: `Quelle est la dette publique ${de} ?`, r: `À fin ${m.annee}, la dette publique ${de} au sens de Maastricht représente ${nf(m.v, 1)} % du PIB. Périmètre : dette brute consolidée des administrations publiques. Source : ${m.source}.` });
  } else if (f.dette)
    q.push({ q: `Quelle est la dette publique ${de} ?`, r: `La dette publique ${de} représente environ ${nf(f.dette.v, 1)} % de son PIB en ${an(f.dette)} (${SRC_ECO}).` });
  if (f.inflation)
    q.push({ q: `Quelle est l'inflation ${de} ?`, r: `L'inflation ${de} est de ${nf(f.inflation.v, 1)} % en ${an(f.inflation)} (${SRC_ECO}).` });
  if (f.chomage)
    q.push({ q: `Quel est le taux de chômage ${de} ?`, r: `Le taux de chômage ${de} est de ${nf(f.chomage.v, 1)} % de la population active en ${an(f.chomage)} (${SRC_ECO}).` });
  if (f.superficie)
    q.push({
      q: `Quelle est la superficie ${de} ?`,
      r: `La superficie ${de} est d'environ ${nf(f.superficie)} km²${f.densite ? `, soit une densité d'environ ${nf(f.densite, f.densite < 10 ? 1 : 0)} habitants par km²` : ""} (valeur approchée, fond de carte Natural Earth).`,
    });
  if (f.natalite && f.mortalite)
    q.push({
      q: `Quel est le taux de natalité et de mortalité ${de} ?`,
      r: `Natalité ${de} : ${nf(f.natalite.v, 1)} naissances pour 1 000 habitants (${libelleDemo(f.natalite)}). Mortalité : ${nf(f.mortalite.v, 1)} décès pour 1 000 habitants (${libelleDemo(f.mortalite)}). Source : ${SRC_DEMO}.`,
    });
  q.push({
    q: `Comment comparer ${avec(f.fr)} avec un autre pays ?`,
    r: `Datlas propose un comparateur gratuit : choisissez ${avec(f.fr)} et jusqu'à trois autres pays, puis comparez la population, le PIB, la dette, l’inflation ou le chômage, sur les années couvertes pour chaque indicateur.`,
  });
  return q;
}

/* ═══════════════════════════════════════════════════════════════════════════
   UNE COMPARAISON
   ═══════════════════════════════════════════════════════════════════════════ */

/** Le rapport entre deux valeurs, écrit « 1,3 fois » ou « 12 fois ». */
export const fois = (a: number, b: number) => {
  const r = a >= b ? a / b : b / a;
  return `${nf(r, r >= 10 ? 0 : 1)} fois`;
};

export function descriptionDuel(a: FichePays, b: FichePays): string {
  const l = LIGNES.filter((x) => ["population", "pib", "pibHab"].includes(x.id)).flatMap((x) => {
    const va = x.get(a);
    const vb = x.get(b);
    return va && vb && va.annee === vb.annee ? [`${x.label.toLowerCase()} en ${va.annee} : ${x.fmt(va.v)} contre ${x.fmt(vb.v)}`] : [];
  });
  return `${a.fr} et ${b.fr} face à face${l.length ? `, ${l.join(" ; ")}` : ""}. Comparez les indicateurs disponibles et leurs années de référence.`;
}

export function introDuel(a: FichePays, b: FichePays): string {
  const p: string[] = [];
  const pa = a.population;
  const pb = b.population;
  if (pa && pb && pa.annee === pb.annee && pa.v !== pb.v) {
    const [g, pt] = pa.v >= pb.v ? [a, b] : [b, a];
    p.push(`À la mi-${pa.annee}, ${avec(g.fr)} compte ${fmtHab(Math.max(pa.v, pb.v))} contre ${fmtHab(Math.min(pa.v, pb.v))} pour ${avec(pt.fr)} (ONU, ${statutDemographie("population", pa.annee)}).`);
  }
  if (a.pib && b.pib && a.pib.annee === b.pib.annee && a.pib.v !== b.pib.v) {
    const [g, pt] = a.pib.v >= b.pib.v ? [a, b] : [b, a];
    p.push(`En ${a.pib.annee}, l’économie ${deNom(g.fr)} pèse ${fmtMdCourt(Math.max(a.pib.v, b.pib.v))} contre ${fmtMdCourt(Math.min(a.pib.v, b.pib.v))} pour ${avec(pt.fr)}.`);
  }
  if (a.superficie && b.superficie) {
    const [g, pt] = a.superficie >= b.superficie ? [a, b] : [b, a];
    p.push(`Côté superficie, ${avec(g.fr)} couvre environ ${nf(g.superficie ?? 0)} km², ${fois(a.superficie, b.superficie)} la taille ${deNom(pt.fr)}.`);
  }
  return p.join(" ");
}

export function faqDuel(a: FichePays, b: FichePays, alignement: { gauche: FichePays; droite: FichePays }): QR[] {
  const q: QR[] = [];
  const A = avec(a.fr);
  const B = avec(b.fr);
  const duel = (id: string, question: string, phrase: (g: FichePays, pt: FichePays, vg: Mesure, vp: Mesure, l: (typeof LIGNES)[number]) => string) => {
    const l = LIGNES.find((x) => x.id === id);
    if (!l) return;
    const compareHistorique = id === "pib" || id === "population";
    const va = l.get(compareHistorique ? alignement.gauche : a);
    const vb = l.get(compareHistorique ? alignement.droite : b);
    if (!va || !vb || va.v === vb.v || va.annee !== vb.annee) return;
    const [g, pt, vg, vp] = va.v > vb.v ? [a, b, va, vb] : [b, a, vb, va];
    q.push({ q: question, r: phrase(g, pt, vg, vp, l), ...(id === "population" ? { sources: [{ label: SRC_DEMO, href: URL_WPP }] } : {}) });
  };
  duel("population", `Quel pays a le plus d'habitants : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `À la mi-${vg.annee}, ${avec(g.fr)} compte ${fmtHab(vg.v)} contre ${fmtHab(vp.v)} pour ${avec(pt.fr)} (${l.source}, ${statutDemographie("population", vg.annee)}).`);
  duel("pib", `Quelle économie est la plus grande : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `L'économie ${deNom(g.fr)} est la plus grande : ${fmtMd(vg.v)} (${an(vg)}) contre ${fmtMd(vp.v)} pour ${avec(pt.fr)} (${l.source}), soit ${fois(vg.v, vp.v)}.`);
  duel("pibHab", `Quel pays a le PIB nominal par habitant le plus élevé : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `${cap(avec(g.fr))} : ${nf(vg.v)} dollars par habitant contre ${nf(vp.v)} pour ${avec(pt.fr)} en ${vg.annee} (${l.source}).`);
  duel("superficie", `Quelle est la différence de taille entre ${A} et ${B} ?`, (g, pt, vg, vp) =>
    `La superficie ${deNom(g.fr)} est ${fois(vg.v, vp.v)} supérieure à celle ${deNom(pt.fr)} : environ ${nf(vg.v)} km² contre ${nf(vp.v)} km² (valeurs approchées, fond de carte Natural Earth).`);
  duel("densite", `Quel pays est le plus densément peuplé : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp) =>
    `${cap(avec(g.fr))}, avec environ ${nf(vg.v, vg.v < 10 ? 1 : 0)} habitants par km² contre ${nf(vp.v, vp.v < 10 ? 1 : 0)} pour ${avec(pt.fr)}.`);
  duel("dette", `Quel pays est le plus endetté : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `${cap(avec(g.fr))} : dette publique de ${nf(vg.v, 1)} % du PIB (${an(vg)}) contre ${nf(vp.v, 1)} % pour ${avec(pt.fr)} (${an(vp)}) (${l.source}).`);
  duel("inflation", `Où l'inflation est-elle la plus forte : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `${cap(avec(g.fr))} : ${nf(vg.v, 1)} % (${an(vg)}) contre ${nf(vp.v, 1)} % pour ${avec(pt.fr)} (${an(vp)}) (${l.source}).`);
  duel("chomage", `Où le chômage est-il le plus élevé : ${a.fr} ou ${b.fr} ?`, (g, pt, vg, vp, l) =>
    `${cap(avec(g.fr))} : ${nf(vg.v, 1)} % de la population active (${an(vg)}) contre ${nf(vp.v, 1)} % pour ${avec(pt.fr)} (${an(vp)}) (${l.source}).`);
  q.push({
    q: `Comment comparer ${A} et ${B} année par année ?`,
    r: `Le comparateur de Datlas trace l'évolution de la population, du PIB, de la dette ou de l'inflation de ${A} et de ${B} sur les années disponibles, avec un curseur d’année et la possibilité d'ajouter jusqu'à deux autres pays.`,
  });
  return q;
}

export { sup };
