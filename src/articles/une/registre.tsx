import "server-only";
import type { Metadata } from "next";
import { schemaFaq, schemaFil } from "@/components/seo/Elements";
import { SITE_URL, urlAbs } from "@/lib/site";
import { ArticleAlliances, faqAlliances } from "./Alliances";
import { ArticleAvenir, faqAvenir } from "./Avenir";
import { ArticleUkraine, faqUkraine } from "./Ukraine";
import { CATALOGUE_UNE, adresseUne, entreeUne, type EntreeUne } from "./catalogue";

/* ═══════════════════════════════════════════════════════════════════════════
   LES ARTICLES À LA UNE : LES PAGES

   Chaque entrée du catalogue a ici son composant et sa FAQ. La page
   /articles/[slug] lit ce registre avant les lectures plus anciennes.
   ═══════════════════════════════════════════════════════════════════════════ */

const PAGES: Record<string, { Page: () => React.ReactNode; faq: () => { q: string; r: string }[]; titreSeo: string }> = {
  "ukraine-pourquoi-strategique-economiquement": { Page: ArticleUkraine, faq: faqUkraine, titreSeo: "Pourquoi l'Ukraine est-elle si stratégique économiquement ?" },
  "plus-grandes-alliances-economiques-mondiales": { Page: ArticleAlliances, faq: faqAlliances, titreSeo: "Les plus grandes alliances économiques mondiales" },
  "quel-pays-dominera-dans-20-ans": { Page: ArticleAvenir, faq: faqAvenir, titreSeo: "Quel pays dominera l'économie mondiale dans 20 ans ?" },
};

for (const e of CATALOGUE_UNE) if (!PAGES[e.slug]) throw new Error(`Article à la une sans page : ${e.slug}`);

export const slugsUne = () => CATALOGUE_UNE.map((e) => e.slug);

export function metaUne(slug: string): Metadata | null {
  const e = entreeUne(slug);
  const p = PAGES[slug];
  if (!e || !p) return null;
  return {
    title: { absolute: `${p.titreSeo} | Datlas` },
    description: e.accroche.slice(0, 158),
    keywords: e.mots.split(" "),
    alternates: { canonical: adresseUne(slug) },
    openGraph: { type: "article", url: urlAbs(adresseUne(slug)), title: e.titre, description: e.accroche, publishedTime: e.publie },
  };
}

function schemas(e: EntreeUne, faq: { q: string; r: string }[]) {
  const url = urlAbs(adresseUne(e.slug));
  return [
    schemaFil([
      { label: "Accueil", url: SITE_URL },
      { label: "Articles", url: urlAbs("/articles") },
      { label: e.titre, url },
    ]),
    {
      "@type": "Article",
      headline: e.titre,
      description: e.accroche,
      url,
      inLanguage: "fr",
      datePublished: e.publie,
      dateModified: e.publie,
      author: { "@type": "Organization", name: "Datlas", url: SITE_URL },
      publisher: { "@type": "Organization", name: "Datlas", url: SITE_URL },
    },
    schemaFaq(faq),
  ];
}

export function pageUne(slug: string): { Page: () => React.ReactNode; schema: unknown[] } | null {
  const e = entreeUne(slug);
  const p = PAGES[slug];
  if (!e || !p) return null;
  return { Page: p.Page, schema: schemas(e, p.faq()) };
}
