#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   AUDIT INTÉGRAL DU SOCLE DE DONNÉES DATLAS

   Ce script ne modifie RIEN dans data/, src/, cache/, public/ ni dans les
   scripts existants. Il lit, compare et écrit trois choses :

     docs/pilotage/audit-donnees/inventaire.csv        un indicateur par ligne
     docs/pilotage/audit-donnees/rapport-anomalies.json toutes les anomalies
     docs/pilotage/audit-donnees/echantillon.csv       DATLAS vs source, 30 pays

   et, avec --staging, des propositions de corrections dans
   docs/pilotage/staging/donnees/ (même format que data/, jamais appliquées).

   CONTRÔLES
     1. Locaux : couverture, années, trous, négatifs impossibles, zéros
        suspects, sauts > x10, agrégats mêlés aux pays, unités, métadonnées
        (_indicateur.json), désaccords avec autres_sources.
     2. Cohérence interne : data/countries (ancienne forme) ↔ data/<catégorie>
        (nouvelle forme) ↔ socle-economie.json ↔ cache/globe ↔
        public/data-generated ; socle-demographie ↔ data/demographie.
     3. Distants (sauf --hors-ligne) : dernière publication à la source
        (Banque mondiale, FMI WEO, Eurostat, FAOSTAT, ONU WPP, OMS, OIT),
        comparaison valeur par valeur avec la source officielle.

   USAGE
     node scripts/audit-donnees/auditer.mjs [--hors-ligne] [--staging]
          [--cache <dossier>] [--age-cache <jours>] [--sortie <dossier>]

   Sans dépendance. Node ≥ 18. Derrière un proxy HTTPS (HTTPS_PROXY), le
   script se relance avec NODE_USE_ENV_PROXY=1 pour que fetch le traverse.
   ═══════════════════════════════════════════════════════════════════════════ */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY && !process.argv.includes("--hors-ligne")) {
  const r = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], {
    stdio: "inherit",
    env: { ...process.env, NODE_USE_ENV_PROXY: "1" },
  });
  process.exit(r.status ?? 1);
}

const D = await import("./distant.mjs");
const { preparerStaging } = await import("./staging.mjs");

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, "../..");
const arg = (n, def) => {
  const i = process.argv.indexOf(n);
  return i > 0 ? process.argv[i + 1] : def;
};
const HORS_LIGNE = process.argv.includes("--hors-ligne");
const STAGING = process.argv.includes("--staging");
const SORTIE = path.resolve(arg("--sortie", path.join(RACINE, "docs/pilotage/audit-donnees")));
const CACHE = path.resolve(arg("--cache", path.join(os.tmpdir(), "datlas-audit-cache")));
const AUJOURDHUI = new Date().toISOString().slice(0, 10);
const ANNEE_COURANTE = Number(AUJOURDHUI.slice(0, 4));
D.configurer({ cache: CACHE, ageMaxJours: Number(arg("--age-cache", 2)) });

const lire = (f) => JSON.parse(fs.readFileSync(path.join(RACINE, f), "utf8"));
const existe = (f) => fs.existsSync(path.join(RACINE, f));

/* ── Référentiels ──────────────────────────────────────────────────────── */
const REF = lire("data/referentiel-pays.json");
const AGREGATS = new Set([
  "AFE", "AFW", "ARB", "CEB", "CSS", "EAP", "EAR", "EAS", "ECA", "ECS", "EMU", "EUU", "HIC", "HPC", "IBD", "IBT",
  "IDA", "IDB", "IDX", "INX", "LAC", "LCN", "LDC", "LIC", "LMC", "LMY", "LTE", "MEA", "MIC", "MNA", "NAC", "OED",
  "OSS", "PRE", "PSS", "PST", "SAS", "SSA", "SSF", "SST", "TEA", "TEC", "TLA", "TMN", "TSA", "TSS", "UMC", "WLD",
]);
const estPays = (iso3) => Boolean(REF[iso3]) && !AGREGATS.has(iso3);
const ISO2_VERS_ISO3 = Object.fromEntries(Object.entries(REF).map(([i3, r]) => [r.iso2, i3]));
const EUROSTAT_VERS_ISO3 = (g) => (g === "EL" ? "GRC" : g === "UK" ? "GBR" : g.length === 2 ? ISO2_VERS_ISO3[g] : null);

/* ── Les anomalies ─────────────────────────────────────────────────────── */
const ANOMALIES = [];
let nId = 0;
function anomalie(gravite, type, o) {
  ANOMALIES.push({ id: `A${String(++nId).padStart(5, "0")}`, gravite, type, ...o });
}

/* ═══ REGISTRE DES INDICATEURS ═══════════════════════════════════════════
   Ce que DATLAS déclare, ce que l'audit recommande, et la façon de vérifier.
   ref.versDatlas convertit une valeur de la source dans l'unité DATLAS. */
const WB = "Banque mondiale · WDI";
const LIC_WB = "CC BY 4.0 (Banque mondiale)";
const LIC_FMI = "Conditions FMI : réutilisation libre avec citation (copyright FMI)";
const REGISTRE = [
  {
    id: "pib-total", chemin: "economie/pib/pib-total", libelle: "PIB nominal (USD courants)", unite: "USD",
    code: "NY.GDP.MKTP.CD", annuel: true, negatif: false, nature: "observation (dernière année souvent provisoire)",
    ref: { type: "wb", code: "NY.GDP.MKTP.CD", versDatlas: (s) => s },
    alt: { type: "fmi", code: "NGDPD", versDatlas: (s) => s * 1e9 },
    recommande: `${WB} (NY.GDP.MKTP.CD) ; FMI WEO NGDPD pour l'année en cours, marquée estimation`,
    licence: LIC_WB, fiabilite: "A", ecartRelatif: true,
  },
  {
    id: "pib-par-habitant", chemin: "economie/pib/pib-par-habitant", libelle: "PIB par habitant (USD courants)", unite: "USD",
    code: "NY.GDP.PCAP.CD", annuel: true, negatif: false, nature: "observation",
    ref: { type: "wb", code: "NY.GDP.PCAP.CD", versDatlas: (s) => s },
    alt: { type: "fmi", code: "NGDPDPC", versDatlas: (s) => s },
    recommande: `${WB} (NY.GDP.PCAP.CD)`, licence: LIC_WB, fiabilite: "A", ecartRelatif: true,
  },
  {
    id: "balance-commerciale", chemin: "economie/pib/balance-commerciale", libelle: "Balance extérieure biens et services (USD)", unite: "USD",
    code: "NE.RSB.GNFS.CD", annuel: true, negatif: true, nature: "observation",
    ref: { type: "wb", code: "NE.RSB.GNFS.CD", versDatlas: (s) => s },
    recommande: `${WB} (NE.RSB.GNFS.CD)`, licence: LIC_WB, fiabilite: "A", ecartRelatif: true, plancherRel: 1e8, sansSaut: true,
  },
  {
    id: "inflation", chemin: "economie/dette/inflation", libelle: "Inflation, prix à la consommation (%)", unite: "PCT",
    code: "FP.CPI.TOTL.ZG", annuel: true, negatif: true, sansSaut: true, nature: "observation",
    ref: { type: "wb", code: "FP.CPI.TOTL.ZG", versDatlas: (s) => s },
    alt: { type: "fmi", code: "PCPIPCH", versDatlas: (s) => s },
    recommande: `${WB} (FP.CPI.TOTL.ZG) ; FMI WEO PCPIPCH pour combler (Argentine, Venezuela…), marqué`,
    licence: LIC_WB, fiabilite: "A", ecartRelatif: false,
  },
  {
    id: "exportations", chemin: "economie/pib/exportations", libelle: "Exportations biens et services (Md USD)", unite: "MD_USD",
    code: "aucun (saisie « 2024/2025 »)", negatif: false, nature: "saisie manuelle arrondie",
    ref: { type: "wb", code: "NE.EXP.GNFS.CD", versDatlas: (s) => s / 1e9 },
    recommande: `${WB} (NE.EXP.GNFS.CD), série 1960→ ; OMC pour les seuls biens`, licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: true,
  },
  {
    id: "importations", chemin: "economie/pib/importations", libelle: "Importations biens et services (Md USD)", unite: "MD_USD",
    code: "aucun (saisie « 2024/2025 »)", negatif: false, nature: "saisie manuelle arrondie",
    ref: { type: "wb", code: "NE.IMP.GNFS.CD", versDatlas: (s) => s / 1e9 },
    recommande: `${WB} (NE.IMP.GNFS.CD)`, licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: true,
  },
  {
    id: "dette-sur-pib", chemin: "economie/dette/dette-sur-pib", libelle: "Dette publique brute (% du PIB)", unite: "PCT",
    code: "aucun (saisie, 7 dates)", negatif: false, nature: "saisie manuelle arrondie à l'unité",
    ref: { type: "fmi", code: "GGXWDG_NGDP", versDatlas: (s) => s },
    alt: { type: "eurostat", jeu: "gov_10dd_edpt1", filtres: { na_item: "GD", sector: "S13", unit: "PC_GDP" }, versDatlas: (s) => s },
    recommande: "FMI WEO (GGXWDG_NGDP), administrations publiques, observations ≤ année N-1 ; Eurostat gov_10dd_edpt1 pour l'UE (Maastricht)",
    licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: false,
  },
  {
    id: "dette-montant", chemin: "economie/dette/dette-montant", libelle: "Dette publique (Md EUR)", unite: "MD_EUR",
    code: "aucun (CSV « Economy · Capital »)", negatif: false, nature: "relevé non officiel, arrondi",
    ref: { type: "eurostat", jeu: "gov_10dd_edpt1", filtres: { na_item: "GD", sector: "S13", unit: "MIO_EUR" }, versDatlas: (s) => s / 1000 },
    recommande: "Eurostat gov_10dd_edpt1 (UE, MIO_EUR) ; ailleurs FMI WEO GGXWDG (monnaie nationale) converti au taux FMI, conversion documentée",
    licence: "inconnue (source non identifiée)", fiabilite: "D", ecartRelatif: true,
  },
  {
    id: "taux-chomage", chemin: "economie/emploi/taux-chomage", libelle: "Taux de chômage (%)", unite: "PCT",
    code: "aucun (saisie, 7 dates)", negatif: false, nature: "saisie manuelle",
    ref: { type: "wb", code: "SL.UEM.TOTL.ZS", versDatlas: (s) => s },
    alt: { type: "fmi", code: "LUR", versDatlas: (s) => s },
    recommande: "OIT ILOSTAT (UNE_DEAP_SEX_AGE_RT / estimations modélisées) via WDI SL.UEM.TOTL.ZS ; Eurostat une_rt_a pour l'UE",
    licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: false,
  },
  {
    id: "population-active", chemin: "economie/emploi/population-active", libelle: "Population active (millions) — libellée « 15-64 ans »", unite: "MILLIONS_HAB",
    code: "aucun (« OCDE · OIT · estimations 2023 »)", negatif: false, nature: "saisie arrondie, définition ambiguë",
    ref: { type: "wb", code: "SL.TLF.TOTL.IN", versDatlas: (s) => s / 1e6 },
    alt: { type: "wb", code: "SP.POP.1564.TO", versDatlas: (s) => s / 1e6 },
    recommande: "OIT (main-d'œuvre, 15 ans et +) via WDI SL.TLF.TOTL.IN ; séparer la population 15-64 ans (SP.POP.1564.TO)",
    licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: true,
  },
  {
    id: "age-retraite", chemin: "economie/emploi/age-retraite", libelle: "Âge de départ à la retraite (années)", unite: "ANNEES",
    code: "aucun (« OCDE · OIT · estimations 2023 »)", negatif: false, nature: "saisie, notion non définie (légal ? effectif ? hommes ?)",
    ref: null, bornes: [40, 80],
    recommande: "OCDE Pensions at a Glance (âge normal de la retraite, hommes/femmes, carrière complète) ; OCDE pour l'âge effectif de sortie",
    licence: "inconnue (saisie)", fiabilite: "C",
  },
  {
    id: "nombre-entreprises", chemin: "economie/entreprises/nombre-entreprises", libelle: "Nombre d'entreprises enregistrées (milliers)", unite: "MILLIERS",
    code: "aucun (saisie, 7 dates)", negatif: false, nature: "saisie sans source vérifiable",
    ref: null,
    recommande: "Aucune série mondiale homogène. OCDE SDBS / Eurostat sbs_ovw_act (UE) ; Banque mondiale IC.BUS.NREG = créations, pas le stock",
    licence: "inconnue (saisie)", fiabilite: "D",
  },
  {
    id: "nombre-habitants", chemin: "demographie/population/nombre-habitants", libelle: "Population (millions)", unite: "MILLIONS_HAB",
    code: "aucun (saisie, 7 dates)", negatif: false, nature: "saisie arrondie",
    ref: { type: "wb", code: "SP.POP.TOTL", versDatlas: (s) => s / 1e6 },
    recommande: "ONU WPP 2024 (déjà intégral dans socle-demographie) ou WDI SP.POP.TOTL",
    licence: "inconnue (saisie)", fiabilite: "C", ecartRelatif: true,
  },
];

/* ═══ 1. LECTURE DE LA NOUVELLE FORME ════════════════════════════════════ */
function lireIndicateur(chemin) {
  const dossier = path.join(RACINE, "data", chemin);
  const meta = JSON.parse(fs.readFileSync(path.join(dossier, "_indicateur.json"), "utf8"));
  const fiches = new Map();
  for (const f of fs.readdirSync(dossier).sort()) {
    if (!/^[A-Z0-9]{3}\.json$/.test(f)) continue;
    const d = JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"));
    fiches.set(f.slice(0, 3), d);
  }
  return { meta, fiches };
}

const stats = {};
const BASE = {};
for (const ind of REGISTRE) {
  const { meta, fiches } = lireIndicateur(ind.chemin);
  BASE[ind.id] = { meta, fiches };
  const fichier = `data/${ind.chemin}`;
  const annees = new Set();
  let n = 0;
  let paysAvecDonnees = 0;
  const dernieres = [];
  const st = { negatifs: 0, zeros: 0, sauts: 0, trous: 0, agregats: 0 };
  for (const [iso3, d] of fiches) {
    const f = `${fichier}/${iso3}.json`;
    if (d.country !== iso3) anomalie("critique", "fichier-incoherent", { indicateur: ind.id, fichier: f, pays: iso3, message: `country=${d.country} ≠ nom de fichier` });
    if (!estPays(iso3)) {
      st.agregats++;
      anomalie("critique", "agregat-ou-code-inconnu", { indicateur: ind.id, fichier: f, pays: iso3, message: "code absent du référentiel ou agrégat mêlé aux pays" });
    }
    if (d.unit !== meta.unite) anomalie("critique", "unite-incoherente", { indicateur: ind.id, fichier: f, pays: iso3, message: `unit=${d.unit}, _indicateur=${meta.unite}` });
    if (!d.source) anomalie("majeure", "source-nulle", { indicateur: ind.id, fichier: f, pays: iso3, message: `source principale nulle (règle 5 de la charte) ; ${Object.keys(d.data ?? {}).length} valeur(s) principale(s), ${(d.autres_sources ?? []).length} autre(s) source(s)` });
    if (!Object.keys(d.data ?? {}).length) anomalie("mineure", "serie-vide", { indicateur: ind.id, fichier: f, pays: iso3, message: "aucune valeur dans data" });
    if (!d.name || !d.iso2) anomalie("mineure", "metadonnee-manquante", { indicateur: ind.id, fichier: f, pays: iso3, message: "name ou iso2 null" });
    const ys = Object.keys(d.data).map(Number).sort((a, b) => a - b);
    if (ys.length) paysAvecDonnees++;
    n += ys.length;
    ys.forEach((y) => annees.add(y));
    if (ys.length) dernieres.push(ys.at(-1));
    for (const y of ys) {
      const v = d.data[y];
      if (typeof v !== "number" || !Number.isFinite(v)) anomalie("critique", "valeur-non-numerique", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v });
      if (!ind.negatif && v < 0) {
        st.negatifs++;
        anomalie("critique", "negatif-impossible", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v });
      }
      if (v === 0 && ind.id !== "inflation") {
        st.zeros++;
        anomalie(ind.negatif ? "mineure" : "majeure", "zero-suspect", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v });
      }
      if (ind.unite === "USD" && ind.id !== "pib-par-habitant" && v !== 0 && Math.abs(v) < (ind.id === "balance-commerciale" ? 1e4 : 1e6)) anomalie("critique", "ordre-de-grandeur", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v, message: `montant national < ${ind.id === "balance-commerciale" ? "10 000" : "1 million"} USD : unité probablement erronée (à vérifier à la source)` });
      if (ind.bornes && (v < ind.bornes[0] || v > ind.bornes[1])) anomalie("critique", "hors-bornes", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v });
      if (ind.unite === "PCT" && ind.id === "taux-chomage" && v > 60) anomalie("critique", "hors-bornes", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v });
      if (ind.id === "inflation" && Math.abs(v) > 1000) anomalie("info", "valeur-extreme", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v, message: "hyperinflation : à vérifier, probablement réelle" });
      if (y > ANNEE_COURANTE - 1 && ind.annuel) anomalie("majeure", "annee-future-ou-en-cours", { indicateur: ind.id, fichier: f, pays: iso3, annee: y, valeur: v, message: "année non close : forcément une estimation/projection" });
    }
    /* sauts : années consécutives disponibles, deux valeurs de même signe */
    if (!ind.sansSaut) {
      for (let i = 1; i < ys.length; i++) {
        const a = d.data[ys[i - 1]];
        const b = d.data[ys[i]];
        if (a > 0 && b > 0) {
          const r = b / a;
          if (r > 10 || r < 0.1) {
            st.sauts++;
            anomalie("majeure", "saut-x10", { indicateur: ind.id, fichier: f, pays: iso3, annee: ys[i], valeur: b, reference: a, message: `${ys[i - 1]}→${ys[i]} : ×${r.toFixed(2)}` });
          }
        }
      }
    }
    if (ind.annuel && ys.length > 1) {
      const manquantes = [];
      for (let y = ys[0]; y <= ys.at(-1); y++) if (!(y in d.data)) manquantes.push(y);
      if (manquantes.length) {
        st.trous += manquantes.length;
        anomalie("mineure", "trou-interne", { indicateur: ind.id, fichier: f, pays: iso3, message: `${manquantes.length} année(s) absente(s) entre ${ys[0]} et ${ys.at(-1)} : ${manquantes.slice(0, 12).join(", ")}${manquantes.length > 12 ? "…" : ""}` });
      }
    }
    /* autres_sources : désaccord avec la série principale */
    for (const a of d.autres_sources ?? []) {
      const k = a.unit === "MD_USD" && d.unit === "USD" ? 1e9 : 1;
      for (const [y, v] of Object.entries(a.data)) {
        if (!(y in d.data)) continue;
        const p = d.data[y];
        const vv = v * k;
        const ecart = ind.ecartRelatif === false ? Math.abs(vv - p) : Math.abs(vv - p) / Math.max(Math.abs(p), ind.plancherRel ?? 1e-9);
        const seuil = ind.ecartRelatif === false ? 5 : 0.1;
        if (ecart > seuil) {
          anomalie(ind.fiabilite === "A" ? "mineure" : "majeure", "desaccord-autres-sources", {
            indicateur: ind.id, fichier: f, pays: iso3, annee: Number(y), valeur: p, reference: vv,
            message: `série principale ${p} vs « ${a.source} » ${vv} (${ind.ecartRelatif === false ? ecart.toFixed(1) + " pt" : (ecart * 100).toFixed(1) + " %"})`,
          });
        }
      }
    }
  }
  const anneesTriees = [...annees].sort((a, b) => a - b);
  if (meta.paysCouverts !== paysAvecDonnees) anomalie("mineure", "metadonnee-incoherente", { indicateur: ind.id, fichier: `${fichier}/_indicateur.json`, message: `paysCouverts=${meta.paysCouverts}, réel=${paysAvecDonnees}` });
  if (JSON.stringify(meta.annees) !== JSON.stringify(anneesTriees)) anomalie("mineure", "metadonnee-incoherente", { indicateur: ind.id, fichier: `${fichier}/_indicateur.json`, message: "liste des années ≠ années présentes" });
  const hist = {};
  dernieres.forEach((y) => (hist[y] = (hist[y] ?? 0) + 1));
  stats[ind.id] = {
    fichiers: fiches.size, pays: paysAvecDonnees, valeurs: n,
    premiere: anneesTriees[0] ?? null, derniere: anneesTriees.at(-1) ?? null,
    derniereParPays: hist, misAJour: meta.misAJour, source: meta.sources.join(" | "), ...st,
  };
}

/* ═══ 2. COHÉRENCE INTERNE ═══════════════════════════════════════════════ */
const coherence = {};

/* 2a. data/countries (ancienne forme) ↔ nouvelle forme */
const VERS = { pib: "pib-total", pib_par_habitant: "pib-par-habitant", balance_commerciale: "balance-commerciale", inflation: "inflation" };
{
  let comparees = 0;
  let differentes = 0;
  let absentes = 0;
  const fichiersPays = fs.readdirSync(path.join(RACINE, "data/countries")).filter((f) => f.endsWith(".json"));
  for (const f of fichiersPays) {
    const d = lire(`data/countries/${f}`);
    if (!estPays(d.iso3)) anomalie("critique", "agregat-ou-code-inconnu", { indicateur: "data/countries", fichier: `data/countries/${f}`, pays: d.iso3 });
    for (const [cle, bloc] of Object.entries(d.indicateurs ?? {})) {
      const id = VERS[cle];
      const nf = BASE[id]?.fiches.get(d.iso3);
      for (const [y, v] of Object.entries(bloc.valeurs ?? {})) {
        comparees++;
        if (!nf || !(y in nf.data)) {
          absentes++;
          anomalie("critique", "incoherence-ancienne-nouvelle-forme", { indicateur: id, fichier: `data/countries/${f}`, pays: d.iso3, annee: Number(y), valeur: v, message: "valeur absente de la nouvelle forme" });
        } else if (nf.data[y] !== v) {
          differentes++;
          anomalie("critique", "incoherence-ancienne-nouvelle-forme", { indicateur: id, fichier: `data/countries/${f}`, pays: d.iso3, annee: Number(y), valeur: v, reference: nf.data[y] });
        }
      }
    }
  }
  /* sens inverse : une fiche de la nouvelle forme sans fiche ancienne */
  let orphelines = 0;
  for (const id of Object.values(VERS)) {
    for (const iso3 of BASE[id].fiches.keys()) {
      if (!existe(`data/countries/${iso3}.json`)) {
        orphelines++;
        anomalie("majeure", "incoherence-ancienne-nouvelle-forme", { indicateur: id, pays: iso3, message: "fiche nouvelle forme sans fiche data/countries" });
      }
    }
  }
  coherence.ancienneVsNouvelle = { fichiersPays: fichiersPays.length, comparees, differentes, absentes, orphelines };
}

/* 2b. socle-economie.json (cache arrondi) ↔ data */
{
  const S = lire("src/data/economy/genere/socle-economie.json");
  const conv = { gdp: ["pib-total", 1e9, 2], gdp_per_capita: ["pib-par-habitant", 1, 0], trade_balance: ["balance-commerciale", 1e9, 2], inflation: ["inflation", 1, 1] };
  let comparees = 0;
  let differentes = 0;
  let manquantes = 0;
  const exemples = [];
  for (const [nom, p] of Object.entries(S.pays)) {
    S.colonnes.forEach((col, ci) => {
      const [id, fac, dec] = conv[col];
      const fiche = BASE[id].fiches.get(p.iso3);
      S.annees.forEach((y, yi) => {
        const v = p.series[ci][yi];
        const ref = fiche?.data?.[y];
        if (v === null && ref === undefined) return;
        comparees++;
        if (v === null || ref === undefined) {
          manquantes++;
          if (exemples.length < 30) exemples.push({ pays: p.iso3, col, y, socle: v, data: ref ?? null });
          return;
        }
        const attendu = Math.round((ref / fac) * 10 ** dec) / 10 ** dec;
        if (Math.abs(attendu - v) > 10 ** -dec / 2 + 1e-9) {
          differentes++;
          if (exemples.length < 30) exemples.push({ pays: p.iso3, col, y, socle: v, attendu });
        }
      });
    });
  }
  const iso3Socle = new Set(Object.values(S.pays).map((p) => p.iso3));
  const horsSocle = [...BASE["pib-total"].fiches.keys()].filter((i) => !iso3Socle.has(i));
  coherence.socleEconomie = { genereLe: S.genereLe, pays: Object.keys(S.pays).length, comparees, differentes, manquantes, exemples, paysDeLaBaseAbsentsDuSocle: horsSocle };
  if (differentes + manquantes > 0) anomalie("majeure", "cache-desynchronise", { indicateur: "socle-economie", fichier: "src/data/economy/genere/socle-economie.json", message: `${differentes} valeurs différentes, ${manquantes} présentes d'un seul côté` });
  if (horsSocle.length) anomalie("mineure", "couverture-socle", { indicateur: "socle-economie", fichier: "src/data/economy/genere/socle-economie.json", message: `${horsSocle.length} pays de la base absents du socle (pas de forme sur le fond de carte) : ${horsSocle.join(", ")}` });
}

/* 2c. cache/globe ↔ data */
{
  const idx = lire("cache/globe/index.json");
  let comparees = 0;
  let differentes = 0;
  const parIndicateur = {};
  for (const ind of REGISTRE) {
    const dossier = path.basename(ind.chemin);
    const rep = path.join(RACINE, "cache/globe", dossier);
    if (!fs.existsSync(rep)) {
      anomalie("majeure", "cache-absent", { indicateur: ind.id, fichier: `cache/globe/${dossier}` });
      continue;
    }
    let dIci = 0;
    for (const f of fs.readdirSync(rep)) {
      const y = f.replace(".json", "");
      const c = JSON.parse(fs.readFileSync(path.join(rep, f), "utf8"));
      for (const [iso3, v] of Object.entries(c)) {
        comparees++;
        const ref = BASE[ind.id].fiches.get(iso3)?.data?.[y];
        if (ref !== v) {
          differentes++;
          dIci++;
        }
      }
    }
    parIndicateur[ind.id] = dIci;
  }
  coherence.cacheGlobe = { genereLe: idx.genereLe, comparees, differentes, parIndicateur };
  if (differentes) anomalie("majeure", "cache-desynchronise", { indicateur: "cache/globe", fichier: "cache/globe", message: `${differentes} valeurs ≠ data` });
}

/* 2d. public/data-generated/cartes (chargé par src/lib/donnees) ↔ data/countries */
{
  const rep = path.join(RACINE, "public/data-generated/cartes");
  let comparees = 0;
  let differentes = 0;
  if (fs.existsSync(rep)) {
    for (const cle of fs.readdirSync(rep)) {
      const id = VERS[cle];
      for (const f of fs.readdirSync(path.join(rep, cle))) {
        const c = JSON.parse(fs.readFileSync(path.join(rep, cle, f), "utf8"));
        for (const [iso3, v] of Object.entries(c.pays ?? {})) {
          comparees++;
          if (BASE[id]?.fiches.get(iso3)?.data?.[c.annee] !== v) differentes++;
        }
      }
    }
  }
  coherence.publicDataGenerated = { comparees, differentes };
  if (differentes) anomalie("majeure", "cache-desynchronise", { indicateur: "public/data-generated", fichier: "public/data-generated/cartes", message: `${differentes} valeurs ≠ data` });
}

/* 2e. catalogue-indicateurs.json (ancien) ↔ nouvelle forme */
{
  const cat = lire("data/catalogue-indicateurs.json");
  coherence.catalogue = {};
  for (const [cle, c] of Object.entries(cat)) {
    const id = VERS[cle];
    const s = stats[id];
    coherence.catalogue[cle] = { paysCatalogue: c.paysCouverts, paysNouvelleForme: s?.pays, misAJourCatalogue: c.misAJour, misAJourNouvelleForme: s?.misAJour };
    if (s && c.paysCouverts !== s.pays) anomalie("mineure", "metadonnee-incoherente", { indicateur: id, fichier: "data/catalogue-indicateurs.json", message: `paysCouverts ${c.paysCouverts} (catalogue) vs ${s.pays} (nouvelle forme, fichiers avec données)` });
  }
}

/* 2f. population : data/demographie (saisie, millions) ↔ socle-demographie (WPP) */
const DEMO = lire("src/data/demographie/genere/socle-demographie.json");
{
  const parIso = new Map(Object.values(DEMO.pays).map((p) => [p.iso3, p]));
  const iPop = DEMO.colonnes.indexOf("population");
  let comparees = 0;
  const ecarts = [];
  for (const [iso3, d] of BASE["nombre-habitants"].fiches) {
    const p = parIso.get(iso3);
    if (!p) continue;
    for (const [y, v] of Object.entries(d.data)) {
      const yi = DEMO.annees.indexOf(Number(y));
      const w = p.series[iPop]?.[yi];
      if (w == null) continue;
      comparees++;
      const e = (v * 1e6 - w) / w;
      ecarts.push(Math.abs(e));
      if (Math.abs(e) > 0.05) anomalie("majeure", "incoherence-interne-population", { indicateur: "nombre-habitants", fichier: `data/demographie/population/nombre-habitants/${iso3}.json`, pays: iso3, annee: Number(y), valeur: v, reference: w / 1e6, message: `saisie ${v} M vs WPP 2024 (socle démographie) ${(w / 1e6).toFixed(2)} M : ${(e * 100).toFixed(1)} %` });
    }
  }
  ecarts.sort((a, b) => a - b);
  coherence.populationSaisieVsWPP = { comparees, ecartMedianPct: ecarts.length ? +(ecarts[Math.floor(ecarts.length / 2)] * 100).toFixed(2) : null, au_dela_5pct: ecarts.filter((e) => e > 0.05).length };
}

/* ═══ 3. SOCLE DÉMOGRAPHIQUE (WPP 2024 + IHME GBD 2019 modélisé) ═════════ */
const statsDemo = {};
{
  const C = DEMO.colonnes;
  const ic = (c) => C.indexOf(c);
  for (const col of C) statsDemo[col] = { valeurs: 0, pays: 0, premiere: null, derniere: null, negatifs: 0, sauts: 0, projections: 0, modelisees: 0 };
  let incoherencesNaissances = 0;
  let incoherencesAccroissement = 0;
  let causesSuperieuresAuxDeces = 0;
  for (const [nom, p] of Object.entries(DEMO.pays)) {
    if (!estPays(p.iso3)) anomalie("mineure", "territoire-hors-referentiel", { indicateur: "socle-demographie", pays: p.iso3, message: `${nom} : code absent du référentiel pays` });
    C.forEach((col, ci) => {
      const s = p.series[ci] ?? [];
      let a = false;
      let prec = null;
      s.forEach((v, yi) => {
        if (v == null) return;
        const y = DEMO.annees[yi];
        const st = statsDemo[col];
        st.valeurs++;
        a = true;
        st.premiere = st.premiere == null ? y : Math.min(st.premiere, y);
        st.derniere = st.derniere == null ? y : Math.max(st.derniere, y);
        if (y >= 2024 && !col.endsWith("_annual")) st.projections++;
        if (y >= 2024 && ["births_annual", "deaths_annual"].includes(col)) st.projections++;
        if (y >= 2020 && ["suicide", "homicide", "conflict", "diabetes", "cancer", "maternal", "road"].some((c) => col.startsWith(c))) st.modelisees++;
        if (v < 0 && !["natural_change", "net_migration"].includes(col)) {
          st.negatifs++;
          anomalie("critique", "negatif-impossible", { indicateur: `socle-demographie/${col}`, pays: p.iso3, annee: y, valeur: v });
        }
        if (prec != null && prec > 0 && v > 0 && (v / prec > 10 || v / prec < 0.1) && !["conflict_annual", "homicide_annual", "net_migration", "natural_change"].includes(col)) {
          st.sauts++;
          anomalie("majeure", "saut-x10", { indicateur: `socle-demographie/${col}`, pays: p.iso3, annee: y, valeur: v, reference: prec });
        }
        prec = v;
      });
      if (a) statsDemo[col].pays++;
    });
    /* cohérences arithmétiques */
    DEMO.annees.forEach((y, yi) => {
      const pop = p.series[ic("population")]?.[yi];
      const br = p.series[ic("birth_rate")]?.[yi];
      const b = p.series[ic("births_annual")]?.[yi];
      const dd = p.series[ic("deaths_annual")]?.[yi];
      const nc = p.series[ic("natural_change")]?.[yi];
      if (pop && br != null && b != null && b > 1000) {
        const e = Math.abs((br * pop) / 1000 - b) / b;
        if (e > 0.05) {
          incoherencesNaissances++;
          if (incoherencesNaissances <= 50) anomalie("mineure", "incoherence-arithmetique", { indicateur: "socle-demographie/births_annual", pays: p.iso3, annee: y, valeur: b, reference: (br * pop) / 1000, message: "naissances ≠ taux × population / 1000 (> 5 %)" });
        }
      }
      if (b != null && dd != null && nc != null && Math.abs(b - dd - nc) > Math.max(10, 0.02 * Math.abs(nc))) {
        incoherencesAccroissement++;
        if (incoherencesAccroissement <= 50) anomalie("mineure", "incoherence-arithmetique", { indicateur: "socle-demographie/natural_change", pays: p.iso3, annee: y, valeur: nc, reference: b - dd, message: "accroissement naturel ≠ naissances − décès" });
      }
      const causes = ["suicide_annual", "homicide_annual", "conflict_annual", "diabetes_annual", "cancer_annual", "maternal_annual", "road_annual"].map((c) => p.series[ic(c)]?.[yi] ?? 0);
      const somme = causes.reduce((x, z) => x + z, 0);
      if (dd && somme > dd) {
        causesSuperieuresAuxDeces++;
        anomalie("critique", "incoherence-arithmetique", { indicateur: "socle-demographie/causes", pays: p.iso3, annee: y, valeur: somme, reference: dd, message: "somme de 7 causes > décès totaux" });
      }
    });
  }
  statsDemo._coherence = { incoherencesNaissances, incoherencesAccroissement, causesSuperieuresAuxDeces };
  anomalie("majeure", "projection-non-signalee", {
    indicateur: "socle-demographie", fichier: "src/data/demographie/genere/socle-demographie.json",
    message: "WPP 2024 : estimations jusqu'en 2023, projections (variante moyenne) à partir de 2024. Les années 2024-2026 sont affichées comme des données sans mention « projection » dans les sources du socle.",
  });
  anomalie("majeure", "modele-maison", {
    indicateur: "socle-demographie/causes", fichier: "src/data/demographie/genere/socle-demographie.json",
    message: "Causes de décès 2020-2026 : modèle DATLAS (parts 2017-2019 × décès ONU). Ignore Covid-19, guerres d'Ukraine (2022-) et de Gaza (2023-) pour « conflict ». IHME GBD 2019 est dépassé (GBD 2021 puis GBD 2023, Lancet, oct. 2025).",
  });
  anomalie("majeure", "licence", {
    indicateur: "socle-demographie/causes", message: "IHME GBD : accord d'utilisation non commerciale. À valider si DATLAS a un usage commercial (publicité, abonnement).",
  });
}

/* ═══ 4. RESSOURCES (FAOSTAT QCL) ════════════════════════════════════════ */
const statsFAO = { produits: 0, valeurs: 0, derniere: null, premiere: null, zones: 0, negatifs: 0, sauts: 0, flagsEstimes: 0, flagsTotal: 0 };
{
  const idx = lire("public/ressources/index.json").ressources;
  for (const r of idx) {
    statsFAO.produits++;
    const j = lire(`public/ressources/${r.id}.json`);
    statsFAO.premiere = Math.min(statsFAO.premiere ?? 9999, j.annees[0]);
    statsFAO.derniere = Math.max(statsFAO.derniere ?? 0, j.annees[1]);
    statsFAO.zones = Math.max(statsFAO.zones, j.zones.length);
    const typeZone = Object.fromEntries(j.zones.map((z) => [z.m49, z.type]));
    for (const [m49, ser] of Object.entries(j.series)) {
      for (const [ind, s] of Object.entries(ser)) {
        const debut = s.debut ?? j.annees[0];
        (s.v ?? []).forEach((v, i) => {
          if (v == null) return;
          statsFAO.valeurs++;
          if (v < 0) {
            statsFAO.negatifs++;
            anomalie("critique", "negatif-impossible", { indicateur: `ressources/${r.id}/${ind}`, pays: m49, valeur: v });
          }
          const fl = s.f?.[i];
          if (fl && fl !== " ") {
            statsFAO.flagsTotal++;
            if ("EIX".includes(fl)) statsFAO.flagsEstimes++;
          }
          const prec = s.v[i - 1];
          if (ind === "production" && typeZone[m49] === "pays" && prec > 1000 && v > 1000 && (v / prec > 10 || v / prec < 0.1)) {
            statsFAO.sauts++;
            anomalie("mineure", "saut-x10", { indicateur: `ressources/${r.id}/production`, pays: m49, annee: j.annees[0] + i, valeur: v, reference: prec, message: "saut ×10 d'une année sur l'autre (petits producteurs, changement de couverture ?)" });
          }
        });
      }
    }
  }
}

/* ═══ 5. CONFLITS ════════════════════════════════════════════════════════ */
const statsConflits = { dossiers: 0, chiffres: 0, parFiabilite: {}, sansUrl: 0, sourcesWikipedia: 0 };
{
  const c = lire("src/data/conflits/chiffres-2026-10-31.json");
  for (const [id, d] of Object.entries(c.dossiers)) {
    statsConflits.dossiers++;
    for (const ch of d.chiffres ?? []) {
      statsConflits.chiffres++;
      statsConflits.parFiabilite[ch.fiabilite] = (statsConflits.parFiabilite[ch.fiabilite] ?? 0) + 1;
      if (!ch.source_url) {
        statsConflits.sansUrl++;
        anomalie("mineure", "source-sans-url", { indicateur: "conflits/chiffres", pays: id, message: `« ${ch.libelle} » : pas d'URL de source` });
      }
      if (/wikip/i.test(ch.source ?? "")) statsConflits.sourcesWikipedia++;
    }
  }
  statsConflits.dateCompilation = c.date_compilation;
}

/* ═══ 6. DONNÉES CODÉES EN DUR DANS src/ ═════════════════════════════════ */
function litteral(fichier, nom) {
  const src = fs.readFileSync(path.join(RACINE, fichier), "utf8");
  const m = new RegExp(`(?:export )?const ${nom}\\b[^=]*=\\s*`).exec(src);
  if (!m) return null;
  let i = m.index + m[0].length;
  const ouvre = src[i];
  const ferme = ouvre === "[" ? "]" : "}";
  let n = 0;
  let chaine = null;
  const debut = i;
  for (; i < src.length; i++) {
    const c = src[i];
    if (chaine) {
      if (c === "\\") i++;
      else if (c === chaine) chaine = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { chaine = c; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 1; continue; }
    if (c === ouvre) n++;
    else if (c === ferme) { n--; if (n === 0) { i++; break; } }
  }
  return new Function(`return (${src.slice(debut, i)});`)();
}
const enDur = {};
{
  /* Comptage des chiffres écrits en toutes lettres dans les articles TS. */
  const fichiersArticles = [
    "src/data/economy/articles.ts", "src/data/politics/articles.ts", "src/data/military/articles.ts",
    "src/data/epidemics/articles.ts", "src/data/empires/articles.ts", "src/data/dettes/analyses.ts",
  ];
  enDur.articles = {};
  for (const f of fichiersArticles) {
    if (!existe(f)) continue;
    const t = fs.readFileSync(path.join(RACINE, f), "utf8");
    const chiffres = (t.match(/\d[\d  .,]*\s?(?:%|milliards?|millions?|Md|M\$|\$|€|habitants|morts|tonnes)/g) ?? []).length;
    const urls = (t.match(/https?:\/\//g) ?? []).length;
    enDur.articles[f] = { chiffres, urls };
    anomalie("info", "chiffres-en-dur", { indicateur: "articles", fichier: f, message: `${chiffres} chiffres dans le texte, ${urls} URL de source` });
  }
  enDur.tauxChange = { USD_PAR_EUR: litteral("src/data/finance/tauxChange.ts", "USD_PAR_EUR"), CNY_PAR_USD: litteral("src/data/finance/tauxChange.ts", "CNY_PAR_USD") };
  const tr = fs.readFileSync(path.join(RACINE, "src/data/concept/tempsReel.ts"), "utf8");
  enDur.POPULATION_PAR_AN = Number((/POPULATION_PAR_AN\s*=\s*([\d_]+)/.exec(tr)?.[1] ?? "").replace(/_/g, ""));
  anomalie("majeure", "constante-inventee", { indicateur: "tempsReel", fichier: "src/data/concept/tempsReel.ts", valeur: enDur.POPULATION_PAR_AN, message: "Accroissement annuel de la population codé en dur (« seule part inventée du compteur »). Calculable depuis WPP 2024 (socle démographie)." });
  /* séries d'articles « dette » : { annee, md, ratio|valeur } */
  enDur.articlesDette = {};
  for (const pays of ["allemagne", "italie", "espagne"]) {
    const f = `src/articles/dette/${pays}/donnees.ts`;
    const t = fs.readFileSync(path.join(RACINE, f), "utf8");
    const l = [];
    for (const m of t.matchAll(/\{([^{}]*?annee:\s*(\d{4})[^{}]*?)\}/g)) {
      const md = /md:\s*([\d.]+)/.exec(m[1])?.[1];
      const r = /(?:ratio|valeur):\s*([\d.]+)/.exec(m[1])?.[1];
      if (md && r) l.push({ annee: Number(m[2]), md: Number(md), ratio: Number(r) });
    }
    enDur.articlesDette[pays] = { fichier: f, points: l };
  }
  {
    const f = "src/articles/dette/france/donnees/detteFrancaise.ts";
    const t = fs.readFileSync(path.join(RACINE, f), "utf8");
    const l = [];
    for (const m of t.matchAll(/periode:\s*"(\d{4})-T4",\s*md:\s*([\d.]+),\s*pctPib:\s*([\d.]+)/g)) l.push({ annee: Number(m[1]), md: Number(m[2]), ratio: Number(m[3]) });
    enDur.articlesDette.france = { fichier: f, points: l };
  }
  anomalie("mineure", "bogue-latent-unite", {
    indicateur: "dette-sur-pib", fichier: "src/articles/dette/france/donnees/detteFrancaise.ts",
    message: "seriePib() annonce « milliards d'euros » mais lit NY.GDP.MKTP.CD (dollars) ; serieMontant() multiplie donc un PIB en USD par le ratio et l'appelle euros. Fonction non utilisée hors du fichier à ce jour.",
  });
}

/* ═══ 7. SOURCES DISTANTES ═══════════════════════════════════════════════ */
const distant = { wb: {}, fmi: {}, eurostat: {}, fraicheur: {} };
const ECH_GRANDS = [];
const ECH_PETITS = ["ISL", "MLT", "BRB", "SYC", "MDV", "BTN", "CPV", "VUT", "TON", "DMA"];
const comparaisons = {};
const echantillon = [];

async function serieReference(r) {
  if (!r) return null;
  if (r.type === "wb") return (distant.wb[r.code] ??= await D.banqueMondiale(r.code));
  if (r.type === "fmi") return (distant.fmi[r.code] ??= await D.fmi(r.code));
  if (r.type === "eurostat") {
    const k = `${r.jeu}:${JSON.stringify(r.filtres)}`;
    if (!distant.eurostat[k]) {
      const e = await D.eurostat(r.jeu, r.filtres);
      if (e) {
        const v = new Map();
        for (const [g, m] of e.valeurs) {
          const i3 = EUROSTAT_VERS_ISO3(g);
          if (i3) v.set(i3, m);
        }
        e.valeurs = v;
      }
      distant.eurostat[k] = e;
    }
    return distant.eurostat[k];
  }
  return null;
}

function comparer(ind, ref, lib) {
  const s = { comparees: 0, identiques: 0, lt1: 0, de1a5: 0, de5a10: 0, sup10: 0, absentesSource: 0, nouvellesSource: 0, ecarts: [], paysSourcePlusRecente: 0, derniereSource: null, exemplesMax: [] };
  const relatif = ind.ecartRelatif !== false;
  for (const [iso3, d] of BASE[ind.id].fiches) {
    const src = ref.valeurs.get(iso3);
    const ys = Object.keys(d.data).map(Number);
    const lastD = ys.length ? Math.max(...ys) : null;
    if (src) {
      const ysS = [...src.keys()].filter((y) => y <= ANNEE_COURANTE - 1 || ref.source.startsWith("Banque"));
      const lastS = ysS.length ? Math.max(...ysS) : null;
      if (lastS && (lastD == null || lastS > lastD)) s.paysSourcePlusRecente++;
      if (lastS) s.derniereSource = Math.max(s.derniereSource ?? 0, lastS);
      if (ind.annuel) for (const y of ysS) if (!(y in d.data)) s.nouvellesSource++;
    }
    for (const y of ys) {
      const v = d.data[y];
      const sv = src?.get(y);
      if (sv === undefined) {
        s.absentesSource++;
        continue;
      }
      const w = ind[lib].versDatlas(sv);
      s.comparees++;
      const e = relatif ? Math.abs(v - w) / Math.max(Math.abs(w), ind.plancherRel ? ind.plancherRel / (ind.unite === "MD_USD" ? 1e9 : 1) : 1e-12) : Math.abs(v - w);
      s.ecarts.push(e);
      const k = relatif ? [1e-9, 0.01, 0.05, 0.1] : [1e-6, 0.5, 2, 5];
      if (e <= k[0]) s.identiques++;
      else if (e <= k[1]) s.lt1++;
      else if (e <= k[2]) s.de1a5++;
      else if (e <= k[3]) s.de5a10++;
      else {
        s.sup10++;
        /* la série alternative ne sert qu'à mesurer l'écart de méthode : pas d'anomalie valeur par valeur */
        if (lib === "alt") continue;
        const fiable = ["A"].includes(ind.fiabilite);
        anomalie(fiable && e < 0.25 ? "mineure" : "majeure", fiable ? "revision-source" : "ecart-source-officielle", {
          indicateur: ind.id, fichier: `data/${ind.chemin}/${iso3}.json`, pays: iso3, annee: y, valeur: v, reference: w,
          message: `${lib === "ref" ? "réf." : "alt."} ${ref.source} : écart ${relatif ? (e * 100).toFixed(1) + " %" : e.toFixed(2) + " pt"}`,
        });
      }
    }
  }
  s.ecarts.sort((a, b) => a - b);
  const q = (p) => (s.ecarts.length ? s.ecarts[Math.min(s.ecarts.length - 1, Math.floor(p * s.ecarts.length))] : null);
  s.ecartMedian = q(0.5);
  s.ecartP90 = q(0.9);
  s.ecartMax = s.ecarts.at(-1) ?? null;
  s.unite = relatif ? "relatif" : "points";
  delete s.ecarts;
  delete s.exemplesMax;
  return s;
}

if (!HORS_LIGNE) {
  console.log("Interrogation des sources officielles…");
  /* Classement des 20 plus grandes économies : PIB 2024 de la Banque mondiale. */
  const pib = await serieReference({ type: "wb", code: "NY.GDP.MKTP.CD" });
  if (pib) {
    const l = [...pib.valeurs].filter(([i]) => estPays(i) && pib.valeurs.get(i).has(2024)).sort((a, b) => b[1].get(2024) - a[1].get(2024));
    ECH_GRANDS.push(...l.slice(0, 20).map(([i]) => i));
  }
  const ECH = [...ECH_GRANDS, ...ECH_PETITS];
  for (const ind of REGISTRE) {
    comparaisons[ind.id] = {};
    for (const lib of ["ref", "alt"]) {
      const r = ind[lib];
      if (!r) continue;
      const ref = await serieReference(r);
      if (!ref) {
        comparaisons[ind.id][lib] = { erreur: "source injoignable" };
        continue;
      }
      comparaisons[ind.id][lib] = { source: ref.source, majSource: ref.maj, edition: ref.edition ?? null, ...comparer(ind, ref, lib) };
      /* échantillon : 30 pays, années repères et dernière année */
      for (const iso3 of ECH) {
        const d = BASE[ind.id].fiches.get(iso3);
        const src = ref.valeurs.get(iso3);
        const ys = new Set([2000, 2010, 2015, 2020, 2023, 2024, 2025, ...Object.keys(d?.data ?? {}).map(Number).filter((y) => y >= 2000)]);
        for (const y of [...ys].sort()) {
          const v = d?.data?.[y];
          const sv = src?.get(y);
          if (v === undefined && sv === undefined) continue;
          const w = sv === undefined ? undefined : r.versDatlas(sv);
          let e = "";
          if (v !== undefined && w !== undefined) e = ind.ecartRelatif === false ? (v - w).toFixed(3) + " pt" : (((v - w) / Math.abs(w || 1)) * 100).toFixed(3) + " %";
          echantillon.push({ indicateur: ind.id, reference: lib, source: ref.source, groupe: ECH_GRANDS.includes(iso3) ? "20 plus grandes" : "petit pays", pays: iso3, annee: y, datlas: v ?? "", source_valeur: w ?? "", ecart: e, nature_source: ref.source.startsWith("FMI") && y >= ANNEE_COURANTE ? "projection" : ref.source.startsWith("FMI") && y === ANNEE_COURANTE - 1 ? "estimation probable" : "" });
        }
      }
    }
  }

  /* Socle démographique vs WDI (qui reprend WPP 2024) */
  comparaisons.demographie = {};
  const parIso = new Map(Object.values(DEMO.pays).map((p) => [p.iso3, p]));
  for (const [col, code] of [["population", "SP.POP.TOTL"], ["birth_rate", "SP.DYN.CBRT.IN"], ["death_rate", "SP.DYN.CDRT.IN"], ["net_migration", "SM.POP.NETM"]]) {
    const ref = await serieReference({ type: "wb", code });
    if (!ref) continue;
    const ci = DEMO.colonnes.indexOf(col);
    const ec = [];
    let n = 0;
    let sup = 0;
    for (const [iso3, p] of parIso) {
      const src = ref.valeurs.get(iso3);
      if (!src) continue;
      DEMO.annees.forEach((y, yi) => {
        const v = p.series[ci]?.[yi];
        const w = src.get(y);
        if (v == null || w === undefined) return;
        n++;
        const e = col === "net_migration" ? Math.abs(v - w) / Math.max(Math.abs(w), 1000) : Math.abs(v - w) / Math.max(Math.abs(w), 1e-9);
        ec.push(e);
        if (e > 0.1 && y <= 2023) {
          sup++;
          if (sup <= 60) anomalie("mineure", "ecart-source-officielle", { indicateur: `socle-demographie/${col}`, pays: iso3, annee: y, valeur: v, reference: w, message: `vs ${ref.source} : ${(e * 100).toFixed(1)} %` });
        }
      });
    }
    ec.sort((a, b) => a - b);
    comparaisons.demographie[col] = { source: ref.source, majSource: ref.maj, comparees: n, ecartMedian: ec[Math.floor(ec.length / 2)] ?? null, ecartP90: ec[Math.floor(ec.length * 0.9)] ?? null, sup10_jusqua2023: sup };
  }

  /* Taux de change codés en dur vs FMI IFS via WDI (PA.NUS.FCRF) */
  {
    const fx = await serieReference({ type: "wb", code: "PA.NUS.FCRF" });
    const res = {};
    if (fx) {
      const emu = fx.valeurs.get("EMU");
      const chn = fx.valeurs.get("CHN");
      const ec1 = [];
      for (const [y, v] of Object.entries(enDur.tauxChange.USD_PAR_EUR ?? {})) if (emu?.get(+y)) ec1.push({ y: +y, datlas: v, wdi: 1 / emu.get(+y), ecartPct: +(((v - 1 / emu.get(+y)) / (1 / emu.get(+y))) * 100).toFixed(3) });
      const ec2 = [];
      for (const [y, v] of Object.entries(enDur.tauxChange.CNY_PAR_USD ?? {})) if (chn?.get(+y)) ec2.push({ y: +y, datlas: v, wdi: chn.get(+y), ecartPct: +(((v - chn.get(+y)) / chn.get(+y)) * 100).toFixed(3) });
      res.USD_PAR_EUR = { comparees: ec1.length, ecartMaxPct: Math.max(...ec1.map((e) => Math.abs(e.ecartPct))), derniereWDI: emu ? Math.max(...emu.keys()) : null };
      res.CNY_PAR_USD = { comparees: ec2.length, ecartMaxPct: Math.max(...ec2.map((e) => Math.abs(e.ecartPct))), derniereWDI: chn ? Math.max(...chn.keys()) : null, pires: ec2.sort((a, b) => Math.abs(b.ecartPct) - Math.abs(a.ecartPct)).slice(0, 5) };
      for (const [k, r] of Object.entries(res)) if (r.ecartMaxPct > 2) anomalie("mineure", "ecart-source-officielle", { indicateur: `tauxChange/${k}`, fichier: "src/data/finance/tauxChange.ts", message: `écart max ${r.ecartMaxPct} % vs WDI PA.NUS.FCRF (source déclarée : BRI, écarts de méthode possibles)` });
    }
    comparaisons.tauxChange = res;
  }

  /* Accroissement mondial réel vs constante POPULATION_PAR_AN */
  {
    const pop = await serieReference({ type: "wb", code: "SP.POP.TOTL" });
    const w = pop?.valeurs.get("WLD");
    if (w?.get(2024) && w?.get(2023)) comparaisons.populationParAn = { constante: enDur.POPULATION_PAR_AN, wdi_2023_2024: w.get(2024) - w.get(2023), wdi_2024_2025: w.get(2025) ? w.get(2025) - w.get(2024) : null };
  }

  /* Articles « dette » vs Eurostat (Maastricht, fin d'année) */
  {
    const md = await serieReference({ type: "eurostat", jeu: "gov_10dd_edpt1", filtres: { na_item: "GD", sector: "S13", unit: "MIO_EUR" } });
    const pc = await serieReference({ type: "eurostat", jeu: "gov_10dd_edpt1", filtres: { na_item: "GD", sector: "S13", unit: "PC_GDP" } });
    const iso = { allemagne: "DEU", italie: "ITA", espagne: "ESP", france: "FRA" };
    comparaisons.articlesDette = {};
    for (const [p, o] of Object.entries(enDur.articlesDette)) {
      const l = [];
      for (const pt of o.points) {
        const m = md?.valeurs.get(iso[p])?.get(pt.annee);
        const r = pc?.valeurs.get(iso[p])?.get(pt.annee);
        if (m === undefined) continue;
        const e1 = ((pt.md - m / 1000) / (m / 1000)) * 100;
        const e2 = r === undefined ? null : pt.ratio - r;
        l.push({ annee: pt.annee, article_md: pt.md, eurostat_md: m / 1000, ecartPct: +e1.toFixed(2), article_ratio: pt.ratio, eurostat_ratio: r ?? null, ecartPt: e2 === null ? null : +e2.toFixed(2) });
        if (Math.abs(e1) > 2 || Math.abs(e2 ?? 0) > 1) anomalie("mineure", "ecart-source-officielle", { indicateur: `article-dette/${p}`, fichier: o.fichier, pays: iso[p], annee: pt.annee, valeur: pt.md, reference: m / 1000, message: `montant ${e1.toFixed(1)} %, ratio ${e2?.toFixed(1)} pt vs Eurostat gov_10dd_edpt1 (périmètre/millésime à vérifier)` });
      }
      comparaisons.articlesDette[p] = l;
    }
  }

  /* Fraîcheur des sources (y compris pour les indicateurs absents de DATLAS) */
  const meta = await D.fmiMeta();
  distant.fraicheur.fmi = Object.fromEntries(["NGDPD", "NGDP_RPCH", "NGDPDPC", "PCPIPCH", "LUR", "GGXWDG_NGDP", "GGXCNL_NGDP", "LP"].map((c) => [c, { edition: meta[c]?.source, maj: meta[c]?.["last-modified"] }]));
  distant.fraicheur.wb = {};
  for (const code of ["NY.GDP.MKTP.KD.ZG", "SP.DYN.LE00.IN", "SP.DYN.TFRT.IN", "SP.DYN.IMRT.IN", "SH.XPD.CHEX.GD.ZS", "SE.XPD.TOTL.GD.ZS", "EG.USE.PCAP.KG.OE", "EN.GHG.CO2.PC.CE.AR5", "GC.NLD.TOTL.GD.ZS", "SM.POP.TOTL"]) {
    const j = await D.getJSON(`https://api.worldbank.org/v2/country/WLD;FRA;USA/indicator/${code}?format=json&mrv=1&per_page=10`);
    distant.fraicheur.wb[code] = { maj: j?.[0]?.lastupdated ?? null, derniere: j?.[1] ? Math.max(...j[1].map((o) => Number(o.date))) : null, libelle: j?.[1]?.[0]?.indicator?.value ?? null };
  }
  distant.fraicheur.faostat = await D.faostatCatalogue();
  distant.fraicheur.wpp = await D.wppEditions();
  distant.fraicheur.oms = { WHOSIS_000001_FRA: await D.ghoDerniereAnnee("WHOSIS_000001") };
  distant.fraicheur.oit = { UNE_DEAP_SEX_AGE_RT_A_FRA: await D.iloDerniereAnnee("UNE_DEAP_SEX_AGE_RT_A") };
  distant.fraicheur.eurostat = Object.fromEntries(Object.entries(distant.eurostat).map(([k, v]) => [k, v?.maj ?? null]));
  for (const [k, v] of Object.entries(distant.wb)) distant.fraicheur.wb[k] = { ...(distant.fraicheur.wb[k] ?? {}), maj: v?.maj ?? null };

  /* Obsolescence : la source publie une mise à jour postérieure à l'import */
  for (const ind of REGISTRE) {
    const c = comparaisons[ind.id]?.ref;
    if (!c || c.erreur) continue;
    const imp = stats[ind.id].misAJour;
    if (c.majSource && imp && c.majSource.slice(0, 10) > imp && ind.fiabilite === "A" && (c.comparees - c.identiques > 0 || c.nouvellesSource > 0)) {
      anomalie("majeure", "obsolete", { indicateur: ind.id, fichier: `data/${ind.chemin}`, message: `import du ${imp} (données data/countries du ${lire("data/catalogue-indicateurs.json")[Object.keys(VERS).find((k) => VERS[k] === ind.id)]?.misAJour ?? "?"}) ; ${c.source} mise à jour le ${c.majSource} : ${c.comparees - c.identiques} valeurs révisées, ${c.nouvellesSource} nouvelles valeurs disponibles` });
    }
    if (c.paysSourcePlusRecente > 0 && ind.fiabilite !== "A") {
      anomalie("majeure", "obsolete", { indicateur: ind.id, fichier: `data/${ind.chemin}`, message: `${c.paysSourcePlusRecente} pays ont une année plus récente à la source (${c.source}, jusqu'à ${c.derniereSource})` });
    }
  }
}

/* ═══ 8. ÉCRITURE ════════════════════════════════════════════════════════ */
fs.mkdirSync(SORTIE, { recursive: true });
const esc = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (lignes) => lignes.map((l) => l.map(esc).join(";")).join("\n") + "\n";

const compteAnomalies = (pred) => ANOMALIES.filter(pred).length;
const lignes = [[
  "indicateur", "categorie", "fichiers", "source_declaree", "code_serie", "source_recommandee", "unite", "nature",
  "nb_pays", "nb_valeurs", "premiere_annee", "derniere_annee_datlas", "derniere_annee_source", "maj_source", "date_import_datlas",
  "date_audit", "pays_avec_annee_plus_recente_a_la_source", "valeurs_comparees", "identiques", "ecart_median", "ecart_p90", "ecarts_sup_seuil",
  "anomalies_critiques", "anomalies_majeures", "anomalies_mineures", "fiabilite", "licence",
]];
for (const ind of REGISTRE) {
  const s = stats[ind.id];
  const c = comparaisons[ind.id]?.ref ?? {};
  const fmt = (x) => (x == null ? "" : c.unite === "points" ? `${x.toFixed(2)} pt` : `${(x * 100).toFixed(2)} %`);
  lignes.push([
    ind.libelle, ind.chemin.split("/").slice(0, 2).join("/"), `data/${ind.chemin}/*.json`, s.source, ind.code, ind.recommande, ind.unite, ind.nature,
    s.pays, s.valeurs, s.premiere, s.derniere, c.derniereSource ?? "", c.majSource ?? "", s.misAJour, AUJOURDHUI,
    c.paysSourcePlusRecente ?? "", c.comparees ?? "", c.identiques ?? "", fmt(c.ecartMedian), fmt(c.ecartP90), c.sup10 ?? "",
    compteAnomalies((a) => a.indicateur === ind.id && a.gravite === "critique"),
    compteAnomalies((a) => a.indicateur === ind.id && a.gravite === "majeure"),
    compteAnomalies((a) => a.indicateur === ind.id && a.gravite === "mineure"),
    ind.fiabilite, ind.licence,
  ]);
}
const LIC_WPP = "CC BY 3.0 IGO (ONU)";
for (const col of DEMO.colonnes) {
  const s = statsDemo[col];
  const src = DEMO.sources[col]?.source ?? "";
  const cause = col.endsWith("_annual") && !["births_annual", "deaths_annual"].includes(col);
  const c = comparaisons.demographie?.[col];
  lignes.push([
    `Démographie · ${DEMO.sources[col]?.libelle ?? col}`, "demographie (socle)", "src/data/demographie/genere/socle-demographie.json", src,
    DEMO.sources[col]?.indicateur ?? col,
    cause ? "IHME GBD 2023 (1990-2023) ou OMS Global Health Estimates ; aucune extrapolation au-delà de la dernière année publiée" : "ONU WPP 2024 (dernière édition en ligne) ; marquer 2024+ comme projection",
    col.includes("rate") ? "pour 1000" : "personnes", cause ? "mesure GBD 1990-2019 + modèle DATLAS 2020-2026" : "estimation WPP ≤ 2023, projection 2024-2026",
    s.pays, s.valeurs, s.premiere, s.derniere, cause ? "2023 (GBD 2023)" : "2023 estim. / 2100 proj. (WPP 2024)", "", DEMO.genereLe, AUJOURDHUI,
    "", c?.comparees ?? "", "", c?.ecartMedian != null ? `${(c.ecartMedian * 100).toFixed(2)} %` : "", c?.ecartP90 != null ? `${(c.ecartP90 * 100).toFixed(2)} %` : "", c?.sup10_jusqua2023 ?? "",
    compteAnomalies((a) => a.indicateur === `socle-demographie/${col}` && a.gravite === "critique"),
    compteAnomalies((a) => a.indicateur === `socle-demographie/${col}` && a.gravite === "majeure"),
    compteAnomalies((a) => a.indicateur === `socle-demographie/${col}` && a.gravite === "mineure"),
    cause ? "C" : "B", cause ? "IHME : non commercial" : LIC_WPP,
  ]);
}
lignes.push([
  "Ressources agricoles (FAOSTAT QCL : surface, production, rendement)", "ressources", "public/ressources/*.json (+ src/data/ressources/rapports)",
  "FAOSTAT, Crops and livestock products (QCL)", "QCL, items/éléments FAO", "FAOSTAT QCL (inchangé)", "ha, t, kg/ha", "observation + estimations FAO (flags E, I, X)",
  statsFAO.zones, statsFAO.valeurs, statsFAO.premiere, statsFAO.derniere, "2024", distant.fraicheur.faostat?.QCL?.maj ?? "", "2026-11-03", AUJOURDHUI,
  "", "", "", "", "", "", compteAnomalies((a) => a.indicateur.startsWith("ressources/") && a.gravite === "critique"),
  compteAnomalies((a) => a.indicateur.startsWith("ressources/") && a.gravite === "majeure"), compteAnomalies((a) => a.indicateur.startsWith("ressources/") && a.gravite === "mineure"),
  "A", "CC BY 4.0 (FAO, bases statistiques) — à confirmer",
]);
lignes.push([
  "Conflits : chiffres clés (morts, déplacés, frappes…)", "politique/conflits", "src/data/conflits/*.json, data/sources/conflits/*",
  "Compilation manuelle (presse, Wikipédia, ONU, ONG)", "aucun", "UCDP GED / ACLED pour les décès ; HCR / IDMC pour les déplacés ; OCHA", "hétérogène", "observé / estimé / revendiqué",
  statsConflits.dossiers, statsConflits.chiffres, "", statsConflits.dateCompilation, "", "", statsConflits.dateCompilation, AUJOURDHUI, "", "", "", "", "", "",
  0, 0, statsConflits.sansUrl, "C", "variable (faits ; textes de presse protégés ; Wikipédia CC BY-SA)",
]);
lignes.push([
  "Taux de change USD/EUR et CNY/USD (moyennes annuelles)", "finance", "src/data/finance/tauxChange.ts", "BRI (taux bilatéraux)", "BIS XRU", "BRI ou FMI IFS (via WDI PA.NUS.FCRF)", "devise", "observation",
  2, Object.keys(enDur.tauxChange.USD_PAR_EUR ?? {}).length + Object.keys(enDur.tauxChange.CNY_PAR_USD ?? {}).length, 1957, 2026,
  comparaisons.tauxChange?.CNY_PAR_USD?.derniereWDI ?? "", distant.wb["PA.NUS.FCRF"]?.maj ?? "", "", AUJOURDHUI, "", "", "", "",
  comparaisons.tauxChange?.CNY_PAR_USD ? `max ${comparaisons.tauxChange.CNY_PAR_USD.ecartMaxPct} % (CNY) / ${comparaisons.tauxChange.USD_PAR_EUR.ecartMaxPct} % (EUR)` : "", "", 0, 0, 0, "B", "BRI : réutilisation avec citation",
]);
for (const [p, o] of Object.entries(enDur.articlesDette)) {
  const c = comparaisons.articlesDette?.[p] ?? [];
  lignes.push([
    `Article dette ${p} : dette publique (Md EUR, % PIB)`, "articles", o.fichier, "Bundesbank / Banca d'Italia / Banco de España / INSEE / Eurostat (selon chiffre)", "par chiffre",
    "Eurostat gov_10dd_edpt1 (annuel) et gov_10q_ggdebt (trimestriel)", "MD_EUR, PCT", "observation", 1, o.points.length,
    o.points[0]?.annee ?? "", o.points.at(-1)?.annee ?? "", "", distant.eurostat[`gov_10dd_edpt1:${JSON.stringify({ na_item: "GD", sector: "S13", unit: "MIO_EUR" })}`]?.maj ?? "", "", AUJOURDHUI, "",
    c.length, c.filter((x) => Math.abs(x.ecartPct) < 0.05).length, c.length ? `${c.map((x) => Math.abs(x.ecartPct)).sort((a, b) => a - b)[Math.floor(c.length / 2)]} %` : "", "", c.filter((x) => Math.abs(x.ecartPct) > 2).length,
    0, 0, compteAnomalies((a) => a.indicateur === `article-dette/${p}`), "A", "Eurostat : CC BY 4.0",
  ]);
}
/* Indicateurs demandés mais absents de DATLAS */
const ABSENTS = [
  ["Croissance du PIB réel (%)", "NY.GDP.MKTP.KD.ZG", "WDI NY.GDP.MKTP.KD.ZG ; FMI WEO NGDP_RPCH (projections marquées)"],
  ["Espérance de vie à la naissance", "SP.DYN.LE00.IN", "ONU WPP 2024 (via WDI SP.DYN.LE00.IN) ; OMS GHO WHOSIS_000001"],
  ["Indice synthétique de fécondité", "SP.DYN.TFRT.IN", "ONU WPP 2024 (via WDI SP.DYN.TFRT.IN)"],
  ["Mortalité infantile", "SP.DYN.IMRT.IN", "UN IGME (via WDI SP.DYN.IMRT.IN)"],
  ["Dépenses de santé (% PIB)", "SH.XPD.CHEX.GD.ZS", "OMS GHED (via WDI SH.XPD.CHEX.GD.ZS)"],
  ["Dépenses d'éducation (% PIB)", "SE.XPD.TOTL.GD.ZS", "UNESCO UIS (via WDI SE.XPD.TOTL.GD.ZS)"],
  ["Consommation d'énergie par habitant", "EG.USE.PCAP.KG.OE", "AIE / Energy Institute ; OWID energy"],
  ["Émissions de CO2 par habitant", "EN.GHG.CO2.PC.CE.AR5", "EDGAR (via WDI EN.GHG.CO2.PC.CE.AR5) ; Global Carbon Project"],
  ["Solde budgétaire public (% PIB)", "GGXCNL_NGDP", "FMI WEO GGXCNL_NGDP ; Eurostat gov_10dd_edpt1 B9"],
  ["Stock de migrants internationaux", "SM.POP.TOTL", "ONU DESA International Migrant Stock"],
];
for (const [lib, code, rec] of ABSENTS) {
  const f = distant.fraicheur.wb?.[code] ?? (code === "GGXCNL_NGDP" ? { derniere: "", maj: distant.fraicheur.fmi?.GGXCNL_NGDP?.maj } : {});
  lignes.push([lib, "absent", "—", "absent de DATLAS", "—", rec, "", "", 0, 0, "", "", f.derniere ?? "", f.maj ?? "", "", AUJOURDHUI, "", "", "", "", "", "", 0, 0, 0, "—", ""]);
}
fs.writeFileSync(path.join(SORTIE, "inventaire.csv"), "﻿" + csv(lignes));

const ech = [["indicateur", "reference", "source", "groupe", "pays", "annee", "datlas", "source_valeur_unite_datlas", "ecart", "nature_source"]];
for (const e of echantillon) ech.push([e.indicateur, e.reference, e.source, e.groupe, e.pays, e.annee, e.datlas, e.source_valeur, e.ecart, e.nature_source]);
if (echantillon.length) fs.writeFileSync(path.join(SORTIE, "echantillon.csv"), "﻿" + csv(ech));

const parGravite = {};
const parType = {};
for (const a of ANOMALIES) {
  parGravite[a.gravite] = (parGravite[a.gravite] ?? 0) + 1;
  const k = `${a.gravite} · ${a.type}`;
  parType[k] = (parType[k] ?? 0) + 1;
}
const rapport = {
  genereLe: new Date().toISOString(),
  script: "scripts/audit-donnees/auditer.mjs",
  horsLigne: HORS_LIGNE,
  resume: { anomalies: ANOMALIES.length, parGravite, parType },
  echantillon: { grandes: ECH_GRANDS, petits: ECH_PETITS },
  statistiques: { indicateurs: stats, demographie: statsDemo, ressources: statsFAO, conflits: statsConflits, enDur: { articles: enDur.articles, POPULATION_PAR_AN: enDur.POPULATION_PAR_AN } },
  coherence,
  comparaisons,
  fraicheur: distant.fraicheur,
  journalAPI: D.journal(),
  anomalies: ANOMALIES,
};
fs.writeFileSync(path.join(SORTIE, "rapport-anomalies.json"), JSON.stringify(rapport, null, 1) + "\n");

console.log(`\nAudit écrit dans ${path.relative(RACINE, SORTIE)}/`);
console.log(`  ${REGISTRE.length} indicateurs de data/, ${DEMO.colonnes.length} colonnes démographiques, ${statsFAO.produits} produits FAO`);
console.log(`  anomalies : ${JSON.stringify(parGravite)}`);
for (const [k, v] of Object.entries(parType).sort((a, b) => b[1] - a[1])) console.log(`    ${String(v).padStart(6)}  ${k}`);

if (STAGING && !HORS_LIGNE) {
  await preparerStaging({ RACINE, REGISTRE, BASE, REF, estPays, serieReference, AUJOURDHUI, ANNEE_COURANTE });
}
