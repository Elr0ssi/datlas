import type { Metadata } from "next";
import { TableauDeBord } from "@/components/essais/TableauDeBord";
import { donneesPays } from "@/data/concept/conceptGeo";

/* Une page d'essai : ni indexée, ni dans le plan du site. */
export const metadata: Metadata = {
  title: "Essai : tableau de bord",
  robots: { index: false, follow: false },
};

export default function Page() {
  const { annee, pays } = donneesPays();
  return <TableauDeBord donnees={pays} annee={annee} />;
}
