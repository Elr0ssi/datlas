#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   PIPELINE · FRAÎCHEUR DES SÉRIES BANQUE MONDIALE

   Pour chaque indicateur de data/ dont la source cite un code WDI
   (« Banque mondiale · WDI (NY.GDP.MKTP.CD) »), interroge l'API publique
   api.worldbank.org et dit, sans rien modifier :

     · si la Banque mondiale a publié depuis le dernier passage
       (champ `lastupdated` de la source et de la série) ;
     · quelles années sont nouvelles, révisées ou retirées, pays par pays ;
     · quels sauts d'une année sur l'autre méritent une relecture ;
     · si la note méthodologique de la série a changé (empreinte de
       `sourceNote`) — signal d'un possible changement de méthode.

   ÉCRIT UNIQUEMENT :
     docs/pilotage/pipeline/fraicheur-banque-mondiale-<date>.md   (rapport)
     docs/pilotage/pipeline/fraicheur-banque-mondiale-<date>.json (résumé machine)
     docs/pilotage/pipeline/etat-banque-mondiale.json             (mémoire entre passages)
     et, avec --proposition, docs/pilotage/staging/pipeline/<date>/*.json
   JAMAIS dans data/.

   USAGE
     node scripts/pipeline-donnees/fraicheur-banque-mondiale.mjs
          [--codes NY.GDP.MKTP.CD,FP.CPI.TOTL.ZG] [--pays FRA,DEU]
          [--sortie <dossier>] [--proposition] [--sans-etat]

   Sans dépendance. Derrière un proxy HTTPS (HTTPS_PROXY), le script se
   relance avec NODE_USE_ENV_PROXY=1 pour que fetch le traverse.
   Code de sortie : 0 (passage réussi, qu'il y ait ou non des changements),
   1 (erreur : API injoignable pour au moins un indicateur, fichier illisible).
   ═══════════════════════════════════════════════════════════════════════════ */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  codesBanqueMondiale,
  comparerSeries,
  indexerReponseBanqueMondiale,
  nombreCourt,
  pourcent,
  sautsSuspects,
  sourceComposite,
  tableauMarkdown,
} from "./commun.mjs";

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], {
    stdio: "inherit",
    env: { ...process.env, NODE_USE_ENV_PROXY: "1" },
  });
  process.exit(r.status ?? 1);
}

const RACINE = path.resolve(import.meta.dirname, "../..");
const arg = (nom) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : null;
};
const drapeau = (nom) => process.argv.includes(nom);

const SORTIE = path.resolve(RACINE, arg("--sortie") ?? "docs/pilotage/pipeline");
const FILTRE_CODES = arg("--codes")?.split(",").map((s) => s.trim()).filter(Boolean) ?? null;
const FILTRE_PAYS = arg("--pays")?.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) ?? null;
const PROPOSITION = drapeau("--proposition");
const SANS_ETAT = drapeau("--sans-etat");
const JOUR = new Date().toISOString().slice(0, 10);
const ANNEE_FIN = new Date().getUTCFullYear();
const API = "https://api.worldbank.org/v2";

/* Garde-fou : ce script n'écrit jamais dans data/. */
const DATA = path.join(RACINE, "data") + path.sep;
function ecrire(f, contenu) {
  const abs = path.resolve(f);
  if ((abs + path.sep).startsWith(DATA) || abs.startsWith(DATA)) throw new Error(`Refus d'écrire dans data/ : ${abs}`);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, contenu);
}

const lire = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, essais = 3) {
  let derniere;
  for (let i = 0; i < essais; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 90_000);
      const r = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json" } });
      clearTimeout(t);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      derniere = e;
      await pause(1500 * (i + 1));
    }
  }
  throw new Error(`${url} : ${derniere?.message ?? derniere}`);
}

/* ── 1. Inventaire local : quels dossiers citent quel code WDI ───────────── */

function dossiersIndicateurs() {
  const out = [];
  for (const cat of ["economie", "demographie", "politique", "ressources"]) {
    const base = path.join(RACINE, "data", cat);
    if (!fs.existsSync(base)) continue;
    for (const sous of fs.readdirSync(base, { withFileTypes: true })) {
      if (!sous.isDirectory()) continue;
      for (const ind of fs.readdirSync(path.join(base, sous.name), { withFileTypes: true })) {
        if (ind.isDirectory()) out.push(path.join(base, sous.name, ind.name));
      }
    }
  }
  return out;
}

const inventaire = new Map(); // code → { dossier, unite, composite, fichiers: Map<ISO3, data> }
for (const dossier of dossiersIndicateurs()) {
  const rel = path.relative(RACINE, dossier);
  const meta = fs.existsSync(path.join(dossier, "_indicateur.json")) ? lire(path.join(dossier, "_indicateur.json")) : null;
  for (const f of fs.readdirSync(dossier)) {
    if (!/^[A-Z]{3}\.json$/.test(f)) continue;
    const j = lire(path.join(dossier, f));
    for (const code of codesBanqueMondiale(j.source)) {
      if (FILTRE_CODES && !FILTRE_CODES.includes(code)) continue;
      if (FILTRE_PAYS && !FILTRE_PAYS.includes(j.country)) continue;
      const cle = `${code}@${rel}`;
      if (!inventaire.has(cle))
        inventaire.set(cle, { code, dossier: rel, unite: meta?.unite ?? j.unit, libelle: meta?.libelle ?? j.indicator, composite: false, fichiers: new Map() });
      const e = inventaire.get(cle);
      if (sourceComposite(j.source)) e.composite = true;
      e.fichiers.set(j.country, j.data ?? {});
    }
  }
}

if (inventaire.size === 0) {
  console.log("Aucun indicateur citant un code WDI dans data/.");
  process.exit(0);
}

/* ── 2. Mémoire du passage précédent ──────────────────────────────────────── */

const FICHIER_ETAT = path.join(SORTIE, "etat-banque-mondiale.json");
const etatAvant = !SANS_ETAT && fs.existsSync(FICHIER_ETAT) ? lire(FICHIER_ETAT) : { source: null, series: {} };
const etatApres = { genere_le: new Date().toISOString(), source: null, series: { ...etatAvant.series } };

console.log(`\nFRAÎCHEUR BANQUE MONDIALE · ${JOUR}`);
console.log(`Indicateurs locaux citant un code WDI : ${inventaire.size}\n`);

let erreurs = 0;
const journal = [];

/* La source WDI (id 2) : sa date de mise à jour globale. */
let sourceWdi = null;
try {
  const j = await getJSON(`${API}/sources/2?format=json`);
  sourceWdi = { nom: j?.[1]?.[0]?.name ?? "World Development Indicators", lastupdated: j?.[1]?.[0]?.lastupdated ?? null };
  etatApres.source = sourceWdi;
  journal.push({ url: `${API}/sources/2?format=json`, statut: "ok" });
} catch (e) {
  journal.push({ url: `${API}/sources/2?format=json`, statut: "echec", erreur: e.message });
  erreurs++;
}

/* ── 3. Interrogation et comparaison, indicateur par indicateur ─────────── */

const resultats = [];
for (const e of inventaire.values()) {
  process.stdout.write(`· ${e.code} (${e.dossier}) … `);
  const r = { code: e.code, dossier: e.dossier, unite: e.unite, libelle: e.libelle, composite: e.composite, paysLocaux: e.fichiers.size };
  try {
    const meta = await getJSON(`${API}/indicator/${e.code}?format=json`);
    const m = meta?.[1]?.[0] ?? {};
    r.nomSource = m.name ?? null;
    r.empreinteNote = crypto.createHash("sha256").update(String(m.sourceNote ?? "") + "|" + String(m.name ?? "")).digest("hex").slice(0, 16);

    const lignes = [];
    let page = 1, pages = 1, lastupdated = null, total = null;
    do {
      const url = `${API}/country/all/indicator/${e.code}?format=json&date=1960:${ANNEE_FIN}&per_page=20000&page=${page}`;
      const j = await getJSON(url);
      journal.push({ url, statut: "ok" });
      if (!Array.isArray(j) || !Array.isArray(j[1])) throw new Error(`réponse inattendue : ${JSON.stringify(j).slice(0, 200)}`);
      pages = Number(j[0].pages) || 1;
      lastupdated = j[0].lastupdated ?? lastupdated;
      total = Number(j[0].total);
      lignes.push(...j[1]);
      page++;
    } while (page <= pages);
    /* Réponse tronquée (page manquante, coupure) : on refuse de comparer sur une base partielle. */
    if (Number.isFinite(total) && lignes.length !== total) throw new Error(`réponse incomplète : ${lignes.length} lignes reçues sur ${total} annoncées`);
    r.lastupdated = lastupdated;
    r.recupere_le = new Date().toISOString();

    const distant = indexerReponseBanqueMondiale(lignes);
    const avant = etatAvant.series[e.code];
    r.nouvellePublication = avant ? avant.lastupdated !== lastupdated : null;
    r.changementNote = avant ? avant.empreinteNote !== r.empreinteNote : null;
    etatApres.series[e.code] = { lastupdated, empreinteNote: r.empreinteNote, verifie_le: r.recupere_le };

    const pourcents = e.unite === "PCT";
    r.nouvelles = [];
    r.revisions = [];
    r.retirees = [];
    r.absentsSource = [];
    r.anomalies = [];
    let identiques = 0;
    for (const [iso, locale] of e.fichiers) {
      const d = distant.get(iso);
      if (!d) {
        r.absentsSource.push(iso);
        continue;
      }
      const c = comparerSeries(locale, d);
      identiques += c.identiques;
      for (const x of c.nouvelles) r.nouvelles.push({ iso, ...x });
      for (const x of c.revisions) r.revisions.push({ iso, ...x });
      for (const x of c.retirees) r.retirees.push({ iso, ...x });
      /* Les sauts ne sont cherchés que là où la source apporte du neuf :
         nouvelles années et années révisées, dans la série telle qu'elle serait après mise à jour. */
      const touchees = new Set([...c.nouvelles, ...c.revisions].map((x) => Number(x.annee)));
      if (touchees.size) {
        const fusion = { ...locale, ...d };
        for (const s of sautsSuspects(fusion, pourcents ? { seuilPoints: 25 } : {})) if (touchees.has(s.a) || touchees.has(s.de)) r.anomalies.push({ iso, ...s });
      }
      if (PROPOSITION && (c.nouvelles.length || c.revisions.length)) {
        r.proposition ??= {};
        r.proposition[iso] = {
          ajouts: Object.fromEntries(c.nouvelles.map((x) => [x.annee, x.valeur])),
          revisions: Object.fromEntries(c.revisions.map((x) => [x.annee, { avant: x.avant, apres: x.apres }])),
        };
      }
    }
    r.identiques = identiques;
    r.revisionsFortes = r.revisions.filter((x) => x.ecart > 0.01).length;
    console.log(`${lignes.length} lignes · +${r.nouvelles.length} nouvelles · ${r.revisions.length} révisions · ${r.retirees.length} retirées`);
  } catch (err) {
    r.erreur = err.message;
    erreurs++;
    journal.push({ code: e.code, statut: "echec", erreur: err.message });
    console.log(`ÉCHEC : ${err.message}`);
  }
  resultats.push(r);
}

/* ── 4. Rapport ──────────────────────────────────────────────────────────── */

const md = [];
md.push(`# Fraîcheur des séries Banque mondiale · ${JOUR}`);
md.push("");
md.push(`Rapport généré par \`scripts/pipeline-donnees/fraicheur-banque-mondiale.mjs\`. **Lecture seule :** aucun fichier de \`data/\` n'a été modifié.`);
md.push("");
md.push(`- Source : ${sourceWdi?.nom ?? "World Development Indicators"} — \`lastupdated\` de la source : **${sourceWdi?.lastupdated ?? "inconnu"}**` +
  (etatAvant.source?.lastupdated ? ` (passage précédent : ${etatAvant.source.lastupdated})` : " (premier passage, pas de point de comparaison)"));
md.push(`- API : \`${API}/country/all/indicator/<code>?format=json&date=1960:${ANNEE_FIN}\` · récupération ${new Date().toISOString()}`);
md.push(`- Comparaison stricte (tolérance relative 1e-9), sur l'ISO3 ; une année sans valeur n'est jamais un zéro.`);
md.push("");
md.push("## Synthèse");
md.push("");
md.push(tableauMarkdown(
  ["Code", "Dossier", "Unité", "lastupdated série", "Nouvelle publication ?", "Note méthodo. modifiée ?", "Pays locaux", "Absents source", "Années identiques", "Nouvelles années", "Révisions (dont > 1 %)", "Retirées", "Sauts à relire"],
  resultats.map((r) => r.erreur
    ? [r.code, r.dossier, r.unite, "ÉCHEC", "—", "—", r.paysLocaux, "—", "—", "—", "—", "—", r.erreur]
    : [r.code + (r.composite ? " ⚠ composite" : ""), r.dossier, r.unite, r.lastupdated, r.nouvellePublication === null ? "premier passage" : r.nouvellePublication ? "**oui**" : "non",
      r.changementNote === null ? "premier passage" : r.changementNote ? "**oui**" : "non", r.paysLocaux, r.absentsSource.length, r.identiques, r.nouvelles.length,
      `${r.revisions.length} (${r.revisionsFortes})`, r.retirees.length, r.anomalies.length]),
));
md.push("");
if (resultats.some((r) => r.composite))
  md.push("> ⚠ **composite** : la source locale cite la Banque mondiale *et* un autre organisme. Un écart n'y prouve pas une révision : une partie des valeurs peut venir de l'autre source. À trancher par l'agent données avant toute mise à jour.\n");

for (const r of resultats) {
  if (r.erreur) continue;
  md.push(`## ${r.code} — ${r.libelle} (\`${r.dossier}\`)`);
  md.push("");
  md.push(`Nom à la source : *${r.nomSource ?? "?"}* · empreinte de la note : \`${r.empreinteNote}\``);
  md.push("");
  const parAn = {};
  for (const x of r.nouvelles) parAn[x.annee] = (parAn[x.annee] ?? 0) + 1;
  md.push(`**Nouvelles années** (pays concernés par année) : ${Object.keys(parAn).length ? Object.entries(parAn).map(([a, n]) => `${a} : ${n}`).join(" · ") : "aucune"}`);
  md.push("");
  if (r.revisions.length) {
    md.push(`**Révisions** — les 15 plus fortes sur ${r.revisions.length} :`);
    md.push("");
    md.push(tableauMarkdown(["Pays", "Année", "Local", "Banque mondiale", "Écart"],
      [...r.revisions].sort((a, b) => b.ecart - a.ecart).slice(0, 15).map((x) => [x.iso, x.annee, nombreCourt(x.avant), nombreCourt(x.apres), pourcent(x.ecart)])));
    md.push("");
  }
  if (r.retirees.length) {
    md.push(`**Valeurs locales que la source ne publie plus** (${r.retirees.length}, 15 premières) : ` +
      r.retirees.slice(0, 15).map((x) => `${x.iso} ${x.annee}`).join(", ") + ". À ne pas supprimer sans décision : la valeur peut avoir été retirée pour révision.");
    md.push("");
  }
  if (r.anomalies.length) {
    md.push(`**Sauts à relire** (${r.anomalies.length}, 15 premiers) :`);
    md.push("");
    md.push(tableauMarkdown(["Pays", "De", "À", "Avant", "Après", "Écart"],
      r.anomalies.slice(0, 15).map((x) => [x.iso, x.de, x.a, nombreCourt(x.avant), nombreCourt(x.apres), x.mesure === "points" ? `${nombreCourt(x.ecart)} pts` : pourcent(x.ecart)])));
    md.push("");
  }
  if (r.absentsSource.length) md.push(`**Pays locaux absents de la réponse** : ${r.absentsSource.join(", ")}\n`);
}

md.push("## Ce que ce rapport ne fait pas");
md.push("");
md.push("- Il ne met pas `data/` à jour. Une mise à jour passe par une proposition (`--proposition` → `docs/pilotage/staging/pipeline/`), relue, puis une pull request de données validée par le fondateur.");
md.push("- Il ne tranche pas entre deux sources. Les séries « composites » demandent une décision éditoriale.");
md.push("- Un saut signalé n'est pas une erreur : c'est une valeur à relire (crise, hyperinflation, rebasage des comptes nationaux).");
md.push("");
md.push("## Journal des appels");
md.push("");
md.push(tableauMarkdown(["URL / code", "Statut", "Détail"], journal.map((j) => [j.url ?? j.code, j.statut, j.erreur ?? ""])));
md.push("");

ecrire(path.join(SORTIE, `fraicheur-banque-mondiale-${JOUR}.md`), md.join("\n"));
const resume = resultats.map(({ proposition, nouvelles, revisions, retirees, anomalies, ...r }) => ({
  ...r,
  nouvelles: nouvelles?.length ?? null,
  revisions: revisions?.length ?? null,
  retirees: retirees?.length ?? null,
  anomalies: anomalies?.length ?? null,
}));
const changements = resultats.some((r) => (r.nouvelles?.length ?? 0) + (r.revisions?.length ?? 0) > 0);
ecrire(path.join(SORTIE, `fraicheur-banque-mondiale-${JOUR}.json`), JSON.stringify({ jour: JOUR, source: sourceWdi, changements, erreurs, resultats: resume }, null, 2) + "\n");
if (!SANS_ETAT && !FILTRE_CODES && !FILTRE_PAYS) ecrire(FICHIER_ETAT, JSON.stringify(etatApres, null, 2) + "\n");

if (PROPOSITION) {
  const dossier = path.join(RACINE, "docs/pilotage/staging/pipeline", JOUR);
  for (const r of resultats) {
    if (!r.proposition) continue;
    ecrire(path.join(dossier, `${r.dossier.replace(/[\\/]/g, "__")}.json`), JSON.stringify({
      statut: "PROPOSITION NON VALIDÉE — ne pas appliquer sans décision du fondateur",
      source: `Banque mondiale · WDI (${r.code})`, url: `${API}/country/all/indicator/${r.code}?format=json`,
      lastupdated: r.lastupdated, recupere_le: r.recupere_le, composite: r.composite, pays: r.proposition,
    }, null, 2) + "\n");
  }
  console.log(`\nPropositions écrites dans ${path.relative(RACINE, dossier)}`);
}

console.log(`\nRapport : ${path.relative(RACINE, path.join(SORTIE, `fraicheur-banque-mondiale-${JOUR}.md`))}`);
console.log(`Changements détectés : ${changements ? "oui" : "non"} · erreurs : ${erreurs}`);
process.exit(erreurs ? 1 : 0);
