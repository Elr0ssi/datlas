import assert from "node:assert/strict";
import { projectionCompteurDemo } from "../../src/data/demographie/compteurMonde";

function anime(instant: number) {
  const projection = projectionCompteurDemo(instant);
  assert.ok(projection.anime);
  return projection;
}
function population(instant: number) {
  const p = anime(instant);
  return p.population + (instant - p.departPopulation) / 1000 * p.populationParSeconde;
}

const juillet = Date.UTC(2026, 6, 1);
const nouvelAn = Date.UTC(2027, 0, 1);
assert.equal(population(juillet), 8_300_678_396);
assert.equal(population(nouvelAn), 8_335_111_500);
assert.ok(population(nouvelAn) - population(nouvelAn - 1000) > 0);
assert.ok(population(nouvelAn) - population(nouvelAn - 1000) < 3);
assert.equal(anime(nouvelAn).debut, nouvelAn);
assert.equal(Math.round(anime(nouvelAn).naissancesParSeconde * 365 * 86400), 132_590_971);
assert.equal(Math.round(anime(Date.UTC(2028, 0, 1)).decesParSeconde * 366 * 86400), 65_677_933);
assert.deepEqual(projectionCompteurDemo(Date.UTC(2032, 0, 1)), {
  anime: false,
  annee: 2031,
  population: 8_634_119_333,
});
console.log("Compteur démographique : repères, passage d’année et repli vérifiés.");
