#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   PROTOTYPE /lab/geopolitique-v2 — EXTRACTION UCDP (lecture seule des sources)

   Usage :
     node scripts/lab-geopolitique/extraire-ucdp.mjs <UcdpPrioConflict_v26_1.csv> <BattleDeaths_v26_1_conf.csv>

   Les deux CSV viennent de https://ucdp.uu.se/downloads/ :
     - UCDP/PRIO Armed Conflict Dataset 26.1   (ucdpprio/ucdp-prio-acd-261-csv.zip)
     - UCDP Battle-Related Deaths, conflict-level 26.1 (brd/ucdp-brd-conf-261-csv.zip)
   Licence : CC BY 4.0, attribution « Uppsala Conflict Data Program (UCDP) ».

   Sortie : src/components/lab-geopolitique/donnees/ucdp-261-actifs.json
   Règles :
     - un conflit est retenu s'il figure dans l'ACD pour la dernière année couverte (≥ 25 morts au combat) ;
     - les décès sont les estimations « best » (et low/high pour la dernière année) du jeu BRD ;
     - une année absente du jeu BRD reste null (jamais 0) : le conflit n'y franchissait pas le seuil ou n'était pas codé ;
     - les libellés des camps sont ceux d'UCDP, non traduits ni réinterprétés.
   Le script n'écrit que ce fichier. Il refuse des colonnes inattendues et un couple conflit-année en double.
   ═══════════════════════════════════════════════════════════════════════════ */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = resolve(RACINE, "src/components/lab-geopolitique/donnees/ucdp-261-actifs.json");
const [fAcd, fBrd] = process.argv.slice(2);
if (!fAcd || !fBrd) {
  console.error("Usage : extraire-ucdp.mjs <UcdpPrioConflict_v26_1.csv> <BattleDeaths_v26_1_conf.csv>");
  process.exit(1);
}

/** Un lecteur CSV minimal (RFC 4180 : guillemets doublés, virgules et retours à la ligne dans les champs). */
function lireCsv(texte) {
  const lignes = [];
  let champ = "", ligne = [], guillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (guillemets) {
      if (c === '"' && texte[i + 1] === '"') { champ += '"'; i++; }
      else if (c === '"') guillemets = false;
      else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === ",") { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texte[i + 1] === "\n") i++;
      ligne.push(champ); champ = "";
      if (ligne.length > 1 || ligne[0] !== "") lignes.push(ligne);
      ligne = [];
    } else champ += c;
  }
  if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  const [tete, ...corps] = lignes;
  return { tete, rangs: corps.map((l) => Object.fromEntries(tete.map((t, j) => [t, l[j] ?? ""]))) };
}

function charger(chemin, colonnes) {
  const brut = readFileSync(chemin);
  const { tete, rangs } = lireCsv(brut.toString("utf8"));
  const manquantes = colonnes.filter((c) => !tete.includes(c));
  if (manquantes.length) throw new Error(`${basename(chemin)} : colonnes absentes ${manquantes.join(", ")}`);
  return { rangs, sha256: createHash("sha256").update(brut).digest("hex"), fichier: basename(chemin) };
}

const acd = charger(fAcd, ["conflict_id", "location", "side_a", "side_b", "incompatibility", "territory_name", "year", "intensity_level", "type_of_conflict", "start_date", "region", "version"]);
const brd = charger(fBrd, ["conflict_id", "year", "bd_best", "bd_low", "bd_high", "version"]);

const versions = new Set([...acd.rangs, ...brd.rangs].map((r) => r.version));
if (versions.size !== 1) throw new Error(`versions mélangées : ${[...versions].join(", ")}`);
const version = [...versions][0];

const parCle = new Map();
for (const r of brd.rangs) {
  const k = `${r.conflict_id}|${r.year}`;
  if (parCle.has(k)) throw new Error(`doublon BRD ${k}`);
  parCle.set(k, r);
}
const nombre = (v) => (v === "" || v === undefined ? null : Number(v));

const derniere = Math.max(...acd.rangs.map((r) => Number(r.year)));
const annees = [derniere - 2, derniere - 1, derniere];
const actifs = acd.rangs
  .filter((r) => Number(r.year) === derniere)
  .map((r) => {
    const deces = Object.fromEntries(annees.map((a) => [a, nombre(parCle.get(`${r.conflict_id}|${a}`)?.bd_best)]));
    const d = parCle.get(`${r.conflict_id}|${derniere}`);
    return {
      id: Number(r.conflict_id),
      lieu: r.location,
      campA: r.side_a,
      campB: r.side_b,
      incompatibilite: Number(r.incompatibility),
      territoire: r.territory_name || null,
      type: Number(r.type_of_conflict),
      intensite: Number(r.intensity_level),
      debut: r.start_date,
      region: r.region,
      deces,
      fourchette: d ? { basse: nombre(d.bd_low), haute: nombre(d.bd_high) } : null,
    };
  })
  .sort((a, b) => (b.deces[derniere] ?? -1) - (a.deces[derniere] ?? -1) || a.id - b.id);

const sortie = {
  source: {
    organisme: "Uppsala Conflict Data Program (UCDP), Université d'Uppsala",
    jeux: [
      { nom: "UCDP/PRIO Armed Conflict Dataset", version, fichier: acd.fichier, sha256: acd.sha256, url: "https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261-csv.zip" },
      { nom: "UCDP Battle-Related Deaths Dataset (conflict-level)", version, fichier: brd.fichier, sha256: brd.sha256, url: "https://ucdp.uu.se/downloads/brd/ucdp-brd-conf-261-csv.zip" },
    ],
    licence: "CC BY 4.0",
    attribution: "Uppsala Conflict Data Program (UCDP)",
    references: [
      "Davies, Shawn, Therése Pettersson & Magnus Öberg (2026). Organized violence 1989–2025, and violent political protests. Journal of Peace Research. https://doi.org/10.1093/jopres/xjag046",
      "Gleditsch, Nils Petter et al. (2002). Armed Conflict 1946–2001: A New Dataset. Journal of Peace Research 39(5).",
    ],
    date_recuperation: process.env.DATE_RECUPERATION ?? "2026-12-15",
  },
  version,
  annees,
  derniere_annee: derniere,
  conflits: actifs,
};
writeFileSync(SORTIE, JSON.stringify(sortie, null, 1) + "\n");
console.log(`${actifs.length} conflits actifs en ${derniere} (UCDP ${version}) → ${SORTIE.replace(RACINE + "/", "")}`);
