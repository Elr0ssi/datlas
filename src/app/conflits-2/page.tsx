import type { Metadata } from "next";
import { conflitsDuFichier } from "@/data/conflits";
import { Atlas } from "./atlas";

export const metadata: Metadata = {
  title: "L’Atlas des conflits | Datlas",
  description: "Une carte, des récits sourcés et un index pour comprendre la géopolitique pays par pays.",
  robots: { index: false, follow: true },
};

export default function Page() {
  const { conflits, inventaire } = conflitsDuFichier();
  const entrees = conflits.map(({ id, nom, region, categorie, pays, paysRattaches, zonesNonPositionnees }) => ({
    id, nom, region, categorie, pays, paysRattaches, zonesNonPositionnees,
  }));
  return <Atlas fiches={entrees} date={inventaire.date_inventaire} />;
}
