import type { Metadata } from "next";
import Link from "next/link";
import { EnTete, Pied } from "@/components/concept/pieces";
import "@/components/concept/concept.css";
import "@/components/legal/legal.css";

/* ═══════════════════════════════════════════════════════════════════════════
   /lab — INDEX DES VERSIONS EXPÉRIMENTALES

   Page nouvelle et isolée : aucun menu existant n'y renvoie et elle n'est pas indexée.
   Elle sert au fondateur à comparer chaque prototype avec la page de référence qu'il
   pourrait un jour compléter ou remplacer. Aucune version expérimentale ne remplace
   une page existante sans décision explicite.
   ═══════════════════════════════════════════════════════════════════════════ */

export const metadata: Metadata = {
  title: { absolute: "Lab — versions expérimentales | Datlas" },
  description: "Prototypes Datlas en cours d'évaluation. Pages non publiées.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

type Experience = {
  nom: string;
  href: string;
  reference: { libelle: string; href: string } | null;
  objectif: string;
  ajouts: string[];
  limites: string[];
  rapport: string;
};

const EXPERIENCES: Experience[] = [
  {
    nom: "Géopolitique V2 — Test",
    href: "/lab/geopolitique-v2",
    reference: { libelle: "Conflits", href: "/conflits" },
    objectif: "Faire de la géopolitique un pilier : organisations et alliances, chronologies sourcées, conflits actifs mesurés.",
    ajouts: [
      "Carte des membres de huit organisations (OTAN, UE, OTSC, OCS, BRICS, ASEAN, UA, G20), avec dates d'adhésion et statuts particuliers",
      "Chronologies Russie–Ukraine et Soudan : chaque événement daté, sourcé et typé (fait établi, estimation, revendication, contesté)",
      "Tableau des conflits actifs selon UCDP 26.1, rendu en HTML",
      "Convention cartographique explicite pour les territoires contestés",
    ],
    limites: [
      "Listes de membres recoupées sur des sources secondaires datées, à revérifier sur les sites officiels",
      "Deux chronologies seulement",
    ],
    rapport: "docs/pilotage/agents/04-geopolitique.md",
  },
  {
    nom: "Passages maritimes — Lab",
    href: "/lab/passages-maritimes",
    reference: null,
    objectif: "Comprendre visuellement le rôle des détroits et canaux dans le commerce mondial et ce que coûte leur perturbation.",
    ajouts: [
      "Globe des passages stratégiques, transition monde → région → détail",
      "Transits mensuels IMF PortWatch pour 28 passages (2019 → décembre 2026)",
      "Filtre par marchandise, comparaison d'itinéraires, simulateur de perturbation à formule affichée",
      "Tableau et FAQ lisibles sans JavaScript",
    ],
    limites: [
      "Chiffres pétrole et GNL (EIA) arrêtés à juin 2025",
      "Péages et détours tirés de sources secondaires, marqués « à recouper »",
    ],
    rapport: "docs/pilotage/agents/05-flux-maritimes.md",
  },
  {
    nom: "Accueil — onglet Test",
    href: "/lab/datlas-home-v2",
    reference: { libelle: "Accueil", href: "/" },
    objectif: "Parcours immersif de l'accueil autour du globe Datlas.",
    ajouts: ["Parcours en neuf vues synchronisé avec le globe", "Chiffres, articles et classements intégrés à l'animation"],
    limites: ["Liaisons et passage maritime schématiques"],
    rapport: "src/app/lab/datlas-home-v2/README.md",
  },
];

export default function IndexLab() {
  return (
    <div className="cg lg">
      <EnTete />
      <main className="lg-col">
        <nav className="lg-fil" aria-label="Fil d'Ariane">
          <Link href="/">Accueil</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Lab</span>
        </nav>
        <h1 className="lg-h1">Lab — versions expérimentales</h1>
        <p className="lg-chapo">
          Prototypes en cours d&apos;évaluation. Ils sont isolés du reste du site, exclus des moteurs de recherche,
          et ne remplacent aucune page existante. Chacun se compare à sa page de référence, qui reste en ligne telle quelle.
        </p>
        {EXPERIENCES.map((e) => (
          <section key={e.href} aria-labelledby={`lab-${e.href}`}>
            <h2 id={`lab-${e.href}`} className="lg-h">
              <Link href={e.href} prefetch={false}>{e.nom}</Link>
            </h2>
            <p>
              <strong>Expérimental.</strong> {e.objectif}{" "}
              {e.reference ? (
                <>Page de référence : <Link href={e.reference.href}>{e.reference.libelle}</Link>.</>
              ) : (
                <>Nouveau module, sans équivalent sur le site.</>
              )}
            </p>
            <p>Ce que le prototype ajoute :</p>
            <ul>{e.ajouts.map((a) => <li key={a}>{a}</li>)}</ul>
            <p>Limites connues :</p>
            <ul>{e.limites.map((a) => <li key={a}>{a}</li>)}</ul>
            <p>Rapport détaillé dans le dépôt : <code>{e.rapport}</code></p>
          </section>
        ))}
      </main>
      <Pied />
    </div>
  );
}
