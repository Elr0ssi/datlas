import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { EnTete, Pied } from "@/components/concept/pieces";
import { Faq, Fil, JsonLd, schemaFaq, schemaFil } from "@/components/seo/Elements";
import { drapeau } from "@/lib/drapeau";
import { paireParSlug, pairesVedettes, paysVedettes, slugPaire } from "@/data/seo/pays";
import { descriptionDuel, faqDuel, fois, introDuel, LIGNES } from "@/data/seo/textes";
import { lireComparaison } from "@/data/seo/comparaison";
import { avec, cap, deNom, nf } from "@/data/seo/francais";
import { ID_SITE, SITE_URL, urlAbs } from "@/lib/site";
import "@/components/concept/concept.css";
import "@/components/seo/seo.css";

/* Les comparaisons des pays les plus recherchés sont construites à la compilation ;
   toute autre paire, Burkina Faso et Congo, France et Irlande, se construit à la première visite. */
export const revalidate = 2592000;
export const dynamicParams = true;

export function generateStaticParams() {
  return pairesVedettes(14).map(([a, b]) => ({ paire: slugPaire(a, b) }));
}

export async function generateMetadata({ params }: { params: Promise<{ paire: string }> }): Promise<Metadata> {
  const { paire } = await params;
  const p = paireParSlug(paire);
  if (!p) return {};
  const url = urlAbs(`/comparer/${p.canonique}`);
  const comparaison = lireComparaison(p.a, p.b);
  const title = comparaison.titre;
  const description = descriptionDuel(comparaison.gauche, comparaison.droite);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/comparer/${p.canonique}` },
    openGraph: { type: "article", url, title, description, siteName: "Datlas", locale: "fr_FR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Page({ params }: { params: Promise<{ paire: string }> }) {
  const { paire } = await params;
  const p = paireParSlug(paire);
  if (!p) notFound();
  /* Une comparaison n'a qu'une adresse : l'ordre inverse y renvoie. */
  if (p.canonique !== paire) permanentRedirect(`/comparer/${p.canonique}`);
  const { a, b } = p;

  const comparaison = lireComparaison(a, b);
  const { gauche, droite, aDonneeCommune, titre } = comparaison;
  const faq = faqDuel(a, b, comparaison);
  const url = urlAbs(`/comparer/${p.canonique}`);
  const lignes = LIGNES.flatMap((l) => {
    const compareHistorique = l.id === "population" || l.id === "pib";
    const va = l.get(compareHistorique ? gauche : a);
    const vb = l.get(compareHistorique ? droite : b);
    return va || vb ? [{ l, va, vb }] : [];
  });
  const autresA = paysVedettes(14).filter((x) => x.nom !== a.nom && x.nom !== b.nom).slice(0, 8);
  const croissance = (f: typeof a) => (f.pib && f.pib1960 && f.pib1960.annee < f.pib.annee ? { x: f.pib.v / f.pib1960.v, depuis: f.pib1960.annee } : null);
  const ca = croissance(a);
  const cb = croissance(b);

  const graphe = [
    schemaFil([{ label: "Accueil", url: SITE_URL }, { label: "Comparer", url: urlAbs("/comparer") }, { label: `${a.fr} ou ${b.fr}`, url }]),
    schemaFaq(faq),
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: titre,
      description: descriptionDuel(gauche, droite),
      inLanguage: "fr",
      isPartOf: { "@id": ID_SITE },
      about: [
        { "@type": "Country", name: a.fr },
        { "@type": "Country", name: b.fr },
      ],
    },
  ];

  return (
    <div className="cg sg">
      <EnTete actif="Comparer" />
      <JsonLd data={graphe} />
      <main className="sg-page">
        <Fil items={[{ label: "Accueil", href: "/" }, { label: "Comparer", href: "/comparer" }, { label: `${a.fr} ou ${b.fr}` }]} />
        <h1 className="sg-h1">{a.fr} <span>ou</span> {b.fr} : la comparaison</h1>
        <p className="sg-intro">{introDuel(gauche, droite) || "Les chiffres ci-dessous indiquent les données disponibles et leur année de référence."}</p>
        {!aDonneeCommune && <p className="sg-note">Aucune année commune n’est disponible pour les indicateurs annuels des deux pays. Les dernières valeurs sont affichées séparément, sans écart calculé entre elles.</p>}

        <div className="sg-duel">
          {[a, b].map((f) => (
            <div key={f.slug}>
              <span className="sg-drap" aria-hidden="true">{drapeau(f.iso2)}</span>
              <h2><Link href={`/pays/${f.slug}`}>{f.fr}</Link></h2>
            </div>
          ))}
        </div>

        <div className="sg-cta">
          <Link href={`/comparer?pays=${encodeURIComponent(a.nom)},${encodeURIComponent(b.nom)}`} className="sg-bouton">Ouvrir dans le comparateur</Link>
          <Link href={`/pays/${a.slug}`} className="sg-bouton sg-bouton-2">Fiche {deNom(a.fr)}</Link>
          <Link href={`/pays/${b.slug}`} className="sg-bouton sg-bouton-2">Fiche {deNom(b.fr)}</Link>
        </div>

        <section className="sg-sec" aria-labelledby="sg-tab">
          <h2 id="sg-tab" className="sg-h2">{cap(a.fr)} et {b.fr}, indicateur par indicateur</h2>
          <table className="sg-tab">
            <caption className="sr-only">Comparaison chiffrée de {a.fr} et {b.fr}</caption>
            <thead>
              <tr>
                <th scope="col">Indicateur</th>
                <th scope="col">{a.fr}</th>
                <th scope="col">{b.fr}</th>
                <th scope="col">Écart</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map(({ l, va, vb }) => {
                const memePeriode = va && vb && va.annee === vb.annee;
                const ga = memePeriode && va && vb && va.v > vb.v;
                const gb = memePeriode && va && vb && vb.v > va.v;
                return (
                  <tr key={l.id}>
                    <th scope="row">{l.label}</th>
                    <td className={ga ? "sg-gagne" : undefined}>{va ? l.fmt(va.v) : "–"}{va?.annee ? <small>{va.annee}</small> : null}</td>
                    <td className={gb ? "sg-gagne" : undefined}>{vb ? l.fmt(vb.v) : "–"}{vb?.annee ? <small>{vb.annee}</small> : null}</td>
                    <td>{memePeriode && l.ratioOk && va && vb && va.v > 0 && vb.v > 0 ? `×${nf(Math.max(va.v, vb.v) / Math.min(va.v, vb.v), Math.max(va.v, vb.v) / Math.min(va.v, vb.v) >= 10 ? 0 : 1)}` : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="sg-note">Pour le PIB et la population, le tableau privilégie la dernière année disponible pour les deux pays. À défaut, il conserve la dernière observation de chaque pays, sans calculer d’écart entre années différentes. Les années figurent sous les chiffres.</p>
        </section>

        {(ca || cb) && (
          <section className="sg-sec" aria-labelledby="sg-evo">
            <h2 id="sg-evo" className="sg-h2">Depuis {ca?.depuis ?? cb?.depuis}</h2>
            <p className="sg-intro">
              {[
                ca && `Le PIB ${deNom(a.fr)} a été multiplié par ${nf(ca.x, ca.x >= 10 ? 0 : 1)} depuis ${ca.depuis}`,
                cb && `celui ${deNom(b.fr)} par ${nf(cb.x, cb.x >= 10 ? 0 : 1)} depuis ${cb.depuis}`,
              ]
                .filter(Boolean)
                .join(", ")}{" "}
              (dollars courants).
              {a.pib && b.pib && a.pib.annee === b.pib.annee && a.pib1960 && b.pib1960 && a.pib1960.annee === b.pib1960.annee
                ? ` L’écart entre les deux économies en ${a.pib.annee} est de ${fois(a.pib.v, b.pib.v)}, contre ${fois(a.pib1960.v, b.pib1960.v)} en ${a.pib1960.annee}.`
                : ""}
            </p>
          </section>
        )}

        <Faq titre={`Questions sur ${avec(a.fr)} et ${avec(b.fr)}`} questions={faq} />

        <section className="sg-sec" aria-labelledby="sg-plus">
          <h2 id="sg-plus" className="sg-h2">Autres comparaisons</h2>
          <ul className="sg-liens">
            {autresA.map((x) => (
              <li key={`a-${x.slug}`}><Link href={`/comparer/${slugPaire(a, x)}`}>{cap(a.fr)} ou {x.fr}</Link></li>
            ))}
            {autresA.map((x) => (
              <li key={`b-${x.slug}`}><Link href={`/comparer/${slugPaire(b, x)}`}>{cap(b.fr)} ou {x.fr}</Link></li>
            ))}
          </ul>
        </section>

        <p className="sg-note">
          Sources : Banque mondiale (WDI), FMI, Nations Unies (World Population Prospects 2024). Les valeurs sont datées ; les comparaisons chiffrées utilisent des périodes communes. Superficies approchées à partir du fond de carte du site.{" "}
          <Link href="/methodologie-donnees">Notre méthode</Link> · <Link href="/pays">Tous les pays</Link>
        </p>
      </main>
      <Pied />
    </div>
  );
}
