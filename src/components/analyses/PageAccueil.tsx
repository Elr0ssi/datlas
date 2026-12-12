import "server-only";
import { AnalysesPage } from "@/components/analyses/AnalysesPage";
import type { CarteUne } from "@/components/analyses/Une";
import { detteDerniere, ratioDernier } from "@/articles/dette/france/donnees/detteFrancaise";
import { DEFICIT_2025 } from "@/articles/dette/france/donnees/financesPubliques";
import { donneesPays, reperes } from "@/data/concept/conceptGeo";
import { globesAccueil } from "@/data/concept/globesAccueil";
import { FAQ_ACCUEIL } from "@/data/seo/faqAccueil";
import { JsonLd, schemaFaq } from "@/components/seo/Elements";
import { pibMonde } from "@/data/concept/conceptEconomie";
import { compteurDemo } from "@/data/concept/conceptDemographie";
import { ficheRessource, ressourceParSlug } from "@/data/seo/ressources";
import { CATALOGUE_UNE, adresseUne } from "@/articles/une/catalogue";
import { avenir, blocs, peuples, ukraineRessources } from "@/articles/une/donnees";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE D'ACCUEIL

   L'ouverture, les articles phares, les globes, les classements. Chaque chiffre est calculé
   ici, côté serveur, à partir des mêmes fichiers que les articles qu'elles
   ouvrent. /analyses redirige ici (voir next.config.ts).
   ═══════════════════════════════════════════════════════════════════════════ */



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

export function PageAccueil({ variante = "globe" }: { variante?: "globe" | "texte" }) {
  const { annee, pays } = donneesPays();
  const { liste } = reperes();
  const pib = pibMonde();
  const c = compteurDemo();
  return (
    <>
      {/* Le fond de carte du globe d'ouverture : demandé dès le HTML, il est là quand la scène en a besoin. */}
      <link rel="preload" href="/geo/ne_110m_admin_0_countries.geojson" as="fetch" crossOrigin="anonymous" />
      <JsonLd data={[schemaFaq(FAQ_ACCUEIL)]} />
      <AnalysesPage
        variante={variante}
        une={cartesUne()}
        globes={globesAccueil(pays, annee, pib.total, c.population)}
        reperes={liste}
        donnees={pays}
        annee={annee}
        pib={pib}
        population={{ total: c.population, parSeconde: c.naissancesParSeconde - c.decesParSeconde }}
        dette={{ montant: detteDerniere.valeur, ratio: ratioDernier.valeur, deficit: Math.abs(DEFICIT_2025.valeur), periode: detteDerniere.periode }}
      />
    </>
  );
}
