/* Fusions critiques : carnet local + compte (src/lib/carnet.ts) et dossiers de conflits locaux + enrichissement (src/data/conflits/fusion.ts). */
import test from "node:test";
import assert from "node:assert/strict";
import { aReviser, fusionner, INTERVALLES, reviser, type ElementCarnet } from "@/lib/carnet";
import { dossierFusionne, ficheImportee } from "@/data/conflits/fusion";
import { dossiersDuFichier } from "@/data/conflits/chiffres";
import enrichi from "@/data/conflits/enrichi.json";

const el = (id: string, prochaine: string, cree = "2026-01-01T00:00:00Z", niveau = 0): ElementCarnet => ({
  id, type: "traduction", texte: id, traduction: null, langue: "en", source_titre: null, source_url: null,
  niveau, prochaine_revision: prochaine, cree_le: cree,
});

test("carnet.fusionner : un identifiant une seule fois, le plus avancé gagne, tri par création décroissante", () => {
  const local = [el("a", "2026-03-01T00:00:00Z", "2026-01-02T00:00:00Z", 2), el("b", "2026-01-05T00:00:00Z", "2026-01-03T00:00:00Z")];
  const compte = [el("a", "2026-02-01T00:00:00Z", "2026-01-02T00:00:00Z", 1), el("c", "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z")];
  const f = fusionner(local, compte);
  assert.deepEqual(f.map((x) => x.id), ["b", "a", "c"]);
  assert.equal(f.find((x) => x.id === "a")!.niveau, 2);
});

test("carnet.reviser : monte d'une boîte si su, retombe à 0 sinon, plafonné", () => {
  const e = el("x", new Date().toISOString(), undefined, INTERVALLES.length - 1);
  assert.equal(reviser(e, true).niveau, INTERVALLES.length - 1);
  assert.equal(reviser(e, false).niveau, 0);
  assert.equal(aReviser(el("y", "2000-01-01T00:00:00Z")), true);
  assert.equal(aReviser(el("y", "2999-01-01T00:00:00Z")), false);
});

const ids = [...new Set([...dossiersDuFichier().keys(), ...Object.keys((enrichi as { conflits: Record<string, unknown> }).conflits)])];

test("conflits : chaque dossier fusionné existe et ne contient pas deux fois le même chiffre", () => {
  assert.ok(ids.length > 10);
  for (const id of ids) {
    const d = dossierFusionne(id);
    assert.ok(d, `dossier ${id}`);
    const cles = d!.chiffres.map((c) => `${c.libelle}|${c.valeur}`);
    assert.equal(new Set(cles).size, cles.length, `doublon de chiffre dans ${id}`);
  }
});

test("conflits : le local garde la priorité sur le résumé importé", () => {
  const local = dossiersDuFichier();
  for (const [id, l] of local) {
    if (!l.resume || !ficheImportee(id)) continue;
    assert.equal(dossierFusionne(id)!.resume, l.resume, id);
  }
});

test("conflits : un contenu importé garde sa source (titre ou URL) quand la source est connue", () => {
  for (const id of ids) {
    const d = dossierFusionne(id)!;
    for (const j of d.chronologie ?? []) if (j.source_url) assert.match(j.source_url, /^https?:\/\//, `${id} ${j.titre}`);
  }
});
