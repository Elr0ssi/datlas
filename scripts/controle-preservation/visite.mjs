#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   VISITE DES ROUTES — agent n°9 (contrôle qualité)

   Visite chaque route principale en bureau (1440×900) et en mobile (iPhone 13),
   sur un serveur déjà lancé (npm run build && npx next start -p 3100).
   Relève : code HTTP, erreurs console, erreurs JavaScript, requêtes en échec,
   <h1>, title, meta description, canonical, robots, débordement horizontal,
   poids JavaScript transféré. Prend des captures (deviceScaleFactor 1).

   Usage
     node scripts/controle-preservation/visite.mjs [http://localhost:3100]
       --sortie docs/pilotage/qa/visite.json
       --captures docs/pilotage/qa/captures       (dossier des captures)
       --capturer "/,/economie,…"                  (routes à capturer, défaut : liste courte)
       --routes "/,/conflits"                      (sous-ensemble de routes à visiter)
       --sans-webgl                                (Chromium lancé avec --disable-webgl --disable-webgl2)
       --suffixe -vague2                           (suffixe des noms de captures)
   Playwright : variable PLAYWRIGHT, sinon /opt/node-tools/node_modules/playwright.
   Lecture seule : aucune donnée n'est écrite ailleurs que dans --sortie et --captures.
   ═══════════════════════════════════════════════════════════════════════════ */

import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const base = (process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://localhost:3100").replace(/\/$/, "");
const sortie = path.resolve(RACINE, arg("--sortie", "docs/pilotage/qa/visite.json"));
const dossierCaptures = path.resolve(RACINE, arg("--captures", "docs/pilotage/qa/captures"));

const require = createRequire(import.meta.url);
let pw;
try { pw = require(process.env.PLAYWRIGHT ?? "playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }
const { chromium, devices } = pw;

export const ROUTES = [
  "/", "/economie", "/demographie", "/conflits", "/ressources", "/forum", "/comparer", "/articles", "/lab/datlas-home-v2",
  "/classements", "/pays", "/dette-publique", "/carnet", "/compte", "/compte/connexion",
  "/lab", "/lab/geopolitique-v2", "/lab/passages-maritimes",
  "/a-propos", "/methodologie", "/methodologie-donnees", "/sources", "/contact", "/plan-du-site",
  "/mentions-legales", "/confidentialite", "/cookies", "/cgu", "/moderation", "/accessibilite",
  "/essais/accueil-b", "/essais/donnees-cles", "/essais/tableau-de-bord",
  // un exemple par route dynamique
  "/articles/ukraine-pourquoi-strategique-economiquement", "/lecture/ukraine-pourquoi-strategique-economiquement",
  "/classements/pib", "/comparer/chine-vs-etats-unis", "/dette-publique/belgique", "/dette-publique/analyses/pays-les-plus-endettes",
  "/lecture/pib-par-pays-2025-classement-complet",
  "/pays/france", "/pays/france/dette-publique", "/pays/france/ressources", "/ressources/ble",
  // une adresse inexistante : doit répondre 404
  "/page-inexistante-qa",
];
const ROUTES_CHOISIES = arg("--routes") ? arg("--routes").split(",").filter(Boolean) : ROUTES;
const SANS_WEBGL = process.argv.includes("--sans-webgl");
const CAPTURES_DEFAUT = ["/", "/economie", "/demographie", "/conflits", "/ressources", "/comparer", "/articles", "/lab/datlas-home-v2", "/pays/france", "/forum"];
const aCapturer = new Set((arg("--capturer") ?? CAPTURES_DEFAUT.join(",")).split(",").filter(Boolean));
const suffixe = arg("--suffixe", "");

const PROFILS = {
  bureau: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { ...devices["iPhone 13"], deviceScaleFactor: 1 },
};

async function visiter(ctx, route, profil) {
  const page = await ctx.newPage();
  const r = { route, profil, consoleErreurs: [], pageErreurs: [], requetesEchec: [], reponses4xx5xx: [], jsOctets: 0 };
  page.on("console", (m) => { if (m.type() === "error") r.consoleErreurs.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => r.pageErreurs.push(String(e.message).slice(0, 300)));
  page.on("requestfailed", (q) => r.requetesEchec.push(`${q.failure()?.errorText ?? "?"} ${q.url().slice(0, 160)}`));
  page.on("response", async (s) => {
    if (s.status() >= 400) r.reponses4xx5xx.push(`${s.status()} ${s.url().slice(0, 160)}`);
    if (s.request().resourceType() === "script") {
      const l = Number(s.headers()["content-length"] ?? 0);
      if (l) r.jsOctets += l; else { try { r.jsOctets += (await s.body()).length; } catch { /* corps indisponible */ } }
    }
  });
  const t0 = Date.now();
  try {
    const rep = await page.goto(base + route, { waitUntil: "load", timeout: 45000 });
    r.http = rep?.status() ?? null;
    r.chargementMs = Date.now() - t0;
    await page.waitForTimeout(2500);
    Object.assign(r, await page.evaluate(() => {
      const m = (s) => document.querySelector(s)?.getAttribute("content") ?? null;
      const h1 = [...document.querySelectorAll("h1")];
      return {
        title: document.title,
        description: m('meta[name="description"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
        robots: m('meta[name="robots"]'),
        lang: document.documentElement.lang,
        h1: h1.length, h1Texte: h1.map((h) => h.textContent.trim().slice(0, 80)),
        debordement: document.documentElement.scrollWidth - window.innerWidth,
        imagesSansAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
        hauteur: document.documentElement.scrollHeight,
      };
    }));
    if (aCapturer.has(route)) {
      fs.mkdirSync(dossierCaptures, { recursive: true });
      const nom = `${route === "/" ? "accueil" : route.slice(1).replace(/\//g, "_")}-${profil}${suffixe}.jpg`;
      await page.screenshot({ path: path.join(dossierCaptures, nom), type: "jpeg", quality: 55 });
      r.capture = path.relative(RACINE, path.join(dossierCaptures, nom));
    }
  } catch (e) {
    r.erreurNavigation = String(e.message).slice(0, 300);
  }
  await page.close();
  return r;
}

async function main() {
  const navigateur = await chromium.launch({ args: SANS_WEBGL ? ["--disable-webgl", "--disable-webgl2"] : ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const resultats = [];
  for (const [profil, opts] of Object.entries(PROFILS)) {
    const ctx = await navigateur.newContext(opts);
    for (const route of ROUTES_CHOISIES) {
      const r = await visiter(ctx, route, profil);
      resultats.push(r);
      console.log(`${profil.padEnd(6)} ${String(r.http).padEnd(4)} ${route.padEnd(58)} h1=${r.h1 ?? "?"} console=${r.consoleErreurs.length} js=${r.pageErreurs.length} échecs=${r.requetesEchec.length} débord=${r.debordement ?? "?"}${r.erreurNavigation ? " ERREUR " + r.erreurNavigation : ""}`);
    }
    await ctx.close();
  }
  // redirections et routes techniques : codes HTTP sans suivre
  const techniques = [];
  for (const u of ["/explorer", "/france", "/comparaison", "/methodology", "/map/economy/x", "/soutenance-1", "/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/manifest.webmanifest", "/economie/socle.json", "/demographie/socle.json", "/opengraph-image", "/api/series"]) {
    try {
      const rep = await fetch(base + u, { redirect: "manual" });
      techniques.push({ route: u, http: rep.status, location: rep.headers.get("location"), type: rep.headers.get("content-type") });
    } catch (e) { techniques.push({ route: u, erreur: e.message }); }
  }
  const entetes = Object.fromEntries((await fetch(base + "/")).headers);
  await navigateur.close();
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, JSON.stringify({ base, webgl: !SANS_WEBGL, date: new Date().toISOString(), resultats, techniques, entetes }, null, 1) + "\n");
  console.log(`\nRésultats : ${path.relative(RACINE, sortie)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
