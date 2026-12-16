import type { Metadata } from "next";
import Link from "next/link";
import { PageConfiance } from "@/components/legal/PageConfiance";
import { jsonLdString } from "@/lib/schema";
import { CONTACT, EQUIPE } from "@/data/equipe";

/* ═══════════════════════════════════════════════════════════════════════════
   /a-propos, QUI FAIT CE TRAVAIL

   Sur des sujets d'argent public, les moteurs regardent qui parle autant que
   ce qui est dit. Cette page existe pour répondre : ce que le projet fait, ce
   qu'il refuse de faire, et comment le prendre en défaut.

   Elle ne nomme personne tant que `src/data/equipe.ts` est vide. Une équipe
   inventée sur une page « à propos » serait exactement le contenu fabriqué
   que le reste du projet refuse.
   ═══════════════════════════════════════════════════════════════════════════ */

import { DESCRIPTION_SITE, ID_ORGANISATION, ID_SITE, SITE_URL as siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "À propos de Datlas : atlas des données mondiales" },
  description: DESCRIPTION_SITE,
  keywords: ["à propos", "qui sommes-nous", "équipe", "méthode éditoriale", "données publiques"],
  alternates: { canonical: "/a-propos" },
  openGraph: {
    type: "website",
    url: `${siteUrl}/a-propos`,
    title: "À propos de Datlas",
    description:
      "Rendre lisibles des données publiques : diversification des sources, recoupement, traçabilité.",
  },
};

export default function Page() {
  /* Une page « à propos », pas une deuxième déclaration d'organisation : le
     gabarit du site en pose déjà une, et deux nœuds de même type au premier
     niveau se contredisent au lieu de se renforcer. Celle-ci est l'objet de
     la page, et le dit ainsi. */
  const organisation = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "À propos de Datlas",
    url: `${siteUrl}/a-propos`,
    isPartOf: { "@id": ID_SITE },
    mainEntity: {
    "@type": "Organization",
    "@id": ID_ORGANISATION,
    name: "Datlas",
    url: siteUrl,
    description: DESCRIPTION_SITE,
    ...(CONTACT ? { email: CONTACT } : {}),
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: `${siteUrl}/contact` },
    ...(EQUIPE.length
      ? {
          member: EQUIPE.map((m) => ({
            "@type": "Person",
            name: m.nom,
            jobTitle: m.role,
            ...(m.lien ? { sameAs: [m.lien] } : {}),
          })),
        }
      : {}),
    },
  };

  const fil = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "À propos", item: `${siteUrl}/a-propos` },
    ],
  };

  return (
    <PageConfiance>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(organisation) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(fil) }} />
      <div className="hub">
        <nav className="hub-fil" aria-label="Fil d'Ariane">
          <Link href="/">Accueil</Link>
          <span aria-hidden="true">›</span>
          <span>À propos</span>
        </nav>

        <h1 className="hub-h1">À propos de Datlas</h1>
        <p className="hub-chapo">
          Datlas est un atlas de données publiques pour comparer les pays et comprendre
          l’économie, la démographie et la géopolitique. Nous ne réalisons pas d’enquêtes statistiques ;
          nous rendons lisibles les données publiées par les institutions et expliquons leurs limites.
        </p>

        <h2 className="hub-h2">Ce que nous faisons</h2>
        <ul className="hub-puces">
          <li>
            <b>Revenir à la source primaire.</b> Nous cherchons la publication d’origine et
            croisons les sources quand elles mesurent un phénomène comparable.
          </li>
          <li>
            <b>Recouper.</b> Quand deux sources divergent, nous ne choisissons pas la plus
            commode : nous expliquons pourquoi elles divergent, parce que l’écart est presque
            toujours une différence de périmètre, pas une erreur.
          </li>
          <li>
            <b>Rendre traçable.</b> Chaque valeur affichée porte son unité, sa période, son
            périmètre et l’adresse de la publication d’origine. Le lecteur doit pouvoir
            vérifier sans nous croire sur parole.
          </li>
        </ul>

        <h2 className="hub-h2">Ce que nous ne faisons pas</h2>
        <ul className="hub-puces">
          <li>
            <b>Nous ne comblons pas les trous.</b> Une année qu’une source ne publie pas
            reste absente. Elle ne devient jamais zéro, ni une moyenne, ni la valeur de
            l’année précédente.
          </li>
          <li>
            <b>Nous ne dramatisons pas un chiffre.</b> Les formules qui transforment un montant en
            catastrophe (« chaque habitant doit tant », « nos enfants rembourseront ») sont des
            raccourcis économiquement faux. Nous ne les employons pas.
          </li>
          <li>
            <b>Nous explicitons les choix de présentation.</b> L’indicateur, la période et
            l’échelle influencent ce qu’on observe. Nous séparons ces choix des faits mesurés.
          </li>
        </ul>

        <h2 className="hub-h2">Le rôle des outils d’intelligence artificielle</h2>
        <p className="hub-p">
          Nous nous en servons comme d’une assistance : pour rapprocher des sources, repérer
          des écarts, harmoniser des terminologies entre publications de langues différentes. Les
          valeurs chiffrées viennent des institutions qui les publient et ne sont jamais générées.
          La responsabilité de ce qui est publié est humaine et ne se délègue pas.
        </p>

        {EQUIPE.length > 0 && (
          <>
            <h2 className="hub-h2">L’équipe</h2>
            <ul className="hub-liste">
              {EQUIPE.map((m) => (
                <li key={m.nom}>
                  <div>
                    <b>{m.nom}</b>
                    <span>
                      {m.role}
                      {m.parcours ? `, ${m.parcours}` : ""}
                    </span>
                    {m.lien && (
                      <a href={m.lien} rel="noopener noreferrer" target="_blank">
                        Profil public
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className="hub-h2">Notre mission</h2>
        <p className="hub-p">
          Faire maîtriser les grands sujets du monde, géopolitique, économie, démographie, conflits et ressources, de manière
          ludique et interactive : explorer un globe, comparer deux pays, réviser ce que l&apos;on a appris dans son{" "}
          <Link href="/carnet">carnet</Link>, et retenir dans le temps. Le site est gratuit, sans publicité, et le restera.
        </p>

        <h2 className="hub-h2">Qui édite Datlas</h2>
        <p className="hub-p">
          Datlas est édité par une personne morale indépendante, qui ne reçoit aucun financement d&apos;un acteur cité dans
          ses pages. Les informations légales (éditeur, hébergeur) sont sur la page{" "}
          <Link href="/mentions-legales">mentions légales</Link>.
        </p>

        <h2 className="hub-h2">Nous corriger</h2>
        <p className="hub-p">
          Une erreur de chiffre, de périmètre ou de source est une erreur que nous voulons connaître :{" "}
          <Link href="/contact?objet=erreur">signalez-la par le formulaire de contact</Link>. Chaque signalement est vérifié sous
          sept jours et, s&apos;il est fondé, la page est corrigée. On peut aussi en débattre sur <Link href="/forum">le forum</Link>.
        </p>

        <p className="hub-note">
          Comment la base est construite et contrôlée :{" "}
          <Link href="/methodologie-donnees">méthodologie de la base</Link>. Comment un article
          s’écrit : <Link href="/methodologie">méthodologie éditoriale</Link>. Toutes nos sources : <Link href="/sources">sources</Link>.
        </p>
      </div>
    </PageConfiance>
  );
}
