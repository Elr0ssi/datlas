import { SITE_URL as siteUrl } from "@/lib/site";

/* Licence des compilations Datlas, déjà déclarée sur les jeux ci-dessous. */
export const LICENCE_DATLAS = "https://creativecommons.org/licenses/by/4.0/";

type Noeud = Record<string, unknown>;
const estDataset = (n: Noeud) => n["@type"] === "Dataset" || (Array.isArray(n["@type"]) && (n["@type"] as unknown[]).includes("Dataset"));
const nomDe = (c: unknown): string | null =>
  c && typeof c === "object" && typeof (c as Noeud).name === "string" ? ((c as Noeud).name as string) : null;

/* Google Dataset Search exige, pour chaque Dataset : description, creator, license,
   et un isPartOf qui soit une adresse ou un autre Dataset. Ce passage complète
   chaque bloc au moment du rendu, sans toucher aux pages une à une. Les sources
   citées (isBasedOn) ne sont pas nos jeux : elles deviennent de simples œuvres
   citées, pour ne pas leur prêter une licence qui n'est pas la nôtre. */
function completer(v: unknown, cle?: string): unknown {
  if (Array.isArray(v)) return v.map((x) => completer(x, cle));
  if (!v || typeof v !== "object") return v;
  const n: Noeud = {};
  for (const [k, x] of Object.entries(v as Noeud)) n[k] = completer(x, k);
  if (!estDataset(n)) return n;
  if (cle === "isBasedOn") return { ...n, "@type": "CreativeWork" };
  if (!n.creator) n.creator = { "@type": "Organization", name: "Datlas", url: siteUrl };
  if (!n.license) n.license = LICENCE_DATLAS;
  if (!n.isAccessibleForFree) n.isAccessibleForFree = true;
  const parent = n.isPartOf as Noeud | undefined;
  if (parent && typeof parent === "object" && !estDataset(parent)) {
    const adresse = (parent["@id"] ?? parent.url) as string | undefined;
    if (adresse) n.isPartOf = adresse;
    else delete n.isPartOf;
  }
  if (typeof n.description !== "string" || n.description.length < 50) {
    const source = nomDe(n.creator) ?? "Datlas";
    const periode = typeof n.temporalCoverage === "string" ? `, période ${n.temporalCoverage.replace("/", " à ")}` : "";
    const lieu = typeof n.spatialCoverage === "string" ? `, ${n.spatialCoverage}` : "";
    n.description = `${n.name ?? "Données"}${lieu}${periode}. Source : ${source}. Données publiques présentées et consultables gratuitement sur Datlas.`;
  }
  return n;
}

export function jsonLdString(value: object): string {
  return JSON.stringify(completer(value)).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export const DATASET_SCHEMAS: Record<string, object> = {
  economy: {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Données économiques mondiales 2000-2025",
    description:
      "PIB nominal, dette publique (% PIB), taux de chômage et nombre d'entreprises pour 70+ pays de 2000 à 2025. Source : FMI WEO avril 2025, Banque mondiale.",
    url: `${siteUrl}/map/economy`,
    keywords: ["PIB", "dette publique", "chômage", "économie mondiale", "FMI", "Banque mondiale"],
    creator: { "@type": "Organization", name: "Datlas", url: siteUrl },
    temporalCoverage: "2000/2025",
    spatialCoverage: "World",
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
  epidemics: {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Données épidémies mondiales · COVID-19, VIH, Peste Noire, Hantavirus, HMPV",
    description:
      "Cas confirmés et décès pour 5 grandes épidémies par pays : Peste Noire (1347-1353), COVID-19 (2020-2024), VIH/SIDA, Hantavirus, HMPV 2025. Sources : OMS, ONUSIDA, CDC.",
    url: `${siteUrl}/map/epidemics`,
    keywords: ["COVID-19", "VIH", "épidémies", "pandémie", "mortalité", "santé mondiale"],
    creator: { "@type": "Organization", name: "Datlas", url: siteUrl },
    spatialCoverage: "World",
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
  empires: {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Empire romain · données géographiques et historiques 500 BC · 1453 AD",
    description:
      "Extension territoriale de l'Empire romain en 7 périodes clés de 500 av. J.-C. à 1453 ap. J.-C. Données démographiques et géographiques issues de la recherche académique.",
    url: `${siteUrl}/map/empires`,
    keywords: ["Empire romain", "Rome", "antiquité", "histoire", "géographie historique"],
    creator: { "@type": "Organization", name: "Datlas", url: siteUrl },
    temporalCoverage: "-500/1453",
    spatialCoverage: "Mediterranean",
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
  politics: {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Régimes politiques mondiaux 1900-2025",
    description:
      "Orientations politiques et régimes gouvernementaux de 20+ pays de 1900 à 2025 : démocraties, dictatures, régimes totalitaires. Données historiographiques et politologiques.",
    url: `${siteUrl}/map/politics`,
    keywords: ["régimes politiques", "orientation politique", "démocratie", "dictature", "histoire politique"],
    creator: { "@type": "Organization", name: "Datlas", url: siteUrl },
    temporalCoverage: "1900/2025",
    spatialCoverage: "World",
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
  military: {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Dépenses militaires et forces armées mondiales 2000-2024",
    description:
      "Budgets de défense, effectifs militaires, équipements (chars, navires, avions) pour 30 pays de 2000 à 2024. Source : SIPRI MILEX, IISS Military Balance.",
    url: `${siteUrl}/map/military`,
    keywords: ["budget militaire", "forces armées", "SIPRI", "défense", "dépenses militaires"],
    creator: { "@type": "Organization", name: "Datlas", url: siteUrl },
    temporalCoverage: "2000/2024",
    spatialCoverage: "World",
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
};
