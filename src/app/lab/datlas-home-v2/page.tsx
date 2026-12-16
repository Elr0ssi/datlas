import type { Metadata } from "next";
import { PageAccueil } from "@/components/analyses/PageAccueil";
import { compteurDemo } from "@/data/concept/conceptDemographie";
import { pibMonde } from "@/data/concept/conceptEconomie";
import { classementDe, indicateurParSlug } from "@/data/seo/classements";
import { drapeau } from "@/lib/drapeau";
import { paysParNom } from "@/data/seo/pays";
import { DatlasScrollDirector } from "./DatlasScrollDirector";
import styles from "./home.module.css";
import { comparables, type PaysCompare } from "./config";

export const metadata: Metadata = {
  title: "Test · Le monde en perspective",
  robots: { index: false, follow: false },
};

export default function DatlasHomeV2() {
  const pib = pibMonde();
  const population = compteurDemo();
  const chiffres = [
    { chiffre: (pib.total / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " T$", label: "PIB mondial", source: "Banque mondiale · " + pib.annee },
    { chiffre: (population.population / 1e9).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " Md", label: "Population", source: "ONU · " + population.annee },
    { chiffre: String(pib.n), label: "Pays avec PIB publié", source: "Banque mondiale · " + pib.annee },
  ];

  const indicateur = indicateurParSlug("pib")!;
  const relief = ["China", "India", "Japan"].flatMap(nom => {
    const pays = paysParNom(nom);
    if (!pays?.pib) return [];
    return [{ asie: true, nom, fr: pays.fr, valeur: pays.pib.v, texte: indicateur.fmt(pays.pib.v),
      annee: pays.pib.annee, href: "/pays/" + pays.slug }];
  });
  const paysComparables = comparables.flatMap(({ nom, geo, centre }): PaysCompare[] => {
    const pays = paysParNom(nom);
    if (!pays?.pib || pays.pib.v <= 0) return [];
    return [{ nom, geo: geo ?? nom, centre, fr: pays.fr, valeur: pays.pib.v, texte: indicateur.fmt(pays.pib.v),
      annee: pays.pib.annee, href: "/pays/" + pays.slug }];
  });
  const palmares = ["pib", "population", "pib-par-habitant", "densite", "balance-commerciale"].map(slug => {
    const ind = indicateurParSlug(slug)!;
    const top = classementDe(ind).lignes.slice(0, 5);
    return {
      slug, titre: ind.court, source: ind.source,
      pays: top.map(({ pays, m }) => ({
        nom: pays.fr, drapeau: drapeau(pays.iso2), href: "/pays/" + pays.slug,
        valeur: ind.fmt(m.v), annee: m.annee, part: top[0].m.v > 0 ? Math.max(0, Math.min(1, m.v / top[0].m.v)) : 0,
      })),
    };
  });

  return (
    <PageAccueil ouvertureTest={cartes =>
      <main className={styles.home}>
        <DatlasScrollDirector chiffres={chiffres} relief={relief} paysComparables={paysComparables}
          reperes={[
            { ...chiffres[0], href: "/economie" },
            { ...chiffres[1], label: "Population mondiale", href: "/demographie" },
            { chiffre: population.naissancesParSeconde.toLocaleString("fr-FR", { maximumFractionDigits: 1 }),
              label: "Naissances par seconde", source: chiffres[1].source, href: "/classements/natalite" },
          ]}
          articles={cartes.filter(c => ["ukraine", "alliances", "dette"].includes(c.teinte))}
          palmares={palmares}
        />
      </main>
    } />
  );
}
