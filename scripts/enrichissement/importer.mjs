#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   ENRICHISSEMENT DE LA BASE — IMPORT EN PRÉPARATION (agent n°3)

   Usage :
     NODE_USE_ENV_PROXY=1 node scripts/enrichissement/importer.mjs [--seul=<id>[,<id>]] [--simulation]

   Ce script n'écrit JAMAIS dans data/. Il produit, dans
     docs/pilotage/staging/enrichissement/data/<catégorie>/<sous-catégorie>/<indicateur>/
   des fichiers <ISO3>.json et un _indicateur.json au format exact de data/ (voir data/README.md),
   plus un rapport docs/pilotage/staging/enrichissement/rapport-import.json.
   La promotion vers data/ est une décision de l'agent principal après contrôle qualité.

   Règles appliquées (data/README.md, docs/pilotage/CHARTE-AGENTS.md) :
   - une absence reste une absence : une valeur nulle ou manquante n'a pas de clé, jamais 0 ;
   - aucune interpolation, aucun arrondi : la valeur de la source est écrite telle quelle ;
   - jointure sur ISO3 ; un pays (non agrégat) absent de data/referentiel-pays.json ARRÊTE l'import ;
   - les années de projection sont listées à part (champ « annees_projection ») et jamais confondues
     avec les observations ;
   - chaque fichier porte sa source exacte (organisme, jeu, code de série, URL, date de récupération).

   Node ≥ 22, sans dépendance. Derrière un proxy, lancer avec NODE_USE_ENV_PROXY=1.
   ═══════════════════════════════════════════════════════════════════════════ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = path.join(RACINE, "docs/pilotage/staging/enrichissement");
const REFERENTIEL = JSON.parse(fs.readFileSync(path.join(RACINE, "data/referentiel-pays.json"), "utf8"));
const AUJOURDHUI = new Date().toISOString().slice(0, 10);

const ARGS = process.argv.slice(2);
const SIMULATION = ARGS.includes("--simulation");
const SEUL = (ARGS.find((a) => a.startsWith("--seul=")) ?? "").slice(7).split(",").filter(Boolean);

/* Le FMI publie deux codes qui ne sont pas des ISO3 : correspondance explicite, rien d'autre. */
const FMI_VERS_ISO3 = { UVK: "XKX", WBG: "PSE" };

/* ── Le registre des imports préparés ─────────────────────────────────────── */
const REGISTRE = [
  {
    id: "solde-budgetaire",
    chemin: "economie/finances-publiques/solde-budgetaire",
    code: "FISCAL_BALANCE",
    unite: "PCT",
    libelle: "Solde budgétaire des administrations publiques (capacité / besoin de financement), % du PIB",
    fournisseur: "fmi",
    serie: "GGXCNL_NGDP",
    url: "https://www.imf.org/external/datamapper/GGXCNL_NGDP",
    licence:
      "Conditions FMI « Copyright and Usage » : réutilisation libre des données publiées avec citation de la source ; " +
      "toute réutilisation COMMERCIALE suppose une autorisation (copyright@imf.org). Décision fondateur requise.",
    notes: [
      "Solde = recettes moins dépenses des administrations publiques (toutes administrations), en % du PIB. Négatif = déficit.",
      "Définitions nationales harmonisées par le FMI (SFP 2014) ; certains pays ne couvrent que l'administration centrale (voir les notes pays de la base WEO).",
    ],
  },
  {
    id: "indice-fecondite",
    chemin: "demographie/natalite/indice-fecondite",
    code: "FERTILITY_RATE",
    unite: "ENFANTS_PAR_FEMME",
    libelle: "Indice synthétique de fécondité (enfants par femme)",
    fournisseur: "bm",
    serie: "SP.DYN.TFRT.IN",
    url: "https://data.worldbank.org/indicator/SP.DYN.TFRT.IN",
    licence: "Banque mondiale WDI : CC BY 4.0 (source primaire ONU, World Population Prospects).",
    notes: [
      "Source primaire : ONU, World Population Prospects (estimations), complétée par les instituts nationaux et Eurostat ; diffusée par la Banque mondiale.",
      "Les valeurs sont des estimations démographiques (modèle WPP), pas des comptages d'état civil. Seuil de remplacement ≈ 2,1 enfants par femme.",
    ],
  },
  {
    id: "esperance-vie",
    chemin: "demographie/mortalite/esperance-vie",
    code: "LIFE_EXPECTANCY",
    unite: "ANNEES",
    libelle: "Espérance de vie à la naissance (deux sexes)",
    fournisseur: "bm",
    serie: "SP.DYN.LE00.IN",
    url: "https://data.worldbank.org/indicator/SP.DYN.LE00.IN",
    licence: "Banque mondiale WDI : CC BY 4.0 (source primaire ONU, World Population Prospects).",
    notes: [
      "Espérance de vie « du moment » : années que vivrait un nouveau-né si la mortalité par âge de l'année restait constante. Ce n'est pas une prévision de durée de vie.",
      "Source primaire : ONU, World Population Prospects (estimations) ; diffusée par la Banque mondiale.",
    ],
  },
  {
    id: "co2-par-habitant",
    chemin: "environnement/emissions/co2-par-habitant",
    code: "CO2_PER_CAPITA",
    unite: "T_CO2_HAB",
    libelle: "Émissions de CO2 par habitant, hors UTCATF (tonnes)",
    fournisseur: "bm",
    serie: "EN.GHG.CO2.PC.CE.AR5",
    url: "https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5",
    licence: "Banque mondiale WDI : CC BY 4.0 ; source primaire EDGAR (JRC, Commission européenne), CC BY 4.0.",
    notes: [
      "Émissions territoriales (production), hors usage des terres, changement d'affectation des terres et foresterie (UTCATF/LULUCF). Les émissions importées (consommation) ne sont pas comptées.",
      "Source primaire : EDGAR Community GHG Database (JRC/IEA) ; diffusée par la Banque mondiale. Modèle d'inventaire, révisé à chaque édition.",
    ],
    /* EDGAR n'estime pas séparément certains micro-territoires : la Banque mondiale publie alors une série de zéros
       ou de valeurs résiduelles (< 0,01 t/hab, ex. Nauru, Tuvalu, Mariannes du Nord). Ce n'est pas une mesure :
       ces séries sont écartées et nommées dans le rapport, plutôt qu'écrites comme des zéros. */
    exclureSiMaximumInferieurA: 0.01,
  },
];

/* ── Réseau ───────────────────────────────────────────────────────────────── */
async function lireJson(url, essais = 4) {
  let derniere;
  for (let i = 0; i < essais; i++) {
    try {
      const r = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "datlas-enrichissement/1.0" },
        signal: AbortSignal.timeout(180_000),
      });
      const t = await r.text();
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return JSON.parse(t);
    } catch (e) {
      derniere = e;
      await new Promise((ok) => setTimeout(ok, 3000 * (i + 1)));
    }
  }
  throw new Error(`échec ${url} : ${derniere?.message}`);
}

/* ── Banque mondiale (API v2, WDI = source 2) ─────────────────────────────── */
let agregatsBM;
async function agregatsBanqueMondiale() {
  if (agregatsBM) return agregatsBM;
  const j = await lireJson("https://api.worldbank.org/v2/country?format=json&per_page=400");
  agregatsBM = new Set(j[1].filter((c) => c.region?.value === "Aggregates").map((c) => c.id));
  return agregatsBM;
}

async function lireBanqueMondiale(ind) {
  const agregats = await agregatsBanqueMondiale();
  const url = `https://api.worldbank.org/v2/country/all/indicator/${ind.serie}?format=json&per_page=20000&date=1960:2026&source=2`;
  const j = await lireJson(url);
  if (!Array.isArray(j) || !Array.isArray(j[1])) throw new Error(`réponse inattendue pour ${ind.serie}`);
  if (j[0].pages > 1) throw new Error(`${ind.serie} : réponse paginée (${j[0].pages} pages), augmenter per_page`);
  const pays = new Map();
  const inconnus = new Set();
  const misAJourSource = j[0].lastupdated;
  for (const l of j[1]) {
    const iso3 = l.countryiso3code;
    if (!iso3 || agregats.has(iso3)) continue;
    if (!REFERENTIEL[iso3]) { inconnus.add(`${iso3} (${l.country.value})`); continue; }
    if (l.value === null || l.value === undefined || l.value === "") continue; // absence : pas de clé
    if (!pays.has(iso3)) pays.set(iso3, {});
    pays.get(iso3)[l.date] = l.value;
  }
  return {
    pays, inconnus,
    source: `Banque mondiale · WDI (${ind.serie})`,
    edition: `WDI, mise à jour du ${misAJourSource}`,
    urlApi: url,
    projectionDes: null,
  };
}

/* ── FMI DataMapper (WEO) ─────────────────────────────────────────────────── */
async function lireFmi(ind) {
  const base = "https://www.imf.org/external/datamapper/api/v1";
  const [meta, groupes, regions, valeurs] = [
    await lireJson(`${base}/indicators`), // le point d'accès /indicators/<code> renvoie les valeurs, pas les métadonnées
    await lireJson(`${base}/groups`),
    await lireJson(`${base}/regions`),
    await lireJson(`${base}/${ind.serie}`),
  ];
  const m = meta.indicators?.[ind.serie];
  if (!m) throw new Error(`métadonnées FMI absentes pour ${ind.serie}`);
  // « World Economic Outlook (October 2026) » → édition 2026 : l'année de l'édition et les suivantes sont projetées.
  const annee = Number((m.source ?? "").match(/(19|20)\d{2}/)?.[0]);
  if (!annee) throw new Error(`édition WEO illisible : ${m.source}`);
  const nonPays = new Set([...Object.keys(groupes.groups ?? {}), ...Object.keys(regions.regions ?? {})]);
  const pays = new Map();
  const inconnus = new Set();
  for (const [code, serie] of Object.entries(valeurs.values?.[ind.serie] ?? {})) {
    if (nonPays.has(code)) continue;
    const iso3 = FMI_VERS_ISO3[code] ?? code;
    if (!REFERENTIEL[iso3]) { inconnus.add(code); continue; }
    const d = {};
    for (const [a, v] of Object.entries(serie)) if (v !== null && v !== undefined && v !== "") d[a] = v;
    if (Object.keys(d).length) pays.set(iso3, d);
  }
  return {
    pays, inconnus,
    source: `FMI · ${m.source} (${ind.serie})`,
    edition: m.source,
    urlApi: `${base}/${ind.serie}`,
    projectionDes: annee,
    noteProjection:
      `Les années ${annee} et suivantes sont des PROJECTIONS du FMI (édition ${m.source}), listées dans « annees_projection ». ` +
      `Les dernières années antérieures peuvent être des estimations des services du FMI : la limite pays par pays ` +
      `(« Estimates start after ») figure dans la base WEO complète (data.imf.org), pas dans l'API DataMapper.`,
  };
}

/* ── Écriture ─────────────────────────────────────────────────────────────── */
function ecrire(ind, lu) {
  const dossier = path.join(SORTIE, "data", ind.chemin);
  const annees = new Set();
  const anneesProj = new Set();
  let valeurs = 0;
  for (const [iso3, data] of [...lu.pays].sort()) {
    const triees = {};
    for (const a of Object.keys(data).sort()) { triees[a] = data[a]; annees.add(Number(a)); }
    const proj = lu.projectionDes ? Object.keys(triees).filter((a) => Number(a) >= lu.projectionDes).map(Number) : [];
    proj.forEach((a) => anneesProj.add(a));
    const notes = [...ind.notes];
    if (lu.noteProjection && proj.length) notes.push(lu.noteProjection);
    const f = {
      country: iso3,
      indicator: ind.code,
      unit: ind.unite,
      source: lu.source,
      name: REFERENTIEL[iso3].nom,
      iso2: REFERENTIEL[iso3].iso2,
      data: triees,
      notes,
    };
    if (proj.length) f.annees_projection = proj;
    valeurs += Object.keys(triees).length;
    if (!SIMULATION) {
      fs.mkdirSync(dossier, { recursive: true });
      fs.writeFileSync(path.join(dossier, `${iso3}.json`), JSON.stringify(f, null, 2) + "\n");
    }
  }
  const fiche = {
    indicateur: ind.code,
    libelle: ind.libelle,
    unite: ind.unite,
    categorie: ind.chemin.split("/").slice(0, -1).join("/"),
    chemin: `data/${ind.chemin}`,
    sources: [lu.source],
    annees: [...annees].sort((a, b) => a - b),
    paysCouverts: lu.pays.size,
    misAJour: AUJOURDHUI,
    // Champs propres à la préparation (à conserver ou non lors de la promotion) :
    serie: ind.serie,
    url: ind.url,
    urlApi: lu.urlApi,
    edition: lu.edition,
    recupereLe: AUJOURDHUI,
    licence: ind.licence,
  };
  if (anneesProj.size) fiche.anneesProjection = [...anneesProj].sort((a, b) => a - b);
  if (!SIMULATION) {
    fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, "_indicateur.json"), JSON.stringify(fiche, null, 2) + "\n");
  }
  return { chemin: ind.chemin, serie: ind.serie, pays: lu.pays.size, valeurs, annees: [fiche.annees[0], fiche.annees.at(-1)], anneesProjection: fiche.anneesProjection ?? [] };
}

/* ── Programme ────────────────────────────────────────────────────────────── */
const choisis = REGISTRE.filter((i) => !SEUL.length || SEUL.includes(i.id));
if (!choisis.length) { console.error(`aucun indicateur ne correspond à --seul=${SEUL.join(",")}`); process.exit(2); }

const rapport = { genereLe: new Date().toISOString(), simulation: SIMULATION, indicateurs: [] };
let erreur = false;
for (const ind of choisis) {
  process.stdout.write(`${ind.id.padEnd(20)} ${ind.serie.padEnd(22)} `);
  const lu = ind.fournisseur === "fmi" ? await lireFmi(ind) : await lireBanqueMondiale(ind);
  if (lu.inconnus.size) {
    // Règle de la base : un pays absent du référentiel arrête l'import et se fait nommer.
    console.log(`ARRÊT — codes hors référentiel : ${[...lu.inconnus].join(", ")}`);
    rapport.indicateurs.push({ id: ind.id, arret: true, horsReferentiel: [...lu.inconnus] });
    erreur = true;
    continue;
  }
  const ecartes = [];
  if (ind.exclureSiMaximumInferieurA !== undefined) {
    for (const [iso3, d] of lu.pays) {
      if (Math.max(...Object.values(d)) < ind.exclureSiMaximumInferieurA) { ecartes.push(iso3); lu.pays.delete(iso3); }
    }
  }
  const r = ecrire(ind, lu);
  if (ecartes.length) { r.ecartes = ecartes; r.motifEcart = `série entièrement inférieure à ${ind.exclureSiMaximumInferieurA} ${ind.unite} : absence codée par la source, non écrite`; }
  rapport.indicateurs.push({ id: ind.id, ...r });
  console.log(`${String(r.pays).padStart(4)} pays ${String(r.valeurs).padStart(6)} valeurs  ${r.annees.join("-")}` +
    (r.anneesProjection.length ? `  (projections ${r.anneesProjection[0]}-${r.anneesProjection.at(-1)})` : "") +
    (r.ecartes ? `  écartés : ${r.ecartes.join(" ")}` : ""));
}
if (!SIMULATION) {
  fs.mkdirSync(SORTIE, { recursive: true });
  fs.writeFileSync(path.join(SORTIE, "rapport-import.json"), JSON.stringify(rapport, null, 2) + "\n");
}
console.log(SIMULATION ? "\nSIMULATION : rien n'a été écrit." : `\nÉcrit dans ${path.relative(RACINE, SORTIE)}/ (data/ n'est pas touché).`);
process.exit(erreur ? 1 : 0);
