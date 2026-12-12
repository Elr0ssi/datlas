import { ArticleLong, Chapitre, Compteur, Figure, ListeQuestions } from "@/articles/dette/cadre";
import type { ChapitreDef, Suggestion } from "@/articles/dette/cadre";
import { Cles } from "@/components/ressources/article/Cles";
import { SOURCE_PIB, blocs } from "./donnees";
import { Barres, md, milliards, millions, nf, pct, signe } from "./outils";
import { deNom } from "@/data/seo/francais";

/* ═══════════════════════════════════════════════════════════════════════════
   LES PLUS GRANDES ALLIANCES ÉCONOMIQUES MONDIALES

   Le PIB d'une alliance est la somme du PIB de ses membres (Banque mondiale,
   dollars courants) ; sa part du monde, ce total rapporté à la somme de tous
   les pays publiés la même année. Un pays peut appartenir à plusieurs
   alliances : les parts ne s'additionnent donc pas.
   ═══════════════════════════════════════════════════════════════════════════ */

const nb = (n: number) => `${n} membre${n > 1 ? "s" : ""}`;

export function faqAlliances() {
  const { lignes, annee, annee0 } = blocs();
  const [p1, p2] = lignes;
  const pop = [...lignes].sort((a, b) => b.population - a.population)[0];
  const ue = lignes.find((l) => l.id === "ue")!;
  return [
    { q: "Quelle est la plus grande alliance économique du monde ?", r: `Par le PIB, le ${p1.nom} : ${md(p1.pib)} en ${annee}, soit ${pct(p1.part)} du PIB mondial (Banque mondiale, dollars courants). Viennent ensuite ${p2.nom === "ACEUM" ? "l'ACEUM" : `le ${p2.nom}`} (${pct(p2.part)}) puis les suivantes.` },
    { q: "Quelle alliance économique compte le plus d'habitants ?", r: `Les ${pop.nom}, avec ${milliards(pop.population)} d'habitants en 2025, soit ${pct(pop.partPop)} de la population mondiale (ONU).` },
    { q: "Quel est le poids de l'Union européenne dans l'économie mondiale ?", r: `${pct(ue.part)} du PIB mondial en ${annee} (${md(ue.pib)}), contre ${pct(ue.part0)} en ${annee0}, pour ${pct(ue.partPop)} de la population du monde.` },
    { q: "Le G7 et les BRICS, c'est quoi la différence ?", r: "Le G7 réunit sept grandes économies industrialisées qui se concertent depuis 1975 ; les BRICS rassemblent de grandes économies émergentes, élargies en 2024 et 2025. Ni l'un ni l'autre n'est une zone de libre-échange : ce sont des clubs de concertation." },
  ];
}

export function ArticleAlliances() {
  const { lignes, annee, annee0, popMonde } = blocs();
  const [p1] = lignes;
  const g7 = lignes.find((l) => l.id === "g7")!;
  const brics = lignes.find((l) => l.id === "brics")!;
  const ue = lignes.find((l) => l.id === "ue")!;
  const pop = [...lignes].sort((a, b) => b.population - a.population)[0];
  const faq = faqAlliances();
  const anterieurs = [...new Map(lignes.flatMap((l) => l.anterieurs).map((a) => [a.fr, a])).values()];

  const chapitres: ChapitreDef[] = [
    { id: "essentiel", court: "L'essentiel" },
    { id: "classement", court: "Le classement" },
    { id: "population", court: "Les habitants" },
    { id: "evolution", court: "En dix ans" },
    { id: "alliances", court: "Chaque alliance" },
    { id: "methode", court: "Comment on compte" },
    { id: "questions", court: "Questions" },
  ];
  const suggestions: Suggestion[] = [
    { href: "/classements/pib", titre: "Le classement des pays par PIB", rubrique: "Classement" },
    { href: "/economie", titre: "Le PIB de chaque pays sur le globe", rubrique: "Globe" },
    { href: "/articles/quel-pays-dominera-dans-20-ans", titre: "Quel pays devrait dominer dans 20 ans ?", rubrique: "À la une" },
    { href: "/comparer", titre: "Comparer deux pays", rubrique: "Outil" },
  ];

  return (
    <ArticleLong
      actif="Articles"
      methode="/methodologie-donnees"
      fil={[{ label: "Accueil", href: "/" }, { label: "Articles", href: "/articles" }, { label: "Alliances économiques" }]}
      surtitre={`Le ${p1.nom}, première alliance économique du monde en ${annee}`}
      chiffre={
        <>
          <Compteur valeur={p1.part} decimales={1} />
          <small>%</small>
        </>
      }
      chapo={
        <>
          du PIB mondial pour le {p1.nom}. Quelles sont les <b>plus grandes alliances économiques</b> ? Le poids de chacune dans la richesse et la population du monde.
        </>
      }
      chapitres={chapitres}
      suggestions={suggestions}
      sources="Banque mondiale, WDI (PIB en dollars courants, NY.GDP.MKTP.CD) · ONU, World Population Prospects 2024 (population 2025). Totaux et parts calculés par Datlas."
    >
      <Chapitre id="essentiel" titre="Les alliances économiques en chiffres clés" reponse={<>Quelques clubs de pays concentrent l&apos;essentiel de la richesse produite dans le monde, mais pas la majorité de ses habitants.</>}>
        <Cles
          cartes={[
            { icone: "couronne", valeur: pct(g7.part), libelle: "du PIB mondial pour le G7", texte: `${md(g7.pib)} en ${annee}, pour ${pct(g7.partPop)} des habitants de la planète.` },
            { icone: "globe", valeur: pct(brics.partPop), libelle: "des habitants du monde dans les BRICS", texte: `Pour ${pct(brics.part)} du PIB mondial.` },
            { icone: "couches", valeur: pct(ue.part), libelle: "du PIB mondial pour l'Union européenne", texte: `${md(ue.pib)} en ${annee}, 27 États membres.` },
            { icone: "hausse", valeur: `${signe(brics.part - brics.part0)} pt`, libelle: `pour les BRICS depuis ${annee0}`, texte: `Le G7 : ${signe(g7.part - g7.part0)} point sur la même période.` },
          ]}
        />
      </Chapitre>

      <Chapitre
        id="classement"
        titre="Les plus grandes alliances économiques, classées par PIB"
        reponse={
          <>
            Le {p1.nom} arrive en tête avec <b>{md(p1.pib)}</b>, soit {pct(p1.part)} du PIB mondial en {annee}.
          </>
        }
      >
        <Figure id="pib-alliances" titre={`Part du PIB mondial de chaque alliance, ${annee}`} legende={`En fond, la part de ${annee0} avec la même composition.`} source={SOURCE_PIB}>
          <Barres
            lignes={lignes.map((l) => ({ nom: l.nom, sous: nb(l.membres.length), v: l.part, ref: l.part0, texte: pct(l.part), detail: md(l.pib) }))}
          />
        </Figure>
        <div className="dos-table-c">
          <table className="dos-table">
            <caption>Les alliances économiques en {annee}</caption>
            <thead>
              <tr>
                <th scope="col">Alliance</th>
                <th scope="col">Membres</th>
                <th scope="col">PIB</th>
                <th scope="col">Part du PIB mondial</th>
                <th scope="col">Habitants</th>
                <th scope="col">PIB par habitant</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id}>
                  <th scope="row">{l.nom}</th>
                  <td>{l.membres.length}</td>
                  <td>{md(l.pib)}</td>
                  <td>{pct(l.part)}</td>
                  <td>{l.population >= 1e9 ? milliards(l.population) : millions(l.population, 0)}</td>
                  <td>{nf(Math.round(l.pibHab / 100) * 100)} $</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Chapitre>

      <Chapitre
        id="population"
        titre="Les alliances économiques les plus peuplées"
        reponse={
          <>
            Les {pop.nom} réunissent <b>{milliards(pop.population)}</b> d&apos;habitants, {pct(pop.partPop)} de l&apos;humanité, quand le G7 en compte {pct(g7.partPop)}.
          </>
        }
      >
        <Figure id="population-alliances" titre="Part de la population mondiale de chaque alliance, 2025" legende={`Population mondiale : ${milliards(popMonde)} d'habitants.`} source={{ source: "ONU · World Population Prospects 2024", url: "https://population.un.org/wpp/" }}>
          <Barres lignes={[...lignes].sort((a, b) => b.partPop - a.partPop).map((l) => ({ nom: l.nom, v: l.partPop, texte: pct(l.partPop), detail: l.population >= 1e9 ? milliards(l.population) : millions(l.population, 0) }))} />
        </Figure>
        <div className="une-texte">
          <p>
            L&apos;écart entre richesse et population est le vrai clivage : le PIB par habitant du G7 atteint {nf(Math.round(g7.pibHab / 100) * 100)} $, celui des BRICS{" "}
            {nf(Math.round(brics.pibHab / 100) * 100)} $. C&apos;est tout l&apos;enjeu de la montée des économies émergentes : leur poids démographique est déjà acquis, leur poids
            économique est en train de se construire.
          </p>
        </div>
      </Chapitre>

      <Chapitre
        id="evolution"
        titre={`Les alliances économiques en dix ans, de ${annee0} à ${annee}`}
        reponse={
          <>
            À composition égale, les BRICS passent de {pct(brics.part0)} à <b>{pct(brics.part)}</b> du PIB mondial, le G7 de {pct(g7.part0)} à <b>{pct(g7.part)}</b>.
          </>
        }
      >
        <div className="une-texte">
          <ul>
            {[...lignes]
              .sort((a, b) => b.part - b.part0 - (a.part - a.part0))
              .map((l) => (
                <li key={l.id}>
                  <b>{l.nom}</b> : {pct(l.part0)} en {annee0}, {pct(l.part)} en {annee} ({signe(l.part - l.part0)} point{Math.abs(l.part - l.part0) >= 2 ? "s" : ""}).
                </li>
              ))}
          </ul>
          <p>
            Les parts sont calculées en dollars courants : elles bougent avec la croissance, mais aussi avec les taux de change. Une monnaie qui se déprécie face au dollar fait
            reculer la part d&apos;un pays, même quand son économie grandit.
          </p>
        </div>
      </Chapitre>

      <Chapitre id="alliances" titre="Chaque alliance économique en détail" reponse={<>Zones de libre-échange, unions douanières ou simples clubs de concertation : toutes ces alliances ne lient pas leurs membres de la même façon.</>}>
        <div className="une-blocs">
          {lignes.map((l) => {
            const tete = l.detail[0];
            return (
              <div key={l.id} className="une-bloc">
                <h3>
                  {l.nom}
                  <small>
                    {l.long}, depuis {l.depuis}
                  </small>
                </h3>
                <p>{l.nature}</p>
                <div className="une-bloc-c">
                  <span>
                    <b>{md(l.pib)}</b> de PIB
                  </span>
                  <span>
                    <b>{pct(l.part)}</b> du monde
                  </span>
                  {tete?.pib ? (
                    <span>
                      {tete.fr} : <b>{pct((100 * tete.pib) / l.pib, 0)}</b>{" "}de l&apos;ensemble
                    </span>
                  ) : null}
                </div>
                <p className="une-bloc-m">
                  {l.detail.map((d, i) => (
                    <span key={d.nom}>
                      {i > 0 ? ", " : ""}
                      {d.lien ? <a href={d.lien}>{d.fr}</a> : d.fr}
                    </span>
                  ))}
                  .
                </p>
                {l.note ? <p className="une-bloc-note">{l.note}</p> : null}
              </div>
            );
          })}
        </div>
      </Chapitre>

      <Chapitre id="methode" titre="Comment le poids des alliances est calculé" reponse={<>Une somme simple, sur une seule source, pour que toutes les alliances se comparent.</>}>
        <div className="une-texte">
          <ul>
            <li>Le PIB d&apos;une alliance est la somme du PIB de ses membres en dollars courants, publié par la Banque mondiale pour {annee}.</li>
            <li>Sa part du monde rapporte ce total à la somme des pays publiés la même année.</li>
            <li>La composition retenue est celle de la fin de 2025, appliquée aussi à {annee0} pour comparer à périmètre égal.</li>
            <li>Un pays appartient souvent à plusieurs alliances (le Japon au G7, au RCEP et au CPTPP) : les parts ne s&apos;additionnent pas.</li>
            {anterieurs.length ? <li>Faute de chiffre {annee} publié, le PIB {anterieurs.map((a) => `${deNom(a.fr)} (${a.annee})`).join(", ")} est celui de l&apos;année indiquée.</li> : null}
          </ul>
        </div>
      </Chapitre>

      <Chapitre id="questions" titre="Questions sur les alliances économiques">
        <ListeQuestions questions={faq} />
      </Chapitre>
    </ArticleLong>
  );
}
