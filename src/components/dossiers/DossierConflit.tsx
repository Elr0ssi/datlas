import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight, Globe2, List, MapPin } from "lucide-react";
import { adresseDossier, DOSSIERS_CONFLITS, type EntreeDossier } from "@/data/dossiers/registre";
import type { LangueDossier } from "@/data/dossiers/types";
import { EnTete, Pied } from "@/components/concept/pieces";
import { JsonLd } from "@/components/seo/Elements";
import { schemaDossier } from "./seo";
import "@/components/concept/concept.css";
import "./dossier-conflit.css";

const textes = {
  fr: {
    back: "Tous les articles", somm: "Dans ce dossier", key: "Chiffres clés", timeline: "Chronologie",
    timelineText: "Les grandes étapes pour suivre le conflit dans son contexte.", actors: "Acteurs et camps",
    actorsText: "Un belligérant, un pays qui apporte son soutien et une organisation internationale n’ont pas le même rôle. Cette sélection distingue les principaux acteurs et leur place dans le conflit.",
    flags: "Les drapeaux servent de repères de lecture. Dans le dossier historique, ils peuvent être contemporains et ne désignent pas les emblèmes des régimes de l’époque.",
    analysis: "Comprendre le conflit", compare: "Comparer", faq: "Questions fréquentes",
    sources: "Sources et méthode", sourcesText: "Les numéros dans le texte renvoient à cette liste. Chaque chiffre se lit avec sa date, son périmètre et la méthode de sa source.",
    method: "La méthode Datlas", assist: "Synthèse Datlas rédigée avec l’aide de l’IA, à partir des sources ci-dessous.",
    further: "À lire aussi", lang: "Read in English", langName: "English", source: "Source",
    count: "sources", start: "Aller aux chiffres clés", about: "Dossier de référence",
  },
  en: {
    back: "All articles (French)", somm: "In this dossier", key: "Key figures", timeline: "Timeline",
    timelineText: "Follow the milestones that put the conflict in context.", actors: "Actors and sides",
    actorsText: "A party to the war, a country providing support and an international organisation do not play the same role. This selection distinguishes key actors and their part in the conflict.",
    flags: "Flags identify countries for the reader. In the historical dossier, they may be modern flags and do not stand for the symbols of wartime regimes.",
    analysis: "Understanding the conflict", compare: "Compare", faq: "Frequently asked questions",
    sources: "Sources and methodology", sourcesText: "The numbers throughout the article refer to this list. Read each figure with its date, coverage and source methodology.",
    method: "The Datlas methodology (French)", assist: "This Datlas analysis was prepared with AI assistance, drawing on the sources below.",
    further: "Further reading", lang: "Lire en français", langName: "Français", source: "Source",
    count: "sources", start: "Go to key figures", about: "Datlas dossier",
  },
} as const;

export function DossierConflit({ entree, langue }: { entree: EntreeDossier; langue: LangueDossier }) {
  const d = entree.versions[langue], t = textes[langue], autreLangue = langue === "fr" ? "en" : "fr";
  const urls = new Map(d.sources.map((s, i) => [s.id, { number: i + 1, title: s.label }]));
  const nav = [
    ["chiffres-cles", t.key], ["chronologie", t.timeline], ["acteurs", t.actors], ["comprendre", t.analysis],
    ["comparaison", t.compare], ["questions", t.faq], ["sources", t.sources],
  ];
  const prochain = DOSSIERS_CONFLITS.find((x) => x.id !== entree.id);
  const number = entree.id === "ukraine" ? "01" : "02";

  function Notes({ refs }: { refs: string[] }) {
    return <span className="dconf-notes">{[...new Set(refs)].map((id) => {
      const o = urls.get(id);
      return o ? <a key={id} href={`#source-${id}`} aria-label={`${t.source} ${o.number}: ${o.title}`} title={o.title}>{o.number}</a> : null;
    })}</span>;
  }

  return <div className="cg">
    <EnTete />
    <JsonLd data={schemaDossier(entree, langue)} />
    <main className="dconf-main">
      <article className={`dconf dconf--${entree.id}`} lang={langue} aria-labelledby="titre-dossier">
        <header className="dconf-hero">
          <div className="dconf-hero-inner">
            <div className="dconf-topline">
              <Link href="/articles"><ArrowLeft size={16} aria-hidden="true" />{t.back}</Link>
              <Link href={adresseDossier(entree, autreLangue)} lang={autreLangue} hrefLang={autreLangue}><Globe2 size={16} aria-hidden="true" />{t.lang}</Link>
            </div>
            <div className="dconf-cover">
              <div>
                <p className="dconf-kicker">{t.about} <span aria-hidden="true">/</span> {d.kicker}</p>
                <h1 id="titre-dossier">{d.title}</h1>
                <p className="dconf-deck">{d.summary}</p>
                <a className="dconf-go" href="#chiffres-cles">{t.start}<ArrowDown size={16} aria-hidden="true" /></a>
              </div>
              <div className="dconf-coordinates" aria-hidden="true">
                <span>DATLAS <i /> {number}</span>
                <strong>{entree.periode}</strong>
              </div>
            </div>
          </div>
        </header>

        <div className="dconf-body">
          <aside className="dconf-sidebar">
            <nav aria-label={t.somm}>
              <p><List size={17} aria-hidden="true" />{t.somm}</p>
              <ol>{nav.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>
            </nav>
          </aside>

          <div className="dconf-story">
            <section id="chiffres-cles" aria-labelledby="dconf-title-key">
              <p className="dconf-chapter">01 <span /></p>
              <h2 id="dconf-title-key">{t.key}</h2>
              <div className="dconf-stats">
                {d.stats.map((s) => <div className="dconf-figure" key={s.label}>
                  <strong>{s.value}</strong><h3>{s.label}</h3>
                  <p>{s.detail}<Notes refs={s.refs} /></p>
                </div>)}
              </div>
            </section>

            <section id="chronologie" aria-labelledby="dconf-title-timeline">
              <p className="dconf-chapter">02 <span /></p>
              <h2 id="dconf-title-timeline">{t.timeline}</h2>
              <p className="dconf-intro">{t.timelineText}</p>
              <ol className="dconf-timeline">
                {d.timeline.map((m) => <li key={m.title}>
                  <p className="dconf-milestone">{m.date}</p>
                  <div><h3>{m.title}</h3><p>{m.text}<Notes refs={m.refs} /></p></div>
                </li>)}
              </ol>
            </section>

            <section id="acteurs" aria-labelledby="dconf-title-actors">
              <p className="dconf-chapter">03 <span /></p>
              <h2 id="dconf-title-actors">{t.actors}</h2>
              <p className="dconf-intro">{t.actorsText}</p>
              {d.groups.map((g) => <div className="dconf-camp" key={g.title}>
                <h3><MapPin size={16} aria-hidden="true" />{g.title}</h3>
                <ul className="dconf-actors">
                  {g.actors.map((a) => <li key={a.name}>
                    <h4>{a.flag && <span className="dconf-flag" aria-hidden="true">{a.flag}</span>}{a.name}</h4>
                    <p>{a.role}<Notes refs={a.refs} /></p>
                  </li>)}
                </ul>
              </div>)}
              <p className="dconf-aside">{t.flags}</p>
            </section>

            <section id="comprendre" aria-labelledby="dconf-title-understand">
              <p className="dconf-chapter">04 <span /></p>
              <h2 id="dconf-title-understand">{t.analysis}</h2>
              <div className="dconf-analyses">
                {d.sections.map((s, i) => <div key={s.title}>
                  <p className="dconf-smallnum" aria-hidden="true">{String(i + 1).padStart(2, "0")}</p>
                  <h3>{s.title}</h3>
                  {s.paragraphs.map((p, j) => <p key={j}>{p}{j === s.paragraphs.length - 1 && <Notes refs={s.refs} />}</p>)}
                </div>)}
              </div>
            </section>

            <section id="comparaison" aria-labelledby="dconf-title-comparison">
              <p className="dconf-chapter">05 <span /></p>
              <h2 id="dconf-title-comparison">{d.comparison.title}</h2>
              <p className="dconf-intro">{d.comparison.intro}</p>
              <table className="dconf-table" aria-labelledby="dconf-title-comparison" aria-describedby="dconf-compare-note">
                <thead><tr>{d.comparison.columns.map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead>
                <tbody>{d.comparison.rows.map((r) => <tr key={r.label}><th scope="row">{r.label}<Notes refs={r.refs} /></th><td>{r.a}</td><td>{r.b}</td></tr>)}</tbody>
              </table>
              <p className="dconf-aside" id="dconf-compare-note">{d.comparison.note}</p>
            </section>

            <section id="questions" aria-labelledby="dconf-title-faq">
              <p className="dconf-chapter">06 <span /></p>
              <h2 id="dconf-title-faq">{t.faq}</h2>
              <div className="dconf-faq">
                {d.faq.map((q) => <details key={q.question}><summary>{q.question}</summary><p>{q.answer}<Notes refs={q.refs} /></p></details>)}
              </div>
            </section>

            <section id="sources" aria-labelledby="dconf-title-sources">
              <p className="dconf-chapter">07 <span /></p>
              <h2 id="dconf-title-sources">{t.sources}</h2>
              <p className="dconf-intro">{t.sourcesText}</p>
              <ol className="dconf-sources">
                {d.sources.map((s, i) => <li id={`source-${s.id}`} key={s.id}>
                  <span className="dconf-ref" aria-hidden="true">{i + 1}</span>
                  <div><a href={s.url}>{s.label}<ArrowUpRight size={14} aria-hidden="true" /></a><p>{s.detail}</p></div>
                </li>)}
              </ol>
              <p className="dconf-aside">{t.assist} <Link href="/methodologie">{t.method}</Link>.</p>
            </section>

            {prochain && <div className="dconf-related"><span>{t.further}</span><Link href={adresseDossier(prochain, langue)}>{prochain.versions[langue].title}<ArrowUpRight size={18} aria-hidden="true" /></Link></div>}
          </div>
        </div>
      </article>
    </main>
    <Pied />
  </div>;
}
