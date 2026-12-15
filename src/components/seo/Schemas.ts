/* ═══════════════════════════════════════════════════════════════════════════
   DONNÉES STRUCTURÉES SUPPLÉMENTAIRES (schema.org)

   Des fabriques pures, sans effet : chacune rend un objet à passer à
   <JsonLd data={[...]} /> (src/components/seo/Elements.tsx), qui ajoute le
   « @context » et le « @graph ». Elles complètent schemaFil et schemaFaq sans
   les remplacer. Aucune page existante ne les utilise encore : elles servent
   aux nouveaux modules (géopolitique, passages maritimes, conflits) et au
   gabarit décrit dans docs/pilotage/agents/08-seo-geo.md.

   Règle : un objet ne déclare que ce que la page affiche réellement. Une
   valeur absente reste absente (on omet la propriété, on n'écrit pas zéro).
   ═══════════════════════════════════════════════════════════════════════════ */

import { NOM_SITE, SITE_URL } from "@/lib/site";

/** Retire les propriétés vides : un JSON-LD ne doit rien affirmer qu'il n'a pas. */
function sansVides<T extends Record<string, unknown>>(o: T): T {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    r[k] = v;
  }
  return r as T;
}

const editeur = () => ({ "@type": "Organization", name: NOM_SITE, url: SITE_URL });

/** Une source citée : l'organisme, le jeu, l'adresse. */
export interface SourceSchema {
  nom: string;
  url?: string;
  /** Le producteur (Banque mondiale, FMI, UCDP…), s'il diffère du nom du jeu. */
  organisme?: string;
}

const sourceEnSchema = (s: SourceSchema) =>
  sansVides({
    "@type": "Dataset",
    name: s.nom,
    url: s.url,
    creator: s.organisme ? { "@type": "Organization", name: s.organisme } : undefined,
  });

/** Le jeu de données qu'une page affiche (Dataset). */
export function schemaJeuDeDonnees(p: {
  nom: string;
  description: string;
  url: string;
  motsCles?: string[];
  /** « 1960/2024 », « 2026-10-31 »… */
  couvertureTemporelle?: string;
  /** « Monde », « Détroit d'Ormuz »… */
  couvertureSpatiale?: string;
  /** AAAA-MM-JJ : la date de la dernière mise à jour des chiffres affichés. */
  modifie?: string;
  sources?: SourceSchema[];
  /** Les grandeurs mesurées, en clair (« Dette publique, % du PIB »). */
  variables?: string[];
  /** Adresse d'un téléchargement (CSV, JSON), seulement s'il existe vraiment. */
  telechargement?: { url: string; format: string };
}) {
  return sansVides({
    "@type": "Dataset",
    name: p.nom,
    description: p.description,
    url: p.url,
    inLanguage: "fr-FR",
    keywords: p.motsCles,
    temporalCoverage: p.couvertureTemporelle,
    spatialCoverage: p.couvertureSpatiale ? { "@type": "Place", name: p.couvertureSpatiale } : undefined,
    dateModified: p.modifie,
    creator: editeur(),
    publisher: editeur(),
    isBasedOn: p.sources?.map(sourceEnSchema),
    variableMeasured: p.variables,
    distribution: p.telechargement
      ? { "@type": "DataDownload", contentUrl: p.telechargement.url, encodingFormat: p.telechargement.format }
      : undefined,
  });
}

/** Un article daté, avec ses sources (Article). */
export function schemaArticleDate(p: {
  titre: string;
  description: string;
  url: string;
  publie: string;
  modifie?: string;
  image?: string;
  rubrique?: string;
  motsCles?: string[];
  sources?: SourceSchema[];
  /** Ce dont parle l'article : pays, lieux, conflits (noms en clair). */
  sujets?: string[];
}) {
  return sansVides({
    "@type": "Article",
    headline: p.titre.slice(0, 110),
    description: p.description,
    url: p.url,
    mainEntityOfPage: { "@type": "WebPage", "@id": p.url },
    inLanguage: "fr-FR",
    datePublished: p.publie,
    dateModified: p.modifie ?? p.publie,
    image: p.image,
    articleSection: p.rubrique,
    keywords: p.motsCles,
    author: editeur(),
    publisher: editeur(),
    citation: p.sources?.map(sourceEnSchema),
    about: p.sujets?.map((n) => ({ "@type": "Thing", name: n })),
  });
}

/** Un classement ou une liste ordonnée de pages (ItemList). */
export function schemaListeClassee(p: { nom: string; url?: string; elements: { nom: string; url?: string }[] }) {
  return sansVides({
    "@type": "ItemList",
    name: p.nom,
    url: p.url,
    numberOfItems: p.elements.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: p.elements.map((e, i) => sansVides({ "@type": "ListItem", position: i + 1, name: e.nom, url: e.url })),
  });
}

/** Un lieu : détroit, canal, port, zone (Place, avec coordonnées si elles sont connues et sourcées). */
export function schemaLieu(p: {
  nom: string;
  url: string;
  description?: string;
  /** Latitude et longitude en degrés décimaux, seulement si la page les affiche. */
  geo?: { lat: number; lon: number };
  /** Les pays riverains ou concernés, en clair. */
  pays?: string[];
  /** Article Wikipédia ou notice d'autorité (Wikidata) qui identifie le lieu sans ambiguïté. */
  memeQue?: string[];
}) {
  return sansVides({
    "@type": "Place",
    "@id": `${p.url}#lieu`,
    name: p.nom,
    url: p.url,
    description: p.description,
    geo: p.geo ? { "@type": "GeoCoordinates", latitude: p.geo.lat, longitude: p.geo.lon } : undefined,
    containedInPlace: p.pays?.map((n) => ({ "@type": "Country", name: n })),
    sameAs: p.memeQue,
  });
}

/** Un glossaire : les définitions d'une page (DefinedTermSet). */
export function schemaGlossaire(p: { nom: string; url: string; termes: { terme: string; definition: string }[] }) {
  return {
    "@type": "DefinedTermSet",
    "@id": `${p.url}#glossaire`,
    name: p.nom,
    url: p.url,
    hasDefinedTerm: p.termes.map((t) => ({
      "@type": "DefinedTerm",
      name: t.terme,
      description: t.definition,
      inDefinedTermSet: `${p.url}#glossaire`,
    })),
  };
}

/** La page elle-même : sa date de révision, sa langue, ce dont elle parle (WebPage). */
export function schemaPage(p: { nom: string; description: string; url: string; modifie?: string; sujets?: string[] }) {
  return sansVides({
    "@type": "WebPage",
    "@id": p.url,
    url: p.url,
    name: p.nom,
    description: p.description,
    inLanguage: "fr-FR",
    dateModified: p.modifie,
    isPartOf: { "@type": "WebSite", name: NOM_SITE, url: SITE_URL },
    about: p.sujets?.map((n) => ({ "@type": "Thing", name: n })),
  });
}
