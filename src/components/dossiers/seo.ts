import type { Metadata } from "next";
import { adresseDossier, type EntreeDossier } from "@/data/dossiers/registre";
import type { LangueDossier } from "@/data/dossiers/types";
import { GRAPHIQUES_DOSSIERS } from "@/data/dossiers/graphiques";
import { ID_ORGANISATION, urlAbs } from "@/lib/site";
import { schemaFil } from "@/components/seo/Elements";

const imageDossier = (entree: EntreeDossier, langue: LangueDossier) =>
  urlAbs(`/dossiers/${entree.id}-${langue}.webp`);

export function metaDossier(entree: EntreeDossier, langue: LangueDossier): Metadata {
  const d = entree.versions[langue];
  const canonical = adresseDossier(entree, langue);
  const alternates = { fr: adresseDossier(entree, "fr"), en: adresseDossier(entree, "en") };
  return {
    title: d.title,
    description: d.description,
    alternates: { canonical, languages: { ...alternates, "x-default": alternates.fr } },
    // Vercel Preview est destiné à la relecture. Le futur déploiement public reste indexable.
    ...(process.env.VERCEL_ENV === "preview" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview"
      ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "article",
      url: urlAbs(canonical),
      siteName: "Datlas",
      locale: langue === "fr" ? "fr_FR" : "en_US",
      alternateLocale: langue === "fr" ? "en_US" : "fr_FR",
      images: [{ url: imageDossier(entree, langue), width: 1200, height: 630, alt: d.title }],
      section: langue === "fr" ? "Conflits et histoire" : "Conflict and history",
      title: d.title,
      description: d.description,
    },
    twitter: { card: "summary_large_image", title: d.title, description: d.description, images: [imageDossier(entree, langue)] },
  };
}

export function schemaDossier(entree: EntreeDossier, langue: LangueDossier) {
  const article = entree.versions[langue];
  const url = urlAbs(adresseDossier(entree, langue));
  return [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      url,
      headline: article.title,
      description: article.description,
      inLanguage: langue,
      articleSection: langue === "fr" ? "Conflits et histoire" : "Conflict and history",
      author: { "@id": ID_ORGANISATION },
      publisher: { "@id": ID_ORGANISATION },
      image: [imageDossier(entree, langue)],
      citation: [...new Set([
        ...article.sources.map((s) => s.url),
        ...GRAPHIQUES_DOSSIERS[entree.id].flatMap((g) => g.sources.map((s) => s.url)),
      ])],
    },
    schemaFil([{ label: "Datlas", url: urlAbs("/") }, { label: "Articles", url: urlAbs("/articles") }, { label: article.title, url }]),
  ];
}
