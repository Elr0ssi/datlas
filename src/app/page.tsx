import type { Metadata } from "next";
import { AnalysesPage } from "@/components/analyses/AnalysesPage";
import type { CarteGlobe, CarteUne } from "@/components/analyses/Une";
import { detteDerniere, ratioDernier } from "@/articles/dette/france/donnees/detteFrancaise";
import { donneesPays } from "@/data/concept/conceptGeo";
import { FAQ_ACCUEIL } from "@/data/seo/faqAccueil";
import { JsonLd, schemaFaq } from "@/components/seo/Elements";
import { pibMonde } from "@/data/concept/conceptEconomie";
import { compteurDemo } from "@/data/concept/conceptDemographie";
import { conflitsDuFichier } from "@/data/conflits";
import { ficheRessource, pagesRessources, ressourceParSlug } from "@/data/seo/ressources";
import { CATALOGUE_UNE, adresseUne } from "@/articles/une/catalogue";
import { avenir, blocs, peuples, ukraineRessources } from "@/articles/une/donnees";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE D'ACCUEIL

   La une, les globes, les classements. Chaque chiffre des cartes est calculé
   ici, côté serveur, à partir des mêmes fichiers que les articles qu'elles
   ouvrent. /analyses redirige ici (voir next.config.ts).
   ═══════════════════════════════════════════════════════════════════════════ */

import { SITE_URL as siteUrl } from "@/lib/site";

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

const nf = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const titreUne = (slug: string) => CATALOGUE_UNE.find((e) => e.slug === slug)!.court;

function cartesUne(): CarteUne[] {
  const cartes: CarteUne[] = [];
  const tournesol = ukraineRessources().find((r) => r.slug === "huile-de-tournesol-brute");
  if (tournesol)
    cartes.push({
      href: adresseUne("ukraine-pourquoi-strategique-economiquement"),
      rubrique: "Géopolitique",
      titre: titreUne("ukraine-pourquoi-strategique-economiquement"),
      chiffre: `${nf(tournesol.part, 1)} %`,
      legende: `de l'huile de tournesol mondiale vient d'Ukraine (${tournesol.annee})`,
      accroche: CATALOGUE_UNE[0].accroche,
      teinte: "bleu",
    });
  const vin = ressourceParSlug("vin");
  const fv = vin ? ficheRessource(vin) : null;
  const p1 = fv?.producteurs[0];
  if (fv && p1)
    cartes.push({
      href: "/ressources/vin#producteurs",
      rubrique: "Classement",
      titre: "Les 15 plus gros producteurs de vin au monde",
      chiffre: `${p1.fr} 1re`,
      legende: `${nf(p1.part ?? 0, 1)} % du vin mondial en ${fv.annee}`,
      teinte: "rose",
    });
  const b = blocs();
  const g7 = b.lignes.find((l) => l.id === "g7")!;
  cartes.push({
    href: adresseUne("plus-grandes-alliances-economiques-mondiales"),
    rubrique: "Économie",
    titre: titreUne("plus-grandes-alliances-economiques-mondiales"),
    chiffre: `${nf(g7.part, 1)} %`,
    legende: `du PIB mondial pour le G7 en ${b.annee}`,
    teinte: "violet",
  });
  const a = avenir();
  const inde = a.lignes.find((l) => l.nom === "India");
  if (inde)
    cartes.push({
      href: adresseUne("quel-pays-dominera-dans-20-ans"),
      rubrique: "Prospective",
      titre: titreUne("quel-pays-dominera-dans-20-ans"),
      chiffre: `Inde ${inde.rangProjete === 1 ? "1re" : `${inde.rangProjete}e`}`,
      legende: `en ${a.cible}, au rythme des dix dernières années`,
      teinte: "ambre",
    });
  cartes.push({
    href: "/pays/france/dette-publique",
    rubrique: "Dette publique",
    titre: "La dette publique de la France, expliquée",
    chiffre: `${nf(detteDerniere.valeur)} Md€`,
    legende: `${nf(ratioDernier.valeur, 1)} % du PIB, ${detteDerniere.periode}`,
    teinte: "corail",
  });
  const [pp] = peuples(1);
  cartes.push({
    href: "/classements/population",
    rubrique: "Classement",
    titre: "Les pays les plus peuplés du monde",
    chiffre: pp.fr,
    legende: `${nf(pp.pop / 1e9, 2)} milliard d'habitants en 2025`,
    teinte: "menthe",
  });
  return cartes;
}

function globes(pib: { total: number; annee: number }, population: number): CarteGlobe[] {
  const { inventaire } = conflitsDuFichier();
  return [
    { href: "/economie", titre: "Économie", chiffre: `${nf(pib.total / 1000, 1)} T$`, legende: `de PIB mondial en ${pib.annee}`, ligne: "PIB, dette, chômage, inflation, balance commerciale : 200 pays, de 1960 à aujourd'hui.", teinte: "violet", points: [[62, 70, 5], [128, 64, 7], [100, 112, 4], [142, 118, 5], [74, 132, 4]] },
    { href: "/demographie", titre: "Démographie", chiffre: `${nf(population / 1e9, 2)} Md`, legende: "d'habitants, en temps réel", ligne: "Population, naissances, décès et causes de mortalité, pays par pays.", teinte: "menthe", points: [[118, 84, 8], [86, 96, 6], [138, 128, 5], [64, 124, 4], [104, 146, 4]] },
    { href: "/ressources", titre: "Ressources", chiffre: String(pagesRessources().length), legende: "productions agricoles suivies", ligne: "Blé, riz, cacao, vin, lait : qui produit quoi, et depuis quand.", teinte: "ambre", points: [[72, 82, 5], [120, 76, 5], [96, 116, 7], [136, 134, 4], [66, 138, 4]] },
    { href: "/conflits", titre: "Conflits", chiffre: String(inventaire.nombre_entrees), legende: "foyers de conflits et de tensions", ligne: "Conflits armés, violences et tensions géopolitiques, région par région.", teinte: "corail", points: [[112, 72, 5], [130, 98, 6], [84, 108, 4], [102, 136, 5], [146, 122, 4]] },
  ];
}

export default function Accueil() {
  const { annee, pays } = donneesPays();
  const pib = pibMonde();
  const c = compteurDemo();
  return (
    <>
      <JsonLd data={[schemaFaq(FAQ_ACCUEIL)]} />
      <AnalysesPage
        une={cartesUne()}
        globes={globes(pib, c.population)}
        donnees={pays}
        annee={annee}
        pib={pib}
        population={{ total: c.population, parSeconde: c.naissancesParSeconde - c.decesParSeconde }}
      />
    </>
  );
}
