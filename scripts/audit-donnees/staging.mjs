/* ═══════════════════════════════════════════════════════════════════════════
   AUDIT DES DONNÉES · PRÉPARATION DES CORRECTIONS (STAGING)

   Écrit dans docs/pilotage/staging/donnees/ des fichiers au format de data/,
   jamais dans data/. Rien n'est supprimé : une valeur DATLAS absente à la
   source est conservée ; une série saisie à la main remplacée par une série
   officielle passe dans `autres_sources`, avec sa source.

   Deux lots :
     actualisation-wdi/    les 4 séries Banque mondiale, révisées et
                           complétées d'après l'API du jour (nouvelle forme
                           ET ancienne forme data/countries, car
                           scripts/base/migrer.mjs reconstruit la première
                           depuis la seconde).
     remplacement-saisies/ les séries saisies à la main, remplacées par la
                           série officielle de référence (observations ≤ N-1).

   Chaque changement est journalisé dans changements.csv ; LISEZ-MOI.md
   résume et liste les plus gros écarts.
   ═══════════════════════════════════════════════════════════════════════════ */

import fs from "node:fs";
import path from "node:path";

const LOTS_SAISIES = {
  "dette-sur-pib": {
    note: "FMI, World Economic Outlook : dette brute des administrations publiques (GGXWDG_NGDP). Seules les années ≤ N-1 sont reprises ; la dernière (N-1) est une estimation FMI pour une partie des pays. Les projections (N et suivantes) ne sont pas reprises.",
  },
  "taux-chomage": {
    note: "Banque mondiale WDI SL.UEM.TOTL.ZS : estimations modélisées de l'OIT (ILOEST), 15 ans et plus, définition BIT. Pour l'UE, Eurostat une_rt_a donne la mesure d'enquête.",
  },
  "nombre-habitants": {
    note: "Banque mondiale WDI SP.POP.TOTL (ONU WPP 2024 et instituts nationaux), population au milieu de l'année, convertie en millions (÷ 1 000 000, sans arrondi).",
  },
  "population-active": {
    note: "Banque mondiale WDI SL.TLF.TOTL.IN : main-d'œuvre totale, 15 ans et plus, estimations modélisées de l'OIT, convertie en millions. Le libellé « 15-64 ans » de l'indicateur ne correspond ni à l'ancienne saisie ni à cette série : à corriger.",
    libelle: "Population active (main-d'œuvre, 15 ans et plus)",
  },
  exportations: { note: "Banque mondiale WDI NE.EXP.GNFS.CD (USD courants), converti en milliards (÷ 1e9, sans arrondi)." },
  importations: { note: "Banque mondiale WDI NE.IMP.GNFS.CD (USD courants), converti en milliards (÷ 1e9, sans arrondi)." },
  "dette-montant": {
    note: "Eurostat gov_10dd_edpt1 : dette brute consolidée des administrations publiques (Maastricht, S13, GD), millions d'euros convertis en milliards. Pays de l'UE/EEE seulement ; les autres pays gardent l'ancienne série.",
  },
};

export async function preparerStaging({ RACINE, REGISTRE, BASE, REF, estPays, serieReference, AUJOURDHUI, ANNEE_COURANTE }) {
  const RACINE_ST = path.join(RACINE, "docs/pilotage/staging/donnees");
  fs.mkdirSync(RACINE_ST, { recursive: true });
  /* les deux lots sont entièrement régénérés à chaque passage (fichiers produits par ce script seulement) */
  for (const lot of ["actualisation-wdi", "remplacement-saisies"]) fs.rmSync(path.join(RACINE_ST, lot), { recursive: true, force: true });
  const journal = [["lot", "fichier", "pays", "annee", "operation", "ancienne_valeur", "nouvelle_valeur", "ecart", "source", "code_serie", "maj_source", "date_recuperation", "nature"]];
  const bilan = {};
  const ecrire = (rel, obj) => {
    const f = path.join(RACINE_ST, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(obj, null, 2) + "\n");
  };
  const ecart = (a, b, pct) => (pct ? `${(b - a).toFixed(3)} pt` : a === 0 ? "" : `${(((b - a) / Math.abs(a)) * 100).toFixed(3)} %`);
  const metaIndicateur = (ind, fiches, sources, libelle) => {
    const annees = new Set();
    let n = 0;
    for (const f of fiches.values()) {
      const k = Object.keys(f.data);
      k.forEach((y) => annees.add(Number(y)));
      if (k.length) n++;
    }
    const m = { ...BASE[ind.id].meta };
    m.sources = [...sources];
    m.annees = [...annees].sort((a, b) => a - b);
    m.paysCouverts = n;
    m.misAJour = AUJOURDHUI;
    if (libelle) m.libelle = libelle;
    return m;
  };

  /* ═══ Lot 1 : actualisation des séries WDI ═══════════════════════════ */
  const LOT1 = "actualisation-wdi";
  const VERS_ANCIEN = { "pib-total": "pib", "pib-par-habitant": "pib_par_habitant", "balance-commerciale": "balance_commerciale", inflation: "inflation" };
  const anciennes = new Map(); // ISO3 → fiche data/countries modifiée
  for (const ind of REGISTRE.filter((i) => i.fiabilite === "A" && i.ref?.type === "wb")) {
    const ref = await serieReference(ind.ref);
    if (!ref) continue;
    const b = (bilan[`${LOT1}/${ind.id}`] = { fichiers: 0, revisions: 0, ajouts: 0, conservees: 0, nouveauxPays: 0 });
    const toutes = new Map(BASE[ind.id].fiches);
    for (const iso3 of ref.valeurs.keys()) {
      if (estPays(iso3) && !toutes.has(iso3)) toutes.set(iso3, null);
    }
    const modifiees = new Map();
    for (const [iso3, ancienne] of toutes) {
      const src = ref.valeurs.get(iso3);
      if (!src) continue;
      const data = { ...(ancienne?.data ?? {}) };
      let change = false;
      const rel = `${LOT1}/data/${ind.chemin}/${iso3}.json`;
      for (const [y, v] of [...src].sort((a, c) => a[0] - c[0])) {
        if (y > ANNEE_COURANTE - 1) continue;
        const k = String(y);
        if (!(k in data)) {
          data[k] = v;
          change = true;
          b.ajouts++;
          journal.push([LOT1, rel, iso3, y, "ajout", "", v, "", ref.source, ind.ref.code, ref.maj, AUJOURDHUI, "observation (WDI)"]);
        } else if (Math.abs(data[k] - v) > (ind.unite === "PCT" ? 1e-6 : 1e-9 * Math.abs(v))) {
          /* tolérance : le bruit de représentation (< 1e-6 point, < 1e-9 relatif) n'est pas une révision */
          journal.push([LOT1, rel, iso3, y, "revision", data[k], v, ecart(data[k], v, ind.unite === "PCT"), ref.source, ind.ref.code, ref.maj, AUJOURDHUI, "observation (WDI)"]);
          data[k] = v;
          change = true;
          b.revisions++;
        }
      }
      for (const k of Object.keys(ancienne?.data ?? {})) {
        if (!src.has(Number(k))) {
          b.conservees++;
          journal.push([LOT1, rel, iso3, k, "conservee-absente-a-la-source", ancienne.data[k], ancienne.data[k], "", ref.source, ind.ref.code, ref.maj, AUJOURDHUI, "à vérifier"]);
        }
      }
      if (!change) continue;
      if (!ancienne) b.nouveauxPays++;
      const tri = {};
      for (const k of Object.keys(data).sort()) tri[k] = data[k];
      const sortie = {
        country: iso3, indicator: BASE[ind.id].meta.indicateur, unit: ind.unite, source: ancienne?.source ?? `Banque mondiale · WDI (${ind.ref.code})`,
        name: REF[iso3]?.nom ?? null, iso2: REF[iso3]?.iso2 ?? null, data: tri,
      };
      const notes = [...(ancienne?.notes ?? []), `Actualisé d'après l'API Banque mondiale (WDI mis à jour le ${ref.maj}), récupéré le ${AUJOURDHUI}. Révisions et ajouts listés dans docs/pilotage/staging/donnees/changements.csv.`];
      sortie.notes = notes;
      if (ancienne?.autres_sources) sortie.autres_sources = ancienne.autres_sources;
      ecrire(rel, sortie);
      modifiees.set(iso3, sortie);
      b.fichiers++;
      /* ancienne forme */
      const cle = VERS_ANCIEN[ind.id];
      const fAncien = path.join(RACINE, "data/countries", `${iso3}.json`);
      let a = anciennes.get(iso3);
      if (!a) {
        a = fs.existsSync(fAncien) ? JSON.parse(fs.readFileSync(fAncien, "utf8")) : { iso3, iso2: REF[iso3]?.iso2 ?? null, nom: REF[iso3]?.nom ?? null, indicateurs: {} };
        anciennes.set(iso3, a);
      }
      const bloc = a.indicateurs[cle] ?? { libelle: BASE[ind.id].meta.libelle, unite: ind.unite === "PCT" ? "%" : ind.unite, source: sortie.source, valeurs: {} };
      bloc.valeurs = tri;
      a.indicateurs[cle] = bloc;
    }
    const fiches = new Map(BASE[ind.id].fiches);
    for (const [i, s] of modifiees) fiches.set(i, s);
    ecrire(`${LOT1}/data/${ind.chemin}/_indicateur.json`, metaIndicateur(ind, fiches, BASE[ind.id].meta.sources));
  }
  for (const [iso3, a] of anciennes) ecrire(`${LOT1}/data/countries/${iso3}.json`, a);
  bilan[`${LOT1}/data-countries`] = { fichiers: anciennes.size };

  /* ═══ Lot 2 : remplacement des saisies par la série officielle ═══════ */
  const LOT2 = "remplacement-saisies";
  for (const ind of REGISTRE.filter((i) => LOTS_SAISIES[i.id] && i.ref)) {
    const ref = await serieReference(ind.ref);
    if (!ref) continue;
    const conf = LOTS_SAISIES[ind.id];
    const b = (bilan[`${LOT2}/${ind.id}`] = { fichiers: 0, valeursRemplacees: 0, ajouts: 0, paysNonCouverts: 0, nouveauxPays: 0, ecartsSup10: 0 });
    const toutes = new Map(BASE[ind.id].fiches);
    for (const iso3 of ref.valeurs.keys()) if (estPays(iso3) && !toutes.has(iso3)) toutes.set(iso3, null);
    const fiches = new Map(BASE[ind.id].fiches);
    for (const [iso3, ancienne] of toutes) {
      const src = ref.valeurs.get(iso3);
      const rel = `${LOT2}/data/${ind.chemin}/${iso3}.json`;
      const ys = src ? [...src.keys()].filter((y) => y <= ANNEE_COURANTE - 1).sort((a, c) => a - c) : [];
      if (!ys.length) {
        if (ancienne) {
          b.paysNonCouverts++;
          journal.push([LOT2, `data/${ind.chemin}/${iso3}.json`, iso3, "", "inchange-non-couvert-par-la-source", "", "", "", ref.source, ind.ref.code, ref.maj, AUJOURDHUI, ""]);
        }
        continue;
      }
      const data = {};
      for (const y of ys) data[String(y)] = ind.ref.versDatlas(src.get(y));
      let n = 0;
      for (const [k, v] of Object.entries(ancienne?.data ?? {})) {
        if (k in data) {
          b.valeursRemplacees++;
          const pct = ind.unite === "PCT";
          const e = pct ? Math.abs(data[k] - v) : Math.abs(data[k] - v) / Math.abs(data[k] || 1);
          if (e > (pct ? 5 : 0.1)) b.ecartsSup10++;
          journal.push([LOT2, rel, iso3, k, "remplacement", v, data[k], ecart(v, data[k], pct), ref.source, ind.ref.code, ref.maj, AUJOURDHUI, Number(k) === ANNEE_COURANTE - 1 && ref.source.startsWith("FMI") ? "estimation probable (FMI, année N-1)" : "observation / estimation modélisée selon la source"]);
        } else {
          n++;
          journal.push([LOT2, rel, iso3, k, "conservee-dans-autres_sources-seulement", v, "", "", ref.source, ind.ref.code, ref.maj, AUJOURDHUI, "année absente de la source"]);
        }
      }
      const ajoutes = Object.keys(data).filter((k) => !(k in (ancienne?.data ?? {}))).length;
      b.ajouts += ajoutes;
      journal.push([LOT2, rel, iso3, `${ys[0]}-${ys.at(-1)}`, "ajout-groupe", "", `${ajoutes} valeurs`, "", ref.source, ind.ref.code, ref.maj, AUJOURDHUI, "série officielle complète"]);
      if (!ancienne) b.nouveauxPays++;
      const autres = [];
      if (ancienne && Object.keys(ancienne.data).length) autres.push({ source: ancienne.source, unit: ancienne.unit, data: ancienne.data, note: "Ancienne série principale (saisie manuelle), conservée telle quelle." });
      autres.push(...(ancienne?.autres_sources ?? []));
      const sortie = {
        country: iso3, indicator: BASE[ind.id].meta.indicateur, unit: ind.unite, source: ref.source,
        name: REF[iso3]?.nom ?? null, iso2: REF[iso3]?.iso2 ?? null, data,
        notes: [...(ancienne?.notes ?? []), `${conf.note} Mise à jour de la source : ${ref.maj ?? "?"}. Récupéré le ${AUJOURDHUI}.`],
      };
      if (autres.length) sortie.autres_sources = autres;
      ecrire(rel, sortie);
      fiches.set(iso3, sortie);
      b.fichiers++;
    }
    const sources = new Set([...fiches.values()].map((f) => f.source));
    ecrire(`${LOT2}/data/${ind.chemin}/_indicateur.json`, metaIndicateur(ind, fiches, sources, conf.libelle));
  }

  /* ═══ Journal et LISEZ-MOI ═══════════════════════════════════════════ */
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  fs.writeFileSync(path.join(RACINE_ST, "changements.csv"), "﻿" + journal.map((l) => l.map(esc).join(";")).join("\n") + "\n");
  fs.writeFileSync(path.join(RACINE_ST, "bilan.json"), JSON.stringify({ genereLe: new Date().toISOString(), bilan }, null, 2) + "\n");

  const grosEcarts = (lot, n) =>
    journal
      .filter((l) => l[0] === lot && (l[4] === "revision" || l[4] === "remplacement"))
      .map((l) => ({ l, e: Math.abs(parseFloat(l[7]) || 0) }))
      .sort((a, b) => b.e - a.e)
      .slice(0, n)
      .map(({ l }) => `| ${l[1].split("/data/")[1] ?? l[1]} | ${l[3]} | ${l[5]} | ${l[6]} | ${l[7]} | ${l[8]} |`);

  const md = [];
  md.push("# Staging — corrections et actualisations proposées (NON APPLIQUÉES)");
  md.push("");
  md.push(`Généré le ${AUJOURDHUI} par \`node scripts/audit-donnees/auditer.mjs --staging\` (agent n°2, audit du socle de données).`);
  md.push("Rien ici n'est appliqué à `data/`. Application soumise à la validation du fondateur (charte, règle 6).");
  md.push("");
  md.push("## Structure");
  md.push("");
  md.push("- `actualisation-wdi/data/…` : PIB, PIB/hab., balance extérieure, inflation : révisions et années ajoutées d'après l'API Banque mondiale du jour. Les valeurs DATLAS absentes à la source sont **conservées**. Les fichiers `data/countries/` correspondants sont aussi fournis, car `scripts/base/migrer.mjs` reconstruit la nouvelle forme depuis l'ancienne : appliquer l'un sans l'autre serait écrasé au prochain `base:migrer`.");
  md.push("- `remplacement-saisies/data/…` : séries saisies à la main (dette/PIB, chômage, population, population active, exportations, importations, montant de la dette UE) remplacées par la série officielle. L'ancienne série devient `autres_sources[0]` (rien n'est perdu).");
  md.push("- `changements.csv` : **chaque** changement (lot, fichier, pays, année, opération, ancienne valeur, nouvelle valeur, écart, source, code de série, date de mise à jour de la source, date de récupération, nature).");
  md.push("- `bilan.json` : comptes par lot et par indicateur.");
  md.push("");
  md.push("## Bilan");
  md.push("");
  md.push("| Lot / indicateur | Bilan |");
  md.push("|---|---|");
  for (const [k, v] of Object.entries(bilan)) md.push(`| ${k} | ${Object.entries(v).map(([a, b]) => `${a} : ${b}`).join(" · ")} |`);
  md.push("");
  md.push("## Lot 1 : les 40 plus fortes révisions WDI");
  md.push("");
  md.push("| Fichier | Année | Ancienne | Nouvelle | Écart | Source |");
  md.push("|---|---|---|---|---|---|");
  md.push(...grosEcarts(LOT1, 40));
  md.push("");
  md.push("## Lot 2 : les 60 plus forts écarts saisie → série officielle");
  md.push("");
  md.push("| Fichier | Année | Ancienne (saisie) | Nouvelle (officielle) | Écart | Source |");
  md.push("|---|---|---|---|---|---|");
  md.push(...grosEcarts(LOT2, 60));
  md.push("");
  md.push("## Non préparé (décision ou source manquante)");
  md.push("");
  md.push("- `economie/emploi/age-retraite` : aucune série officielle mondiale homogène ; OCDE *Pensions at a Glance* (âge normal, hommes/femmes) pour 38 pays. Décision du fondateur sur la définition affichée.");
  md.push("- `economie/entreprises/nombre-entreprises` : aucune source vérifiable ; proposer le retrait de l'affichage ou une source par zone (Eurostat, OCDE). Rien n'est supprimé ici.");
  md.push("- `dette-montant` hors UE : nécessite FMI WEO GGXWDG (monnaie nationale) × taux de change ; conversion à documenter avant toute proposition.");
  md.push("- Socle démographique : WPP 2024 reste la dernière édition en ligne (sondage des fichiers WPP2026 : HTTP 404). Pas de changement de valeurs ; seul l'étiquetage « projection » des années 2024-2026 est requis (code, hors périmètre données).");
  md.push("");
  md.push("## Procédure d'application (après validation)");
  md.push("");
  md.push("1. Copier `actualisation-wdi/data/countries/*.json` puis `actualisation-wdi/data/economie/**` dans `data/` (ou rejouer l'import depuis l'API).");
  md.push("2. Pour le lot 2, choisir indicateur par indicateur ; copier les fichiers retenus.");
  md.push("3. `npm run base:verifier` (adapter : il compare à data/countries et aux .ts historiques), `npm run base:cache`, `npm run base:socle`, `npm run donnees:socle`.");
  md.push("4. Relancer `node scripts/audit-donnees/auditer.mjs` : les écarts à la source doivent tomber à zéro pour les indicateurs appliqués.");
  fs.writeFileSync(path.join(RACINE_ST, "LISEZ-MOI.md"), md.join("\n") + "\n");
  console.log(`\nStaging écrit dans docs/pilotage/staging/donnees/ (${journal.length - 1} lignes de journal)`);
  for (const [k, v] of Object.entries(bilan)) console.log(`  ${k}: ${JSON.stringify(v)}`);
}
