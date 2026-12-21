import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, ChevronDown, CircleDollarSign, Globe2, HeartPulse, House, Ship, Users, type LucideIcon } from "lucide-react";
import { adresseDossier, DOSSIERS_CONFLITS, type EntreeDossier } from "@/data/dossiers/registre";
import type { LangueDossier } from "@/data/dossiers/types";
import { ArticleLong } from "@/articles/dette/cadre/ArticleLong";
import { Chapitre } from "@/articles/dette/cadre/Chapitre";
import { ChiffresCles } from "@/articles/dette/cadre/ChiffresCles";
import { JsonLd } from "@/components/seo/Elements";
import { CarrouselDossier } from "./CarrouselDossier";
import { GraphiquesDossier } from "./GraphiquesDossier";
import { FichesActeurs } from "./FichesActeurs";
import { GRAPHIQUES_DOSSIERS } from "@/data/dossiers/graphiques";
import { schemaDossier } from "./seo";
import "./dossier-conflit.css";

const textes = {
  fr: {
    home: "Accueil", back: "Articles", somm: "Dans ce dossier", key: "Chiffres clés", graph: "En graphiques", timeline: "Chronologie",
    timelineText: "Une fiche par moment charnière. Suivez les événements dans l’ordre et repérez ce que chacun change.", actors: "Acteurs et camps",
    actorsText: "Repérez le rôle de chaque acteur en un coup d’œil. Ouvrez une fiche pour lire le détail et sa source.",
    flags: "Les drapeaux servent de repères de lecture. Dans le dossier historique, ils peuvent être contemporains et ne désignent pas les emblèmes des régimes de l’époque.",
    analysis: "Comprendre le conflit", compare: "Comparer", faq: "Questions fréquentes",
    sources: "Sources et méthode", sourcesText: "Chaque chiffre se lit avec sa date, son périmètre et la méthode de sa source. Les références numérotées pointent vers les documents ci-dessous.",
    method: "La méthode Datlas", assist: "Synthèse Datlas rédigée avec l’aide de l’IA, à partir des sources ci-dessous.",
    source: "Source", readSource: "Voir toutes les sources", start: "Aller aux chiffres clés", about: "Dossier de référence", check: "Point de vigilance",
    startReading: "Fiches de lecture", inDepth: "Pour approfondir", linkTo: "Lien vers",
    scope: "Les valeurs ci-dessous ne décrivent pas toutes la même période ni la même population. Le détail et la source sont indiqués sous chaque chiffre.",
  },
  en: {
    home: "Home", back: "Articles (French)", somm: "In this dossier", key: "Key figures", graph: "Charts", timeline: "Timeline",
    timelineText: "One card for each turning point. Follow the events in order and see what each one changed.", actors: "Actors and sides",
    actorsText: "Scan each actor’s role at a glance. Open a card for details and sources.",
    flags: "Flags identify countries for the reader. In the historical dossier, they may be modern flags and do not stand for the symbols of wartime regimes.",
    analysis: "Understanding the conflict", compare: "Compare", faq: "Frequently asked questions",
    sources: "Sources and methodology", sourcesText: "Read each figure with its date, coverage and source methodology. The numbered references point to the documents below.",
    method: "The Datlas methodology (French)", assist: "This Datlas analysis was prepared with AI assistance, drawing on the sources below.",
    source: "Source", readSource: "See all sources", start: "Go to key figures", about: "Datlas dossier", check: "What to watch for",
    startReading: "Reading cards", inDepth: "Go deeper", linkTo: "Link to",
    scope: "The figures below do not all cover the same period or population. Details and sources are listed under each figure.",
  },
} as const;

const icones: Record<EntreeDossier["id"], LucideIcon[]> = {
  ukraine: [Users, HeartPulse, House, Globe2, CircleDollarSign, Ship],
  wwii: [CalendarDays, HeartPulse, Users, Globe2, Users, HeartPulse],
};

export function DossierConflit({ entree, langue }: { entree: EntreeDossier; langue: LangueDossier }) {
  const d = entree.versions[langue], t = textes[langue], autreLangue = langue === "fr" ? "en" : "fr";
  const urls = new Map(d.sources.map((s, i) => [s.id, { number: i + 1, title: s.label }]));
  const nav = [
    { id: "chiffres-cles", court: t.key }, { id: "en-graphiques", court: t.graph }, { id: "chronologie", court: t.timeline }, { id: "acteurs", court: t.actors },
    { id: "comprendre", court: t.analysis }, { id: "comparaison", court: t.compare },
    { id: "questions", court: t.faq }, { id: "sources", court: t.sources },
  ];
  const prochain = DOSSIERS_CONFLITS.find((x) => x.id !== entree.id);
  const periode = entree.id === "ukraine" ? (langue === "fr" ? "Depuis 2014" : "Since 2014") : entree.periode;
  const lienVers = (titre: string) => `${t.linkTo} « ${titre} »`;

  function Notes({ refs }: { refs: string[] }) {
    return <span className="dconf-notes">{[...new Set(refs)].map((id) => {
      const o = urls.get(id);
      return o ? <a key={id} href={`#source-${id}`} aria-label={`${t.source} ${o.number}: ${o.title}`} title={o.title}>{o.number}</a> : null;
    })}</span>;
  }

  return <>
    <JsonLd data={schemaDossier(entree, langue)} />
    <ArticleLong
      fil={[{ label: t.home, href: "/" }, { label: t.back, href: "/articles" }, { label: d.kicker }]}
      surtitre={d.title}
      chiffre={<span aria-hidden="true">{periode}</span>}
      chapo={d.summary}
      chapitres={nav}
      suggestions={prochain ? [{ href: adresseDossier(prochain, langue), titre: prochain.versions[langue].title, rubrique: t.about }] : []}
      sources={entree.id === "ukraine" ? "OHCHR · UNHCR · World Bank · Eurostat" : "USHMM · IWM · UN · NARA"}
      actif="Articles"
      methode="/methodologie"
      adaptation={{
        langue,
        classe: `dconf dconf--${entree.id}`,
        sourceDetails: <p><a href="#sources">{t.readSource}</a></p>,
        navigation: <div className="dconf-hero-links">
          <a className="dos-pour" href="#chiffres-cles">{t.start}<ArrowDown size={16} aria-hidden="true" /></a>
          <Link className="dos-pour" href={adresseDossier(entree, autreLangue)} lang={autreLangue} hrefLang={autreLangue}><Globe2 size={16} aria-hidden="true" />{autreLangue === "en" ? "Read in English" : "Lire en français"}</Link>
        </div>,
      }}
    >
      <Chapitre id="chiffres-cles" titre={t.key} reponse={t.scope} permalinkLabel={lienVers(t.key)}>
        <ChiffresCles cartes={d.stats.map((s, i) => {
          const Icone = icones[entree.id][i] ?? Users;
          return { iconeDessinee: <Icone size={20} className="dos-ico" aria-hidden="true" />,
          valeur: s.value,
          libelle: s.label,
          texte: <>{s.detail}<Notes refs={s.refs} /></>,
          };
        })} />
      </Chapitre>

      <Chapitre id="en-graphiques" titre={t.graph} permalinkLabel={lienVers(t.graph)}>
        <GraphiquesDossier graphiques={GRAPHIQUES_DOSSIERS[entree.id]} langue={langue} />
      </Chapitre>

      <Chapitre id="chronologie" titre={t.timeline} reponse={t.timelineText} permalinkLabel={lienVers(t.timeline)}>
        <CarrouselDossier id="timeline-cartes" langue={langue} titre={t.timeline} classe="dconf-chronologie"
          cartes={d.timeline.map((m, i) => ({
            id: `jalon-${i + 1}`, tag: m.date, titre: m.title, contenu: <p>{m.text}<Notes refs={m.refs} /></p>,
          }))} />
      </Chapitre>

      <Chapitre id="acteurs" titre={t.actors} reponse={t.actorsText} permalinkLabel={lienVers(t.actors)}>
        <FichesActeurs groups={d.groups} langue={langue} historique={entree.id === "wwii"} notes={(refs) => <Notes refs={refs} />} />
        {entree.id === "wwii" && <p className="dos-notule">{t.flags}</p>}
      </Chapitre>

      <Chapitre id="comprendre" titre={t.analysis} permalinkLabel={lienVers(t.analysis)}>
        {d.reading.length > 0 && <>
          <h3 className="dos-h3 dconf-reading-title">{t.startReading}</h3>
          <CarrouselDossier id="fiches-lecture" verticale langue={langue} titre={t.startReading} cartes={d.reading.map((f, i) => ({
            id: `fiche-${i + 1}`, tag: f.note, titre: f.title, contenu: <>
              <p>{f.explanation}<Notes refs={f.refs} /></p>
              <div className="dconf-check"><strong>{t.check}</strong><p>{f.check}</p></div>
            </>,
          }))} />
        </>}
        <h3 className="dos-h3">{t.inDepth}</h3>
        <div className="dconf-analyses">
          {d.sections.map((s) => <div key={s.title}>
            <h4>{s.title}</h4>
            {s.paragraphs.map((p, j) => <p key={j}>{p}{j === s.paragraphs.length - 1 && <Notes refs={s.refs} />}</p>)}
          </div>)}
        </div>
      </Chapitre>

      <Chapitre id="comparaison" titre={d.comparison.title} reponse={d.comparison.intro} permalinkLabel={lienVers(t.compare)}>
        <table className="dconf-table" aria-labelledby="comparaison-t" aria-describedby="dconf-compare-note">
          <thead><tr>{d.comparison.columns.map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead>
          <tbody>{d.comparison.rows.map((r) => <tr key={r.label}><th scope="row">{r.label}<Notes refs={r.refs} /></th><td>{r.a}</td><td>{r.b}</td></tr>)}</tbody>
        </table>
        <p className="dos-notule" id="dconf-compare-note">{d.comparison.note}</p>
      </Chapitre>

      <Chapitre id="questions" titre={t.faq} permalinkLabel={lienVers(t.faq)}>
        <div className="dos-faq">
          {d.faq.map((q) => <details key={q.question}><summary><span>{q.question}</span><ChevronDown size={18} aria-hidden="true" /></summary><p>{q.answer}<Notes refs={q.refs} /></p></details>)}
        </div>
      </Chapitre>

      <Chapitre id="sources" titre={t.sources} reponse={t.sourcesText} permalinkLabel={lienVers(t.sources)}>
        <ol className="dconf-sources">
          {d.sources.map((s, i) => <li id={`source-${s.id}`} key={s.id}>
            <span className="dconf-ref" aria-hidden="true">{i + 1}</span>
            <div><a href={s.url}>{s.label}<ArrowUpRight size={14} aria-hidden="true" /></a><p>{s.detail}</p></div>
          </li>)}
        </ol>
        <p className="dos-notule">{t.assist} <Link href="/methodologie">{t.method}</Link>.</p>
      </Chapitre>
    </ArticleLong>
  </>;
}
