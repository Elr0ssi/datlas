#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   EMPREINTE DE PRÉSERVATION — agent n°9 (contrôle qualité)

   Photographie ce qui ne doit jamais disparaître du site, puis compare une
   photographie plus récente à la référence. Aucune dépendance : Node seul
   (fs, path, crypto, child_process pour `git`).

   Usage
     node scripts/controle-preservation/empreinte.mjs
         → écrit docs/pilotage/qa/empreinte-reference.json
     node scripts/controle-preservation/empreinte.mjs --sortie autre.json
         → écrit la photographie ailleurs
     node scripts/controle-preservation/empreinte.mjs --comparer docs/pilotage/qa/empreinte-reference.json
         → compare l'état courant à la référence (n'écrit rien, sauf --rapport)
       options : --rapport fichier.json   (écrit le détail des écarts)
                 --strict                 (une modification compte aussi comme échec)
                 --max N                  (nombre d'exemples affichés par catégorie, 15 par défaut)

   Codes de sortie
     0  rien n'a disparu (des ajouts ou des modifications peuvent exister)
     1  au moins une suppression (route, onglet, redirection, fichier suivi,
        fichier de données, série, paire pays-année, entité)
        — ou, avec --strict, au moins une modification
     2  erreur d'usage ou de lecture

   Ce qui est photographié
     · routes        : pages, routes API et fichiers spéciaux sous src/app
     · menus         : onglets de la barre, de la barre mobile et du pied de page
                       (src/components/concept/pieces.tsx), et l'ensemble des liens
                       internes écrits en dur dans src/ (href="/…", href: "/…")
     · redirections  : next.config.ts (source → destination)
     · git           : `git ls-files -s` (chemin + empreinte de blob)
     · données       : data/ (référence), et en complément src/data, public/ressources,
                       public/data-generated, cache/. Pour chaque dossier : nombre de
                       fichiers et sha256 global. Pour chaque fichier : sha256 et blob git.
                       Pour chaque série : nombre de paires (pays, année) non nulles,
                       années présentes et empreinte des valeurs. Totaux par indicateur.
   La comparaison fine (quelle paire a changé de valeur) relit l'ancienne version
   d'un fichier dans la base d'objets git grâce à l'empreinte de blob mémorisée.
   ═══════════════════════════════════════════════════════════════════════════ */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SORTIE_DEFAUT = "docs/pilotage/qa/empreinte-reference.json";
const RACINES_DONNEES = ["data", "src/data", "public/ressources", "public/data-generated", "cache"];
const VERSION_FORMAT = 1;

/* ─── utilitaires ─────────────────────────────────────────────────────────── */

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const court = (s) => sha256(s).slice(0, 16);
const blobGit = (buf) => createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
const rel = (abs) => path.relative(RACINE, abs).split(path.sep).join("/");

function git(args, opts = {}) {
  try {
    return execFileSync("git", args, { cwd: RACINE, maxBuffer: 512 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], ...opts });
  } catch {
    return null;
  }
}

function lister(dirAbs) {
  const out = [];
  if (!fs.existsSync(dirAbs)) return out;
  const pile = [dirAbs];
  while (pile.length) {
    const d = pile.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) pile.push(p);
      else if (e.isFile()) out.push(p);
    }
  }
  return out.sort();
}

const nonNul = (v) => v !== null && v !== undefined && v !== "" && !(typeof v === "number" && Number.isNaN(v));

/** Années → « 1960-2025,2027 » (ou liste brute si les clés ne sont pas des entiers). */
function compacter(cles) {
  if (!cles.length) return "";
  if (!cles.every((c) => /^-?\d+$/.test(c))) return [...cles].sort().join(",");
  const n = [...new Set(cles.map(Number))].sort((a, b) => a - b);
  const plages = [];
  let debut = n[0], prec = n[0];
  for (let i = 1; i <= n.length; i++) {
    if (i < n.length && n[i] === prec + 1) { prec = n[i]; continue; }
    plages.push(debut === prec ? `${debut}` : `${debut}-${prec}`);
    if (i < n.length) debut = prec = n[i];
  }
  return plages.join(",");
}
function decompacter(s) {
  if (!s) return [];
  const out = [];
  for (const morceau of s.split(",")) {
    const m = /^(-?\d+)-(-?\d+)$/.exec(morceau);
    if (m) for (let a = +m[1]; a <= +m[2]; a++) out.push(String(a));
    else out.push(morceau);
  }
  return out;
}

/** Une série = un ensemble de paires clé → valeur (clés : années, ou « pays|année »). */
function resumerSerie(paires, avecAnnees) {
  const cles = Object.keys(paires).filter((k) => nonNul(paires[k])).sort();
  const canon = cles.map((k) => `${k}=${JSON.stringify(paires[k])}`).join("\n");
  const r = { n: cles.length, h: court(canon) };
  if (avecAnnees) r.annees = compacter(cles);
  else r.hc = court(cles.join("\n"));
  return r;
}

/* ─── lecture CSV (RFC 4180, sans dépendance) ─────────────────────────────── */

function lireCsv(texte) {
  if (texte.charCodeAt(0) === 0xfeff) texte = texte.slice(1);
  const lignes = [];
  let champ = "", ligne = [], guill = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (guill) {
      if (c === '"') {
        if (texte[i + 1] === '"') { champ += '"'; i++; } else guill = false;
      } else champ += c;
    } else if (c === '"') guill = true;
    else if (c === ",") { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texte[i + 1] === "\n") i++;
      ligne.push(champ); champ = "";
      if (ligne.length > 1 || ligne[0] !== "") lignes.push(ligne);
      ligne = [];
    } else champ += c;
  }
  if (champ !== "" || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  return lignes;
}

/* ─── extraction des séries d'un fichier ──────────────────────────────────── */
/* Renvoie { type, series: { cle: { indicateur, paires, avecAnnees } }, entites: { groupe: [ids] } } */

function extraire(relPath, buf) {
  const ext = path.extname(relPath).toLowerCase();
  const res = { type: "brut", series: {}, entites: {} };
  if (ext === ".csv") return extraireCsv(relPath, buf.toString("utf8"), res);
  if (ext !== ".json") return res;
  let d;
  try { d = JSON.parse(buf.toString("utf8")); } catch { res.type = "json-invalide"; return res; }

  // 1. Format « base » : data/<cat>/<sous-cat>/<indicateur>/<ISO3>.json
  if (d && typeof d === "object" && !Array.isArray(d) && d.data && typeof d.data === "object" && d.country) {
    res.type = "serie-pays";
    const ind = path.dirname(relPath);
    res.series[`${ind}|${d.country}|principale`] = { indicateur: ind, paires: d.data, avecAnnees: true };
    if (Array.isArray(d.autres_sources)) {
      const vus = {};
      for (const a of d.autres_sources) {
        if (!a || typeof a.data !== "object") continue;
        let k = `${ind}|${d.country}|autre:${a.source ?? "?"}`;
        vus[k] = (vus[k] ?? 0) + 1;
        if (vus[k] > 1) k += `#${vus[k]}`;
        res.series[k] = { indicateur: `${ind} (autres sources)`, paires: a.data, avecAnnees: true };
      }
    }
    return res;
  }
  // 2. Ancienne forme : data/countries/<ISO3>.json → indicateurs.<cle>.valeurs
  if (d && d.iso3 && d.indicateurs && typeof d.indicateurs === "object") {
    res.type = "fiche-pays";
    for (const [cle, ind] of Object.entries(d.indicateurs)) {
      if (ind && typeof ind.valeurs === "object") {
        res.series[`countries:${cle}|${d.iso3}`] = { indicateur: `countries:${cle}`, paires: ind.valeurs, avecAnnees: true };
      }
    }
    return res;
  }
  // 3. Document générique : on retient les entités (listes d'objets à id / iso3, clés d'un dictionnaire)
  res.type = "document";
  if (Array.isArray(d)) {
    res.entites["$"] = idsDe(d);
  } else if (d && typeof d === "object") {
    res.entites["$cles"] = Object.keys(d).sort();
    for (const [k, v] of Object.entries(d)) {
      if (Array.isArray(v) && v.length && typeof v[0] === "object") res.entites[k] = idsDe(v);
      else if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 20) res.entites[`${k}{}`] = Object.keys(v).sort();
    }
  }
  return res;
}

function idsDe(liste) {
  return liste.map((o, i) => (o && typeof o === "object" ? String(o.id ?? o.iso3 ?? o.code ?? o.slug ?? o.cle ?? `#${i}`) : `#${i}`)).sort();
}

function extraireCsv(relPath, texte, res) {
  const lignes = lireCsv(texte);
  if (!lignes.length) return res;
  const entete = lignes[0];
  const col = (n) => entete.indexOf(n);
  // FAOSTAT : une série par (Élément, Produit), paires (Area Code M49 | Year) → Value Unit
  if (col("Element") >= 0 && col("Item") >= 0 && col("Year") >= 0 && col("Value") >= 0) {
    res.type = "csv-faostat";
    const iA = col("Area Code (M49)") >= 0 ? col("Area Code (M49)") : col("Area");
    const iE = col("Element"), iI = col("Item"), iY = col("Year"), iV = col("Value"), iU = col("Unit");
    for (const l of lignes.slice(1)) {
      const ind = `faostat:${l[iE]}|${l[iI]}`;
      const k = `${relPath}|${l[iE]}|${l[iI]}`;
      const s = (res.series[k] ??= { indicateur: ind, paires: {}, avecAnnees: false });
      let cle = `${l[iA]}|${l[iY]}`;
      let n = 2;
      while (cle in s.paires) cle = `${l[iA]}|${l[iY]}#${n++}`;
      s.paires[cle] = l[iV] === "" ? null : `${l[iV]} ${iU >= 0 ? l[iU] : ""}`.trim();
    }
    return res;
  }
  // CSV générique : une série = le fichier, une paire = une ligne (clé = 1re colonne)
  res.type = "csv";
  const s = (res.series[`${relPath}|lignes`] = { indicateur: `csv:${relPath}`, paires: {}, avecAnnees: false });
  for (const l of lignes.slice(1)) {
    let cle = l[0] || "∅";
    let n = 2;
    while (cle in s.paires) cle = `${l[0]}#${n++}`;
    s.paires[cle] = l.join("\u001f");
  }
  return res;
}

/* ─── routes, menus, redirections ─────────────────────────────────────────── */

const SPECIAUX = {
  "sitemap.ts": "sitemap.xml", "robots.ts": "robots.txt", "manifest.ts": "manifest.webmanifest",
  "opengraph-image.tsx": "opengraph-image", "twitter-image.tsx": "twitter-image",
  "icon.svg": "icon.svg", "apple-icon.png": "apple-icon.png", "favicon.ico": "favicon.ico",
  "not-found.tsx": "(404)", "layout.tsx": "(layout)", "template.tsx": "(template)", "error.tsx": "(error)", "loading.tsx": "(loading)",
};

function routes() {
  const base = path.join(RACINE, "src/app");
  const pages = [], api = [], speciaux = [];
  for (const abs of lister(base)) {
    const r = path.relative(base, abs).split(path.sep);
    const nom = r.pop();
    const segs = r.filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith("@"));
    const url = "/" + segs.join("/");
    if (/^page\.(t|j)sx?$/.test(nom)) pages.push({ route: url, fichier: rel(abs), dynamique: /\[/.test(url) });
    else if (/^route\.(t|j)sx?$/.test(nom)) api.push({ route: url, fichier: rel(abs), dynamique: /\[/.test(url) });
    else if (SPECIAUX[nom]) speciaux.push({ route: `${url === "/" ? "" : url}/${SPECIAUX[nom]}`, fichier: rel(abs) });
  }
  const tri = (a, b) => a.route.localeCompare(b.route);
  return { pages: pages.sort(tri), api: api.sort(tri), speciaux: speciaux.sort(tri) };
}

function menus() {
  const out = { onglets: [], pied: [], liensInternes: [] };
  const fp = path.join(RACINE, "src/components/concept/pieces.tsx");
  if (fs.existsSync(fp)) {
    const t = fs.readFileSync(fp, "utf8");
    /* Un même onglet figure dans la barre de bureau et dans la barre mobile : on compte ses
       occurrences, pour qu'un retrait dans l'une seulement soit vu (« Test → /lab/… ×2 » devient « ×1 »). */
    const occ = new Map();
    for (const m of t.matchAll(/\{\s*label:\s*"([^"]+)",\s*href:\s*"([^"]+)"/g)) {
      const k = `${m[1]} → ${m[2]}`;
      occ.set(k, (occ.get(k) ?? 0) + 1);
    }
    for (const [k, n] of occ) out.onglets.push(`${k} ×${n}`);
    for (const m of t.matchAll(/\[\s*"([^"]+)",\s*"(\/[^"]*)"\s*\]/g)) out.pied.push(`${m[1]} → ${m[2]}`);
  }
  const liens = new Set();
  for (const abs of lister(path.join(RACINE, "src")).filter((f) => /\.(tsx?|jsx?)$/.test(f))) {
    const t = fs.readFileSync(abs, "utf8");
    for (const m of t.matchAll(/href(?:=|:\s*)\{?["'`](\/[^"'`$?#\s]*)/g)) liens.add(m[1]);
  }
  out.liensInternes = [...liens].sort();
  out.onglets.sort(); out.pied.sort();
  return out;
}

function redirections() {
  const fp = path.join(RACINE, "next.config.ts");
  if (!fs.existsSync(fp)) return [];
  const t = fs.readFileSync(fp, "utf8");
  return [...t.matchAll(/source:\s*"([^"]+)",\s*destination:\s*"([^"]+)",\s*permanent:\s*(true|false)/g)]
    .map((m) => ({ source: m[1], destination: m[2], permanent: m[3] === "true" }))
    .sort((a, b) => a.source.localeCompare(b.source));
}

function fichiersGit() {
  const o = git(["ls-files", "-s", "-z"]);
  if (!o) return null;
  const res = {};
  for (const ent of o.toString("utf8").split("\0")) {
    const m = /^\d+ ([0-9a-f]+) \d\t(.+)$/s.exec(ent);
    if (m) res[m[2]] = m[1];
  }
  return res;
}

/* ─── photographie complète ───────────────────────────────────────────────── */

function photographier() {
  const donnees = { dossiers: {}, fichiers: {}, series: {}, indicateurs: {}, entites: {} };
  for (const racine of RACINES_DONNEES) {
    for (const abs of lister(path.join(RACINE, racine))) {
      const r = rel(abs);
      const buf = fs.readFileSync(abs);
      const ex = extraire(r, buf);
      donnees.fichiers[r] = { sha256: sha256(buf), blob: blobGit(buf), octets: buf.length, type: ex.type, series: Object.keys(ex.series).length };
      for (const [k, s] of Object.entries(ex.series)) {
        const resume = resumerSerie(s.paires, s.avecAnnees);
        donnees.series[k] = { fichier: r, indicateur: s.indicateur, ...resume };
        const ind = (donnees.indicateurs[s.indicateur] ??= { series: 0, seriesNonVides: 0, paires: 0 });
        ind.series++; if (resume.n) ind.seriesNonVides++; ind.paires += resume.n;
      }
      for (const [g, ids] of Object.entries(ex.entites)) donnees.entites[`${r}#${g}`] = ids;
      // agrégats par dossier (chaque dossier englobe ses sous-dossiers)
      let d = path.posix.dirname(r);
      while (d && d !== ".") {
        const e = (donnees.dossiers[d] ??= { fichiers: 0, octets: 0, _l: [] });
        e.fichiers++; e.octets += buf.length; e._l.push(`${r} ${donnees.fichiers[r].sha256}`);
        d = path.posix.dirname(d);
      }
    }
  }
  for (const e of Object.values(donnees.dossiers)) { e.sha256 = sha256(e._l.sort().join("\n")); delete e._l; }
  const tri = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  donnees.dossiers = tri(donnees.dossiers); donnees.indicateurs = tri(donnees.indicateurs);

  const tete = git(["rev-parse", "HEAD"]);
  const branche = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  return {
    format: VERSION_FORMAT,
    genere: new Date().toISOString(),
    git: { commit: tete ? tete.toString().trim() : null, branche: branche ? branche.toString().trim() : null },
    node: process.version,
    racinesDonnees: RACINES_DONNEES,
    routes: routes(),
    menus: menus(),
    redirections: redirections(),
    fichiersSuivis: fichiersGit(),
    donnees,
  };
}

/* ─── comparaison ─────────────────────────────────────────────────────────── */

function comparer(ref, cur, max) {
  const sup = {}, mod = {}, ajout = {};
  const pousser = (o, cat, v) => (o[cat] ??= []).push(v);

  // routes / menus / redirections
  for (const t of ["pages", "api", "speciaux"]) {
    const a = new Set(ref.routes[t].map((r) => r.route)), b = new Set(cur.routes[t].map((r) => r.route));
    for (const r of a) if (!b.has(r)) pousser(sup, `routes.${t}`, r);
    for (const r of b) if (!a.has(r)) pousser(ajout, `routes.${t}`, r);
  }
  for (const t of ["onglets", "pied", "liensInternes"]) {
    const a = new Set(ref.menus[t]), b = new Set(cur.menus[t]);
    for (const r of a) if (!b.has(r)) pousser(sup, `menus.${t}`, r);
    for (const r of b) if (!a.has(r)) pousser(ajout, `menus.${t}`, r);
  }
  const redB = new Map(cur.redirections.map((r) => [r.source, r]));
  for (const r of ref.redirections) {
    const c = redB.get(r.source);
    if (!c) pousser(sup, "redirections", `${r.source} → ${r.destination}`);
    else if (c.destination !== r.destination || c.permanent !== r.permanent) pousser(mod, "redirections", `${r.source} : ${r.destination} (${r.permanent}) → ${c.destination} (${c.permanent})`);
  }
  const redA = new Set(ref.redirections.map((r) => r.source));
  for (const r of cur.redirections) if (!redA.has(r.source)) pousser(ajout, "redirections", `${r.source} → ${r.destination}`);

  // fichiers suivis par git : supprimés du suivi ou du disque, modifiés sur le disque
  if (ref.fichiersSuivis) {
    const cs = cur.fichiersSuivis ?? {};
    for (const [f, blob] of Object.entries(ref.fichiersSuivis)) {
      const abs = path.join(RACINE, f);
      if (!fs.existsSync(abs)) pousser(sup, "git.fichiers", `${f} (absent du disque)`);
      else if (!(f in cs)) pousser(sup, "git.fichiers", `${f} (retiré du suivi git)`);
      else if (blobGit(fs.readFileSync(abs)) !== blob) pousser(mod, "git.fichiers", f);
    }
    for (const f of Object.keys(cs)) if (!(f in ref.fichiersSuivis)) pousser(ajout, "git.fichiers", f);
  }

  // données : fichiers
  const RF = ref.donnees.fichiers, CF = cur.donnees.fichiers;
  for (const [f, e] of Object.entries(RF)) {
    if (!CF[f]) pousser(sup, "donnees.fichiers", f);
    else if (CF[f].sha256 !== e.sha256) pousser(mod, "donnees.fichiers", f);
  }
  for (const f of Object.keys(CF)) if (!RF[f]) pousser(ajout, "donnees.fichiers", f);

  // données : séries et paires
  const RS = ref.donnees.series, CS = cur.donnees.series;
  const cacheAncien = new Map();
  const ancienneSerie = (cle, fichier) => {
    const blob = RF[fichier]?.blob;
    if (!blob) return null;
    if (!cacheAncien.has(blob)) {
      const o = git(["cat-file", "-p", blob]);
      cacheAncien.set(blob, o ? extraire(fichier, o).series : null);
    }
    return cacheAncien.get(blob)?.[cle] ?? null;
  };
  const nouvelleSerie = (cle, fichier) => {
    const abs = path.join(RACINE, fichier);
    if (!fs.existsSync(abs)) return null;
    return extraire(fichier, fs.readFileSync(abs)).series[cle] ?? null;
  };
  let pairesSupprimees = 0, pairesModifiees = 0;
  for (const [cle, s] of Object.entries(RS)) {
    const c = CS[cle];
    if (!c) {
      if (s.n > 0) { pousser(sup, "donnees.series", `${cle} (${s.n} paires)`); pairesSupprimees += s.n; }
      continue;
    }
    if (c.h === s.h) continue;
    // détail : années connues dans la référence, ou relecture de l'ancien blob
    const ancien = ancienneSerie(cle, s.fichier);
    const nouveau = nouvelleSerie(cle, c.fichier);
    if (ancien && nouveau) {
      for (const [k, v] of Object.entries(ancien.paires)) {
        if (!nonNul(v)) continue;
        const w = nouveau.paires[k];
        if (!nonNul(w)) { pairesSupprimees++; pousser(sup, "donnees.paires", `${cle} @ ${k} (valait ${JSON.stringify(v)})`); }
        else if (JSON.stringify(w) !== JSON.stringify(v)) { pairesModifiees++; pousser(mod, "donnees.paires", `${cle} @ ${k} : ${JSON.stringify(v)} → ${JSON.stringify(w)}`); }
      }
    } else if (s.annees !== undefined && c.annees !== undefined) {
      const b = new Set(decompacter(c.annees));
      const perdues = decompacter(s.annees).filter((a) => !b.has(a));
      for (const a of perdues) { pairesSupprimees++; pousser(sup, "donnees.paires", `${cle} @ ${a}`); }
      if (!perdues.length) pousser(mod, "donnees.series", `${cle} (valeurs modifiées, détail indisponible : ancien blob introuvable)`);
    } else if (c.n < s.n || c.hc !== s.hc) {
      pousser(sup, "donnees.series", `${cle} (clés changées ${s.n} → ${c.n} paires, détail indisponible)`);
    } else pousser(mod, "donnees.series", `${cle} (valeurs modifiées)`);
  }
  for (const cle of Object.keys(CS)) if (!RS[cle]) pousser(ajout, "donnees.series", cle);

  // entités des documents (conflits, pays, catalogue…)
  for (const [g, ids] of Object.entries(ref.donnees.entites)) {
    const c = cur.donnees.entites[g];
    if (!c) { if (ids.length) pousser(sup, "donnees.entites", `${g} (groupe entier, ${ids.length})`); continue; }
    const b = new Set(c);
    for (const id of ids) if (!b.has(id)) pousser(sup, "donnees.entites", `${g} : ${id}`);
  }

  // totaux par indicateur
  const bilanIndicateurs = [];
  for (const [ind, e] of Object.entries(ref.donnees.indicateurs)) {
    const c = cur.donnees.indicateurs[ind] ?? { paires: 0, series: 0 };
    if (c.paires !== e.paires || c.series !== e.series) bilanIndicateurs.push(`${ind} : ${e.series} séries/${e.paires} paires → ${c.series}/${c.paires}`);
  }

  return { sup, mod, ajout, pairesSupprimees, pairesModifiees, bilanIndicateurs, max };
}

function afficher(r) {
  const total = (o) => Object.values(o).reduce((s, l) => s + l.length, 0);
  const bloc = (titre, o) => {
    console.log(`\n${titre} : ${total(o)}`);
    for (const [cat, l] of Object.entries(o)) {
      console.log(`  ${cat} : ${l.length}`);
      for (const v of l.slice(0, r.max)) console.log(`    - ${v}`);
      if (l.length > r.max) console.log(`    … et ${l.length - r.max} de plus`);
    }
  };
  bloc("SUPPRESSIONS", r.sup);
  bloc("MODIFICATIONS", r.mod);
  console.log(`\nAJOUTS : ${total(r.ajout)}`);
  for (const [cat, l] of Object.entries(r.ajout)) console.log(`  ${cat} : ${l.length}`);
  if (r.bilanIndicateurs.length) {
    console.log("\nINDICATEURS DONT LES TOTAUX ONT CHANGÉ :");
    for (const l of r.bilanIndicateurs.slice(0, r.max * 4)) console.log(`  - ${l}`);
  }
  console.log(`\nPaires (pays, année) supprimées : ${r.pairesSupprimees} · modifiées : ${r.pairesModifiees}`);
}

/* ─── programme ───────────────────────────────────────────────────────────── */

function arg(nom) {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const refChemin = arg("--comparer");
  if (process.argv.includes("--comparer") && !refChemin) { console.error("--comparer attend un chemin"); process.exit(2); }
  const t0 = Date.now();
  const cur = photographier();

  if (!refChemin) {
    const sortie = path.resolve(RACINE, arg("--sortie") ?? SORTIE_DEFAUT);
    fs.mkdirSync(path.dirname(sortie), { recursive: true });
    fs.writeFileSync(sortie, JSON.stringify(cur, null, 0).replace(/\},"/g, '},\n"') + "\n");
    const d = cur.donnees;
    console.log(`Empreinte écrite : ${rel(sortie)} (${(fs.statSync(sortie).size / 1024).toFixed(0)} Kio, ${Date.now() - t0} ms)`);
    console.log(`Routes : ${cur.routes.pages.length} pages, ${cur.routes.api.length} routes API, ${cur.routes.speciaux.length} fichiers spéciaux`);
    console.log(`Menus : ${cur.menus.onglets.length} onglets, ${cur.menus.pied.length} liens de pied, ${cur.menus.liensInternes.length} liens internes · Redirections : ${cur.redirections.length}`);
    console.log(`Fichiers suivis par git : ${cur.fichiersSuivis ? Object.keys(cur.fichiersSuivis).length : "git indisponible"}`);
    console.log(`Données : ${Object.keys(d.fichiers).length} fichiers, ${Object.keys(d.series).length} séries, ${Object.values(d.indicateurs).reduce((s, i) => s + i.paires, 0)} paires non nulles`);
    return;
  }

  let ref;
  try { ref = JSON.parse(fs.readFileSync(path.resolve(RACINE, refChemin), "utf8")); }
  catch (e) { console.error(`Référence illisible : ${e.message}`); process.exit(2); }
  if (ref.format !== VERSION_FORMAT) { console.error(`Format de référence ${ref.format} ≠ ${VERSION_FORMAT}`); process.exit(2); }

  const r = comparer(ref, cur, Number(arg("--max") ?? 15));
  console.log(`Comparaison à la référence du ${ref.genere} (commit ${ref.git?.commit?.slice(0, 10) ?? "?"})`);
  afficher(r);
  const rapport = arg("--rapport");
  if (rapport) {
    const p = path.resolve(RACINE, rapport);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    const reste = { ...r };
    delete reste.max;
    fs.writeFileSync(p, JSON.stringify({ reference: ref.genere, courant: cur.genere, ...reste }, null, 1) + "\n");
    console.log(`Rapport détaillé : ${rel(p)}`);
  }
  const nSup = Object.values(r.sup).reduce((s, l) => s + l.length, 0);
  const nMod = Object.values(r.mod).reduce((s, l) => s + l.length, 0);
  console.log(`\nRÉSULTAT : ${nSup ? "ÉCHEC — suppression détectée" : "aucune suppression"}${nMod ? ` · ${nMod} modification(s)` : ""} (${Date.now() - t0} ms)`);
  process.exit(nSup || (process.argv.includes("--strict") && nMod) ? 1 : 0);
}

main();
