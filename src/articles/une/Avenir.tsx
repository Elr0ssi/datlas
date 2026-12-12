import { ArticleLong, Chapitre, Figure, ListeQuestions } from "@/articles/dette/cadre";
import type { ChapitreDef, Suggestion } from "@/articles/dette/cadre";
import { Cles } from "@/components/ressources/article/Cles";
import { Courbe } from "@/components/ressources/article/Graphes";
import { ANNEE_POP, HORIZON, SOURCE_PIB, SOURCE_POP, avenir, peuples } from "./donnees";
import { Barres, md, milliards, millions, nf, pct, rangTxt } from "./outils";
import { avec, cap } from "@/data/seo/francais";

/** « les États-Unis resteraient », « la Chine resterait ». */
const accord = (nom: string, sing: string, plur: string) => (avec(nom).startsWith("les ") ? plur : sing);

/* ═══════════════════════════════════════════════════════════════════════════
   QUEL PAYS DEVRAIT DOMINER L'ÉCONOMIE MONDIALE DANS 20 ANS ?

   Ce n'est pas une prévision : c'est le prolongement mécanique d'une
   tendance mesurée. Pour chaque économie de plus de 1 000 milliards de
   dollars, le taux de croissance annuel moyen du PIB en dollars courants sur
   les dix dernières années publiées (Banque mondiale) est prolongé vingt ans.
   L'article le dit en titre de chapitre, et en détaille les limites.
   ═══════════════════════════════════════════════════════════════════════════ */

export function faqAvenir() {
  const a = avenir();
  const [p1, p2, p3] = a.lignes;
  const us = a.lignes.find((l) => l.nom === "United States of America")!;
  const cn = a.lignes.find((l) => l.nom === "China")!;
  const pop = peuples(1)[0];
  return [
    {
      q: "Quel pays sera la première économie mondiale dans 20 ans ?",
      r: `Si chaque pays gardait le rythme de croissance de son PIB en dollars de ${a.annee0} à ${a.annee}, ${avec(p1.fr)} ${accord(p1.fr, "resterait", "resteraient")} en tête en ${a.cible} (${md(p1.projete)}), devant ${avec(p2.fr)} (${md(p2.projete)}) et ${avec(p3.fr)} (${md(p3.projete)}). C'est un prolongement de tendance calculé par Datlas, pas une prévision.`,
    },
    {
      q: "La Chine va-t-elle dépasser les États-Unis ?",
      r: `Pas au rythme des dix dernières années : en dollars courants, le PIB chinois a progressé de ${pct(cn.taux, 2)} par an et celui des États-Unis de ${pct(us.taux, 2)}. Avec un écart aussi faible, le rattrapage prendrait plus d'un siècle. La forte croissance chinoise des années 2000 et 2010 a ralenti, et le dollar s'est apprécié.`,
    },
    {
      q: "Quel est le pays le plus peuplé du monde ?",
      r: `${cap(avec(pop.fr))}, avec ${milliards(pop.pop)} d'habitants en ${ANNEE_POP} selon l'ONU.`,
    },
  ];
}

export function ArticleAvenir() {
  const a = avenir();
  const pop = peuples(10);
  const faq = faqAvenir();
  const [p1, p2, p3] = a.lignes;
  const us = a.lignes.find((l) => l.nom === "United States of America")!;
  const cn = a.lignes.find((l) => l.nom === "China")!;
  const inde = a.lignes.find((l) => l.nom === "India");
  const top = a.lignes.slice(0, 15);
  const grands = new Set([...a.lignes].sort((x, y) => x.rang - y.rang).slice(0, 10).map((l) => l.fr));
  const croisements = a.croisements.filter((c) => grands.has(c.devant)).slice(0, 10);
  /* Le temps qu'il faudrait à la Chine pour rattraper les États-Unis, à leurs rythmes respectifs. */
  const rattrapage = cn.taux > us.taux ? Math.log(us.pib / cn.pib) / Math.log((1 + cn.taux / 100) / (1 + us.taux / 100)) : null;
  const ecart = (us.projete - cn.projete) / (us.pib - cn.pib);

  const chapitres: ChapitreDef[] = [
    { id: "essentiel", court: "L'essentiel" },
    { id: "methode", court: "La méthode" },
    { id: "classement", court: `Le classement en ${a.cible}` },
    { id: "duel", court: "Chine et États-Unis" },
    { id: "depassements", court: "Les dépassements" },
    { id: "demographie", court: "La démographie" },
    { id: "limites", court: "Les limites" },
    { id: "questions", court: "Questions" },
  ];
  const suggestions: Suggestion[] = [
    { href: "/classements/pib", titre: "Le classement des pays par PIB", rubrique: "Classement" },
    { href: "/articles/plus-grandes-alliances-economiques-mondiales", titre: "Les plus grandes alliances économiques", rubrique: "À la une" },
    { href: "/demographie", titre: "La population de chaque pays sur le globe", rubrique: "Globe" },
    { href: "/comparer/chine-vs-etats-unis", titre: "Comparer la Chine et les États-Unis", rubrique: "Comparer" },
  ];

  return (
    <ArticleLong
      actif="Articles"
      methode="/methodologie-donnees"
      fil={[{ label: "Accueil", href: "/" }, { label: "Articles", href: "/articles" }, { label: `L'économie mondiale en ${a.cible}` }]}
      surtitre={`L'économie mondiale en ${a.cible}, au rythme des dix dernières années`}
      chiffre={<>{cap(avec(p1.fr))}</>}
      chapo={
        <>
          {accord(p1.fr, "resterait", "resteraient")} la <b>première économie du monde</b>, devant {avec(p2.fr)} et {avec(p3.fr)}, si chaque pays gardait le rythme de croissance de son PIB de {a.annee0} à {a.annee}.
        </>
      }
      chapitres={chapitres}
      suggestions={suggestions}
      sources="Banque mondiale, WDI (PIB en dollars courants, NY.GDP.MKTP.CD) · ONU, World Population Prospects 2024. Prolongement de tendance calculé par Datlas."
    >
      <Chapitre id="essentiel" titre={`Quel pays dominera l'économie mondiale en ${a.cible} ?`} reponse={<>Au rythme des dix dernières années, le podium ne change pas en tête, mais l&apos;Inde monte sur la troisième marche.</>}>
        <Cles
          cartes={[
            { icone: "couronne", valeur: md(p1.projete), libelle: `pour ${avec(p1.fr)} en ${a.cible}`, texte: `${md(p1.pib)} en ${a.annee}, ${pct(p1.taux, 2)} par an en moyenne depuis ${a.annee0}.` },
            { icone: "barres", valeur: md(p2.projete), libelle: `pour ${avec(p2.fr)}`, texte: `${md(p2.pib)} en ${a.annee}, ${pct(p2.taux, 2)} par an.` },
            ...(inde ? [{ icone: "hausse" as const, valeur: rangTxt(inde.rangProjete, true), libelle: `place de l'Inde en ${a.cible}`, texte: `${rangTxt(inde.rang, true)} en ${a.annee}, avec la croissance la plus rapide des trois premiers (${pct(inde.taux, 2)} par an).` }] : []),
            { icone: "globe", valeur: pop[0].fr, libelle: "pays le plus peuplé du monde", texte: `${milliards(pop[0].pop)} d'habitants en ${ANNEE_POP}.` },
          ]}
        />
      </Chapitre>

      <Chapitre id="methode" titre="Une tendance prolongée, pas une prévision" reponse={<>Le calcul est volontairement simple, pour être vérifiable par chacun.</>}>
        <div className="une-texte">
          <p>
            Pour chaque économie de plus de 1 000 milliards de dollars en {a.annee}, on mesure le taux de croissance annuel moyen de son PIB en dollars courants entre {a.annee0} et{" "}
            {a.annee} (Banque mondiale), puis on le prolonge {HORIZON} ans. Le résultat dit où mènerait la décennie écoulée si rien ne changeait. Il ne tient compte ni des crises, ni des
            politiques économiques, ni du vieillissement à venir, qu&apos;une vraie prévision doit intégrer.
          </p>
        </div>
      </Chapitre>

      <Chapitre
        id="classement"
        titre={`Les plus grandes économies du monde en ${a.cible}, au rythme actuel`}
        reponse={
          <>
            {cap(avec(p1.fr))} ({md(p1.projete)}), {avec(p2.fr)} ({md(p2.projete)}) et {avec(p3.fr)} ({md(p3.projete)}) formeraient le podium.
          </>
        }
      >
        <Figure id="classement-projete" titre={`PIB prolongé en ${a.cible}, en dollars courants`} legende={`En fond, le PIB de ${a.annee}. Sous chaque pays, son rang en ${a.annee} et son rythme annuel moyen depuis ${a.annee0}.`} source={SOURCE_PIB}>
          <Barres
            lignes={top.map((l) => ({ nom: l.fr, lien: l.lien, sous: `${rangTxt(l.rang)} en ${a.annee} · ${pct(l.taux, 1)} par an`, v: l.projete, ref: l.pib, texte: md(l.projete) }))}
          />
        </Figure>
        <div className="dos-table-c">
          <table className="dos-table">
            <caption>Rangs en {a.annee} et en {a.cible}</caption>
            <thead>
              <tr>
                <th scope="col">Pays</th>
                <th scope="col">PIB {a.annee0}</th>
                <th scope="col">PIB {a.annee}</th>
                <th scope="col">Croissance annuelle</th>
                <th scope="col">PIB {a.cible}</th>
                <th scope="col">Rang {a.annee} → {a.cible}</th>
              </tr>
            </thead>
            <tbody>
              {top.map((l) => (
                <tr key={l.nom}>
                  <th scope="row">{l.lien ? <a href={l.lien}>{l.fr}</a> : l.fr}</th>
                  <td>{md(l.pib0)}</td>
                  <td>{md(l.pib)}</td>
                  <td>{pct(l.taux, 2)}</td>
                  <td>{md(l.projete)}</td>
                  <td>
                    {l.rang} → {l.rangProjete}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Chapitre>

      <Chapitre
        id="duel"
        titre="La Chine dépassera-t-elle les États-Unis ?"
        reponse={
          <>
            Pas au rythme de la dernière décennie : <b>{pct(cn.taux, 2)}</b> par an pour la Chine, <b>{pct(us.taux, 2)}</b> pour les États-Unis, en dollars courants.
          </>
        }
      >
        <Figure id="chine-etats-unis" titre="PIB de la Chine, des États-Unis et de l'Inde depuis 2000" legende="Parcourez la courbe pour lire chaque année." source={SOURCE_PIB}>
          <Courbe series={[us, cn, ...(inde ? [inde] : [])].map((l) => ({ nom: l.fr, points: l.serie.map((p) => ({ annee: p.annee, v: p.v * 1e9 })) }))} unite="$" />
        </Figure>
        <div className="une-texte">
          <p>
            Dans les années 2000 et au début des années 2010, le PIB chinois en dollars grandissait bien plus vite que le PIB américain, et le rattrapage semblait une question de temps.
            Sur les dix dernières années, les deux rythmes se sont presque rejoints : le ralentissement chinois, la crise de l&apos;immobilier et la force du dollar ont joué.
            {rattrapage !== null ? <> À ces rythmes, la Chine mettrait environ {nf(Math.round(rattrapage / 10) * 10)} ans à combler l&apos;écart.</> : <> À ces rythmes, l&apos;écart ne se refermerait pas.</>}{" "}
            En {a.cible}, il serait {nf(ecart, 1)} fois plus grand qu&apos;aujourd&apos;hui en dollars.
          </p>
          <p>
            Mesuré en parité de pouvoir d&apos;achat, qui corrige les différences de prix entre pays, le classement est différent : la Chine y devance déjà les États-Unis. La
            domination économique dépend donc aussi de l&apos;unité de mesure.
          </p>
        </div>
      </Chapitre>

      <Chapitre id="depassements" titre="Les dépassements à venir parmi les grandes économies" reponse={<>Les années où un pays passerait devant l&apos;une des dix premières économies actuelles, si chacun gardait son rythme.</>}>
        <ol className="une-croise">
          {croisements.map((c) => (
            <li key={`${c.qui}-${c.devant}`}>
              <b>{c.annee}</b>
              <span>
                {cap(avec(c.qui))} passerait devant {avec(c.devant)}
              </span>
            </li>
          ))}
        </ol>
      </Chapitre>

      <Chapitre
        id="demographie"
        titre="Les pays les plus peuplés du monde"
        reponse={
          <>
            {cap(avec(pop[0].fr))} ({milliards(pop[0].pop)}) et {avec(pop[1].fr)} ({milliards(pop[1].pop)}) dépassent chacun le milliard d&apos;habitants ; aucun autre pays n&apos;atteint{" "}
            {millions(pop[2].pop, 0)}.
          </>
        }
      >
        <Figure id="pays-peuples" titre={`Les 10 pays les plus peuplés en ${ANNEE_POP}`} legende={`En fond, la population de ${ANNEE_POP - 10}.`} source={SOURCE_POP}>
          <Barres
            lignes={pop.map((p) => ({
              nom: p.fr,
              lien: p.lien,
              v: p.pop,
              ref: p.pop0 ?? undefined,
              texte: p.pop >= 1e9 ? milliards(p.pop) : millions(p.pop, 0),
              detail: p.pop0 ? `${p.pop >= p.pop0 ? "+" : "−"}${pct((100 * Math.abs(p.pop - p.pop0)) / p.pop0, 0)} en 10 ans` : undefined,
            }))}
          />
        </Figure>
        <div className="une-texte">
          <p>
            Le nombre d&apos;habitants ne fait pas la richesse, mais il en fixe le potentiel : plus de travailleurs, plus de consommateurs. L&apos;Inde, le Pakistan, le Nigeria et
            l&apos;Éthiopie grandissent vite ; la Chine et la Russie comptent déjà plus de décès que de naissances
            {(() => {
              const cnp = pop.find((p) => p.fr === "Chine");
              return cnp?.naturel !== null && cnp?.naturel !== undefined && cnp.naturel < 0 ? <> (la Chine perd {millions(-cnp.naturel)} d&apos;habitants par an par le seul solde naturel)</> : null;
            })()}
            .
          </p>
        </div>
      </Chapitre>

      <Chapitre id="limites" titre="Ce que ce calcul ne dit pas" reponse={<>Trois raisons de lire ces chiffres comme un ordre de grandeur, pas comme un pronostic.</>}>
        <div className="une-texte">
          <ul>
            <li>
              <b>Les taux de change.</b> En dollars courants, une monnaie qui chute fait reculer le PIB d&apos;un pays, même si sa production augmente. C&apos;est le cas du Japon :
              son PIB en dollars a baissé sur dix ans ({pct(a.lignes.find((l) => l.nom === "Japan")?.taux ?? 0, 2)} par an), surtout parce que le yen s&apos;est déprécié.
            </li>
            <li>
              <b>Les rythmes changent.</b> Une décennie de rattrapage rapide se prolonge rarement : plus une économie est grande, plus sa croissance tend à ralentir.
            </li>
            <li>
              <b>La puissance ne se résume pas au PIB.</b> La technologie, l&apos;énergie, la monnaie de réserve, l&apos;armée et les alliances pèsent autant dans
              l&apos;influence d&apos;un pays.
            </li>
          </ul>
        </div>
      </Chapitre>

      <Chapitre id="questions" titre="Questions sur les grandes puissances de demain">
        <ListeQuestions questions={faq} />
      </Chapitre>
    </ArticleLong>
  );
}
