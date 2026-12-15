import { llmsCourt } from "@/lib/llms";
import { CATALOGUE_UNE, adresseUne } from "@/articles/une/catalogue";
import { conflitsDuFichier } from "@/data/conflits";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/* Ajouts de l'agent SEO/GEO (additifs) : les articles à la une, l'inventaire des conflits et la manière de citer.
   Ils sont insérés avant la section « Optional », qui doit rester la dernière (convention llmstxt.org).
   Le texte produit par llmsCourt() n'est pas modifié. */
function complements(): string {
  const u = (c: string) => `${SITE_URL}${c}`;
  const { inventaire } = conflitsDuFichier();
  const l: string[] = [];
  if (CATALOGUE_UNE.length) {
    l.push("## Articles à la une");
    for (const a of CATALOGUE_UNE) l.push(`- [${a.titre}](${u(adresseUne(a.slug))}): ${a.accroche} (publié le ${a.publie})`);
    l.push("");
  }
  l.push("## Conflits");
  l.push(
    `- [Inventaire des foyers de conflits](${u("/conflits")}): ${inventaire.nombre_entrees} fiches (conflits armés, violences armées, tensions géopolitiques), inventaire éditorial du ${inventaire.date_inventaire}, chaque fiche avec sa source. Ce n'est ni un décompte officiel de guerres ni un flux d'actualité ; le détail est dans ${u("/llms-full.txt")}.`,
  );
  l.push("");
  l.push("## Citer Datlas");
  l.push("- Citez la page précise et la source d'origine indiquée sous chaque chiffre (organisme, jeu de données, année). Datlas compile et met en forme des données publiques ; il ne les produit pas.");
  l.push("- Une valeur absente d'une source reste absente sur Datlas : elle n'est jamais remplacée par zéro ni estimée sans le dire.");
  l.push(`- Ce fichier est régénéré à chaque construction du site (dernière : ${new Date().toISOString().slice(0, 10)}).`);
  l.push("");
  return l.join("\n") + "\n";
}

function texte(): string {
  const base = llmsCourt();
  const marque = "\n## Optional\n";
  const i = base.lastIndexOf(marque);
  return i === -1 ? `${base}\n${complements()}` : `${base.slice(0, i + 1)}${complements()}${base.slice(i + 1)}`;
}

export function GET() {
  return new Response(texte(), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
