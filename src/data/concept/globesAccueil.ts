import "server-only";
import { countryFr } from "@/data/countryNamesFr";
import type { FichePays } from "@/data/concept/conceptGeo";
import { conflitsDuFichier } from "@/data/conflits";
import { ficheRessource, ressourceParSlug } from "@/data/seo/ressources";

/* ═══════════════════════════════════════════════════════════════════════════
   LES GLOBES DU CARROUSEL DE L'ACCUEIL

   Pour chaque globe : une intensité par pays (de 0 à 1, pour la couleur) et
   les deux ou trois chiffres de l'infobulle. Tout est lu dans les données
   du site, côté serveur ; le navigateur ne reçoit que ces quelques valeurs.
   Les clés sont les noms Natural Earth, ceux des géométries du globe.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface GlobeAccueil {
  id: "economie" | "demographie" | "ressources" | "conflits";
  href: string;
  titre: string;
  accroche: string;
  chiffre: string;
  legendeChiffre: string;
  /** Le libellé des deux bouts de l'échelle de couleur. */
  echelle: [string, string];
  rampe: string[];
  source: string;
  /** nom Natural Earth → [intensité 0-1, nom français, ligne d'infobulle] */
  pays: Record<string, [number, string, string]>;
}

const arrondi = (t: number) => Math.round(t * 100) / 100;
const nf = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const md = (v: number) => (v >= 1000 ? `${nf(v / 1000, 1)} T$` : `${nf(v, v >= 10 ? 0 : 1)} Md$`);
const hab = (m: number) => (m >= 1000 ? `${nf(m / 1000, 2)} Md hab.` : m >= 1 ? `${nf(m, m >= 10 ? 0 : 1)} M hab.` : `${nf(m * 1000, 0)} k hab.`);
/** Une intensité logarithmique : sans elle, trois géants écrasent tous les autres pays. */
const logT = (v: number, min: number, max: number) => arrondi(Math.max(0, Math.min(1, (Math.log10(v) - Math.log10(min)) / (Math.log10(max) - Math.log10(min)))));
const rangTxt = (r: number) => (r === 1 ? "1er" : `${r}e`);

export function globesAccueil(donnees: Record<string, FichePays>, annee: number, pibTotal: number, populationMonde: number): GlobeAccueil[] {
  const fiches = Object.entries(donnees);

  /* Économie : le PIB, et le PIB par habitant dans l'infobulle. */
  const pibs = fiches.filter(([, d]) => typeof d.pib === "number" && d.pib > 0).sort((a, b) => b[1].pib! - a[1].pib!);
  const eco: GlobeAccueil["pays"] = {};
  pibs.forEach(([nom, d], i) => {
    eco[nom] = [logT(d.pib!, 1, pibs[0][1].pib!), d.fr, `PIB ${md(d.pib!)} · ${rangTxt(i + 1)}${d.pibHab ? ` · ${nf(d.pibHab)} $/hab.` : ""}`];
  });

  /* Démographie : la population. */
  const pops = fiches.filter(([, d]) => typeof d.population === "number" && d.population > 0).sort((a, b) => b[1].population! - a[1].population!);
  const demo: GlobeAccueil["pays"] = {};
  pops.forEach(([nom, d], i) => {
    demo[nom] = [logT(d.population!, 0.05, pops[0][1].population!), d.fr, `${hab(d.population!)} · ${rangTxt(i + 1)} pays le plus peuplé`];
  });

  /* Ressources : le blé, production de la dernière année publiée par FAOSTAT. */
  const ble = ressourceParSlug("ble");
  const fb = ble ? ficheRessource(ble) : null;
  const res: GlobeAccueil["pays"] = {};
  let premierBle = "";
  if (fb) {
    const max = fb.producteurs[0]?.valeur ?? 1;
    fb.producteurs.forEach((l, i) => {
      const ne = fb.jeu.zones.find((z) => z.m49 === l.m49)?.ne;
      if (!ne || l.valeur <= 0) return;
      if (!premierBle) premierBle = countryFr(ne);
      res[ne] = [logT(l.valeur, 1000, max), countryFr(ne), `Blé ${nf(l.valeur / 1e6, l.valeur >= 1e7 ? 0 : 1)} M t · ${rangTxt(i + 1)} producteur`];
    });
  }

  /* Conflits : la catégorie la plus grave qui touche le pays, et le nombre de foyers. */
  const { conflits, inventaire } = conflitsDuFichier();
  const POIDS: Record<string, number> = { "Conflit armé": 1, "Violences armées": 0.62, "Tension géopolitique": 0.3 };
  const parPays = new Map<string, { n: number; poids: number; cat: string }>();
  for (const c of conflits)
    for (const p of c.pays) {
      const e = parPays.get(p) ?? { n: 0, poids: 0, cat: "" };
      e.n += 1;
      if ((POIDS[c.categorie] ?? 0) > e.poids) {
        e.poids = POIDS[c.categorie] ?? 0;
        e.cat = c.categorie;
      }
      parPays.set(p, e);
    }
  const conf: GlobeAccueil["pays"] = {};
  for (const [p, e] of parPays) conf[p] = [e.poids, countryFr(p), `${e.cat} · ${e.n} foyer${e.n > 1 ? "s" : ""} suivi${e.n > 1 ? "s" : ""}`];

  return [
    {
      id: "economie",
      href: "/economie",
      titre: "Économie",
      accroche: "PIB, dette, chômage, inflation, balance commerciale : 200 pays, de 1960 à aujourd'hui.",
      chiffre: `${nf(pibTotal / 1000, 1)} T$`,
      legendeChiffre: `de PIB mondial en ${annee}`,
      echelle: ["Petite économie", "Grande économie"],
      rampe: ["#ede9fe", "#d4c6fd", "#b39afb", "#8f6bf7", "#6a3fe0", "#43198f"],
      source: `Banque mondiale, WDI · ${annee}`,
      pays: eco,
    },
    {
      id: "demographie",
      href: "/demographie",
      titre: "Démographie",
      accroche: "Population, naissances, décès et causes de mortalité, pays par pays, en temps réel.",
      chiffre: `${nf(populationMonde / 1e9, 2)} Md`,
      legendeChiffre: "d'habitants sur Terre",
      echelle: ["Peu peuplé", "Très peuplé"],
      rampe: ["#dcfce7", "#a7f3d0", "#6ee7b7", "#34d399", "#10b981", "#047857"],
      source: `ONU, World Population Prospects 2024 · ${annee}`,
      pays: demo,
    },
    {
      id: "ressources",
      href: "/ressources",
      titre: "Ressources",
      accroche: `Blé, riz, cacao, vin, lait : qui produit quoi, et depuis quand.${premierBle ? ` Ici, le blé : ${premierBle} en tête.` : ""}`,
      chiffre: fb ? `${nf(fb.total!.valeur / 1e6, 0)} M t` : "",
      legendeChiffre: fb ? `de blé récoltées dans le monde en ${fb.annee}` : "",
      echelle: ["Petit producteur", "Grand producteur"],
      rampe: ["#fef3c7", "#fde68a", "#fcd34d", "#f59e0b", "#d97706", "#92400e"],
      source: fb ? `FAOSTAT · ${fb.annee}` : "FAOSTAT",
      pays: res,
    },
    {
      id: "conflits",
      href: "/conflits",
      titre: "Conflits",
      accroche: "Conflits armés, violences et tensions géopolitiques, région par région, avec leurs sources.",
      chiffre: String(inventaire.nombre_entrees),
      legendeChiffre: "foyers de conflits et de tensions suivis",
      echelle: ["Tension", "Conflit armé"],
      rampe: ["#ffe4e6", "#fecdd3", "#fda4af", "#fb7185", "#e11d48", "#9f1239"],
      source: `Inventaire Datlas du ${new Date(inventaire.date_inventaire).toLocaleDateString("fr-FR")}`,
      pays: conf,
    },
  ];
}
