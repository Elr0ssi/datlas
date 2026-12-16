/* Fonctions pures du pipeline de données (scripts/pipeline-donnees/commun.mjs). */
import test from "node:test";
import assert from "node:assert/strict";
import {
  codesBanqueMondiale, sourceComposite, ecartRelatif, comparerSeries, sautsSuspects,
  indexerReponseBanqueMondiale, validerSerie, validerFichierPays, validerDescripteur, tableauMarkdown, cellule,
} from "../scripts/pipeline-donnees/commun.mjs";

test("codesBanqueMondiale lit le code WDI entre parenthèses", () => {
  assert.deepEqual(codesBanqueMondiale("Banque mondiale · WDI (NY.GDP.MKTP.CD)"), ["NY.GDP.MKTP.CD"]);
  assert.deepEqual(codesBanqueMondiale("Banque mondiale · WDI (FP.CPI.TOTL.ZG) · FMI, International Financial Statistics"), ["FP.CPI.TOTL.ZG"]);
  assert.deepEqual(codesBanqueMondiale("OCDE · OIT · estimations 2023"), []);
  assert.deepEqual(codesBanqueMondiale(null), []);
});

test("sourceComposite repère une seconde source après le code WDI", () => {
  assert.equal(sourceComposite("Banque mondiale · WDI (NY.GDP.MKTP.CD)"), false);
  assert.equal(sourceComposite("Banque mondiale · WDI (FP.CPI.TOTL.ZG) · FMI, International Financial Statistics"), true);
  assert.equal(sourceComposite("Saisie manuelle"), false);
});

test("ecartRelatif est symétrique et nul pour deux zéros", () => {
  assert.equal(ecartRelatif(0, 0), 0);
  assert.equal(ecartRelatif(100, 110), ecartRelatif(110, 100));
  assert.ok(Math.abs(ecartRelatif(100, 110) - 10 / 110) < 1e-12);
});

test("comparerSeries distingue nouvelles années, révisions et retraits, sans confondre absence et zéro", () => {
  const local = { 2020: 1, 2021: 2, 2022: 0, 2023: 5 };
  const distant = { 2020: 1, 2021: 2.5, 2022: 0, 2024: 7 };
  const c = comparerSeries(local, distant);
  assert.deepEqual(c.nouvelles, [{ annee: "2024", valeur: 7 }]);
  assert.equal(c.revisions.length, 1);
  assert.equal(c.revisions[0].annee, "2021");
  assert.deepEqual(c.retirees, [{ annee: "2023", valeur: 5 }]);
  assert.equal(c.identiques, 2, "2020 et 2022 (zéro mesuré) sont identiques");
});

test("comparerSeries ignore les valeurs non numériques de la source", () => {
  const c = comparerSeries({}, { 2020: null, 2021: Number.NaN, 2022: 3 });
  assert.deepEqual(c.nouvelles.map((x) => x.annee), ["2022"]);
});

test("sautsSuspects : relatif pour les niveaux, en points pour les taux, années consécutives seulement", () => {
  assert.equal(sautsSuspects({ 2000: 100, 2001: 105, 2002: 400 }).length, 1);
  assert.equal(sautsSuspects({ 2000: 100, 2005: 400 }).length, 0, "pas de comparaison au-delà d'un an");
  assert.equal(sautsSuspects({ 2000: -50, 2001: 60 }).length, 0, "un changement de signe n'est pas un saut");
  assert.equal(sautsSuspects({ 2000: 2, 2001: 40 }, { seuilPoints: 25 }).length, 1);
  assert.equal(sautsSuspects({ 2000: 2, 2001: 20 }, { seuilPoints: 25 }).length, 0);
});

test("indexerReponseBanqueMondiale garde les ISO3 et omet les null", () => {
  const m = indexerReponseBanqueMondiale([
    { countryiso3code: "FRA", date: "2024", value: 1 },
    { countryiso3code: "FRA", date: "2025", value: null },
    { countryiso3code: "", date: "2024", value: 9 },
    { countryiso3code: "AFE", date: "2024", value: 3 },
  ]);
  assert.deepEqual(m.get("FRA"), { 2024: 1 });
  assert.equal(m.has(""), false);
  assert.ok(m.has("AFE"), "les agrégats ont un code à 3 lettres : c'est la jointure locale qui les écarte");
});

test("validerSerie refuse null, chaînes et clés non annuelles ; signale les années futures", () => {
  const r = validerSerie({ 2020: 1, 2021: null, 2022: "3", abc: 4, 2030: 5 }, { anneeMax: 2026, ou: "t" });
  assert.equal(r.erreurs.length, 3);
  assert.equal(r.avertissements.length, 1);
});

test("validerFichierPays contrôle ISO3, référentiel, unité et indicateur", () => {
  const meta = { indicateur: "GDP_TOTAL", unite: "USD" };
  const referentiel = { FRA: { iso2: "FR", nom: "France" } };
  const bon = { country: "FRA", indicator: "GDP_TOTAL", unit: "USD", source: "Banque mondiale · WDI (NY.GDP.MKTP.CD)", iso2: "FR", data: { 2024: 1 } };
  assert.deepEqual(validerFichierPays(bon, { fichierIso: "FRA", meta, referentiel, anneeMax: 2026 }).erreurs, []);
  const mauvais = { ...bon, country: "DEU", unit: "EUR" };
  const e = validerFichierPays(mauvais, { fichierIso: "FRA", meta, referentiel, anneeMax: 2026 }).erreurs;
  assert.equal(e.length, 3, e.join("\n"));
});

test("validerFichierPays tolère une source nulle quand seule autres_sources porte des valeurs", () => {
  const j = { country: "EST", indicator: "DEBT_TO_GDP", unit: "PCT", source: null, data: {}, autres_sources: [{ source: "X · relevés", unit: "PCT", data: { 2000: 4.7 } }] };
  const r = validerFichierPays(j, { fichierIso: "EST", anneeMax: 2026 });
  assert.deepEqual(r.erreurs, []);
  assert.ok(r.avertissements.some((a) => a.includes("source principale nulle")));
});

test("validerDescripteur compare années et pays déclarés aux fichiers", () => {
  const r = validerDescripteur(
    { indicateur: "X", libelle: "x", unite: "PCT", chemin: "data/a/b/c", sources: ["s"], annees: [2000, 2001], paysCouverts: 3 },
    { chemin: "data/a/b/c", fichiers: [{ data: { 2000: 1 } }, { data: { 2002: 1 } }] },
  );
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.avertissements.length, 3);
});

test("tableauMarkdown échappe les barres verticales", () => {
  assert.equal(cellule("a|b"), "a\\|b");
  assert.equal(tableauMarkdown(["A"], [["x|y"]]), "| A |\n|---|\n| x\\|y |");
});
