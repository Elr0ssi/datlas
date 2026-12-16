import type { Metadata } from "next";
import { PageAccueil } from "@/components/analyses/PageAccueil";
import { DESCRIPTION_SITE, TITRE_ACCUEIL, SITE_URL as siteUrl } from "@/lib/site";

/* La page d'accueil : le contenu est dans PageAccueil, partagé avec l'essai /essais/accueil-b. */

export const metadata: Metadata = {
  title: { absolute: TITRE_ACCUEIL },
  description: DESCRIPTION_SITE,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Datlas",
    locale: "fr_FR",
    title: TITRE_ACCUEIL,
    description: DESCRIPTION_SITE,
  },
  twitter: { card: "summary_large_image", title: TITRE_ACCUEIL, description: DESCRIPTION_SITE },
  robots: { index: true, follow: true },
};

export default function Accueil() {
  return <PageAccueil />;
}
