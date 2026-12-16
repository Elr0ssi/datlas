/* ═══════════════════════════════════════════════════════════════════════════
   DU TEXTE CITABLE, RENDU CÔTÉ SERVEUR

   Trois pièces pour les nouveaux modules (géopolitique, passages maritimes,
   conflits) : des chiffres clés, un tableau, une manière de citer. Elles sont
   écrites en HTML simple, sans JavaScript, pour que les moteurs et les
   assistants d'IA lisent la valeur, son année et sa source dans la page
   livrée, même quand la page montre aussi un globe ou un canevas.

   Copie conforme de src/components/seo/Citable.tsx (branche claude/sweet-planck-qpenjr, agent n° 8),
   recopiée ici pour le prototype /lab/geopolitique-v2 sans modifier aucun fichier existant.
   À remplacer par l'import de l'original une fois les branches réunies.
   Règle : une valeur absente s'écrit « n.d. », jamais 0.
   ═══════════════════════════════════════════════════════════════════════════ */

import { urlAbs } from "@/lib/site";

export interface ChiffreCle {
  /** Ce que mesure le chiffre, en clair : « Part du commerce maritime mondial de pétrole ». */
  libelle: string;
  /** La valeur déjà mise en forme (« 20 % », « 21 millions de barils par jour »), ou null si elle manque. */
  valeur: string | null;
  /** L'année ou la date de la valeur. */
  date: string;
  /** L'organisme et le jeu : « EIA, World Oil Transit Chokepoints ». */
  source: string;
  sourceUrl?: string;
  /** Observation, estimation, projection ou revendication : la nature du chiffre. */
  nature?: "observation" | "estimation" | "projection" | "revendication";
}

/** Une phrase factuelle par chiffre, lisible hors contexte : « X : valeur (date). Source : … ». */
export function ChiffresCles({ titre = "Chiffres clés", chiffres, id = "chiffres-cles" }: { titre?: string; chiffres: ChiffreCle[]; id?: string }) {
  if (chiffres.length === 0) return null;
  return (
    <section className="sg-sec" aria-labelledby={`${id}-t`} id={id}>
      <h2 id={`${id}-t`} className="sg-h2">{titre}</h2>
      <dl className="sg-grille">
        {chiffres.map((c, i) => (
          <div key={i} className="sg-carte">
            <dt>{c.libelle}</dt>
            <dd>
              <strong>{c.valeur ?? "n.d."}</strong> ({c.date}
              {c.nature && c.nature !== "observation" ? `, ${c.nature}` : ""})
            </dd>
            <dd className="sg-note" style={{ margin: "6px 0 0" }}>
              Source :{" "}
              {c.sourceUrl ? (
                <a href={c.sourceUrl} rel="noopener" target="_blank">
                  {c.source}
                </a>
              ) : (
                c.source
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Un tableau HTML avec légende, en-têtes et source : la forme la plus facile à reprendre pour un assistant d'IA. */
export function TableauDonnees({
  legende,
  colonnes,
  lignes,
  source,
  sourceUrl,
  date,
  id,
}: {
  legende: string;
  colonnes: string[];
  /** Une cellule absente (null) s'affiche « n.d. ». La première cellule de chaque ligne en est l'en-tête. */
  lignes: (string | number | null)[][];
  source: string;
  sourceUrl?: string;
  date: string;
  id?: string;
}) {
  if (lignes.length === 0) return null;
  const cell = (v: string | number | null) => (v === null ? "n.d." : typeof v === "number" ? v.toLocaleString("fr-FR") : v);
  return (
    <figure className="sg-sec" id={id} style={{ margin: 0 }}>
      <div className="sg-tab-w">
        <table className="sg-tab">
          <caption className="sg-note" style={{ captionSide: "top", textAlign: "left", margin: "0 0 8px" }}>
            {legende}
          </caption>
          <thead>
            <tr>
              {colonnes.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                {l.map((v, j) =>
                  j === 0 ? (
                    <th key={j} scope="row">
                      {cell(v)}
                    </th>
                  ) : (
                    <td key={j}>{cell(v)}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="sg-note" style={{ marginTop: 8 }}>
        Source :{" "}
        {sourceUrl ? (
          <a href={sourceUrl} rel="noopener" target="_blank">
            {source}
          </a>
        ) : (
          source
        )}
        {" · "}données {date}.
      </figcaption>
    </figure>
  );
}

/** La date de mise à jour et la manière de citer la page, en clair. */
export function Citer({ titre, chemin, modifie }: { titre: string; chemin: string; /** AAAA-MM-JJ */ modifie: string }) {
  const jour = new Date(`${modifie}T12:00:00Z`);
  const lisible = Number.isNaN(jour.getTime())
    ? modifie
    : jour.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <p className="sg-note">
      Mis à jour le <time dateTime={modifie}>{lisible}</time>. Pour citer cette page : Datlas, « {titre} », {urlAbs(chemin)}, consulté le{" "}
      [date].
    </p>
  );
}
