#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   PIPELINE · CONTRÔLE DE FORME DE TOUT data/**

   Le verrou du pipeline : une proposition de données qui ne passe pas ce
   contrôle n'est pas publiable. Il relit chaque fichier JSON de data/ et
   vérifie, sans rien modifier :

     · fichiers pays (data/<cat>/<sous>/<ind>/<ISO3>.json) : champs requis,
       ISO3 = nom du fichier, pays présent dans le référentiel, unité et
       code d'indicateur conformes au _indicateur.json, années à 4 chiffres,
       valeurs numériques finies, pas de null (une absence = clé absente),
       années futures signalées (projection à étiqueter) ;
     · _indicateur.json : champs requis, chemin réel, sources, cohérence des
       années et du nombre de pays déclarés avec les fichiers ;
     · data/countries/<ISO3>.json (ancienne forme) : même logique ;
     · référentiel, pont des géographies, catalogue : forme minimale ;
     · tout autre .json : lisible (JSON valide). Les .csv sont inventoriés.

   ÉCRIT UNIQUEMENT docs/pilotage/pipeline/controle-schema-<date>.md (et .json).
   Code de sortie : 1 s'il y a au moins une ERREUR (bloquant), 0 sinon.

   USAGE  node scripts/pipeline-donnees/controler-schema.mjs [--racine-donnees <dossier>] [--sortie <dossier>] [--silencieux]
   ═══════════════════════════════════════════════════════════════════════════ */

import fs from "node:fs";
import path from "node:path";
import { tableauMarkdown, validerDescripteur, validerFichierPays, validerFicheCountries } from "./commun.mjs";

const RACINE = path.resolve(import.meta.dirname, "../..");
const arg = (nom) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : null;
};
const DONNEES = path.resolve(RACINE, arg("--racine-donnees") ?? "data");
const SORTIE = path.resolve(RACINE, arg("--sortie") ?? "docs/pilotage/pipeline");
const SILENCIEUX = process.argv.includes("--silencieux");
const JOUR = new Date().toISOString().slice(0, 10);
const ANNEE_MAX = new Date().getUTCFullYear();

if (path.resolve(SORTIE).startsWith(path.join(RACINE, "data"))) throw new Error("Refus d'écrire le rapport dans data/");

const erreurs = [];
const avertissements = [];
const compte = { json: 0, csv: 0, autres: 0, pays: 0, descripteurs: 0, countries: 0, valeurs: 0 };
const parDossier = new Map();

function lireJson(f) {
  try {
    return { j: JSON.parse(fs.readFileSync(f, "utf8")) };
  } catch (e) {
    return { err: e.message };
  }
}
const rel = (f) => path.relative(DONNEES, f).split(path.sep).join("/");

function* parcourir(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) yield* parcourir(p);
    else yield p;
  }
}

/* Le référentiel d'abord : tout le reste s'y rapporte. */
const fRef = path.join(DONNEES, "referentiel-pays.json");
const ref = fs.existsSync(fRef) ? lireJson(fRef) : { err: "absent" };
const referentiel = ref.j ?? null;
if (!referentiel) erreurs.push(`referentiel-pays.json : ${ref.err}`);
else for (const [iso, v] of Object.entries(referentiel)) {
  if (!/^[A-Z]{3}$/.test(iso)) erreurs.push(`referentiel-pays.json : clé « ${iso} » n'est pas un ISO3`);
  if (!v?.nom || !/^[A-Z]{2}$/.test(v?.iso2 ?? "")) avertissements.push(`referentiel-pays.json : ${iso} sans nom ou sans iso2 valide`);
}

/* Les dossiers d'indicateurs : on regroupe fichiers pays et descripteur. */
const dossiers = new Map(); // dossier → { meta, fichiers: [{iso, j}] }
for (const f of parcourir(DONNEES)) {
  const r = rel(f);
  const ext = path.extname(f).toLowerCase();
  if (ext === ".csv") { compte.csv++; continue; }
  if (ext !== ".json") { compte.autres++; continue; }
  compte.json++;
  const { j, err } = lireJson(f);
  if (err) { erreurs.push(`${r} : JSON invalide (${err})`); continue; }

  const parties = r.split("/");
  if (parties[0] === "countries") {
    compte.countries++;
    const iso = path.basename(f, ".json");
    const v = validerFicheCountries(j, { fichierIso: iso, referentiel, anneeMax: ANNEE_MAX });
    erreurs.push(...v.erreurs);
    avertissements.push(...v.avertissements);
    continue;
  }
  if (parties.length === 4 && ["economie", "demographie", "politique", "ressources"].includes(parties[0])) {
    const dossier = parties.slice(0, 3).join("/");
    if (!dossiers.has(dossier)) dossiers.set(dossier, { meta: null, fichiers: [] });
    if (parties[3] === "_indicateur.json") dossiers.get(dossier).meta = j;
    else if (/^[A-Z]{3}\.json$/.test(parties[3])) dossiers.get(dossier).fichiers.push({ iso: parties[3].slice(0, 3), j });
    else avertissements.push(`${r} : nom de fichier inattendu dans un dossier d'indicateur`);
    continue;
  }
  if (r === "pont-geographies.json") {
    const pont = j?.pont;
    if (!pont || typeof pont !== "object") erreurs.push(`${r} : clé « pont » absente`);
    else for (const [nom, iso] of Object.entries(pont)) {
      if (iso !== null && !/^[A-Z]{3}$/.test(iso) && !/^-99$/.test(String(iso))) avertissements.push(`${r} : « ${nom} » → « ${iso} » n'est pas un ISO3`);
      else if (iso && referentiel && !referentiel[iso]) avertissements.push(`${r} : « ${nom} » → ${iso} absent du référentiel`);
    }
    continue;
  }
  if (r === "catalogue-indicateurs.json") {
    for (const [id, m] of Object.entries(j ?? {})) if (!m?.source || !m?.unite) erreurs.push(`${r} : ${id} sans source ou sans unité`);
    continue;
  }
  /* Autres JSON (data/sources/…) : la lisibilité suffit, ce sont des pièces brutes. */
}

for (const [dossier, { meta, fichiers }] of [...dossiers].sort()) {
  compte.descripteurs += meta ? 1 : 0;
  let e = 0, a = 0;
  if (!meta) { erreurs.push(`${dossier} : _indicateur.json absent`); e++; }
  else {
    const v = validerDescripteur(meta, { chemin: `data/${dossier}`, fichiers: fichiers.map((x) => x.j) });
    erreurs.push(...v.erreurs); avertissements.push(...v.avertissements);
    e += v.erreurs.length; a += v.avertissements.length;
  }
  for (const { iso, j } of fichiers) {
    compte.pays++;
    compte.valeurs += Object.keys(j?.data ?? {}).length;
    const v = validerFichierPays(j, { fichierIso: iso, ou: `${dossier}/${iso}`, meta, referentiel, anneeMax: ANNEE_MAX });
    erreurs.push(...v.erreurs); avertissements.push(...v.avertissements);
    e += v.erreurs.length; a += v.avertissements.length;
  }
  parDossier.set(dossier, { fichiers: fichiers.length, unite: meta?.unite ?? "?", source: meta?.sources?.join(" ; ") ?? "?", erreurs: e, avertissements: a });
}

/* ── Rapport ─────────────────────────────────────────────────────────────── */
const md = [];
md.push(`# Contrôle de forme de \`data/\` · ${JOUR}`);
md.push("");
md.push(`Généré par \`scripts/pipeline-donnees/controler-schema.mjs\`. Lecture seule. Verdict : **${erreurs.length ? `BLOQUANT — ${erreurs.length} erreur(s)` : "publiable"}** · ${avertissements.length} avertissement(s).`);
md.push("");
md.push(`Fichiers JSON : ${compte.json} (dont ${compte.pays} fichiers pays, ${compte.descripteurs} descripteurs, ${compte.countries} fiches de l'ancienne forme) · CSV bruts : ${compte.csv} · autres : ${compte.autres} · valeurs annuelles contrôlées (forme nouvelle) : ${compte.valeurs}.`);
md.push("");
md.push("## Par indicateur");
md.push("");
md.push(tableauMarkdown(["Dossier", "Fichiers pays", "Unité", "Source déclarée", "Erreurs", "Avertissements"],
  [...parDossier].map(([d, x]) => [d, x.fichiers, x.unite, x.source, x.erreurs, x.avertissements])));
md.push("");
const liste = (titre, l) => {
  md.push(`## ${titre} (${l.length})`);
  md.push("");
  if (!l.length) md.push("Aucun.");
  for (const x of l.slice(0, 300)) md.push(`- ${x}`);
  if (l.length > 300) md.push(`- … et ${l.length - 300} autres (voir le .json)`);
  md.push("");
};
liste("Erreurs (bloquantes)", erreurs);
liste("Avertissements (à relire)", avertissements);
fs.mkdirSync(SORTIE, { recursive: true });
fs.writeFileSync(path.join(SORTIE, `controle-schema-${JOUR}.md`), md.join("\n"));
fs.writeFileSync(path.join(SORTIE, `controle-schema-${JOUR}.json`), JSON.stringify({ jour: JOUR, compte, erreurs, avertissements, parDossier: Object.fromEntries(parDossier) }, null, 2) + "\n");

if (!SILENCIEUX) {
  console.log(`\nCONTRÔLE DE FORME · data/ · ${JOUR}`);
  console.log(`JSON ${compte.json} · pays ${compte.pays} · descripteurs ${compte.descripteurs} · countries ${compte.countries}`);
  console.log(`Erreurs ${erreurs.length} · avertissements ${avertissements.length}`);
  for (const x of erreurs.slice(0, 20)) console.log(`  ✗ ${x}`);
  console.log(`Rapport : ${path.relative(RACINE, path.join(SORTIE, `controle-schema-${JOUR}.md`))}`);
}
process.exit(erreurs.length ? 1 : 0);
