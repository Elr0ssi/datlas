import { llmsComplet } from "@/lib/llms";
import { CATALOGUE_UNE, adresseUne } from "@/articles/une/catalogue";
import { CATEGORIES, conflitsDuFichier } from "@/data/conflits";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/* Ajouts de l'agent SEO/GEO (additifs), placés après le texte de llmsComplet(), qui n'est pas modifié :
   les articles à la une et l'inventaire des conflits, fiche par fiche, tel qu'il est dans le fichier du dépôt.
   Rien n'est ajouté à l'inventaire : ce qui n'y est pas (bilans, dates de début) n'est pas écrit. */
function complements(): string {
  const u = (c: string) => `${SITE_URL}${c}`;
  const { inventaire, conflits } = conflitsDuFichier();
  const l: string[] = [];
  if (CATALOGUE_UNE.length) {
    l.push("# Articles à la une", "");
    for (const a of CATALOGUE_UNE) l.push(`- ${a.titre} · ${u(adresseUne(a.slug))} · ${a.rubrique}, publié le ${a.publie}. ${a.accroche}`);
    l.push("");
  }
  l.push(`# Inventaire des foyers de conflits (${inventaire.date_inventaire}) · ${u("/conflits")}`, "");
  l.push(
    `${inventaire.nombre_entrees} fiches éditoriales, compilées le ${inventaire.date_inventaire}. Inventaire non exhaustif : ce n'est pas un décompte officiel de guerres. Chaque fiche renvoie à sa source ; à recouper avec UCDP (https://ucdp.uu.se) et ACLED (https://acleddata.com).`,
  );
  for (const a of inventaire.avertissements ?? []) l.push(`Avertissement : ${a}`);
  l.push("");
  for (const cat of CATEGORIES) {
    const liste = conflits.filter((c) => c.categorie === cat.id);
    if (!liste.length) continue;
    l.push(`## ${cat.pluriel} (${liste.length})`);
    for (const c of liste) {
      const parent = c.conflit_parent ? ` Rattaché à : ${c.conflit_parent}.` : "";
      const source = c.source_url ? `${c.source} (${c.source_url})` : c.source;
      l.push(`- ${c.nom} · ${c.region} · zone : ${c.zone} · situation : ${c.situation}. ${c.description}${parent} Source : ${source}, fiche du ${c.date_inventaire}.`);
    }
    l.push("");
  }
  l.push(`Fichier régénéré à chaque construction du site (dernière : ${new Date().toISOString().slice(0, 10)}).`);
  return l.join("\n") + "\n";
}

export function GET() {
  return new Response(`${llmsComplet()}\n${complements()}`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
