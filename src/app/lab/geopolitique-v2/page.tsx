import type { Metadata } from "next";
import Link from "next/link";
import { EnTete, Pied } from "@/components/concept/pieces";
import { countryFr } from "@/data/countryNamesFr";
import inventaire from "@/data/conflits/inventaire-2026-10-31.json";
import { CarteOrganisations } from "@/components/lab-geopolitique/CarteOrganisations";
import { Chronologie } from "@/components/lab-geopolitique/Chronologie";
import { HAUTEUR, LARGEUR, formesDuMonde } from "@/components/lab-geopolitique/carte";
import { CHRONOLOGIES, TYPES } from "@/components/lab-geopolitique/chronologies";
import { LIBELLE_STATUT, ORGANISATIONS, dateFr } from "@/components/lab-geopolitique/organisations";
import { CORRESPONDANCES, INCOMPATIBILITE, INTENSITE, TYPE_CONFLIT, UCDP } from "@/components/lab-geopolitique/ucdp";
import { ChiffresCles, Citer } from "@/components/lab-geopolitique/Citable";
import styles from "@/components/lab-geopolitique/geopolitique.module.css";
import "@/components/concept/concept.css";
import "@/components/legal/legal.css";
import "@/components/seo/seo.css";

/* ═══════════════════════════════════════════════════════════════════════════
   /lab/geopolitique-v2 — PROTOTYPE EXPÉRIMENTAL DU PÔLE GÉOPOLITIQUE (agent n° 4)

   Route isolée : aucun fichier existant n'est modifié, aucune page existante n'importe ce dossier.
   Tout le texte, la carte (tracé SVG), la chronologie et le tableau sont rendus côté serveur ;
   le JavaScript ne sert qu'à changer d'organisation, de conflit ou de filtre.
   ═══════════════════════════════════════════════════════════════════════════ */

export const metadata: Metadata = {
  title: { absolute: "Géopolitique V2 — Test (expérimental) | Datlas" },
  description: "Prototype : alliances et organisations internationales, chronologies sourcées et conflits actifs selon UCDP 26.1.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const nf = (v: number) => v.toLocaleString("fr-FR");
const fiches: Record<string, string> = Object.fromEntries(inventaire.conflits.map((c) => [c.id, c.nom]));

export default function GeopolitiqueV2() {
  const formes = formesDuMonde();
  const [a1, a2, a3] = UCDP.annees;
  const totalDerniere = UCDP.conflits.reduce((s, c) => s + (c.deces[a3] ?? 0), 0);
  const guerres = UCDP.conflits.filter((c) => c.intensite === 2).length;
  const ukr = UCDP.conflits.find((c) => c.id === 13243);
  const urlUcdp = UCDP.source.jeux[0].url;
  const chiffres = [
    { libelle: "Conflits armés étatiques actifs (25 morts au combat ou plus)", valeur: nf(UCDP.conflits.length), date: String(a3), source: `UCDP/PRIO ACD ${UCDP.version}`, sourceUrl: urlUcdp, nature: "estimation" as const },
    { libelle: "Dont « guerres » (1 000 morts au combat ou plus)", valeur: nf(guerres), date: String(a3), source: `UCDP/PRIO ACD ${UCDP.version}`, sourceUrl: urlUcdp, nature: "estimation" as const },
    { libelle: "Morts au combat, somme des estimations centrales", valeur: nf(totalDerniere), date: String(a3), source: `UCDP Battle-Related Deaths ${UCDP.version}`, sourceUrl: UCDP.source.jeux[1].url, nature: "estimation" as const },
    { libelle: "Morts au combat, conflit Russie – Ukraine", valeur: ukr?.deces[a3] == null ? null : nf(ukr.deces[a3] as number), date: String(a3), source: `UCDP Battle-Related Deaths ${UCDP.version}`, sourceUrl: "https://ucdp.uu.se/conflict/13243", nature: "estimation" as const },
    { libelle: "États membres de l'OTAN", valeur: "32", date: "décembre 2026", source: "OTAN, Member countries", sourceUrl: "https://www.nato.int/cps/en/natohq/topics_52044.htm", nature: "observation" as const },
  ];

  return (
    <div className="cg lg">
      <EnTete />
      <div className={styles.bandeau} role="note">
        <strong>Géopolitique V2 — Test (expérimental)</strong>
        <span>Prototype non publié, exclu des moteurs de recherche. Les contenus sont à valider avant toute mise en production. La page de référence reste <Link href="/conflits">Conflits</Link>.</span>
      </div>

      <main className={styles.col}>
        <nav className="lg-fil" aria-label="Fil d'Ariane">
          <Link href="/">Accueil</Link>
          <span aria-hidden="true">/</span>
          <span>Lab</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Géopolitique V2</span>
        </nav>
        <h1 className="lg-h1">Alliances, organisations et conflits armés</h1>
        <p className="lg-chapo">
          Qui est allié à qui, depuis quand, et où l&apos;on se bat. Cette page réunit trois briques d&apos;un futur pôle Géopolitique : une carte des
          appartenances aux grandes organisations, deux chronologies où chaque information dit sa nature (fait établi, estimation, revendication, attribution
          contestée), et le tableau des {UCDP.conflits.length} conflits armés actifs en {a3}{" "}selon l&apos;Uppsala Conflict Data Program.
        </p>
        <p className="lg-maj">
          État des listes : <time dateTime="2026-12-15">15 décembre 2026</time> · données UCDP version {UCDP.version} (année {a3})
        </p>

        <ChiffresCles chiffres={chiffres} />

        <nav className="lg-som" aria-label="Sommaire">
          <p>Sommaire</p>
          <ol>
            <li><a href="#organisations">Carte des alliances et organisations</a></li>
            <li><a href="#chronologies">Chronologies de deux conflits</a></li>
            <li><a href="#conflits-actifs">Conflits actifs selon UCDP</a></li>
            <li><a href="#definitions">Définitions</a></li>
            <li><a href="#conventions">Conventions cartographiques</a></li>
            <li><a href="#sources">Sources et licences</a></li>
          </ol>
        </nav>

        <section id="organisations" className={`lg-sec ${styles.sec}`}>
          <h2><span>01</span><a href="#organisations">Carte des alliances et organisations</a></h2>
          <p>
            Choisissez une organisation : ses États membres s&apos;allument, avec leur date d&apos;adhésion. Une alliance militaire (OTAN, OTSC) engage ses
            membres à une défense mutuelle ; une union (UE, UA) partage des institutions et du droit ; un forum (BRICS, G20) n&apos;a ni traité constitutif
            ni obligation de défense. Les statuts particuliers (suspension, participation gelée, adhésion non confirmée) sont signalés, jamais tranchés.
          </p>
          <CarteOrganisations formes={formes} organisations={ORGANISATIONS} largeur={LARGEUR} hauteur={HAUTEUR} />

          <details className={styles.listes}>
            <summary>Listes complètes des membres, organisation par organisation</summary>
            {ORGANISATIONS.map((o) => (
              <div key={o.id} className={styles.liste}>
                <h3 className={styles.h3}>{o.sigle} · {o.nom} ({o.membres.length} États listés)</h3>
                <ul>
                  {[...o.membres].sort((x, y) => x.date.localeCompare(y.date)).map((m) => (
                    <li key={m.ne}>
                      {m.ne === "W. Sahara" ? "RASD / Sahara occidental" : countryFr(m.ne)} : {dateFr(m.date)}
                      {m.statut && m.statut !== "membre" ? ` (${LIBELLE_STATUT[m.statut].toLowerCase()})` : ""}
                    </li>
                  ))}
                </ul>
                <p className={styles.source}>
                  Source : <a href={o.source.url} target="_blank" rel="noopener noreferrer">{o.source.libelle}</a>
                </p>
              </div>
            ))}
          </details>
        </section>

        <section id="chronologies" className={`lg-sec ${styles.sec}`}>
          <h2><span>02</span><a href="#chronologies">Chronologies de deux conflits</a></h2>
          <p>
            Chaque étape est datée avec sa précision réelle (jour, mois ou année), reliée à sa source et rangée dans l&apos;une de quatre natures :
          </p>
          <ul className={styles.natures}>
            {Object.entries(TYPES).map(([k, t]) => (
              <li key={k}><i style={{ background: t.couleur }} aria-hidden="true" /><strong>{t.libelle}</strong></li>
            ))}
          </ul>
          <Chronologie chronologies={CHRONOLOGIES} fiches={fiches} />
        </section>

        <section id="conflits-actifs" className={`lg-sec ${styles.sec}`}>
          <h2><span>03</span><a href="#conflits-actifs">Conflits armés actifs en {a3} selon UCDP</a></h2>
          <p>
            UCDP recense {UCDP.conflits.length} conflits armés impliquant au moins un État et ayant fait au moins 25 morts au combat en {a3}, dont {guerres} au-delà de
            1 000 morts (« guerres »). Total des estimations centrales pour {a3} : {nf(totalDerniere)}{" "}morts au combat. Ce total exclut les conflits entre
            groupes non étatiques et les violences contre les civils, que UCDP compte dans d&apos;autres jeux.
          </p>
          <div className="lg-tab">
            <table className={styles.tableau}>
              <caption className={styles.caption}>
                Morts au combat par conflit, {a1}–{a3}. Estimation UCDP, version {UCDP.version} (estimation centrale « best » ; fourchette basse–haute pour {a3}).
                « — » : conflit sous le seuil de 25 morts ou non codé cette année-là, ce n&apos;est pas zéro.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Conflit (lieu UCDP)</th>
                  <th scope="col">Parties</th>
                  <th scope="col">Nature</th>
                  <th scope="col" className={styles.num}>{a1}</th>
                  <th scope="col" className={styles.num}>{a2}</th>
                  <th scope="col" className={styles.num}>{a3}</th>
                  <th scope="col">Fiche Datlas</th>
                </tr>
              </thead>
              <tbody>
                {UCDP.conflits.map((c) => {
                  const fiche = CORRESPONDANCES[c.id];
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        <a href={`https://ucdp.uu.se/conflict/${c.id}`} target="_blank" rel="noopener noreferrer">{c.lieu}</a>
                        {c.territoire && <span className={styles.petit}>Territoire : {c.territoire}</span>}
                        <span className={styles.petit}>n° {c.id} · depuis {c.debut.slice(0, 4)}</span>
                      </th>
                      <td>{c.campA} <span className={styles.petit}>contre</span> {c.campB}</td>
                      <td>
                        {TYPE_CONFLIT[c.type]}
                        <span className={styles.petit}>Enjeu : {INCOMPATIBILITE[c.incompatibilite]}</span>
                        <span className={styles.petit}>{INTENSITE[c.intensite]}</span>
                      </td>
                      {[a1, a2].map((a) => (
                        <td key={a} className={styles.num}>{c.deces[a] == null ? "—" : nf(c.deces[a] as number)}</td>
                      ))}
                      <td className={styles.num}>
                        <strong>{c.deces[a3] == null ? "—" : nf(c.deces[a3] as number)}</strong>
                        {c.fourchette && c.fourchette.basse != null && c.fourchette.haute != null && (
                          <span className={styles.petit}>{nf(c.fourchette.basse)}–{nf(c.fourchette.haute)}</span>
                        )}
                      </td>
                      <td>{fiche ? <Link href="/conflits">{fiche}<span className={styles.petit}>{fiches[fiche]}</span></Link> : <span className={styles.petit}>—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>
            Les noms des parties sont ceux d&apos;UCDP, en anglais et non retraduits ; ils reflètent les conventions de codage d&apos;UCDP (par exemple, UCDP code
            le pouvoir de Sanaa comme « Government of Yemen (North Yemen) » dans ses conflits avec Israël et avec le Royaume-Uni et les États-Unis). Le rapprochement avec
            les fiches Datlas est une proposition, limitée aux cas sans ambiguïté, à relire.
          </p>
        </section>

        <section id="definitions" className={`lg-sec ${styles.sec}`}>
          <h2><span>04</span><a href="#definitions">Définitions</a></h2>
          <dl className={styles.defs}>
            <dt>Conflit armé (UCDP)</dt>
            <dd>Incompatibilité portant sur un gouvernement ou un territoire, où l&apos;usage de la force armée entre deux parties, dont au moins un État, fait au moins 25 morts au combat dans l&apos;année.</dd>
            <dt>Morts au combat</dt>
            <dd>Décès directement liés aux combats entre les parties, militaires comme civils. Ce n&apos;est ni le total des victimes, ni les morts indirectes (famine, maladies).</dd>
            <dt>Fait établi</dt>
            <dd>Événement documenté par plusieurs sources indépendantes, dont le déroulement n&apos;est pas disputé.</dd>
            <dt>Estimation</dt>
            <dd>Chiffre produit par une méthode explicite, toujours accompagné de sa source, de sa version et, si elle existe, de sa fourchette.</dd>
            <dt>Revendication</dt>
            <dd>Affirmation d&apos;une partie au conflit (victoire, contrôle d&apos;un lieu, annexion) qui n&apos;est pas confirmée de façon indépendante ou n&apos;est pas reconnue.</dd>
            <dt>Attribution contestée</dt>
            <dd>Fait matériel établi dont l&apos;auteur ou la qualification est disputé : les versions des parties sont rapportées, aucune n&apos;est retenue.</dd>
            <dt>Alliance, union, forum</dt>
            <dd>Une alliance militaire comporte un engagement de défense ; une union partage des institutions et du droit ; un forum est une enceinte de concertation sans obligation juridique.</dd>
          </dl>
        </section>

        <section id="conventions" className={`lg-sec ${styles.sec}`}>
          <h2><span>05</span><a href="#conventions">Conventions cartographiques</a></h2>
          <p>
            Fond de carte : Natural Earth 1:50m (domaine public), version simplifiée déjà utilisée par le site, en projection Equal Earth (aires respectées).
            Natural Earth trace les frontières de fait, c&apos;est-à-dire les lignes de contrôle, pas une position juridique. Datlas l&apos;affiche ainsi et
            l&apos;écrit :
          </p>
          <ul>
            <li><strong>Crimée</strong> : Natural Earth la rattache à la Russie. Ici, elle est détachée et hachurée, rattachée à aucun État : l&apos;Assemblée générale de l&apos;ONU (résolution 68/262) n&apos;a pas reconnu l&apos;annexion de 2014. Les autres zones ukrainiennes occupées depuis 2022 ne sont pas distinguées par la géométrie.</li>
            <li><strong>Sahara occidental</strong> : géométrie propre, hachurée ; le Maroc en administre la majeure partie, la RASD (membre de l&apos;UA) le revendique. Dans le fichier source, le polygone du Maroc chevauche celui du Sahara occidental : ce dernier est dessiné par-dessus.</li>
            <li><strong>Cachemire</strong> : partagé selon les lignes de contrôle entre l&apos;Inde, le Pakistan et la Chine (Aksai Chin) ; le glacier de Siachen a sa propre géométrie, hachurée.</li>
            <li><strong>Taïwan, Kosovo, Palestine, Somaliland, Nord de Chypre</strong> : géométries propres, hachurées, avec une note de statut au survol. Une géométrie propre ne vaut pas reconnaissance.</li>
            <li><strong>Plateau du Golan</strong> : inclus dans le polygone d&apos;Israël par Natural Earth ; l&apos;ONU le considère comme territoire syrien occupé (résolution 497 du Conseil de sécurité). Non distingué sur ce prototype.</li>
            <li><strong>Territoires dépendants</strong> : seuls ceux dont l&apos;appartenance change la lecture sont allumés (Groenland et Féroé pour l&apos;OTAN, Åland). Les autres territoires d&apos;outre-mer ne sont pas coloriés, sauf quand Natural Earth les fond dans le polygone de l&apos;État : la Guyane, incluse dans celui de la France, s&apos;allume donc avec elle (pour l&apos;OTAN, elle est pourtant hors de la zone couverte par l&apos;article 6 du traité).</li>
          </ul>
        </section>

        <section id="sources" className={`lg-sec ${styles.sec}`}>
          <h2><span>06</span><a href="#sources">Sources et licences</a></h2>
          <ul>
            <li>
              <strong>{UCDP.source.organisme}</strong>, licence {UCDP.source.licence} (attribution : « {UCDP.source.attribution} »).
              {UCDP.source.jeux.map((j) => (
                <span key={j.fichier}> <a href={j.url} target="_blank" rel="noopener noreferrer">{j.nom} {j.version}</a> ({j.fichier}, empreinte SHA-256 {j.sha256.slice(0, 12)}…).</span>
              ))}{" "}
              Récupéré le {dateFr(UCDP.source.date_recuperation)}. À citer : {UCDP.source.references.join(" ; ")}
            </li>
            <li><strong>Organisations</strong> : source officielle citée pour chacune sur la carte ; listes recoupées sur Wikipédia et des dépêches datées pour les changements 2024-2026.</li>
            <li><strong>Chronologies</strong> : une source par événement. Les articles Wikipédia y servent de relais vers les sources primaires qu&apos;ils citent.</li>
            <li><strong>Géométries</strong> : <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>, domaine public.</li>
            <li>
              <strong>Inventaire Datlas</strong> : fiches {Object.keys(fiches).length > 0 ? `VIZ-C-001 à VIZ-C-${String(Object.keys(fiches).length).padStart(3, "0")}` : ""} du{" "}
              {dateFr(inventaire.date_inventaire)}, lues sans modification.
            </li>
          </ul>
          <Citer titre="Alliances, organisations et conflits armés (prototype)" chemin="/lab/geopolitique-v2" modifie="2026-12-16" />
        </section>
      </main>
      <Pied />
    </div>
  );
}
