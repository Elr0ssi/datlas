import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:3000");
const canonical = new URL(process.argv[3] ?? "https://www.datlas.world");
const publicUrl = (p) => new URL(p, canonical).href;
async function body(p) {
  const response = await fetch(new URL(p, base), { redirect: "manual", signal: AbortSignal.timeout(65_000) });
  assert.equal(response.status, 200, p);
  return response.text();
}

const [home, about, ranking, test, sitemap, robots, llms] = await Promise.all(
  ["/", "/a-propos", "/classements/pib", "/lab/datlas-home-v2", "/sitemap.xml", "/robots.txt", "/llms.txt"].map(body)
);
function metaElements(html, type) {
  return [...html.matchAll(new RegExp(`<${type}\\b[^>]*>`, "gi"))].map(m => m[0]);
}
function canon(html, p) {
  const tag = metaElements(html, "link").find(x => x.includes('rel="canonical"'));
  assert.ok(tag, `Canonicité absente : ${p}`);
  const href = /href="([^"]*)"/.exec(tag)?.[1];
  assert.ok(href);
  assert.equal(new URL(href).href, publicUrl(p));
}
canon(home, "/");
canon(about, "/a-propos");
canon(ranking, "/classements/pib");
function metaValue(html, field, key) {
  const match = metaElements(html, "meta").find(x => x.includes(`${field}="${key}"`));
  return match && /content="([^"]*)"/.exec(match)?.[1];
}
for (const p of ["/classements", "/methodologie", "/sources", "/pays/france/ressources"]) {
  const html = await body(p);
  canon(html, p);
  assert.equal(metaValue(html, "property", "og:url"), publicUrl(p), p);
  assert.notEqual(metaValue(html, "property", "og:title"), metaValue(home, "property", "og:title"), p);
  assert.notEqual(metaValue(html, "name", "twitter:title"), metaValue(home, "name", "twitter:title"), p);
}
for (const prefix of ["lecture", "articles"]) {
  const response = await fetch(new URL(`/${prefix}/dette-publique-france-2025-enjeux`, base), { redirect: "manual", signal: AbortSignal.timeout(30_000) });
  assert.equal(response.status, 308);
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/pays/france/dette-publique");
}
for (const path of ["/a-propos", "/methodologie", "/sources"]) assert.ok(home.includes(`href="${path}"`), path);
assert.match(home, /<title>Datlas : atlas des données mondiales et comparateur de pays<\/title>/);
assert.match(home, /atlas des données publiques pour comprendre le monde et comparer les pays/);
assert.match(home, /id="datlas-origine-donnees"/);
assert.ok(home.includes('href="https://data.worldbank.org/"'));
assert.ok(metaElements(test, "meta").some(x => x.includes('name="robots"') && x.includes("noindex")));
assert.ok(!sitemap.includes("/lab/datlas-home-v2"));
assert.ok(!sitemap.includes("/france/economie"));
const loc = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/gs)].map(m=>m[1].trim());
assert.ok(loc.length > 2000, "Sitemap incomplet");
assert.equal(new Set(loc).size, loc.length);
assert.ok(loc.every(u => new URL(u).origin === canonical.origin));
const pairs = (sitemap.split("</url>").filter(x => /<loc>[^<]*\/comparer\//.test(x)));
assert.ok(pairs.length > 100 && pairs.every(x => !x.includes("<lastmod>")), "Dates des comparaisons non vérifiées");
assert.match(robots, /OAI-SearchBot/i);
assert.ok(!llms.includes("/pays/<pays>/ressources"));
function entities(html) {
  return [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
    .flatMap(m => { const data = JSON.parse(m[1]); return data["@graph"] ?? [data]; });
}
assert.ok(entities(home).some(node => node["@type"] === "WebSite" && node["@id"] === publicUrl("/#website") && node.publisher?.["@id"] === publicUrl("/#organization")));
assert.ok(entities(about).some(node => node["@type"] === "AboutPage" && node.mainEntity?.["@id"] === publicUrl("/#organization")));
const dataset = entities(ranking).find(node => node["@type"] === "Dataset");
assert.match(dataset?.temporalCoverage, /^\d{4}(?:\/\d{4})?$/);
if (dataset.temporalCoverage.includes("/")) {
  assert.match(ranking, /dernières données disponibles/);
  assert.match(ranking, /cet ordre ne compare pas tous les pays à une même date/);
}
// Production release coverage: check real content without client-side interaction.
for (const slug of ["france", "inde", "chine", "nigeria", "bresil"]) {
  const html = await body(`/pays/${slug}`);
  canon(html, `/pays/${slug}`);
  assert.match(html, /id="population"/, slug);
  assert.match(html, /id="population-au-milieu-de-lannee"/, slug);
  assert.ok(html.includes('href="https://population.un.org/wpp/"'), slug);
  assert.match(html, /projection|estimation/, slug);
}
for (const slug of ["ble", "avocats"]) {
  const html = await body(`/ressources/${slug}`);
  canon(html, `/ressources/${slug}`);
  assert.match(html, /id="tableau-production"/, slug);
  assert.match(html, /<caption>Les [0-9] premiers producteurs/, slug);
  assert.match(html, /FAOSTAT/, slug);
}
const duel = await body("/comparer/bresil-vs-france");
canon(duel, "/comparer/bresil-vs-france");
assert.match(duel, /la dernière année disponible pour les deux pays/);
const conflits = await body("/conflits");
canon(conflits, "/conflits");
const old = await fetch(new URL("/conflits-2", base), { redirect: "manual", signal: AbortSignal.timeout(30_000) });
assert.equal(old.status, 404, "Conflits 2 ne doit pas revenir.");
assert.ok(/<span class="cg-logo-m cg-logo-m-test"/.test(test), "Marque Test absente");
assert.ok(!/<span class="cg-logo-m cg-logo-m-test"/.test(home), "La marque du reste du site ne doit pas changer");
assert.match(test, /data-orbite="arriere"/);
assert.match(test, /Comparer les PIB/);
console.log(`SEO vérifié : ${loc.length} URLs, ${pairs.length} comparaisons, identité cohérente, FAQ visible, Test hors index.`);
