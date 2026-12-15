/** Démarrer Next en local, puis : node scripts/qualite/test-fiabilite-p0.mjs */
import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:3217");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Vérifier uniquement une instance locale.");
async function get(path, format) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(90_000) });
  assert.equal(response.status, 200, path);
  return response[format]();
}
const source = "https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-21102026-ap";
const cartes = (html) => Array.from(html.matchAll(/<article class="sg-carte[^"]*">([\s\S]*?)<\/article>/g), (m) => m[1]);

for (const slug of ["france", "bresil", "japon"]) {
  const html = await get(`/pays/${slug}`, "text");
  const tags = Array.from(html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs), (m) => JSON.parse(m[1]));
  const faq = tags.flatMap((tag) => tag["@graph"] ?? [tag]).find((tag) => tag["@type"] === "FAQPage");
  assert.ok(faq, slug);
  for (const h of ["NATALITÉ", "MORTALITÉ", "POPULATION"]) {
    const carte = cartes(html).find((c) => c.toUpperCase().includes(`>${h}<`));
    assert.match(carte ?? "", /En 2026.*projection ONU/si, `${slug} : ${h}`);
  }
  assert.match(faq.mainEntity.find((q) => q.name.includes("natalité")).acceptedAnswer.text, /2026, projection ONU/);
  const dette = cartes(html).find((c) => /dette publique/i.test(c));
  assert.ok(dette);
  if (slug === "france") {
    assert.match(dette, /Maastricht.*115,7.*Fin 2025/s);
    assert.ok(dette.includes(source));
    assert.doesNotMatch(dette, /sur 99|113,0/);
    const reponse = faq.mainEntity.find((q) => q.name.includes("dette publique")).acceptedAnswer.text;
    assert.match(reponse, /Maastricht.*115,7.*Eurostat/s);
    assert.match(html, /dette publique de la France au sens de Maastricht représente 115,7 % du PIB/);
  } else {
    assert.doesNotMatch(dette, /Maastricht|Eurostat/);
  }
  console.log(`OK : fiche et FAQ ${slug}`);
}

const api = await get("/api/series?pays=France%7CBrazil%7CJapan", "json");
assert.equal(api.champs.gdp.unite, "Md USD courants");
assert.equal(api.champs.gdp_per_capita.unite, "USD courants par habitant");
assert.equal(api.champs.trade_balance.unite, "Md USD courants");
assert.ok(Math.abs(api.series.France.gdp[api.annees.indexOf(2023)] - 3056.25) < 0.02);
for (const country of ["France", "Brazil", "Japan"]) {
  for (const champ of Object.keys(api.champs)) assert.equal(api.series[country][champ].length, api.annees.length);
}
assert.ok(api.series.Japan.trade_balance.includes(null));
console.log("OK : API séries, unités et conservation des valeurs manquantes");

const socle = await get("/economie/socle.json", "json");
const cols = socle.cols[2025];
for (const country of ["France", "Brazil", "Japan"]) {
  const idx = socle.pays.findIndex((p) => p.nom === country);
  const row = socle.lignes[2025].find((r) => r[0] === idx);
  assert.ok(row, country);
  const amount = row[cols.debt_amount];
  const derived = row[cols.gdp] * row[cols.debt_ratio] / 100;
  assert.ok(Math.abs(amount - derived) <= 1.5, `${country} : dette USD dérivée, avec arrondis`);
}
console.log("OK : calcul dérivé en USD sur les trois pays");
