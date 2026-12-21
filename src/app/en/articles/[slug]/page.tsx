import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DOSSIERS_CONFLITS, lireDossier } from "@/data/dossiers/registre";
import { DossierConflit } from "@/components/dossiers/DossierConflit";
import { metaDossier } from "@/components/dossiers/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return DOSSIERS_CONFLITS.map((a) => ({ slug: a.versions.en.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = lireDossier((await params).slug, "en");
  if (!article) notFound();
  return metaDossier(article, "en");
}

export default async function EnDossier({ params }: Props) {
  const article = lireDossier((await params).slug, "en");
  if (!article) notFound();
  return <DossierConflit entree={article} langue="en" />;
}
