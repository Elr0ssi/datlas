/* Contrôles du prototype /lab/geopolitique-v2. Usage : npx tsx scripts/lab-geopolitique/verifier.ts
   Lecture seule. Sort en erreur si un contrôle échoue. */
import { readFileSync } from "node:fs";
import { ORGANISATIONS } from "../../src/components/lab-geopolitique/organisations";
import { CHRONOLOGIES } from "../../src/components/lab-geopolitique/chronologies";
import { CORRESPONDANCES, UCDP } from "../../src/components/lab-geopolitique/ucdp";
import inventaire from "../../src/data/conflits/inventaire-2026-10-31.json";

let echecs = 0;
const ok = (c: boolean, m: string) => {
  console.log((c ? "  ✓ " : "  ✗ ") + m);
  if (!c) echecs++;
};

const geo = JSON.parse(readFileSync("public/geo/ne_50m_countries.simplified.geojson", "utf8")) as { features: { properties: { name: string } }[] };
const noms = new Set(geo.features.map((f) => f.properties.name));

const attendus: Record<string, number> = { otan: 32, ue: 27, otsc: 6, ocs: 10, brics: 11, asean: 11, ua: 55, g20: 19 };
console.log("Organisations");
for (const o of ORGANISATIONS) {
  const inconnus = [...o.membres.map((m) => m.ne), ...(o.territoires ?? []).map((t) => t.ne)].filter((n) => !noms.has(n));
  ok(inconnus.length === 0, `${o.sigle} : toutes les géométries existent${inconnus.length ? " (inconnues : " + inconnus.join(", ") + ")" : ""}`);
  ok(new Set(o.membres.map((m) => m.ne)).size === o.membres.length, `${o.sigle} : aucun membre en double`);
  ok(o.membres.length === attendus[o.id], `${o.sigle} : ${o.membres.length} États listés (attendu ${attendus[o.id]})`);
  ok(o.membres.every((m) => /^\d{4}(-\d{2}(-\d{2})?)?$/.test(m.date) && m.date <= "2026-12-15"), `${o.sigle} : dates au bon format, non futures`);
  ok(/^https:\/\//.test(o.source.url) && o.recoupement.every((r) => /^https:\/\//.test(r.url)), `${o.sigle} : sources en https`);
}

console.log("Chronologies");
const fiches = new Set(inventaire.conflits.map((c) => c.id));
ok(CHRONOLOGIES.length >= 2, `${CHRONOLOGIES.length} conflits`);
for (const c of CHRONOLOGIES) {
  ok(fiches.has(c.fiche), `${c.nom} : fiche ${c.fiche} existante`);
  ok(UCDP.conflits.some((u) => u.id === c.ucdp), `${c.nom} : conflit UCDP ${c.ucdp} présent dans les données`);
  const dates = c.evenements.map((e) => e.date);
  ok(dates.every((d, i) => i === 0 || d >= dates[i - 1].slice(0, d.length) || d.slice(0, 4) >= dates[i - 1].slice(0, 4)), `${c.nom} : ordre chronologique`);
  ok(c.evenements.every((e) => /^https:\/\//.test(e.source.url) && e.titre && e.detail), `${c.nom} : chaque événement a titre, détail, source https`);
  ok(c.evenements.every((e) => (e.precision === "jour" ? /^\d{4}-\d{2}-\d{2}$/ : e.precision === "mois" ? /^\d{4}-\d{2}$/ : /^\d{4}$/).test(e.date)), `${c.nom} : précision cohérente avec la date`);
  for (const e of c.evenements.filter((x) => x.type === "estimation")) {
    const u = UCDP.conflits.find((x) => x.id === c.ucdp)!;
    const v = u.deces[e.date];
    ok(v != null && e.titre.replace(/\s/g, "").includes(String(v)), `${c.nom} : l'estimation ${e.date} reprend la valeur UCDP (${v})`);
  }
}

console.log("UCDP");
ok(UCDP.version === "26.1" && UCDP.conflits.length > 0, `version ${UCDP.version}, ${UCDP.conflits.length} conflits`);
ok(UCDP.conflits.every((c) => Object.values(c.deces).every((v) => v === null || (Number.isFinite(v) && v >= 25))), "null ≠ 0 : aucune année codée sous le seuil de 25");
ok(Object.keys(CORRESPONDANCES).every((k) => UCDP.conflits.some((c) => c.id === Number(k))), "les correspondances visent des conflits présents");
ok(Object.values(CORRESPONDANCES).every((f) => fiches.has(f)), "les correspondances visent des fiches existantes");

console.log(echecs ? `\n${echecs} contrôle(s) en échec` : "\nTous les contrôles passent.");
process.exit(echecs ? 1 : 0);
