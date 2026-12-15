import type { Metadata } from "next";
import { ConflitsPage } from "@/components/conflits/ConflitsPage";
import { PlusLoin } from "@/components/seo/PlusLoin";
import { conflitsDuFichier } from "@/data/conflits";
import { articlesConflits, debatsConflits } from "@/data/conflits/lectures";

export const metadata: Metadata = {
  title: "Conflits 2 : globe et chronologies | Datlas",
  description: "Comprendre les conflits et la géopolitique avec un globe interactif, des récits sourcés et une exploration par pays et par région.",
  robots: { index: false, follow: true },
};

export default function Page() {
  const { conflits } = conflitsDuFichier();
  return <ConflitsPage
    versionDeux
    articles={articlesConflits()}
    debats={debatsConflits(conflits)}
    avantPied={<PlusLoin groupes={[
      { titre: "Pour comprendre", liens: [["Version originale de Conflits", "/conflits"], ["Dépenses militaires et économie", "/economie"], ["Tous les pays", "/pays"]] },
      { titre: "Datlas", liens: [["Méthodologie", "/methodologie"], ["Sources", "/sources"], ["Forum", "/forum"]] },
    ]} />}
  />;
}
