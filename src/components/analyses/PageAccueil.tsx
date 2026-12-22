import "server-only";
import M49 from "@/data/ressources/geo-m49.json";
import { zonePIB } from "./recit-regions";
import { paysParNom } from "@/data/seo/pays";
import { indicateurParSlug } from "@/data/seo/classements";
import { comparables, type PaysCompare, type Relief } from "@/app/lab/datlas-home-v2/config";
import menu from "./test-header.module.css";
import { EnTete } from "@/components/concept/pieces";
import { AnalysesPage, type ClassementsAccueil } from "@/components/analyses/AnalysesPage";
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
import { DEBATS } from "@/data/community/debates";
import { tousLesArticles } from "@/data/articles-catalogue";
import type { DebatAccueil } from "@/components/analyses/ForumAccueil";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE D'ACCUEIL

   L'ouverture, les articles phares, les globes, les classements. Chaque chiffre est calculé
   ici, côté serveur, à partir des mêmes fichiers que les articles qu'elles
   ouvrent. /analyses redirige ici (voir next.config.ts).
   ═══════════════════════════════════════════════════════════════════════════ */



const md = (v: number) => (Math.abs(v) >= 1000 ? `${nf(v / 1000, 1)} T$` : `${nf(v, 0)} Md$`);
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
      teinte: "ukraine",
      visuel: {
        type: "barres",
        titre: "Part de l'Ukraine dans la production mondiale",
        items: ukraineRessources()
          .sort((x, y) => y.part - x.part)
          .slice(0, 5)
          .map((r) => ({ nom: r.nom, v: r.part, texte: `${nf(r.part, 1)} %` })),
      },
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
      teinte: "vin",
      visuel: {
        type: "barres",
        titre: `Part du vin mondial, ${fv.annee}`,
        items: fv.producteurs.slice(0, 5).map((l) => ({ nom: l.fr, v: l.part ?? 0, texte: `${nf(l.part ?? 0, 1)} %` })),
      },
    });
  const b = blocs();
  const g7 = b.lignes.find((l) => l.id === "g7")!;
  cartes.push({
    href: adresseUne("plus-grandes-alliances-economiques-mondiales"),
    rubrique: "Économie",
    titre: titreUne("plus-grandes-alliances-economiques-mondiales"),
    chiffre: `${nf(g7.part, 1)} %`,
    legende: `du PIB mondial pour le G7 en ${b.annee}`,
    teinte: "alliances",
    visuel: {
      type: "bulles",
      items: [...b.lignes]
        .sort((x, y) => y.part - x.part)
        .slice(0, 5)
        .map((l) => ({ nom: l.nom, v: l.part, texte: `${nf(l.part, 0)} %` })),
    },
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
      teinte: "avenir",
      visuel: {
        type: "avant-apres",
        avant: String(a.annee),
        apres: `${a.cible}, au même rythme`,
        items: [...a.lignes]
          .sort((x, y) => y.projete - x.projete)
          .slice(0, 3)
          .map((l) => ({ nom: l.fr, a: l.pib, b: l.projete, texte: md(l.projete) })),
      },
    });
  cartes.push({
    href: "/pays/france/dette-publique",
    rubrique: "Dette publique",
    titre: "La dette publique de la France, expliquée",
    chiffre: `${nf(detteDerniere.valeur)} Md€`,
    legende: `${nf(ratioDernier.valeur, 1)} % du PIB, ${detteDerniere.periode}`,
    teinte: "dette",
    visuel: { type: "jauge", v: ratioDernier.valeur, texte: `${nf(ratioDernier.valeur, 1)} %` },
  });
  const top = peuples(5);
  const pp = top[0];
  cartes.push({
    href: "/classements/population",
    rubrique: "Classement",
    titre: "Les pays les plus peuplés du monde",
    chiffre: pp.fr,
    legende: `${nf(pp.pop / 1e9, 2)} milliard d'habitants en 2025`,
    teinte: "peuple",
    visuel: {
      type: "barres",
      titre: "Habitants, 2025",
      items: top.map((l) => ({ nom: l.fr, v: l.pop, texte: `${nf(l.pop / 1e9, 2)} Md` })),
    },
  });
  /* La roue des articles : quelques autres articles de référence du catalogue, sans chiffre inventé (le chapô seul). */
  const vus = new Set(cartes.map((c) => c.href.split("#")[0]));
  for (const f of tousLesArticles().filter((f) => f.vedette && !vus.has(f.href)).slice(0, 4))
    cartes.push({ href: f.href, rubrique: f.rubrique, titre: f.titre, chiffre: "", legende: f.chapo, teinte: "lecture" });
  return cartes;
}

/** Trois débats ouverts : l'épinglé, puis les suivants dans l'ordre du forum. */
function debatsAccueil(): DebatAccueil[] {
  return [...DEBATS]
    .sort((x, y) => Number(!!y.epingle) - Number(!!x.epingle))
    .slice(0, 3)
    .map(({ id, question, contexte, ancre, positions, epingle }) => ({ id, question, contexte, ancre, positions: positions.map(({ id, label }) => ({ id, label })), epingle }));
}

export function PageAccueil({ variante = "globe", ouvertureTest }: { variante?: "globe" | "texte"; ouvertureTest?: (cartes: CarteUne[]) => React.ReactNode }) {
  if (ouvertureTest) return (
    <div className={`cg ax ${menu.test}`}>
      <link rel="preload" href="/geo/ne_110m_admin_0_countries.geojson" as="fetch" crossOrigin="anonymous" />
      <EnTete actif="Test" menuTest />
      <div className="ax-fond" aria-hidden="true" />
      {ouvertureTest(cartesUne())}
    </div>
  );
  const { annee, pays } = donneesPays();
  const continents=new Map(Object.values(M49).flatMap(v=>v.ne&&v.continent?[[v.ne,v.continent] as const]:[]));
  const { liste } = reperes();
  const pib = pibMonde();
  const c = compteurDemo();
  const une = cartesUne();
  const indicateurPIB = indicateurParSlug("pib")!;
  const reliefParNom = (nom: string): Relief[] => {
    const pays = paysParNom(nom);
    if (!pays?.pib || pays.pib.v <= 0) return [];
    return [{ asie: true, nom, fr: pays.fr, valeur: pays.pib.v, texte: indicateurPIB.fmt(pays.pib.v),
      annee: pays.pib.annee, href: "/pays/" + pays.slug }];
  };
  // Le premier tableau du récit (SSR) reflète exactement le même millésime et la
  // même zone que les reliefs calculés après le chargement du globe.
  const asie = Object.entries(pays).flatMap(([nom,d]):Relief[]=>{
    const fiche=paysParNom(nom);
    if(zonePIB(nom,continents.get(nom))!==0 || d.pib==null || d.pib<=0 || !fiche) return [];
    return [{asie:true,nom,fr:d.fr,valeur:d.pib,texte:md(d.pib),annee,href:"/pays/"+fiche.slug}];
  }).sort((a,b)=>b.valeur-a.valeur).slice(0,3);
  const comparaison = comparables
    .filter(p=>p.nom==="France" || p.nom==="Brazil")
    .flatMap(({ nom, geo, centre }): PaysCompare[] => reliefParNom(nom)
      .map(({ asie: _asie, ...p })=>({...p,geo:geo??nom,centre})));
  // L'accueil n'affiche que huit lignes par indicateur : ne pas sérialiser le socle complet.
  const fiches = Object.values(pays);
  const lignes = (id: keyof ClassementsAccueil) => fiches
    .map((d) => ({ fr: d.fr, v: d[id] }))
    .filter((d): d is { fr: string; v: number } => typeof d.v === "number" && Number.isFinite(d.v))
    .sort((a, b) => b.v - a.v)
    .slice(0, 8);
  const classements: ClassementsAccueil = { pib: lignes("pib"), pibHab: lignes("pibHab"), dette: lignes("dette"), population: lignes("population") };
  const endettement = Object.entries(pays)
    .filter(([, d]) => typeof d.dette === "number")
    .sort((a, b) => (b[1].dette as number) - (a[1].dette as number));
  const indexFrance = endettement.findIndex(([nom]) => nom === "France");
  const rangDetteFrance = indexFrance < 0 ? null : { rang: indexFrance + 1, n: endettement.length };
  return (
    <>
      {/* Le fond de carte du globe d'ouverture : demandé dès le HTML, il est là quand la scène en a besoin. */}
      <link rel="preload" href="/geo/ne_110m_admin_0_countries.geojson" as="fetch" crossOrigin="anonymous" />
      <JsonLd data={[schemaFaq(FAQ_ACCUEIL)]} />
      <AnalysesPage
        variante={variante}
        une={une}
        debats={variante==="texte" ? debatsAccueil() : []}
        globes={variante==="texte" ? globesAccueil(pays, annee, pib.total, c.population) : []}
        reperes={liste}
        recit={{ infos: Object.fromEntries(Object.entries(pays).map(([nom,d])=>[nom,{
          annee, zone:zonePIB(nom,continents.get(nom)), valeur:d.pib==null?undefined:d.pib, href:paysParNom(nom)?.slug?"/pays/"+paysParNom(nom)!.slug:undefined, pib:d.pib==null?undefined:md(d.pib), pop:d.population==null?undefined:`${nf(d.population,1)} M`
        }])), asie, comparaison }}
        classements={classements}
        rangDetteFrance={rangDetteFrance}
        annee={annee}
        pib={pib}
        population={{ total: c.population, parSeconde: c.naissancesParSeconde - c.decesParSeconde }}
        dette={{ montant: detteDerniere.valeur, ratio: ratioDernier.valeur, deficit: Math.abs(DEFICIT_2025.valeur), periode: detteDerniere.periode }}
      />
    </>
  );
}
