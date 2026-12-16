#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   IMPORTEUR IMF PORTWATCH — transits mensuels par passage maritime (chokepoint)

   Usage :  node scripts/flux/importer-portwatch.mjs [--depuis 2019] [--essais 30]
   Derrière un proxy HTTP(S) (variable HTTPS_PROXY), Node ≥ 22.21 : préfixer par NODE_USE_ENV_PROXY=1.

   Source : FMI (IMF) PortWatch, « Daily Chokepoint Transit Calls and Trade Volume Estimates »,
   service ArcGIS FeatureServer public (sans clé) :
     https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0
   Page de présentation : https://portwatch.imf.org/pages/cb5856222a5b4105adc6ee7e880a1730
   Méthode PortWatch : comptages de transits à partir des signaux AIS (satellites), par type de navire ;
   « capacity » = estimation PortWatch du port en lourd (tonnes métriques) des navires en transit.
   Ce sont des OBSERVATIONS AIS agrégées (nombre de passages) et des ESTIMATIONS (capacité).

   Une seule requête statistique (somme et nombre de jours par passage × année × mois) limite la
   consommation du quota ArcGIS (6 000 unités/minute, partagé entre tous les utilisateurs du service).
   En cas d'erreur 429, l'importeur attend 65 s et réessaie (au plus --essais fois, 30 par défaut).

   Sortie : src/app/lab/passages-maritimes/donnees/portwatch-mensuel.json
   Le fichier contient la date de récupération, l'URL exacte et la date de dernière modification du jeu.
   Aucune dépendance (Node ≥ 18, fetch natif).
   ═══════════════════════════════════════════════════════════════════════════ */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = resolve(RACINE, "src/app/lab/passages-maritimes/donnees/portwatch-mensuel.json");
const SERVICE = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0";

const arg = (nom, defaut) => {
  const i = process.argv.indexOf(nom);
  return i > 0 ? process.argv[i + 1] : defaut;
};
const DEPUIS = Number(arg("--depuis", "2019"));
const ESSAIS = Number(arg("--essais", "30"));

const CHAMPS = ["n_total", "n_tanker", "n_container", "n_dry_bulk", "n_general_cargo", "n_roro", "n_cargo",
  "capacity", "capacity_tanker", "capacity_container", "capacity_dry_bulk"];

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function requete(url) {
  for (let essai = 1; essai <= ESSAIS; essai++) {
    let texte = "";
    try {
      const res = await fetch(url, { headers: { "User-Agent": "datlas-lab-import/1.0" }, signal: AbortSignal.timeout(90000) });
      texte = await res.text();
      const json = JSON.parse(texte);
      if (json.error) throw new Error(`ArcGIS ${json.error.code} : ${json.error.message}`);
      return json;
    } catch (e) {
      const quota = /429|Too many|unavailable/i.test(String(e) + texte);
      console.error(`Essai ${essai}/${ESSAIS} échoué : ${String(e).slice(0, 160)}`);
      if (essai === ESSAIS) throw e;
      await attendre(quota ? 65000 : 10000);
    }
  }
}

async function main() {
  const meta = await requete(SERVICE + "?f=json");
  const derniereModif = meta?.editingInfo?.dataLastEditDate ? new Date(meta.editingInfo.dataLastEditDate).toISOString() : null;

  const stats = [
    ...CHAMPS.map((c) => ({ statisticType: "sum", onStatisticField: c, outStatisticFieldName: c })),
    { statisticType: "count", onStatisticField: "ObjectId", outStatisticFieldName: "jours" },
    { statisticType: "max", onStatisticField: "date", outStatisticFieldName: "dernier_jour" },
  ];
  const params = new URLSearchParams({
    where: `year >= ${DEPUIS}`,
    outStatistics: JSON.stringify(stats),
    groupByFieldsForStatistics: "portid,portname,year,month",
    orderByFields: "portid,year,month",
    f: "json",
  });
  const url = `${SERVICE}/query?${params}`;
  const lignes = [];
  // Pagination : maxRecordCount = 10 000 ; ~ 28 passages × 12 mois × 8 ans < 3 000 lignes.
  const json = await requete(url);
  for (const f of json.features ?? []) lignes.push(f.attributes);
  if (!lignes.length) throw new Error("Réponse vide : aucun fichier écrit.");

  const passages = {};
  for (const l of lignes) {
    const p = (passages[l.portid] ??= { portid: l.portid, nom: l.portname, mois: [] });
    const mois = { periode: `${l.year}-${String(l.month).padStart(2, "0")}`, jours: l.jours };
    for (const c of CHAMPS) mois[c] = l[c] == null ? null : Math.round(l[c]);
    // Moyennes journalières (observations AIS) : somme du mois / nombre de jours publiés.
    mois.navires_par_jour = l.n_total == null || !l.jours ? null : Math.round((l.n_total / l.jours) * 10) / 10;
    mois.dernier_jour = l.dernier_jour ? new Date(l.dernier_jour).toISOString().slice(0, 10) : null;
    p.mois.push(mois);
  }

  const sortie = {
    source: "IMF PortWatch — Daily Chokepoint Transit Calls and Trade Volume Estimates (FMI / Université d'Oxford, données AIS)",
    url_service: SERVICE,
    url_requete: url,
    page: "https://portwatch.imf.org/pages/cb5856222a5b4105adc6ee7e880a1730",
    recupere_le: new Date().toISOString(),
    derniere_modification_jeu: derniereModif,
    unites: {
      n_total: "nombre de transits (navires) dans le mois",
      navires_par_jour: "moyenne journalière de transits sur les jours publiés du mois",
      capacity: "port en lourd estimé des navires en transit, tonnes métriques (estimation PortWatch)",
    },
    nature: "observation (comptages AIS) ; capacité = estimation",
    avertissement: "Les comptages AIS peuvent sous-estimer le trafic lorsque des navires coupent leur transpondeur. Le dernier mois peut être incomplet (voir « jours »).",
    passages: Object.values(passages),
  };
  mkdirSync(dirname(SORTIE), { recursive: true });
  writeFileSync(SORTIE, JSON.stringify(sortie, null, 1) + "\n");
  console.log(`Écrit ${SORTIE} : ${Object.keys(passages).length} passages, ${lignes.length} mois.`);
}

main().catch((e) => {
  console.error("Échec de l'import PortWatch :", e.message);
  process.exit(1);
});
