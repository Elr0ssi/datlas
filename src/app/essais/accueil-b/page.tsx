import type { Metadata } from "next";
import { PageAccueil } from "@/components/analyses/PageAccueil";

/* L'essai « accueil B » : la page d'accueil, avec la phrase qui s'écrit en ouverture. Ni indexée, ni dans le plan du site. */
export const metadata: Metadata = {
  title: "Essai : accueil B",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PageAccueil variante="texte" />;
}
