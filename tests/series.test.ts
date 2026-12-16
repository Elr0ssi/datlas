/* Sélection des séries pour /api/series et le tableau de bord (src/data/neo/series.ts, src/app/api/series/route.ts). */
import test from "node:test";
import assert from "node:assert/strict";
import { ANNEES, CHAMPS, listePays, paysParDefaut, serie } from "@/data/neo/series";
import { GET } from "@/app/api/series/route";

test("ANNEES est croissante et sans doublon", () => {
  assert.ok(ANNEES.length > 10);
  for (let i = 1; i < ANNEES.length; i++) assert.ok(ANNEES[i] > ANNEES[i - 1]);
});

test("serie() est alignée sur ANNEES ; un pays inconnu ne donne que des trous (null), jamais des zéros", () => {
  const pays = listePays()[0].cle;
  for (const c of Object.keys(CHAMPS) as (keyof typeof CHAMPS)[]) assert.equal(serie(pays, c).length, ANNEES.length);
  const vide = serie("Pays-qui-n-existe-pas", "gdp");
  assert.ok(vide.every((v) => v === null));
});

test("listePays est triée à la française et sans doublon", () => {
  const l = listePays();
  assert.equal(new Set(l.map((x) => x.cle)).size, l.length);
  for (let i = 1; i < l.length; i++) assert.ok(l[i - 1].label.localeCompare(l[i].label, "fr") <= 0);
});

test("paysParDefaut renvoie les n plus gros PIB de la dernière année", () => {
  const p = paysParDefaut(4);
  assert.equal(p.length, 4);
  const derniere = ANNEES.length - 1;
  const pib = p.map((k) => serie(k, "gdp")[derniere] as number);
  for (let i = 1; i < pib.length; i++) assert.ok(pib[i - 1] >= pib[i]);
});

test("/api/series plafonne à six pays et renvoie des null pour les clés inconnues", async () => {
  const cles = listePays().slice(0, 8).map((x) => x.cle);
  const rep = GET(new Request(`http://local/api/series?pays=${encodeURIComponent([...cles, "Inconnu"].join("|"))}`));
  const j = await rep.json();
  assert.equal(Object.keys(j.series).length, 6);
  assert.deepEqual(j.annees, ANNEES);
  assert.match(rep.headers.get("cache-control") ?? "", /s-maxage/);
  const r2 = await GET(new Request("http://local/api/series?pays=Inconnu")).json();
  assert.ok(Object.values(r2.series.Inconnu).every((s) => (s as unknown[]).every((v) => v === null)));
});
