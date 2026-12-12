import type { Metadata } from "next";
import { PageAccueil } from "@/components/analyses/PageAccueil";
import { SITE_URL as siteUrl } from "@/lib/site";

/* La page d'accueil : le contenu est dans PageAccueil, partagé avec l'essai /essais/accueil-b. */

export const metadata: Metadata = {
  title: { absolute: "Datlas : maîtriser le monde en données, en s'amusant" },
  description:
    "Maîtrisez l'économie, la démographie, les conflits et les ressources de 200 pays : globes interactifs, classements et articles sourcés, pour apprendre en jouant.",
  keywords: [
    "données mondiales",
    "PIB par pays",
    "PIB mondial en temps réel",
    "population mondiale",
    "classement des pays",
    "globe interactif",
    "démographie mondiale",
    "dette publique par pays",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    title: "Datlas · Maîtriser le monde en données : apprendre en s'amusant",
    description: "Géopolitique, économie, démographie, conflits, ressources : apprendre de façon ludique et interactive, et retenir dans le temps.",
  },
  robots: { index: true, follow: true },
};

export default function Accueil() {
  return <PageAccueil />;
}
