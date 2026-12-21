"use client";

import { useMemo, useState } from "react";
import { countryFr } from "@/data/countryNamesFr";
import { LIBELLE_STATUT, dateFr, type Organisation, type Statut } from "./organisations";
import type { Forme } from "./carte";
import styles from "./geopolitique.module.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA CARTE DES ALLIANCES ET ORGANISATIONS

   Le tracé arrive tout fait du serveur (SVG) ; ici, seulement le choix de l'organisation,
   l'allumage des membres et le détail du pays survolé ou choisi. Rendu initial : l'OTAN.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Les entités dont le statut est contesté : toujours hachurées, quel que soit le choix. */
const CONTESTES: Record<string, string> = {
  "Crimée": "Crimée : annexée par la Russie en 2014, annexion non reconnue par l'Assemblée générale de l'ONU (résolution 68/262). Territoire de l'Ukraine au regard du droit international, sous contrôle russe.",
  "W. Sahara": "Sahara occidental : territoire non autonome selon l'ONU, revendiqué par le Maroc (qui en administre la majeure partie) et par la RASD (Front Polisario).",
  Kosovo: "Kosovo : indépendance proclamée en 2008, reconnue par une partie des États membres de l'ONU, pas par la Serbie.",
  Taiwan: "Taïwan : gouvernée par la République de Chine ; revendiquée par la République populaire de Chine ; non membre de l'ONU.",
  Palestine: "Palestine : État observateur non membre de l'ONU depuis 2012 ; l'ONU désigne la Cisjordanie (dont Jérusalem-Est) et Gaza comme « territoire palestinien occupé ».",
  Somaliland: "Somaliland : indépendance autoproclamée en 1991, non reconnue par l'ONU ni l'UA.",
  "N. Cyprus": "Nord de Chypre : « République turque de Chypre du Nord », reconnue par la Turquie seule.",
  "Siachen Glacier": "Glacier de Siachen : zone du Cachemire contrôlée par l'Inde, revendiquée par le Pakistan.",
};

const OPACITE: Record<Statut, number> = { membre: 0.9, suspendu: 0.5, "participation-gelee": 0.5, "statut-ambigu": 0.5 };

export function CarteOrganisations({ formes, organisations, largeur, hauteur }: { formes: Forme[]; organisations: Organisation[]; largeur: number; hauteur: number }) {
  const [id, setId] = useState(organisations[0].id);
  const [pays, setPays] = useState<string | null>(null);
  const org = organisations.find((o) => o.id === id) ?? organisations[0];

  const parNom = useMemo(() => new Map(org.membres.map((m) => [m.ne, m])), [org]);
  const territoires = useMemo(() => new Map((org.territoires ?? []).map((t) => [t.ne, t])), [org]);
  const membre = pays ? parNom.get(pays) : undefined;
  const territoire = pays ? territoires.get(pays) : undefined;
  const nomFr = (ne: string) => (ne === "Crimée" ? "Crimée" : ne === "W. Sahara" && org.id === "ua" ? "RASD / Sahara occidental" : countryFr(ne));

  const ambigus = org.membres.filter((m) => m.statut === "statut-ambigu").length;
  const confirmes = org.membres.length - ambigus;
  const rangs = useMemo(
    () => [...org.membres].sort((a, b) => a.date.localeCompare(b.date) || countryFr(a.ne).localeCompare(countryFr(b.ne), "fr")),
    [org],
  );

  return (
    <div className={styles.carteBloc}>
      <div className={styles.orgs} role="radiogroup" aria-label="Choisir une organisation">
        {organisations.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={o.id === id}
            className={o.id === id ? `${styles.org} ${styles.orgOn}` : styles.org}
            style={{ ["--teinte" as string]: o.couleur }}
            onClick={() => {
              setId(o.id);
              setPays(null);
            }}
          >
            <i aria-hidden="true" />
            {o.sigle}
          </button>
        ))}
      </div>

      <div className={styles.carteCorps}>
        <figure className={styles.carte}>
          <svg viewBox={`0 0 ${largeur} ${hauteur}`} role="img" aria-labelledby="carte-titre" className={styles.svg}>
            <title id="carte-titre">{`Carte des membres : ${org.sigle} (${confirmes} États membres${ambigus ? `, plus ${ambigus} au statut ambigu` : ""})`}</title>
            <defs>
              <pattern id="hachures" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" className={styles.hachFond} />
                <line x1="0" y1="0" x2="0" y2="5" className={styles.hachTrait} />
              </pattern>
              <pattern id="hachures-org" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill={org.couleur} fillOpacity="0.35" />
                <line x1="0" y1="0" x2="0" y2="5" stroke={org.couleur} strokeWidth="2.4" />
              </pattern>
            </defs>
            {formes.map((f) => {
              const m = parNom.get(f.nom);
              const t = territoires.get(f.nom);
              const conteste = f.nom in CONTESTES;
              let fill: string | undefined;
              let opacite = 1;
              if (m && conteste) fill = "url(#hachures-org)";
              else if (m) {
                fill = org.couleur;
                opacite = OPACITE[m.statut ?? "membre"];
              } else if (t) fill = "url(#hachures-org)";
              else if (conteste) fill = "url(#hachures)";
              const actif = pays === f.nom;
              return (
                <path
                  key={f.nom}
                  d={f.d}
                  fillRule="evenodd"
                  className={`${styles.pays}${m || t ? " " + styles.paysOn : ""}${actif ? " " + styles.paysActif : ""}`}
                  style={fill ? { fill, fillOpacity: opacite } : undefined}
                  onMouseEnter={() => setPays(f.nom)}
                  onClick={() => setPays(f.nom)}
                >
                  <title>{nomFr(f.nom)}</title>
                </path>
              );
            })}
          </svg>
          <figcaption className={styles.legende}>
            <span><i style={{ background: org.couleur }} />Membre</span>
            {org.membres.some((m) => m.statut && m.statut !== "membre") && (
              <span><i style={{ background: org.couleur, opacity: 0.5 }} />Suspendu, gelé ou ambigu</span>
            )}
            <span><i className={styles.legHach} />Territoire au statut contesté</span>
            <em>Projection Equal Earth · géométries Natural Earth 1:50m · frontières de fait, voir les conventions plus bas.</em>
          </figcaption>
        </figure>

        <aside className={styles.panneau} aria-live="polite" data-panneau-org>
          <p className={styles.surtitre}>{org.nature}</p>
          <h3 className={styles.h3}>
            {org.sigle} · {org.nom}
          </h3>
          <p className={styles.compte}>
            <strong>{confirmes}</strong> États membres{ambigus ? ` + ${ambigus} au statut ambigu` : ""} · fondation {org.fondation}
          </p>
          {org.note && <p className={styles.note}>{org.note}</p>}
          {org.autresMembres && <p className={styles.note}>Autres membres : {org.autresMembres.join(", ")}.</p>}

          <div className={styles.detail}>
            {pays ? (
              <>
                <p className={styles.detailNom}>{nomFr(pays)}</p>
                {membre ? (
                  <p>
                    {membre.statut === "statut-ambigu" ? "Invitée ou annoncée : " : `Membre depuis ${/^\d{4}$/.test(membre.date) ? "" : "le "}`}{dateFr(membre.date)}.
                    {membre.statut && membre.statut !== "membre" && <strong> Statut actuel : {LIBELLE_STATUT[membre.statut].toLowerCase()}.</strong>}
                    {membre.note && <span className={styles.detailNote}> {membre.note}</span>}
                  </p>
                ) : territoire ? (
                  <p>{territoire.libelle} : {territoire.note}</p>
                ) : (
                  <p>Non membre de l&apos;organisation choisie.</p>
                )}
                {CONTESTES[pays] && <p className={styles.detailNote}>{CONTESTES[pays]}</p>}
              </>
            ) : (
              <p className={styles.detailVide}>Survolez ou touchez un pays pour voir sa date d&apos;adhésion.</p>
            )}
          </div>

          <ol className={styles.membres}>
            {rangs.map((m) => (
              <li key={m.ne}>
                <button type="button" onClick={() => setPays(m.ne)} className={pays === m.ne ? styles.membreOn : undefined}>
                  <span>{nomFr(m.ne)}</span>
                  <time>{dateFr(m.date)}</time>
                </button>
              </li>
            ))}
          </ol>

          <p className={styles.source}>
            Source : <a href={org.source.url} target="_blank" rel="noopener noreferrer">{org.source.libelle}</a>
            {org.recoupement.map((r) => (
              <span key={r.url}>
                {" "}· recoupé : <a href={r.url} target="_blank" rel="noopener noreferrer">{r.libelle}</a> (consulté le {dateFr(r.consulte)})
              </span>
            ))}
          </p>
        </aside>
      </div>
    </div>
  );
}
