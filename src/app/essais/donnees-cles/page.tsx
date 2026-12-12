import type { Metadata } from "next";
import { EnTete, Pied } from "@/components/concept/pieces";
import { DonneesCles } from "@/components/analyses/DonneesCles";
import { pibMonde } from "@/data/concept/conceptEconomie";
import { compteurDemo } from "@/data/concept/conceptDemographie";
import "@/components/concept/concept.css";
import "@/components/analyses/analyses.css";

/* Les trois propositions pour les données clés de l'accueil, côte à côte. Ni indexée, ni dans le plan du site. */
export const metadata: Metadata = {
  title: "Essai : données clés",
  robots: { index: false, follow: false },
};

export default function Page() {
  const pib = pibMonde();
  const c = compteurDemo();
  const population = { total: c.population, parSeconde: c.naissancesParSeconde - c.decesParSeconde };
  return (
    <div className="cg ax">
      <EnTete />
      <div className="ax-col" style={{ position: "relative", zIndex: 1, paddingBottom: 120 }}>
        <DonneesCles id="prop-a" variante="A" titre="Proposition A · Révélées" pib={pib} population={population} />
        <DonneesCles id="prop-b" variante="B" titre="Proposition B · Registre" pib={pib} population={population} />
        <DonneesCles id="prop-c" variante="C" titre="Proposition C · Lampe" pib={pib} population={population} />
      </div>
      <Pied />
    </div>
  );
}
