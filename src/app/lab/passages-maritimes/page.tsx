import type { Metadata } from "next";
import Link from "next/link";
import { Faq, JsonLd, schemaFaq, schemaFil } from "@/components/seo/Elements";
import { PlusLoin } from "@/components/seo/PlusLoin";
import { paysParNom } from "@/data/seo/pays";
import type { QR } from "@/data/seo/textes";
import { SITE_URL } from "@/lib/site";
import { PASSAGES, dernier } from "./passages";
import { PORTWATCH_META, resumePortWatch, type ResumePortWatch } from "./portwatch";
import { SOURCES, type Source, type SourceId } from "./sources";
import { PassagesLab } from "./PassagesLab";
import styles from "./lab.module.css";

/* Passages maritimes — Lab (expérimental). Gabarit §4.3 de docs/pilotage/agents/08-seo-geo.md :
   tout le texte et les chiffres sont rendus côté serveur ; le globe s'ajoute, il ne remplace rien.
   Sous /lab : noindex, nofollow, hors sitemap. Aucun fichier existant n'est modifié. */

const chemin = "/lab/passages-maritimes";
const url = `${SITE_URL}${chemin}`;
const MAJ = "2026-12-16";

export const metadata: Metadata = {
  title: { absolute: "Passages maritimes : détroits, canaux et flux (2026) — Lab | Datlas" },
  description:
    "Ormuz, Malacca, Suez, Panama, Bab el-Mandeb, Bosphore : navires par jour, pétrole, GNL, péages, détours et perturbations, chiffres datés et sourcés (PortWatch, EIA).",
  robots: { index: false, follow: false },
};

const nf = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });

const DEFINITIONS: { terme: string; definition: string }[] = [
  { terme: "Point de passage stratégique (chokepoint)", definition: "Passage maritime étroit, naturel (détroit) ou artificiel (canal), par lequel transite une grande part d'un flux mondial et dont la fermeture imposerait un long détour ou n'en laisserait aucun." },
  { terme: "Détroit", definition: "Bras de mer naturel entre deux terres. Le droit de la mer y garantit un droit de passage en transit ; aucun péage n'y est perçu pour le simple passage." },
  { terme: "Transit", definition: "Passage d'un navire à travers le détroit ou le canal. PortWatch compte les transits à partir des signaux AIS émis par les navires." },
  { terme: "AIS", definition: "Système d'identification automatique : balise radio obligatoire sur les navires de commerce, captée par satellites. Un navire qui coupe sa balise n'est pas compté." },
  { terme: "Port en lourd (tpl)", definition: "Masse maximale qu'un navire peut charger (cargaison, carburant, eau, vivres). PortWatch en déduit une capacité estimée des navires en transit." },
  { terme: "EVP (TEU)", definition: "Équivalent vingt pieds : unité de mesure des conteneurs et de la capacité des porte-conteneurs." },
  { terme: "Suezmax", definition: "Plus grand navire chargé admis dans le canal de Suez : tirant d'eau maximal de 20,1 m (largeur 50 m à ce tirant)." },
  { terme: "Panamax et Neopanamax", definition: "Gabarits des écluses de Panama : 289,6 × 32,31 m et 12,04 m de tirant d'eau pour les anciennes ; 366 × 51,25 m et 15,2 m pour les écluses de 2016." },
  { terme: "Malaccamax", definition: "Plus grand navire pouvant franchir le détroit de Malacca, limité par sa profondeur minimale de 25 m : environ 20,5 m de tirant d'eau et 333 m de long." },
  { terme: "SCNT et PC/UMS", definition: "Jauges propres à chaque canal (tonnage net de Suez, système universel de jaugeage de Panama) sur lesquelles sont calculés les péages, selon le type de navire." },
  { terme: "Mb/j et Gpi³/j", definition: "Millions de barils par jour (pétrole) et milliards de pieds cubes par jour (gaz naturel liquéfié, mesuré en équivalent gazeux), unités de l'EIA." },
];

function faq(pw: Record<string, ResumePortWatch | null>): QR[] {
  const h = pw["ormuz"], s = pw["suez"];
  return [
    {
      q: "Combien de pétrole passe par le détroit d'Ormuz ?",
      r: `20,9 millions de barils par jour au premier semestre 2025 selon l'EIA (14,7 de brut et condensats, 6,1 de produits), soit environ un cinquième de la consommation mondiale. Ces chiffres sont antérieurs à la crise de 2026.`,
    },
    {
      q: "Combien de navires traversent le détroit d'Ormuz depuis la crise de 2026 ?",
      r: h?.dernierMois && h.parAn["2025"] !== null
        ? `PortWatch compte ${nf(h.dernierMois.parJour ?? 0)} transits par jour en moyenne sur ${h.dernierMois.periode} (${h.dernierMois.jours} jours publiés), contre ${nf(h.parAn["2025"]!)} en 2025. Les navires qui coupent leur balise AIS ne sont pas comptés.`
        : "Donnée PortWatch non disponible.",
    },
    {
      q: "Le détour par le cap de Bonne-Espérance coûte-t-il beaucoup de temps ?",
      r: "Entre Shanghai et Rotterdam, la route par le Cap mesure environ 13 800 milles nautiques contre 10 600 par Suez, soit environ 8 jours de plus à 16 nœuds (Port Economics, Management and Policy).",
    },
    {
      q: "Combien coûte le passage du canal de Suez ou de Panama ?",
      r: "Il n'existe pas de tarif unique : le péage dépend du type, de la jauge (SCNT à Suez, PC/UMS ou EVP à Panama) et du chargement de chaque navire. À Panama, le barème 2025 d'un porte-conteneurs Neopanamax de plus de 10 000 EVP combine 300 000 $ fixes et des montants par EVP.",
    },
    {
      q: "Le Bosphore est-il payant ?",
      r: "Non au sens d'un péage de transit : la Convention de Montreux (1936) garantit la liberté de passage des navires de commerce. La Turquie perçoit des droits sanitaires, de phares et de sauvetage, relevés à environ 4 $ par tonne en 2022.",
    },
    {
      q: "Le trafic du canal de Suez s'est-il rétabli après la crise de la mer Rouge ?",
      r: s ? `Pas encore : PortWatch compte ${nf(s.parAn["2023"] ?? 0)} navires par jour en 2023, ${nf(s.parAn["2024"] ?? 0)} en 2024 et ${nf(s.parAn["2025"] ?? 0)} en 2025.` : "Donnée PortWatch non disponible.",
    },
  ];
}

const sourceLien = (id: SourceId) => SOURCES[id];

export default function Page() {
  const pw: Record<string, ResumePortWatch | null> = Object.fromEntries(
    PASSAGES.map((p) => [p.id, p.portwatch ? resumePortWatch(p.portwatch) : null]),
  );
  const ormuz = pw["ormuz"], suez = pw["suez"], bab = pw["bab-el-mandeb"], cap = pw["bonne-esperance"];
  const questions = faq(pw);

  const chiffres = [
    { libelle: "Pétrole par le détroit d'Ormuz", valeur: "20,9 Mb/j", date: "1er semestre 2025", nature: "estimation", source: "eia" as SourceId },
    { libelle: "Pétrole par le détroit de Malacca", valeur: "23,2 Mb/j", date: "1er semestre 2025", nature: "estimation", source: "eia" as SourceId },
    ormuz?.dernierMois && { libelle: "Transits par Ormuz", valeur: `${nf(ormuz.dernierMois.parJour ?? 0)} navires/jour (contre ${nf(ormuz.parAn["2025"] ?? 0)} en 2025)`, date: `${ormuz.dernierMois.periode}, ${ormuz.dernierMois.jours} jours publiés`, nature: "observation", source: "portwatch" as SourceId },
    suez && { libelle: "Transits par le canal de Suez", valeur: `${nf(suez.parAn["2025"] ?? 0)} navires/jour (contre ${nf(suez.parAn["2023"] ?? 0)} en 2023)`, date: "moyenne 2025", nature: "observation", source: "portwatch" as SourceId },
    cap && { libelle: "Passages au cap de Bonne-Espérance", valeur: `${nf(cap.parAn["2025"] ?? 0)} navires/jour (contre ${nf(cap.parAn["2023"] ?? 0)} en 2023)`, date: "moyenne 2025", nature: "observation", source: "portwatch" as SourceId },
    { libelle: "Détour Shanghai–Rotterdam par le Cap", valeur: "+3 200 milles nautiques, +8 jours", date: "16 nœuds, sans escale", nature: "estimation", source: "pemp" as SourceId },
  ].filter(Boolean) as { libelle: string; valeur: string; date: string; nature: string; source: SourceId }[];

  const jsonld = [
    schemaFil([
      { label: "Accueil", url: SITE_URL },
      { label: "Passages maritimes", url },
    ]),
    {
      "@type": "Dataset",
      name: "Passages maritimes stratégiques : transits, pétrole et GNL",
      description: "Navires par jour (IMF PortWatch, comptages AIS mensualisés), flux de pétrole et de GNL (EIA), géographie, péages et perturbations de 13 détroits, canaux et routes maritimes.",
      url,
      inLanguage: "fr-FR",
      temporalCoverage: "2019/2026",
      dateModified: MAJ,
      creator: { "@type": "Organization", name: "Datlas", url: SITE_URL },
      isBasedOn: [
        { "@type": "Dataset", name: "IMF PortWatch — Daily Chokepoint Transit Calls", url: SOURCES.portwatch.url },
        { "@type": "Dataset", name: "EIA — World Oil Transit Chokepoints", url: SOURCES.eia.url },
      ],
    },
    {
      "@type": "DefinedTermSet",
      name: "Vocabulaire du transport maritime",
      url,
      hasDefinedTerm: DEFINITIONS.map((d) => ({ "@type": "DefinedTerm", name: d.terme, description: d.definition })),
    },
    schemaFaq(questions),
  ];

  const lienPays = (nom: string, fr: string): [string, string] | null => {
    const p = paysParNom(nom);
    return p ? [fr, `/pays/${p.slug}`] : null;
  };
  const riverains = [
    ["Iran", "Iran"], ["Oman", "Oman"], ["Egypt", "Égypte"], ["Panama", "Panama"], ["Turkey", "Turquie"],
    ["Malaysia", "Malaisie"], ["Indonesia", "Indonésie"], ["Singapore", "Singapour"], ["Yemen", "Yémen"],
    ["Djibouti", "Djibouti"], ["Denmark", "Danemark"], ["South Africa", "Afrique du Sud"],
  ].map(([n, f]) => lienPays(n, f)).filter(Boolean) as [string, string][];

  const sourcesUtilisees = Object.entries(SOURCES) as [SourceId, Source][];

  return (
    <main className={styles.page}>
      <JsonLd data={jsonld} />
      <p className={styles.bandeau} role="note">
        <strong>Passages maritimes — Lab (expérimental)</strong>
        <span>Prototype non référencé, susceptible de changer. Les chiffres sont sourcés et datés ; les tracés de routes sont schématiques.</span>
        <Link href="/" prefetch={false}>Retour à Datlas</Link>
      </p>
      {/* Même balisage que <Fil> (sg-fil), mais sans préchargement de l'accueil, qui déclenchait des avertissements de préchargement inutilisé. */}
      <nav className="sg-fil" aria-label="Fil d'Ariane">
        <ol>
          <li><Link href="/" prefetch={false}>Accueil</Link></li>
          <li><span>Lab</span></li>
          <li><span aria-current="page">Passages maritimes</span></li>
        </ol>
      </nav>

      <header className={styles.entete}>
        <h1>Passages maritimes : détroits, canaux et flux mondiaux (2026)</h1>
        <p className={styles.intro}>
          Quelques détroits et canaux concentrent le commerce maritime mondial. Au premier semestre 2025, 20,9 millions de barils de pétrole
          passaient chaque jour par Ormuz et 23,2 millions par Malacca (EIA). Depuis mars 2026, Ormuz est presque fermé
          {ormuz?.dernierMois ? ` : ${nf(ormuz.dernierMois.parJour ?? 0)} navires par jour en ${ormuz.dernierMois.periode}${ormuz.dernierMois.jours < 28 ? `, mois en cours (${ormuz.dernierMois.jours} jours publiés)` : ""} (IMF PortWatch)` : ""}.
        </p>
        <p className={styles.maj}>Mise à jour : {MAJ}. Transits IMF PortWatch récupérés le {PORTWATCH_META.recupereLe} (jeu modifié le {PORTWATCH_META.modifieLe ?? "n.d."}).</p>
      </header>

      <section aria-labelledby="chiffres-t" className={styles.texte + " " + styles.large}>
        <h2 id="chiffres-t">Chiffres clés</h2>
        <dl className={styles.chiffres} style={{ gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
          {chiffres.map((c) => (
            <div key={c.libelle}>
              <dt>{c.libelle}</dt>
              <dd>{c.valeur}</dd>
              <dd className={styles.src}>{c.date} · {c.nature} · <a href={sourceLien(c.source).url} target="_blank" rel="noopener">{sourceLien(c.source).organisme.split(" (")[0]}</a></dd>
            </div>
          ))}
        </dl>
      </section>

      <PassagesLab portwatch={pw} portwatchDate={PORTWATCH_META.recupereLe} />

      <div className={styles.texte}>
        <h2 id="definitions">Définitions</h2>
        <dl className={styles.definitions}>
          {DEFINITIONS.map((d) => (
            <div key={d.terme}><dt>{d.terme}</dt><dd>{d.definition}</dd></div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="donnees-t">
        <div className={styles.texte}><h2 id="donnees-t">Les données, passage par passage</h2>
          <p>Cellule « n.d. » : donnée non publiée par la source retenue (jamais zéro). Navires/jour : moyenne annuelle des comptages AIS PortWatch.
            Pétrole et GNL : estimations EIA (exercice d&apos;octobre à septembre pour Panama).</p>
        </div>
        <div className={styles.tableau}>
          <table className={styles.table}>
            <caption>Passages maritimes : trafic, énergie, péage — sources IMF PortWatch (récupéré le {PORTWATCH_META.recupereLe}) et EIA (mars 2026)</caption>
            <thead>
              <tr>
                <th scope="col">Passage</th>
                <th scope="col">Relie</th>
                <th scope="col">Navires/jour 2023</th>
                <th scope="col">Navires/jour 2025</th>
                <th scope="col">Dernier mois publié</th>
                <th scope="col">Pétrole (Mb/j)</th>
                <th scope="col">GNL (Gpi³/j)</th>
                <th scope="col">Contrainte physique</th>
                <th scope="col">Péage</th>
              </tr>
            </thead>
            <tbody>
              {PASSAGES.map((p) => {
                const r = pw[p.id], pe = dernier(p.petrole), g = dernier(p.gnl);
                return (
                  <tr key={p.id}>
                    <th scope="row">{p.nom}</th>
                    <td>{p.relie}</td>
                    <td>{r?.parAn["2023"] != null ? nf(r.parAn["2023"]) : "n.d."}</td>
                    <td>{r?.parAn["2025"] != null ? nf(r.parAn["2025"]) : "n.d."}</td>
                    <td>{r?.dernierMois?.parJour != null ? `${nf(r.dernierMois.parJour)} (${r.dernierMois.periode}, ${r.dernierMois.jours} j)` : "n.d."}</td>
                    <td>{pe ? `${nf(pe.v)} (${pe.periode})` : "n.d."}</td>
                    <td>{g ? `${nf(g.v)} (${g.periode})` : "n.d."}</td>
                    <td>{p.geographie[0] ? `${p.geographie[0].libelle} : ${p.geographie[0].valeur}` : "n.d."}</td>
                    <td>{p.peage.existe ? "Oui, variable selon le navire" : "Non"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className={styles.texte}>
        <h2 id="contexte">Contexte et enjeux</h2>
        <p>
          <strong>Mer Rouge (depuis novembre 2023).</strong> Après les attaques houthies, le trafic de Bab el-Mandeb est passé de
          {bab ? ` ${nf(bab.parAn["2023"] ?? 0)} navires par jour en 2023 à ${nf(bab.parAn["2024"] ?? 0)} en 2024` : " n.d."} (PortWatch) ;
          à la mi-2024 le tonnage transitant par Suez reculait de 70 % et les arrivées au Cap augmentaient de 89 % (CNUCED, Review of Maritime Transport 2024).
          Les recettes du canal de Suez sont passées de 10,25 milliards de dollars en 2023 à 3,991 milliards en 2024, selon l&apos;Autorité du canal citée par la presse égyptienne.
        </p>
        <p>
          <strong>Ormuz (depuis le 28 février 2026).</strong> Après les frappes américaines et israéliennes contre l&apos;Iran, le passage est largement bloqué
          (avertissements des Gardiens de la révolution, attaques de navires, mines) ; un cessez-le-feu et des réouvertures partielles ont alterné avec de nouvelles fermetures
          (synthèse Wikipédia, à recouper). Les données EIA de ce module s&apos;arrêtent en juin 2025 et ne décrivent pas cette crise ; seuls les comptages PortWatch la mesurent.
        </p>
        <p>
          <strong>Panama (2023 – 2024).</strong> La sécheresse a abaissé le lac Gatún, qui alimente les écluses : transits limités jusqu&apos;à 24 par jour au plus fort des restrictions,
          retour à 36 par jour en août 2024 (Bloomberg). L&apos;Autorité du canal déclare 11 240 transits pour l&apos;exercice 2024 et 13 404 pour l&apos;exercice 2025.
        </p>
        <p>
          <strong>Ever Given (23 – 29 mars 2021).</strong> L&apos;échouement d&apos;un porte-conteneurs a fermé Suez six jours ; Lloyd&apos;s List estimait à 9,6 milliards de dollars
          par jour la valeur des marchandises qui y transitent (calcul qualifié d&apos;approximatif par le journal).
        </p>

        <h2 id="sources">Sources</h2>
        <ul className={styles.sources}>
          {sourcesUtilisees.map(([id, s]) => (
            <li key={id}>
              <a href={s.url} target="_blank" rel="noopener">{s.organisme}</a> — {s.titre}
              {s.publie ? ` (publié : ${s.publie})` : ""}. Consulté le {s.consulte} ;
              accès : {s.acces === "direct" ? "direct" : s.acces === "miroir" ? "copie fidèle (site d'origine non joignable)" : "extrait de recherche, à recouper"}.
              {s.note ? ` ${s.note}` : ""}
            </li>
          ))}
        </ul>

        <h2 id="citer">Citer cette page</h2>
        <p>
          Datlas, « Passages maritimes : détroits, canaux et flux mondiaux », version expérimentale, mise à jour le {MAJ}, {url}.
          D&apos;après IMF PortWatch et U.S. EIA, World Oil Transit Chokepoints.
        </p>
      </div>

      <Faq questions={questions} />

      <PlusLoin
        groupes={[
          { titre: "Pays riverains", liens: riverains },
          { titre: "Rubriques liées", liens: [["Conflits dans le monde", "/conflits"], ["Ressources", "/ressources"], ["Économie mondiale", "/economie"]] },
        ]}
      />
    </main>
  );
}
