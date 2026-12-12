import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageAccueil } from "@/components/analyses/PageAccueil";
import { compteurDemo } from "@/data/concept/conceptDemographie";
import { pibMonde } from "@/data/concept/conceptEconomie";
import { sections } from "./config";
import { DatlasScrollDirector } from "./DatlasScrollDirector";
import styles from "./home.module.css";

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

  return (
    <PageAccueil ouvertureTest={
      <main className={styles.home}>
        <DatlasScrollDirector chiffres={chiffres} />
        <section id="explorer" className={`ax-col ${styles.explore}`} aria-labelledby="titre-exploration">
          <h2 className="ax-h2" id="titre-exploration">À vous d'explorer.</h2>
          <p className="ax-sous">Choisissez un sujet. Découvrez les mécanismes. Approfondissez votre compréhension.</p>
          <nav aria-label="Explorer les rubriques">
            {sections.map(([title, text, href], i) => (
              <Link key={href} href={href} prefetch={false}>
                <small>0{i + 1}</small><strong>{title}</strong>
                <span>{text}{i === 2 && <small>Balance commerciale par pays</small>}</span>
                <ArrowUpRight aria-hidden />
              </Link>
            ))}
          </nav>
        </section>
      </main>
    } />
  );
}
