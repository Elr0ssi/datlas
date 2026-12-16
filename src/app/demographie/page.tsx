import type { Metadata } from "next";
import { PlusLoin } from "@/components/seo/PlusLoin";
import { DemographiePage } from "@/components/concept/DemographiePage";
import {
  articlesDemo,
  compteurDemo,
  debatsDemo,
  faqDemo,
  socleDemo,
  sourcesDemo,
} from "@/data/concept/conceptDemographie";
import { jsonLdString } from "@/lib/schema";
import { allegerSocle } from "@/data/concept/socleLeger";

/* ═══════════════════════════════════════════════════════════════════════════
   /demographie, LA PAGE PRINCIPALE DU SUJET DÉMOGRAPHIQUE

   Même construction que /economie : le socle traverse en entier dans le
   HTML livré, les composants clients n'ajoutent que le mouvement. La base
   vient des Nations Unies (World Population Prospects 2024), pas d'une
   saisie du prototype.
   ═══════════════════════════════════════════════════════════════════════════ */

import { ID_ORGANISATION, SITE_URL as siteUrl } from "@/lib/site";
const chemin = "/demographie";

export const metadata: Metadata = {
  title: {
    absolute: "Démographie mondiale : population et natalité par pays | Datlas",
  },
  description:
    "Population par pays, natalité et mortalité. Explorez les estimations et projections des Nations unies (World Population Prospects 2024).",
  keywords: [
    "démographie mondiale",
    "population par pays",
    "taux de natalité par pays",
    "taux de mortalité par pays",
    "classement population mondiale",
    "accroissement naturel",
    "données démographiques",
  ],
  alternates: { canonical: chemin },
  openGraph: {
    type: "website",
    url: `${siteUrl}${chemin}`,
    title: "Démographie mondiale : population, natalité et mortalité par pays",
    description:
      "Comparez la population, la natalité et la mortalité par pays. Données des Nations unies, World Population Prospects 2024.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Démographie mondiale : population, natalité et mortalité par pays",
    description: "Estimations et projections démographiques des Nations unies, par pays et territoire.",
  },
};

export default function Page() {
  const socle = socleDemo();
  const compteur = compteurDemo();
  const premiere = socle.annees[0];
  const derniere = socle.annees[socle.annees.length - 1];

  const jeu = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `Indicateurs démographiques par pays, ${premiere}-${derniere}`,
    description: `Population, taux de natalité, taux de mortalité, accroissement naturel et solde migratoire pour ${socle.pays.length} pays et territoires, de ${premiere} à ${derniere}. Une année qu'une source ne publie pas reste absente : elle n'est jamais remplacée par zéro.`,
    url: `${siteUrl}${chemin}`,
    inLanguage: "fr-FR",
    temporalCoverage: `${premiere}/${derniere}`,
    spatialCoverage: "World",
    variableMeasured: [
      "Population",
      "Taux de natalité",
      "Taux de mortalité",
      "Accroissement naturel",
      "Solde migratoire net",
    ],
    creator: { "@id": ID_ORGANISATION },
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "Nations Unies · World Population Prospects 2024",
        url: "https://population.un.org/wpp/",
      },
    ],
  };

  const fil = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Démographie", item: `${siteUrl}${chemin}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jeu) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(fil) }} />

      <p className="sr-only">
        Cette page compare la population, le taux de natalité, le taux de mortalité, l’accroissement naturel et
        le solde migratoire pour {socle.pays.length} pays et territoires, de {premiere} à {derniere}. Les données
        proviennent des Nations Unies, World Population Prospects 2024. Une année qu’une source ne publie pas
        pour un pays reste absente : le pays sort du classement de cette année-là plutôt que d’être compté pour
        zéro.
      </p>

      <DemographiePage
        socle={allegerSocle(socle, [derniere])}
        socleUrl="/demographie/socle.json"
        compteur={compteur}
        articles={articlesDemo(9)}
        debats={debatsDemo()}
        faq={faqDemo()}
        sources={sourcesDemo()}
        avantPied={
          <PlusLoin
            groupes={[
              { titre: "Classements", liens: [["Population par pays", "/classements/population"], ["Natalité", "/classements/natalite"], ["Mortalité", "/classements/mortalite"], ["Densité de population", "/classements/densite"]] },
              { titre: "Pays", liens: [["Population de la France", "/pays/france#population"], ["Population de l’Inde", "/pays/inde#population"], ["Population de la Chine", "/pays/chine#population"], ["Population du Nigeria", "/pays/nigeria#population"], ["Tous les pays", "/pays"]] },
              { titre: "Comparer", liens: [["Inde ou Chine", "/comparer/chine-vs-inde"], ["Comparer des pays", "/comparer"]] },
            ]}
          />
        }
      />
    </>
  );
}
