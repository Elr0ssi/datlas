/* Formatage français et sécurité du JSON-LD : fonctions pures du site, testées sans les modifier. */
import test from "node:test";
import assert from "node:assert/strict";
import { slugDe, fmtMdCourt, fmtHabCourt, rangTexte, nf } from "@/data/seo/francais";
import { jsonLdString } from "@/lib/schema";
import { convertirMontant, convertir } from "@/data/finance/tauxChange";

/* fr-FR sépare les milliers par une espace fine insécable (U+202F) et la virgule décimale : on normalise les espaces. */
const sp = (s: string) => s.replace(/[\u202f\u00a0]/g, " ");

test("slugDe : accents, apostrophes typographiques, ponctuation", () => {
  assert.equal(slugDe("Côte d’Ivoire"), "cote-d-ivoire");
  assert.equal(slugDe("  São Tomé-et-Príncipe "), "sao-tome-et-principe");
  assert.equal(slugDe("Corée du Sud"), "coree-du-sud");
});

test("nf et rangTexte", () => {
  assert.equal(sp(nf(1234567.891, 2)), "1 234 567,89");
  assert.equal(rangTexte(1), "1er");
  assert.equal(rangTexte(2), "2e");
});

test("fmtMdCourt choisit T$ / Md$ selon l'ordre de grandeur", () => {
  assert.equal(sp(fmtMdCourt(1234.5)), "1,2 T$");
  assert.equal(sp(fmtMdCourt(250)), "250 Md$");
  assert.equal(sp(fmtMdCourt(42.34)), "42,3 Md$");
  assert.equal(sp(fmtMdCourt(0.5)), "0,50 Md$");
});

test("fmtHabCourt : Md, M, k", () => {
  assert.equal(sp(fmtHabCourt(8.1e9)), "8,10 Md");
  assert.equal(sp(fmtHabCourt(68_000_000)), "68,0 M");
  assert.equal(sp(fmtHabCourt(450_000_000)), "450 M");
  assert.equal(sp(fmtHabCourt(12_345)), "12 k");
});

test("jsonLdString neutralise </script> et les entités", () => {
  const s = jsonLdString({ t: "</script><script>alert(1)</script>&" });
  assert.ok(!s.includes("<") && !s.includes(">") && !s.includes("&"));
  assert.deepEqual(JSON.parse(s), { t: "</script><script>alert(1)</script>&" });
});

test("conversion monétaire : jamais de zéro inventé", () => {
  assert.equal(convertirMontant(null, "usd", 2020, "eur"), null);
  assert.equal(convertirMontant(Number.NaN, "usd", 2020, "eur"), null);
  assert.equal(convertirMontant(5, "eur", 1800, "eur"), 5, "même monnaie : identité, même sans taux");
  assert.equal(convertir(5, 1800, "eur"), null, "pas de taux pour 1800 : null, pas 0");
  const allerRetour = convertirMontant(convertirMontant(100, "eur", 2020, "usd")!, "usd", 2020, "eur")!;
  assert.ok(Math.abs(allerRetour - 100) < 1e-9);
});
