/* ═══════════════════════════════════════════════════════════════════════════
   AUDIT DES DONNÉES · LES SOURCES DISTANTES

   Lecture seule des API officielles. Chaque réponse est gardée sur disque
   (dossier de cache de l'audit, hors du dépôt par défaut) avec sa date de
   récupération : relancer l'audit le même jour ne réinterroge pas les API,
   et un écart se rejoue à l'identique.

   Aucune dépendance : fetch natif de Node (≥ 18). Derrière un proxy HTTPS,
   auditer.mjs relance Node avec NODE_USE_ENV_PROXY=1.
   ═══════════════════════════════════════════════════════════════════════════ */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

let DOSSIER_CACHE = null;
let AGE_MAX_JOURS = 2;
let JOURNAL = [];
/* Certains serveurs (FMI) refusent l'agent par défaut de fetch (HTTP 403) :
   on s'annonce par un nom de client générique. */
const ENTETES = { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; datlas-audit-donnees/1.0)" };
export function configurer({ cache, ageMaxJours = 2 }) {
  DOSSIER_CACHE = cache;
  AGE_MAX_JOURS = ageMaxJours;
  if (cache) fs.mkdirSync(cache, { recursive: true });
}
export const journal = () => JOURNAL;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET JSON avec cache disque du jour, trois tentatives, délai croissant. */
export async function getJSON(url, { essais = 3, delai = 90_000 } = {}) {
  const jour = new Date().toISOString().slice(0, 10);
  const cle = crypto.createHash("sha1").update(url).digest("hex").slice(0, 16);
  const f = DOSSIER_CACHE ? path.join(DOSSIER_CACHE, `${jour}-${cle}.json`) : null;
  /* la réponse la plus récente de moins de AGE_MAX_JOURS jours */
  const limite = new Date(Date.now() - AGE_MAX_JOURS * 86_400_000).toISOString().slice(0, 10);
  const enCache = DOSSIER_CACHE
    ? fs.readdirSync(DOSSIER_CACHE).filter((n) => n.endsWith(`-${cle}.json`) && n.slice(0, 10) >= limite).sort().at(-1)
    : null;
  if (enCache) {
    const c = JSON.parse(fs.readFileSync(path.join(DOSSIER_CACHE, enCache), "utf8"));
    JOURNAL.push({ url, statut: "cache", recupere_le: c.recupere_le });
    return c.corps;
  }
  let derniere;
  for (let i = 0; i < essais; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), delai);
      const r = await fetch(url, { signal: ctrl.signal, headers: ENTETES });
      clearTimeout(t);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const corps = await r.json();
      const recupere_le = new Date().toISOString();
      if (f) fs.writeFileSync(f, JSON.stringify({ url, recupere_le, corps }));
      JOURNAL.push({ url, statut: "ok", recupere_le });
      return corps;
    } catch (e) {
      derniere = e;
      await pause(1500 * (i + 1));
    }
  }
  JOURNAL.push({ url, statut: "echec", erreur: String(derniere?.message ?? derniere) });
  return null;
}

/* ── Banque mondiale (WDI, source 2) ─────────────────────────────────────
   Renvoie { maj, valeurs: Map<ISO3, Map<annee, valeur>> } ; les agrégats
   sont renvoyés aussi, le filtre se fait chez l'appelant. */
export async function banqueMondiale(code, { debut = 1960, fin = 2026 } = {}) {
  const valeurs = new Map();
  let maj = null;
  let page = 1;
  let pages = 1;
  do {
    const url = `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&date=${debut}:${fin}&per_page=20000&page=${page}`;
    const j = await getJSON(url);
    if (!j || !Array.isArray(j) || !j[1]) return null;
    pages = Number(j[0].pages);
    maj = j[0].lastupdated ?? maj;
    for (const o of j[1]) {
      if (o.value === null || o.value === undefined) continue;
      const iso3 = o.countryiso3code;
      if (!iso3) continue;
      let m = valeurs.get(iso3);
      if (!m) valeurs.set(iso3, (m = new Map()));
      m.set(Number(o.date), Number(o.value));
    }
    page += 1;
  } while (page <= pages);
  return { maj, valeurs, source: `Banque mondiale · WDI (${code})` };
}

/* ── FMI, DataMapper (WEO) ───────────────────────────────────────────────
   Les codes FMI diffèrent de l'ISO3 pour deux territoires. */
const FMI_VERS_ISO3 = { UVK: "XKX", WBG: "PSE" };
let META_FMI = null;
export async function fmiMeta() {
  if (!META_FMI) META_FMI = (await getJSON("https://www.imf.org/external/datamapper/api/v1/indicators"))?.indicators ?? {};
  return META_FMI;
}
export async function fmi(code) {
  const j = await getJSON(`https://www.imf.org/external/datamapper/api/v1/${code}`);
  if (!j?.values?.[code]) return null;
  const meta = (await fmiMeta())[code] ?? {};
  const valeurs = new Map();
  for (const [c, serie] of Object.entries(j.values[code])) {
    const iso3 = FMI_VERS_ISO3[c] ?? c;
    const m = new Map();
    for (const [a, v] of Object.entries(serie)) if (v !== null && Number.isFinite(Number(v))) m.set(Number(a), Number(v));
    valeurs.set(iso3, m);
  }
  return { maj: meta["last-modified"] ?? null, edition: meta.source ?? null, valeurs, source: `FMI · ${meta.source ?? "WEO"} (${code})` };
}

/* ── Eurostat (JSON-stat 2.0) ────────────────────────────────────────────
   geo est en code à deux lettres Eurostat (EL = Grèce, UK = Royaume-Uni). */
export async function eurostat(jeu, filtres) {
  const q = new URLSearchParams({ format: "JSON", lang: "EN", ...filtres });
  const j = await getJSON(`https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/${jeu}?${q}`);
  if (!j?.value) return null;
  const ids = j.id;
  const tailles = j.size;
  const index = ids.map((d) => j.dimension[d].category.index);
  const inverse = index.map((ix) => Object.fromEntries(Object.entries(ix).map(([k, v]) => [v, k])));
  const iGeo = ids.indexOf("geo");
  const iTemps = ids.indexOf("time");
  const valeurs = new Map();
  for (const [k, v] of Object.entries(j.value)) {
    let n = Number(k);
    const pos = new Array(ids.length);
    for (let d = ids.length - 1; d >= 0; d--) {
      pos[d] = n % tailles[d];
      n = Math.floor(n / tailles[d]);
    }
    const geo = inverse[iGeo][pos[iGeo]];
    const an = inverse[iTemps][pos[iTemps]];
    if (!/^\d{4}$/.test(an)) continue;
    let m = valeurs.get(geo);
    if (!m) valeurs.set(geo, (m = new Map()));
    m.set(Number(an), v);
  }
  return { maj: j.updated ?? null, valeurs, source: `Eurostat (${jeu})` };
}

/* ── FAOSTAT : date de mise à jour des jeux (catalogue des fichiers bruts) */
export async function faostatCatalogue() {
  const j = await getJSON("https://bulks-faostat.fao.org/production/datasets_E.json");
  const l = j?.Datasets?.Dataset ?? [];
  return Object.fromEntries(l.map((d) => [d.DatasetCode, { nom: d.DatasetName, maj: d.DateUpdate, fichier: d.FileLocation }]));
}

/* ── ONU, World Population Prospects : quelle édition est en ligne ?
   Le portail de données exige désormais un jeton (HTTP 401) ; on sonde donc
   l'existence des fichiers CSV publics de chaque édition candidate. */
export async function wppEditions(candidates = [2024, 2026, 2028]) {
  const out = {};
  for (const y of candidates) {
    const url = `https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP${y}_Demographic_Indicators_Medium.csv.gz`;
    try {
      const r = await fetch(url, { method: "HEAD", headers: ENTETES });
      out[y] = r.status;
    } catch (e) {
      out[y] = `erreur ${e.cause?.code ?? e.message}`;
    }
  }
  return out;
}

/* ── OMS, GHO (OData) : dernière année publiée d'un indicateur, pays donné */
export async function ghoDerniereAnnee(code, pays = "FRA") {
  const j = await getJSON(`https://ghoapi.azureedge.net/api/${code}?$filter=SpatialDim%20eq%20'${pays}'`);
  const l = j?.value ?? [];
  return l.length ? Math.max(...l.map((o) => o.TimeDim)) : null;
}

/* ── OIT, ILOSTAT (rplumber) : dernière année d'un indicateur, pays donné */
export async function iloDerniereAnnee(code, pays = "FRA") {
  const j = await getJSON(`https://rplumber.ilo.org/data/indicator/?id=${code}&ref_area=${pays}&format=.json`);
  return Array.isArray(j) && j.length ? Math.max(...j.map((o) => Number(o.time))) : null;
}
