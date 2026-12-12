import { ArticleLong, Chapitre, Compteur, Figure, ListeQuestions } from "@/articles/dette/cadre";
import type { ChapitreDef, Suggestion } from "@/articles/dette/cadre";
import { Cles } from "@/components/ressources/article/Cles";
import { Courbe } from "@/components/ressources/article/Graphes";
import { SOURCE_PIB, SOURCE_POP, ukraineEconomie, ukraineRessources } from "./donnees";
import { Barres, md, millions, nf, pct, rangTxt } from "./outils";
import { avec } from "@/data/seo/francais";

/* ═══════════════════════════════════════════════════════════════════════════
   POURQUOI L'UKRAINE EST-ELLE SI STRATÉGIQUE ÉCONOMIQUEMENT ?

   Les rangs agricoles viennent de FAOSTAT, le PIB de la Banque mondiale, la
   population de l'ONU. Le texte qualitatif ne porte aucun chiffre.
   ═══════════════════════════════════════════════════════════════════════════ */

const SOURCE_FAO = { source: "FAOSTAT · production agricole (QCL)", url: "https://www.fao.org/faostat/fr/#data/QCL" };

export function donneesUkraine() {
  const r = ukraineRessources();
  const e = ukraineEconomie();
  const tournesol = r.find((x) => x.slug === "huile-de-tournesol-brute")!;
  const ble = r.find((x) => x.slug === "ble")!;
  const pdt = r.find((x) => x.slug === "pommes-de-terre")!;
  const ble21 = ble.serie.find((p) => p.annee === 2021)?.v ?? null;
  const ble22 = ble.serie.find((p) => p.annee === 2022)?.v ?? null;
  return { r, e, tournesol, ble, pdt, ble21, ble22 };
}

export function faqUkraine() {
  const { e, tournesol, ble, pdt } = donneesUkraine();
  return [
    {
      q: "Pourquoi l'Ukraine est-elle stratégique pour l'économie mondiale ?",
      r: `Surtout pour l'alimentation : elle est le ${rangTxt(tournesol.rang)} producteur mondial d'huile de tournesol (${pct(tournesol.part)} du total en ${tournesol.annee}), le ${rangTxt(pdt.rang)} de pommes de terre et le ${rangTxt(ble.rang)} de blé (FAOSTAT). Ses ports de la mer Noire relient ces récoltes aux marchés d'Afrique, du Moyen-Orient et d'Asie.`,
    },
    {
      q: "Quel est le PIB de l'Ukraine ?",
      r: e.pib !== null ? `${md(e.pib)} en ${e.annee} (Banque mondiale, dollars courants), ${rangTxt(e.rangPib)} sur ${e.nPib} pays publiés. Il était de ${md(e.pib2021 ?? 0)} en 2021, avant l'invasion russe, et de ${md(e.pib2022 ?? 0)} en 2022.` : "Le PIB n'est pas publié pour la dernière année.",
    },
    {
      q: "Combien d'habitants l'Ukraine a-t-elle perdus depuis 2021 ?",
      r: e.pop && e.pop2021 ? `Selon l'ONU, la population est passée de ${millions(e.pop2021)} d'habitants en 2021 à ${millions(e.pop)} en 2025, soit ${millions(e.pop2021 - e.pop)} de moins. Le solde migratoire cumulé de 2022 à 2025 est de ${millions(e.migration)}.` : "Les estimations de population ne sont pas publiées.",
    },
  ];
}

export function ArticleUkraine() {
  const { e, tournesol, ble, pdt, ble21, ble22, r } = donneesUkraine();
  const faq = faqUkraine();
  const chapitres: ChapitreDef[] = [
    { id: "essentiel", court: "L'essentiel" },
    { id: "grenier", court: "Un grenier du monde" },
    { id: "guerre", court: "Ce que la guerre a changé" },
    { id: "economie", court: "Son économie" },
    { id: "population", court: "Sa population" },
    { id: "strategie", court: "Pourquoi c'est stratégique" },
    { id: "questions", court: "Questions" },
  ];
  const suggestions: Suggestion[] = [
    { href: "/pays/ukraine", titre: "La fiche de l'Ukraine", rubrique: "Pays" },
    { href: "/pays/ukraine/ressources", titre: "Toutes les ressources de l'Ukraine", rubrique: "Ressources" },
    { href: "/ressources/huile-de-tournesol-brute", titre: "Production mondiale d'huile de tournesol", rubrique: "Ressource" },
    { href: "/conflits", titre: "Les conflits sur le globe", rubrique: "Globe" },
  ];

  return (
    <ArticleLong
      actif="Articles"
      methode="/methodologie"
      fil={[{ label: "Accueil", href: "/" }, { label: "Articles", href: "/articles" }, { label: "Ukraine" }]}
      surtitre={`L'Ukraine, ${rangTxt(tournesol.rang)} producteur mondial d'huile de tournesol`}
      chiffre={
        <>
          <Compteur valeur={tournesol.part} decimales={1} />
          <small>%</small>
        </>
      }
      chapo={
        <>
          de l&apos;huile de tournesol du monde en {tournesol.annee}. Pourquoi l&apos;Ukraine est-elle si <b>stratégique économiquement</b> ? Récoltes, ports, PIB, population : les chiffres.
        </>
      }
      chapitres={chapitres}
      suggestions={suggestions}
      sources="FAOSTAT (productions agricoles) · Banque mondiale, WDI (PIB en dollars courants) · ONU, World Population Prospects 2024 (population, migrations)."
    >
      <Chapitre id="essentiel" titre="L'Ukraine en chiffres clés" reponse={<>Une puissance agricole de premier plan, dont l&apos;économie a été coupée net par la guerre et se relève à peine.</>}>
        <Cles
          cartes={[
            { icone: "couronne", valeur: rangTxt(tournesol.rang), libelle: "producteur mondial d'huile de tournesol", texte: `${pct(tournesol.part)} du total en ${tournesol.annee}, derrière ${tournesol.devant.map((d) => avec(d.fr)).join(", ")}.` },
            { icone: "pousse", valeur: rangTxt(pdt.rang), libelle: "producteur de pommes de terre", texte: `${pct(pdt.part)} de la production mondiale en ${pdt.annee}.` },
            { icone: "barres", valeur: rangTxt(ble.rang), libelle: "producteur de blé", texte: `${pct(ble.part)} du blé mondial en ${ble.annee}${ble.avant ? `, ${rangTxt(ble.avant.rang)} en 2021` : ""}.` },
            ...(e.pib !== null ? [{ icone: "globe" as const, valeur: md(e.pib), libelle: `de PIB en ${e.annee}`, texte: `${rangTxt(e.rangPib)} économie sur ${e.nPib} pays publiés.` }] : []),
            ...(e.pop && e.pop2021 ? [{ icone: "hausse" as const, valeur: `−${millions(e.pop2021 - e.pop)}`, libelle: "d'habitants depuis 2021", texte: `${millions(e.pop)} d'habitants en 2025, selon l'ONU.` }] : []),
          ]}
        />
      </Chapitre>

      <Chapitre
        id="grenier"
        titre="L'Ukraine, un grenier pour le monde"
        reponse={
          <>
            L&apos;Ukraine figure dans le haut du classement mondial de trois productions de base : l&apos;huile de tournesol ({rangTxt(tournesol.rang)}), les pommes de terre ({rangTxt(pdt.rang)}) et le blé ({rangTxt(ble.rang)}).
          </>
        }
      >
        <Figure id="rangs-ukraine" titre="La part de l'Ukraine dans la production mondiale" legende="Part de la production mondiale, dernière année publiée ; en fond, la part de 2021, avant l'invasion." source={SOURCE_FAO}>
          <Barres
            max={Math.max(...r.map((x) => Math.max(x.part, x.avant?.part ?? 0))) * 1.1}
            lignes={r.map((x) => ({
              nom: x.nom,
              lien: `/ressources/${x.slug}`,
              sous: `${rangTxt(x.rang)} sur ${x.n} pays, ${x.annee}`,
              v: x.part,
              ref: x.avant?.part,
              texte: pct(x.part),
              detail: x.avant ? `${pct(x.avant.part)} en 2021` : undefined,
            }))}
          />
        </Figure>
        <div className="une-texte">
          <p>
            Ces rangs reposent sur des sols parmi les plus fertiles d&apos;Europe, les terres noires (tchernoziom), et sur de grandes exploitations tournées vers l&apos;exportation. Une
            grande partie de la récolte ne reste pas dans le pays : elle part par la mer Noire vers l&apos;Afrique du Nord, le Moyen-Orient, l&apos;Asie et l&apos;Europe.
          </p>
        </div>
      </Chapitre>

      <Chapitre
        id="guerre"
        titre="Ce que la guerre a changé pour les récoltes ukrainiennes"
        reponse={
          ble21 && ble22 ? (
            <>
              La récolte de blé est passée de <b>{millions(ble21)} de tonnes</b> en 2021 à <b>{millions(ble22)}</b> en 2022, soit {pct((100 * (ble21 - ble22)) / ble21, 0)} de moins.
            </>
          ) : undefined
        }
      >
        <Figure id="productions-ukraine" titre="Production de l'Ukraine depuis son indépendance" legende="Allumez ou éteignez les séries ; passez en indice pour comparer leur évolution." source={SOURCE_FAO}>
          <Courbe series={r.map((x) => ({ nom: x.nom, points: x.serie }))} unite="t" base100 />
        </Figure>
        <div className="une-texte">
          <p>
            L&apos;invasion russe de février 2022 a touché les deux maillons à la fois : des terres agricoles sont devenues des zones de combat ou ont été minées, et les ports de la
            mer Noire ont été bloqués plusieurs mois. Un corridor maritime négocié sous l&apos;égide de l&apos;ONU et de la Turquie a rouvert une partie des exportations de 2022 à 2023,
            avant que l&apos;Ukraine n&apos;organise ses propres routes le long de ses côtes.
          </p>
          <p>
            {ble.avant ? <>Pour le blé, le pays est passé du {rangTxt(ble.avant.rang)} rang mondial en 2021 au {rangTxt(ble.rang)} en {ble.annee}. </> : null}
            Pour l&apos;huile de tournesol, il reste {rangTxt(tournesol.rang)}, avec {pct(tournesol.part)} du total en {tournesol.annee} contre {pct(tournesol.avant?.part ?? tournesol.part)} en 2021.
          </p>
        </div>
      </Chapitre>

      <Chapitre
        id="economie"
        titre="Le PIB de l'Ukraine depuis 2000"
        reponse={
          e.pib !== null && e.pib2021 !== null && e.pib2022 !== null ? (
            <>
              {md(e.pib2021)} en 2021, {md(e.pib2022)} en 2022, <b>{md(e.pib)}</b> en {e.annee} (en dollars courants).
            </>
          ) : undefined
        }
      >
        <Figure id="pib-ukraine" titre="PIB de l'Ukraine, en milliards de dollars courants" legende="Parcourez la courbe pour lire chaque année." source={SOURCE_PIB}>
          <Courbe series={[{ nom: "Ukraine", points: e.serie.map((p) => ({ annee: p.annee, v: p.v * 1e9 })) }]} unite="$" />
        </Figure>
        <div className="une-texte">
          <p>
            La courbe porte deux chocs. En 2014, l&apos;annexion de la Crimée et la guerre du Donbass font plonger la monnaie : le PIB en dollars passe de {md(e.pib2013 ?? 0)} en 2013 à{" "}
            {md(e.pib2015 ?? 0)} en 2015. En 2022, l&apos;invasion à grande échelle le ramène de {md(e.pib2021 ?? 0)} à {md(e.pib2022 ?? 0)}.
          </p>
          {e.dette !== null && e.inflation !== null && e.balance !== null ? (
            <p>
              L&apos;effort de guerre se lit dans les comptes de {e.annee} : une dette publique de <b>{pct(e.dette, 0)} du PIB</b>, une inflation de {pct(e.inflation)} et un déficit
              commercial de {md(Math.abs(e.balance))}, financé en grande partie par l&apos;aide internationale.
            </p>
          ) : null}
        </div>
      </Chapitre>

      <Chapitre
        id="population"
        titre="La population de l'Ukraine depuis 1991"
        reponse={
          e.pop && e.pop2021 && e.pop1991 ? (
            <>
              {millions(e.pop1991)} d&apos;habitants en 1991, {millions(e.pop2021)} en 2021, <b>{millions(e.pop)}</b> en 2025.
            </>
          ) : undefined
        }
      >
        <div className="une-texte">
          <p>
            Avant la guerre, la population baissait déjà, sous l&apos;effet d&apos;une faible natalité et de l&apos;émigration. Depuis 2022, des millions de personnes ont fui le pays :
            l&apos;ONU estime le solde migratoire cumulé de 2022 à 2025 à <b>{millions(e.migration)}</b> de personnes. Moins d&apos;habitants, c&apos;est moins de main-d&apos;œuvre
            pour les champs, les usines et la reconstruction.
          </p>
        </div>
        <p className="une-note">Source : {SOURCE_POP.source}.</p>
      </Chapitre>

      <Chapitre id="strategie" titre="Pourquoi l'Ukraine est-elle si stratégique ?" reponse={<>Parce qu&apos;elle tient une partie de l&apos;alimentation du monde, et parce qu&apos;elle est au contact de l&apos;Union européenne et de la Russie.</>}>
        <div className="une-texte">
          <ul>
            <li>
              <b>L&apos;alimentation.</b> Une mauvaise récolte ou un port fermé en Ukraine se ressent sur les prix du pain et de l&apos;huile bien au-delà de l&apos;Europe, en particulier
              dans les pays qui importent l&apos;essentiel de leurs céréales.
            </li>
            <li>
              <b>La mer Noire.</b> Ses ports, Odessa en tête, sont une porte de sortie majeure des céréales de la région ; leur contrôle est un enjeu militaire autant que commercial.
            </li>
            <li>
              <b>Le sous-sol.</b> Le pays possède des gisements de fer, de titane, de manganèse et de lithium. Un accord signé avec les États-Unis en 2025 organise leur exploitation
              future et le partage de ses revenus.
            </li>
            <li>
              <b>La position.</b> Candidate à l&apos;Union européenne depuis 2022, l&apos;Ukraine est le plus vaste pays entièrement situé en Europe ; son orientation pèse sur
              l&apos;équilibre entre l&apos;Union européenne et la Russie.
            </li>
          </ul>
        </div>
      </Chapitre>

      <Chapitre id="questions" titre="Questions sur l'économie de l'Ukraine">
        <ListeQuestions questions={faq} />
      </Chapitre>
    </ArticleLong>
  );
}
