/* ═══════════════════════════════════════════════════════════════════════════
   LES ARTICLES À LA UNE : LA LISTE LÉGÈRE

   Titre, accroche, adresse : ce que lisent la page d'accueil, la page « Tous
   les articles » et le plan du site. Le contenu de chaque article (et ses
   chiffres, calculés) vit dans registre.tsx.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface EntreeUne {
  slug: string;
  titre: string;
  /** Le titre court des cartes de l'accueil. */
  court: string;
  accroche: string;
  rubrique: string;
  publie: string;
  mots: string;
  /** Les pays dont l'article parle (slug de leur fiche, nom français). */
  pays: { slug: string; fr: string }[];
}

export const CATALOGUE_UNE: EntreeUne[] = [
  {
    slug: "ukraine-pourquoi-strategique-economiquement",
    titre: "Pourquoi l'Ukraine est-elle si stratégique économiquement ?",
    court: "Pourquoi l'Ukraine est-elle si stratégique économiquement ?",
    accroche: "Huile de tournesol, blé, pommes de terre, ports de la mer Noire : ce que pèse l'Ukraine dans l'économie mondiale, et ce que la guerre a changé.",
    rubrique: "Géopolitique",
    publie: "2026-12-12",
    mots: "ukraine guerre blé huile de tournesol céréales mer noire économie stratégique russie",
    pays: [{ slug: "ukraine", fr: "Ukraine" }],
  },
  {
    slug: "plus-grandes-alliances-economiques-mondiales",
    titre: "Quelles sont les plus grandes alliances économiques mondiales ?",
    court: "Quelles sont les plus grandes alliances économiques mondiales ?",
    accroche: "G7, BRICS, Union européenne, RCEP, ACEUM, Mercosur : le poids de chaque alliance dans le PIB et la population du monde.",
    rubrique: "Économie",
    publie: "2026-12-12",
    mots: "alliances économiques g7 brics union européenne rcep aceum alena mercosur asean cptpp libre-échange",
    pays: [],
  },
  {
    slug: "quel-pays-dominera-dans-20-ans",
    titre: "Quel pays devrait dominer l'économie mondiale dans 20 ans ?",
    court: "Quel pays devrait dominer dans 20 ans ?",
    accroche: "États-Unis, Chine, Inde : où mènerait le rythme des dix dernières années s'il se prolongeait vingt ans, et ce que dit la démographie.",
    rubrique: "Économie",
    publie: "2026-12-12",
    mots: "puissance économique 2045 avenir chine états-unis inde croissance projection première économie mondiale",
    pays: [
      { slug: "etats-unis", fr: "États-Unis" },
      { slug: "chine", fr: "Chine" },
      { slug: "inde", fr: "Inde" },
    ],
  },
];

export const adresseUne = (slug: string) => `/articles/${slug}`;
export const entreeUne = (slug: string) => CATALOGUE_UNE.find((e) => e.slug === slug);
