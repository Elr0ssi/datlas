import type { Metadata } from "next";
import { PlusLoin } from "@/components/seo/PlusLoin";
import { pagesRessources } from "@/data/seo/ressources";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RessourcesPage } from "@/components/ressources/RessourcesPage";
import { faqRessource } from "@/data/ressources/faq";
import { debatsRessource } from "@/data/ressources/debats";
import type { JeuRessource } from "@/data/ressources/types";
import { jsonLdString } from "@/lib/schema";

import { SITE_URL as siteUrl } from "@/lib/site";
const chemin = "/ressources";

export const metadata: Metadata = {
  title: { absolute: "Ressources : la production agricole mondiale par pays | Datlas" },
  description:
    "Production, surface et rendement agricoles par pays de 1961 à 2024 sur un globe interactif : blé, riz, cacao, huile d'olive… Données FAOSTAT.",
  keywords: ["production mondiale de blé", "FAOSTAT", "ressources agricoles", "production par pays", "rendement agricole", "surface récoltée"],
  alternates: { canonical: chemin },
  openGraph: {
    type: "website",
    url: `${siteUrl}${chemin}`,
    title: "Ressources : la production mondiale sur un globe interactif",
    description: "Production, surface et rendement par pays, de 1961 à 2024, avec la fiabilité de chaque valeur.",
  },
};

type ContenuRessource = { annee: number | null; faq: ReturnType<typeof faqRessource>; debats: ReturnType<typeof debatsRessource> };
const cacheContenus = new Map<string, ContenuRessource>();

function contenuDuJeu(ressource: ReturnType<typeof pagesRessources>[number] | undefined): ContenuRessource {
  if (ressource) {
    const cache = cacheContenus.get(ressource.id);
    if (cache) return cache;
    try {
      const jeu = JSON.parse(readFileSync(join(process.cwd(), "public/ressources", `${ressource.id}.json`), "utf8")) as JeuRessource;
      const contenu = { annee: jeu.annees[1], faq: faqRessource(jeu, ressource.nom), debats: debatsRessource(jeu, ressource.nom) };
      cacheContenus.set(ressource.id, contenu);
      return contenu;
    } catch {
      // Un jeu indisponible ne doit pas produire de FAQ ni de chiffres de substitution.
    }
  }
  return { annee: null, faq: [], debats: [] };
}

type RechercheRessources = { produit?: string | string[]; mode?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<RechercheRessources> }) {
  const params = await searchParams;
  const liste = pagesRessources();
  const ressourceParDefaut = liste[0];
  const produit = Array.isArray(params.produit) ? params.produit[0] : params.produit;
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const ressource = liste.find((r) => r.id === produit) ?? ressourceParDefaut;
  const initial = contenuDuJeu(ressource);
  const fil = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Ressources", item: `${siteUrl}${chemin}` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(fil) }} />
      <p className="sr-only">
        Cette page présente la production, la surface récoltée et le rendement des ressources agricoles par pays, de 1961 à 2024, d’après FAOSTAT. Les totaux mondiaux
        sont recalculés à partir des entités du fichier, les entités historiques ne sont pas rattachées aux frontières actuelles, et les valeurs estimées ou manquantes sont signalées.
        Une couche distincte présente le stress hydrique d’après la FAO et la Banque mondiale.
      </p>
      <RessourcesPage
        liste={liste}
        initial={{ ...initial, id: ressource?.id ?? null, eau: mode === "eau" }}
        urlCanonique={`${siteUrl}${chemin}`}
        avantPied={<PlusLoin groupes={[{ titre: "Production mondiale, ressource par ressource", liens: liste.map((r) => [r.nom, `/ressources/${r.slug}`] as [string, string]) }]} />}
      />
    </>
  );
}
