/* ═══════════════════════════════════════════════════════════════════════════
   PIPELINE DE DONNÉES · FONCTIONS PURES

   Tout ce qui décide (lire un code de série, comparer deux séries, juger un
   écart, valider la forme d'un fichier, écrire un rapport) vit ici, sans
   accès au disque ni au réseau : c'est testable avec `node --test`, et les
   scripts d'orchestration ne font que lire, appeler et écrire le rapport.

   Règle du pipeline : RIEN n'est écrit dans data/. Les scripts produisent des
   constats et des rapports ; une mise à jour de la base passe par une
   proposition (staging + pull request) validée par le fondateur.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Les codes de série Banque mondiale cités dans un champ `source`.
 *  « Banque mondiale · WDI (NY.GDP.MKTP.CD) » → ["NY.GDP.MKTP.CD"].
 *  On ne retient que les codes entre parenthèses précédés de « WDI » pour ne
 *  pas confondre avec un autre fournisseur. */
export function codesBanqueMondiale(source) {
  if (typeof source !== "string") return [];
  const out = [];
  const re = /WDI\s*\(([A-Z0-9]{2,}(?:\.[A-Z0-9_]+){1,5})\)/g;
  let m;
  while ((m = re.exec(source))) out.push(m[1]);
  return out;
}

/** Une source qui cite plusieurs organismes ou un « · » après le code WDI
 *  (ex. « WDI (FP.CPI.TOTL.ZG) · FMI, IFS ») est une source composite : une
 *  différence de valeur n'y prouve pas une révision de la Banque mondiale. */
export function sourceComposite(source) {
  if (typeof source !== "string") return false;
  const i = source.search(/WDI\s*\(/);
  if (i < 0) return false;
  const apres = source.slice(source.indexOf(")", i) + 1);
  return /[·,;]/.test(apres) && /\S/.test(apres.replace(/[·,;\s]/g, ""));
}

/** Écart relatif symétrique, 0 quand les deux valent 0. */
export function ecartRelatif(a, b) {
  if (a === b) return 0;
  const den = Math.max(Math.abs(a), Math.abs(b));
  return den === 0 ? 0 : Math.abs(a - b) / den;
}

/**
 * Compare une série locale à la série publiée par la source.
 * Les deux sont des objets { "annee": nombre }. Une année absente n'est pas
 * un zéro : elle est simplement absente.
 *
 * Retourne :
 *  - nouvelles   : années publiées par la source et absentes en local
 *  - revisions   : années présentes des deux côtés avec un écart > tolérance
 *  - retirees    : années présentes en local mais plus publiées par la source
 *  - identiques  : nombre d'années égales (à la tolérance près)
 */
export function comparerSeries(locale, distante, { tolerance = 1e-9 } = {}) {
  const nouvelles = [];
  const revisions = [];
  const retirees = [];
  let identiques = 0;
  const L = locale ?? {};
  const D = distante ?? {};
  for (const [an, v] of Object.entries(D)) {
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    if (!(an in L)) nouvelles.push({ annee: an, valeur: v });
    else {
      const e = ecartRelatif(L[an], v);
      if (e > tolerance) revisions.push({ annee: an, avant: L[an], apres: v, ecart: e });
      else identiques++;
    }
  }
  for (const an of Object.keys(L)) if (!(an in D) || D[an] === null) retirees.push({ annee: an, valeur: L[an] });
  const tri = (a, b) => Number(a.annee) - Number(b.annee);
  return { nouvelles: nouvelles.sort(tri), revisions: revisions.sort(tri), retirees: retirees.sort(tri), identiques };
}

/**
 * Détecte les sauts suspects d'une année sur l'autre dans une série.
 * `seuil` : variation relative au-delà de laquelle on signale (défaut ×3 ou ÷3,
 * soit 0,667 d'écart relatif symétrique). Pour les taux (%), on regarde
 * plutôt un écart absolu en points (`seuilPoints`).
 * Ne JUGE pas : un saut peut être réel (hyperinflation, guerre). Il est
 * signalé pour relecture humaine.
 */
export function sautsSuspects(serie, { seuil = 2 / 3, seuilPoints = null } = {}) {
  const ans = Object.keys(serie ?? {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  const out = [];
  for (let i = 1; i < ans.length; i++) {
    const a = ans[i - 1], b = ans[i];
    if (b - a !== 1) continue; // on ne compare que des années consécutives
    const va = serie[a], vb = serie[b];
    if (typeof va !== "number" || typeof vb !== "number") continue;
    if (seuilPoints !== null) {
      if (Math.abs(vb - va) > seuilPoints) out.push({ de: a, a: b, avant: va, apres: vb, mesure: "points", ecart: Math.abs(vb - va) });
    } else {
      if (Math.sign(va) !== Math.sign(vb) && va !== 0 && vb !== 0) continue; // changement de signe normal pour une balance
      const e = ecartRelatif(va, vb);
      if (e > seuil) out.push({ de: a, a: b, avant: va, apres: vb, mesure: "relatif", ecart: e });
    }
  }
  return out;
}

/** Convertit la réponse « données » de l'API Banque mondiale (v2, JSON)
 *  en Map ISO3 → { annee: valeur }. Les valeurs null restent absentes. */
export function indexerReponseBanqueMondiale(lignes) {
  const out = new Map();
  for (const l of lignes ?? []) {
    const iso = l?.countryiso3code;
    if (!iso || !/^[A-Z]{3}$/.test(iso)) continue;
    if (typeof l.value !== "number" || !Number.isFinite(l.value)) continue;
    if (!out.has(iso)) out.set(iso, {});
    out.get(iso)[String(l.date)] = l.value;
  }
  return out;
}

/* ── Contrôle de forme ─────────────────────────────────────────────────── */

const ANNEE = /^\d{4}$/;
const ISO3 = /^[A-Z]{3}$/;

/** Les valeurs d'une série { annee: nombre } : clés d'année, nombres finis. */
export function validerSerie(data, { anneeMax, ou }) {
  const erreurs = [];
  const avertissements = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) return { erreurs: [`${ou} : « data » absent ou n'est pas un objet`], avertissements };
  const cles = Object.keys(data);
  if (cles.length === 0) avertissements.push(`${ou} : série vide`);
  for (const k of cles) {
    const v = data[k];
    if (!ANNEE.test(k)) erreurs.push(`${ou} : clé « ${k} » n'est pas une année`);
    else if (Number(k) < 1800 || Number(k) > anneeMax + 10) erreurs.push(`${ou} : année ${k} hors bornes`);
    else if (Number(k) > anneeMax) avertissements.push(`${ou} : année ${k} postérieure à ${anneeMax} (projection ? à étiqueter)`);
    if (v === null) erreurs.push(`${ou} ${k} : null (une absence doit être une clé absente)`);
    else if (typeof v !== "number") erreurs.push(`${ou} ${k} : valeur non numérique (${typeof v})`);
    else if (!Number.isFinite(v)) erreurs.push(`${ou} ${k} : valeur non finie`);
  }
  return { erreurs, avertissements };
}

/** Un fichier pays de data/<catégorie>/<sous>/<indicateur>/<ISO3>.json */
export function validerFichierPays(j, { fichierIso, ou: lieu, meta, referentiel, anneeMax }) {
  const erreurs = [];
  const avertissements = [];
  const ou = lieu ?? fichierIso;
  const requis = ["country", "indicator", "unit", "source", "data"];
  for (const k of requis) if (!(k in (j ?? {}))) erreurs.push(`${ou} : champ « ${k} » manquant`);
  if (!j || erreurs.length) return { erreurs, avertissements };
  if (!ISO3.test(j.country)) erreurs.push(`${ou} : country « ${j.country} » n'est pas un ISO3`);
  if (j.country !== fichierIso) erreurs.push(`${ou} : country « ${j.country} » ≠ nom du fichier`);
  if (referentiel && !referentiel[j.country]) erreurs.push(`${ou} : ${j.country} absent du référentiel pays`);
  if (typeof j.source !== "string" || j.source.trim().length < 5) {
    /* Cas toléré : série principale vide, la seule mesure vit dans autres_sources (qui porte sa propre source). */
    const principaleVide = j.data && typeof j.data === "object" && Object.keys(j.data).length === 0;
    if (principaleVide && Array.isArray(j.autres_sources) && j.autres_sources.length) avertissements.push(`${ou} : source principale nulle et série principale vide (seules autres_sources portent des valeurs)`);
    else erreurs.push(`${ou} : source vide ou trop courte`);
  }
  if (meta) {
    if (meta.indicateur && j.indicator !== meta.indicateur) erreurs.push(`${ou} : indicator « ${j.indicator} » ≠ _indicateur.json « ${meta.indicateur} »`);
    if (meta.unite && j.unit !== meta.unite) erreurs.push(`${ou} : unit « ${j.unit} » ≠ _indicateur.json « ${meta.unite} »`);
  }
  if (referentiel?.[j.country] && j.iso2 && referentiel[j.country].iso2 !== j.iso2) avertissements.push(`${ou} : iso2 « ${j.iso2} » ≠ référentiel « ${referentiel[j.country].iso2} »`);
  const s = validerSerie(j.data, { anneeMax, ou });
  erreurs.push(...s.erreurs);
  avertissements.push(...s.avertissements);
  if (j.autres_sources !== undefined) {
    if (!Array.isArray(j.autres_sources)) erreurs.push(`${ou} : autres_sources n'est pas une liste`);
    else j.autres_sources.forEach((a, i) => {
      if (!a?.source || !a?.unit) erreurs.push(`${ou} : autres_sources[${i}] sans source ou sans unité`);
      const t = validerSerie(a?.data, { anneeMax, ou: `${ou} autres_sources[${i}]` });
      erreurs.push(...t.erreurs);
      avertissements.push(...t.avertissements);
    });
  }
  if (j.notes !== undefined && !Array.isArray(j.notes)) erreurs.push(`${ou} : notes n'est pas une liste`);
  const connus = new Set(["country", "indicator", "unit", "source", "name", "iso2", "data", "notes", "autres_sources"]);
  for (const k of Object.keys(j)) if (!connus.has(k)) avertissements.push(`${ou} : champ inattendu « ${k} »`);
  return { erreurs, avertissements };
}

/** Le descripteur _indicateur.json, confronté aux fichiers réellement présents. */
export function validerDescripteur(meta, { chemin, fichiers }) {
  const erreurs = [];
  const avertissements = [];
  for (const k of ["indicateur", "libelle", "unite", "chemin", "sources"]) if (!(k in (meta ?? {}))) erreurs.push(`${chemin}/_indicateur.json : champ « ${k} » manquant`);
  if (!meta || erreurs.length) return { erreurs, avertissements };
  if (meta.chemin !== chemin) erreurs.push(`${chemin}/_indicateur.json : chemin déclaré « ${meta.chemin} »`);
  if (!Array.isArray(meta.sources) || meta.sources.length === 0) erreurs.push(`${chemin}/_indicateur.json : aucune source`);
  if (typeof meta.paysCouverts === "number" && fichiers && meta.paysCouverts !== fichiers.length)
    avertissements.push(`${chemin}/_indicateur.json : paysCouverts=${meta.paysCouverts} mais ${fichiers.length} fichiers pays`);
  if (fichiers && Array.isArray(meta.annees)) {
    const reelles = new Set();
    for (const f of fichiers) for (const a of Object.keys(f.data ?? {})) reelles.add(Number(a));
    const declarees = new Set(meta.annees.map(Number));
    const manquantes = [...reelles].filter((a) => !declarees.has(a)).sort();
    const fantomes = [...declarees].filter((a) => !reelles.has(a)).sort();
    if (manquantes.length) avertissements.push(`${chemin}/_indicateur.json : années présentes dans les fichiers mais non déclarées : ${manquantes.join(", ")}`);
    if (fantomes.length) avertissements.push(`${chemin}/_indicateur.json : années déclarées sans aucune valeur : ${fantomes.join(", ")}`);
  }
  if (meta.misAJour && !/^\d{4}-\d{2}-\d{2}$/.test(meta.misAJour)) avertissements.push(`${chemin}/_indicateur.json : misAJour n'est pas une date AAAA-MM-JJ`);
  return { erreurs, avertissements };
}

/** Une fiche de l'ancienne forme data/countries/<ISO3>.json */
export function validerFicheCountries(j, { fichierIso, referentiel, anneeMax }) {
  const erreurs = [];
  const avertissements = [];
  const ou = `countries/${fichierIso}`;
  if (!j || j.iso3 !== fichierIso) erreurs.push(`${ou} : iso3 « ${j?.iso3} » ≠ nom du fichier`);
  if (referentiel && j && !referentiel[j.iso3]) erreurs.push(`${ou} : absent du référentiel`);
  if (!j?.indicateurs || typeof j.indicateurs !== "object") {
    erreurs.push(`${ou} : « indicateurs » manquant`);
    return { erreurs, avertissements };
  }
  for (const [id, ind] of Object.entries(j.indicateurs)) {
    if (!ind?.source) erreurs.push(`${ou} ${id} : source manquante`);
    if (!ind?.unite) erreurs.push(`${ou} ${id} : unité manquante`);
    const s = validerSerie(ind?.valeurs, { anneeMax, ou: `${ou} ${id}` });
    erreurs.push(...s.erreurs);
    avertissements.push(...s.avertissements);
  }
  return { erreurs, avertissements };
}

/* ── Rapport ───────────────────────────────────────────────────────────── */

/** Échappe le texte d'une cellule de tableau Markdown. */
export const cellule = (v) => String(v ?? "—").replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Un tableau Markdown à partir d'en-têtes et de lignes. */
export function tableauMarkdown(entetes, lignes) {
  const t = [`| ${entetes.map(cellule).join(" | ")} |`, `|${entetes.map(() => "---").join("|")}|`];
  for (const l of lignes) t.push(`| ${l.map(cellule).join(" | ")} |`);
  return t.join("\n");
}

/** Nombre lisible, sans arrondi trompeur : notation scientifique au-delà de 1e6. */
export function nombreCourt(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e6 || (a > 0 && a < 1e-3)) return v.toExponential(4);
  return String(Math.round(v * 1e4) / 1e4);
}

/** Pourcentage lisible pour un écart relatif. */
export const pourcent = (e) => `${(e * 100).toFixed(e < 0.001 ? 4 : 2)} %`;
