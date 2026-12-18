"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe2, GraduationCap, HeartPulse, ShieldAlert } from "lucide-react";
import type { FicheArticle } from "@/data/concept/conceptGeo";
import type { FicheDebat, LigneSource, SocleEco } from "@/data/concept/conceptEconomie";
import type { CountryEconomyData, EconomyMetricId, EconomyYear } from "@/types";
import { Dessin, Jetons } from "./Jetons";
import { Selecteur } from "./Selecteur";
import { monnaieCourante, useMonnaie } from "./Monnaie";
import { convertir, fiche } from "@/data/finance/tauxChange";
import { Loupe } from "./Loupe";
import { EnTete, ImagePlaceholder, LENT, Monte, Pied, TitreSection } from "./pieces";
import { useRechercheTableau } from "./rechercheTableau";
import { gelerOdometres, Odometre } from "./Roulement";
import { Lettres, MOT_MONNAIE } from "./Lettres";
import { GlobeEco, familleDe, TOUTES } from "./GlobeEco";
import { cle } from "@/data/concept/cle";
import { Titre, usePret, useProgression, useSocleComplet, useVu } from "./ouverture";
import "./concept.css";
import "./v2eco.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE ÉCONOMIE DU PROTOTYPE

   Même langage que la page Monde, mais une seule matière : le socle
   économique, date par date. Tout ce qui s'affiche ici vient de la
   base du site. Une année qu'une source ne publie pas pour un pays reste
   absente, le pays sort du classement de cette année-là, il n'y figure pas
   avec un zéro.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Le PIB mondial du dernier millésime, sommé côté serveur : le bandeau en
    direct n'a besoin que de ce total, pas du socle pays par pays. */
export interface PibMonde {
  total: number;
  n: number;
  annee: number;
}

export interface EcoProps {
  /** Un bloc rendu juste avant le pied de page (liens vers les pages détaillées). */
  avantPied?: React.ReactNode;
  /** Le socle, allégé à la dernière année publiée : la page s'affiche
      aussitôt, le reste des années arrive juste après (voir socleUrl). */
  socle: SocleEco;
  /** L'adresse du socle complet, chargé une fois la page affichée. */
  socleUrl: string;
  pibMonde: PibMonde;
  /* Les compteurs qui couraient en ouverture sont sortis de la page. Le
     composant reste dans le dépôt : les remettre tient en une ligne, ailleurs
     et plus discrets si on le souhaite. */
  sources: LigneSource[];
  debats: FicheDebat[];
  articles: FicheArticle[];
  faq: { question: string; answer: string }[];
  /** « v2 » : l'essai néo-média de la page, même logique et mêmes données. */
  variante?: "v2";
}

type Col =
  | "pib"
  | "pibHab"
  | "balance"
  | "dette"
  | "detteMontant"
  | "inflation"
  | "chomage"
  | "actifs"
  | "retraite"
  | "entreprises";

type Rang = { nom: string; fr: string } & Record<Col, number | null>;

/* La colonne du classement correspondant à chaque métrique du site. Le
   classement et le globe parlent ainsi de la même chose. */
/* Le champ de la base derrière chaque métrique, pour lire une série. */
const CHAMP_DE: Partial<Record<EconomyMetricId, string>> = {
  gdp: "gdp",
  gdp_per_capita: "gdp_per_capita",
  trade_balance: "trade_balance",
  debt_ratio: "debt_ratio",
  debt_amount: "debt_amount",
  inflation: "inflation",
  unemployment: "unemployment",
  active_population: "active_population",
  retirement_age: "retirement_age",
  companies: "companies",
};

/* Les mots qui rapprochent un article d'un indicateur. Écrits, pas déduits :
   les libellés du site sont des étiquettes de colonne, pas du vocabulaire
   d'article. */
const MOTS_DE: Partial<Record<EconomyMetricId, string[]>> = {
  gdp: ["pib", "croissance", "économie mondiale"],
  gdp_per_capita: ["pib par habitant", "habitant", "niveau de vie", "pib"],
  trade_balance: ["balance", "commerce", "échange", "exportation", "importation"],
  debt_ratio: ["dette", "emprunt", "déficit"],
  debt_amount: ["dette", "emprunt", "déficit"],
  inflation: ["inflation", "prix", "pouvoir d'achat"],
  unemployment: ["chômage", "emploi", "travail"],
  active_population: ["population", "emploi", "actif", "démographie"],
  retirement_age: ["retraite", "pension"],
  companies: ["entreprise", "industrie", "marché"],
};

const COL_DE: Partial<Record<EconomyMetricId, Col>> = {
  gdp: "pib",
  gdp_per_capita: "pibHab",
  trade_balance: "balance",
  debt_ratio: "dette",
  debt_amount: "detteMontant",
  inflation: "inflation",
  unemployment: "chomage",
  active_population: "actifs",
  retirement_age: "retraite",
  companies: "entreprises",
};

type Unite = "md" | "eur" | "pct" | "hab" | "ans" | "k";

/* Le classement montre les colonnes de la famille regardée, pas les dix à la
   fois : dix colonnes de chiffres ne se comparent pas, elles se subissent. */
const COLONNES: { id: Col; label: string; unite: Unite; famille: string }[] = [
  { id: "pib", label: "PIB", unite: "md", famille: "pib" },
  { id: "pibHab", label: "PIB / hab.", unite: "eur", famille: "pib" },
  { id: "balance", label: "Balance", unite: "md", famille: "pib" },
  { id: "dette", label: "Dette / PIB", unite: "pct", famille: "dette" },
  { id: "detteMontant", label: "Dette estimée", unite: "md", famille: "dette" },
  { id: "inflation", label: "Inflation", unite: "pct", famille: "dette" },
  { id: "chomage", label: "Chômage", unite: "pct", famille: "chomage" },
  { id: "actifs", label: "Population active", unite: "hab", famille: "chomage" },
  { id: "retraite", label: "Retraite", unite: "ans", famille: "chomage" },
  { id: "entreprises", label: "Entreprises (estimation)", unite: "k", famille: "entreprises" },
];

function val(v: number | null, unite: Unite) {
  if (v === null) return "n.d.";
  if (unite === "ans") return `${Math.round(v)} ans`;
  if (unite === "k") return `${Math.round(v).toLocaleString("fr-FR")} k`;
  if (unite === "hab") return `${v.toFixed(1).replace(".", ",")} M`;
  if (unite === "pct") return `${v.toFixed(1).replace(".", ",")} %`;
  if (unite === "eur") return `${Math.round(v).toLocaleString("fr-FR")} ${fiche(monnaieCourante()).unitaire}`;
  /* Une seule échelle pour les montants : des milliards, toujours. Un PIB en
     T$ face à une dette en Md $ oblige à diviser de tête avant de comparer. */
  return `${Math.round(v).toLocaleString("fr-FR")} ${fiche(monnaieCourante()).suffixe}`;
}


/* Deux cents lignes se reconstruisaient à chaque pixel de glissement sur la
   frise : le tableau ne dépend pas de l'année visée, seulement de l'année
   posée, et il n'a donc aucune raison de repasser par React entre-temps.
   C'est ce qui rendait la frise poisseuse. */
/* ── L'année en cours ────────────────────────────────────────────────────
   Le produit intérieur brut est un flux : il se renouvelle chaque année, et
   ce qu'un pays a produit depuis le premier janvier se déduit de sa dernière
   valeur publiée. Un compteur a donc un sens.

   Aucun autre indicateur ne s'y prête. Une dette est un stock qui
   s'accumule, un PIB par habitant et une balance commerciale ne se cumulent
   pas davantage. Le pas « en cours » n'apparaît donc sur la frise que
   lorsqu'on regarde le PIB, la frise suit ce que l'indicateur permet, comme
   elle suit déjà ce que les sources publient. */
const ANNEE_EN_COURS = 2026;
/** Les indicateurs exprimés en monnaie, donc convertibles. */
const MONETAIRE = new Set<EconomyMetricId>([
  "gdp",
  "gdp_per_capita",
  "trade_balance",
  "debt_amount",
]);
const SECONDES_PAR_AN = 365 * 24 * 3600;

/* ═══════════════════════════════════════════════════════════════════════════
   DONNÉES EN TEMPS RÉEL, AVANT LE GLOBE

   Le produit intérieur brut vient du socle, comme partout ailleurs sur le
   site : somme des pays à leur dernier millésime publié, convertie au taux
   de ce millésime, étalée sur l'année en cours depuis le 1er janvier.

   Les trois dépenses sont d'une autre nature : des débits constants, fixés
   depuis une date fixe, le 1er janvier 2026. Les montants et les débits
   par seconde sont ceux fournis, pas calculés ici ; il faudra leur trouver
   un nom de source avant de les présenter ailleurs que sur ce prototype. */
const AN_SECONDES = 365.2425 * 24 * 3600;
const EPOQUE_DEPENSES = Date.UTC(2026, 0, 1);

const DEPENSES_ECO: { id: string; label: string; parSeconde: number }[] = [
  { id: "militaires", label: "Dépenses militaires", parSeconde: 55_160 },
  { id: "medicales", label: "Dépenses médicales", parSeconde: 200_130 },
  { id: "educatives", label: "Dépenses éducatives", parSeconde: 132_610 },
];

/** Les articles de la rédaction qui ont déjà leur page. */
const LIENS_ARTICLES: Record<string, string | undefined> = {
  "dette-publique-france-2025-enjeux": "/pays/france/dette-publique",
};

/** L'adresse d'un article : la sienne, sinon celle de la table. */
const lienDe = (a: { slug: string; href?: string }) => a.href ?? LIENS_ARTICLES[a.slug];

function TempsReelEco({ pib, v2 = false }: { pib: PibMonde; v2?: boolean }) {
  const vue = useVu(140);
  const [monnaie] = useMonnaie();
  const f = fiche(monnaie);

  const departAnnee = useMemo(() => {
    const t = new Date(new Date().getFullYear(), 0, 1).getTime();
    return performance.now() - (Date.now() - t);
  }, []);
  const departDepenses = useMemo(() => performance.now() - (Date.now() - EPOQUE_DEPENSES), []);

  const pibMonnaie = convertir(pib.total, pib.annee, monnaie);

  return (
    <section
      ref={vue.ref as React.RefObject<HTMLElement>}
      className="cg-section cg-tr"
      id="temps-reel-eco"
      data-vu={vue.vu ? "1" : "0"}
    >
      <div className="cg-wrap">
        {v2 ? (
          <header className="v2-tete">
            <h2 className="v2-h2">Données en temps réel</h2>
            <p className="v2-sous">
              Depuis le 1<sup>er</sup> janvier 2026
            </p>
          </header>
        ) : (
          <TitreSection
            titre="Données en temps réel"
            sous={
              <>
                Depuis le 1<sup>er</sup> janvier 2026
              </>
            }
          />
        )}

        <div className="cg-cpt-l" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
          <div className={`cg-cpt${v2 ? " v2-cpt v2-cpt-pib" : ""}`} style={{ "--i": 0 } as React.CSSProperties}>
            <span className="cg-cpt-l2">PIB mondial</span>
            {pibMonnaie === null ? (
              <span className="cg-cpt-v">non convertible avant {f.depuis}</span>
            ) : (
              <>
                <Odometre
                  className="cg-cpt-v"
                  valeur={0}
                  parSeconde={pibMonnaie / AN_SECONDES}
                  depuis={departAnnee}
                  dec={3}
                  unite={` ${f.suffixe}`}
                />
                <Lettres
                  className="cg-cpt-n"
                  base={0}
                  /* L'odomètre compte en « Md $ » ; le montant en lettres
                     compte en dollars bruts, un milliard de fois plus. */
                  parSeconde={(pibMonnaie / AN_SECONDES) * 1e9}
                  depuis={departAnnee}
                  mot={MOT_MONNAIE[monnaie] ?? "dollars"}
                />
              </>
            )}
          </div>

          {DEPENSES_ECO.map((d, k) => (
            <div
              className={`cg-cpt${v2 ? ` v2-cpt v2-cpt-${d.id}` : ""}`}
              key={d.id}
              style={{ "--i": k + 1 } as React.CSSProperties}
            >
              <span className="cg-cpt-l2">{d.label}</span>
              <Odometre
                className="cg-cpt-v"
                valeur={0}
                parSeconde={d.parSeconde}
                depuis={departDepenses}
                dec={0}
                unite={" $"}
              />
              <Lettres className="cg-cpt-n" base={0} parSeconde={d.parSeconde} depuis={departDepenses} mot="dollars" />
            </div>
          ))}
        </div>

        {/* Repris par les moteurs de recherche, pas par l'œil : les mêmes
            grandeurs, dites avec les mots qu'on tape dans une recherche
            plutôt qu'avec ceux d'un compteur. */}
        <p className="sr-only">
          Produit intérieur brut mondial en temps réel, données récentes {pib.annee} : somme des{" "}
          {pib.n} pays du socle, convertie au taux de {pib.annee}, Banque mondiale (WDI). Dépenses
          militaires mondiales en temps réel, dépenses de santé et dépenses d’éducation dans le
          monde en temps réel : trois compteurs à débit constant depuis le 1<sup>er</sup> janvier
          2026, pour suivre l’évolution récente de chaque poste seconde après seconde.
        </p>
      </div>
    </section>
  );
}


/** Les indicateurs, sous le nom qu'on tape dans une adresse. */
const PAR_NOM: Record<string, EconomyMetricId> = {
  pib: "gdp",
  "pib-par-habitant": "gdp_per_capita",
  "balance-commerciale": "trade_balance",
  dette: "debt_ratio",
  "dette-montant": "debt_amount",
  inflation: "inflation",
  chomage: "unemployment",
  "population-active": "active_population",
  "age-retraite": "retirement_age",
  entreprises: "companies",
};
const VERS_NOM: Record<string, string> = Object.fromEntries(
  Object.entries(PAR_NOM).map(([n, id]) => [id, n]),
);

/* ═══════════════════════════════════════════════════════════════════════════
   LA FRISE

   Elle porte son année elle-même. C'est tout l'enjeu : tant qu'elle vivait
   dans l'état de la page, chaque pixel de glissement redessinait le globe, la
   fiche pays et le classement, soixante fois par seconde, pour un point qui
   bouge de trois pixels. Ici, glisser ne redessine que la frise ; la page
   n'apprend l'année qu'une fois le geste posé, ou après une courte attente.

   Les compteurs sont gelés le temps du geste. Ils ne mesurent pas une seconde
   qui passe, ils projettent une grandeur annuelle : les arrêter une seconde
   ne fausse rien, et cela rend au glissement les images qu'ils prenaient.
   ═══════════════════════════════════════════════════════════════════════════ */
const Frise = memo(function Frise({
  annees,
  valeur,
  onAnnee,
  sansTaux,
  piece,
}: {
  annees: number[];
  valeur: number;
  onAnnee: (a: number) => void;
  /** Vrai quand la monnaie choisie n'a pas de taux pour la date affichée. */
  sansTaux?: boolean;
  piece: { libelle: string };
}) {
  const [vue, setVue] = useState(valeur);
  /* L'année sous le doigt est aussi tenue dans une référence. Relâcher lit
     celle-ci et non celle du dernier rendu : un geste rapide envoie ses
     déplacements plus vite que React ne redessine, et la valider depuis l'état
     ramenait à l'année d'avant le geste. */
  const vueRef = useRef(valeur);
  const rail = useRef<HTMLDivElement>(null);
  const tire = useRef(false);
  const attente = useRef<number | null>(null);

  /* Un changement venu d'ailleurs, le menu du classement, par exemple,
     ramène le point où il doit être. */
  useEffect(() => {
    setVue(valeur);
    vueRef.current = valeur;
  }, [valeur]);
  useEffect(
    () => () => {
      if (attente.current) clearTimeout(attente.current);
      gelerOdometres(false);
    },
    [],
  );

  const vise = useCallback(
    (a: number, tout_de_suite = false) => {
      vueRef.current = a;
      setVue(a);
      if (attente.current) clearTimeout(attente.current);
      if (tout_de_suite) onAnnee(a);
      else attente.current = window.setTimeout(() => onAnnee(a), 110);
    },
    [onAnnee],
  );

  const viseX = (x: number) => {
    const el = rail.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (x - r.left) / (r.width || 1)));
    vise(annees[Math.round(t * (annees.length - 1))]);
  };

  const pct = (a: number) => {
    const i = annees.indexOf(a);
    return annees.length < 2 ? 0 : (i / (annees.length - 1)) * 100;
  };

  const jalons = annees.filter((a) => a % 10 === 0 || (a >= 2000 && a % 5 === 0));

  return (
    <div className="cg-frise2">
      <span className="cg-frise2-an">{vue}</span>

      <div className="cg-frise2-piste">
      {/* Une ligne, un point. On vise un repère, on glisse le point, ou on
          pousse aux flèches, un curseur qui ne répond qu'à la souris exclut
          ceux qui n'en tiennent pas. */}
      <div
        ref={rail}
        className="cg-frise2-rail"
        role="slider"
        tabIndex={0}
        aria-label="Date affichée"
        aria-valuemin={annees[0]}
        aria-valuemax={annees[annees.length - 1]}
        aria-valuenow={vue}
        aria-valuetext={String(vue)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          tire.current = true;
          gelerOdometres(true);
          viseX(e.clientX);
        }}
        onPointerMove={(e) => tire.current && viseX(e.clientX)}
        onPointerUp={() => {
          tire.current = false;
          gelerOdometres(false);
          vise(vueRef.current, true);
        }}
        onPointerCancel={() => {
          tire.current = false;
          gelerOdometres(false);
        }}
        onKeyDown={(e) => {
          const i = annees.indexOf(vueRef.current);
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            vise(annees[Math.max(0, i - 1)], true);
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            vise(annees[Math.min(annees.length - 1, i + 1)], true);
          } else if (e.key === "Home") {
            e.preventDefault();
            vise(annees[0], true);
          } else if (e.key === "End") {
            e.preventDefault();
            vise(annees[annees.length - 1], true);
          }
        }}
      >
        <span className="cg-frise2-ligne" aria-hidden="true" />
        <span className="cg-frise2-faite" aria-hidden="true" style={{ width: `${pct(vue)}%` }} />
        {jalons.map((a) => (
          <span key={a} className="cg-frise2-jalon" style={{ left: `${pct(a)}%` }} aria-hidden="true" />
        ))}
        <span className="cg-frise2-point" aria-hidden="true" style={{ left: `${pct(vue)}%` }} />
      </div>

      <div className="cg-frise2-bornes">
        {/* Toutes les années sont atteignables sur la ligne ; seules les
            décennies portent un libellé, et les demi-décennies à partir de
            2000 où la matière se resserre. Soixante-six étiquettes côte à côte
            ne se lisent pas. */}
        {annees
          .filter(
            (a) =>
              a !== ANNEE_EN_COURS &&
              (a % 10 === 0 ||
                (a >= 2000 && a % 5 === 0) ||
                a === vue ||
                a === annees[annees.length - 1]),
          )
          .map((a) => (
            <button
              key={a}
              type="button"
              className={`cg-frise2-b${a === vue ? " cg-frise2-b-on" : ""}`}
              style={{ left: `${pct(a)}%` }}
              onClick={() => vise(a, true)}
              tabIndex={-1}
            >
              {a}
            </button>
          ))}

        {/* Le pas en cours ne prend pas place sur la ligne : au bout du rail,
            sa position tombait à quelques pixels de la dernière année
            publiée et les deux libellés se recouvraient. Il continue la
            rangée plutôt que de flotter au-dessus : « en temps réel »,
            cliquable, juste après 2025. */}
        {annees[annees.length - 1] === ANNEE_EN_COURS && (
          <button
            type="button"
            className={`cg-frise2-direct${vue === ANNEE_EN_COURS ? " cg-frise2-direct-on" : ""}`}
            style={{ left: "100%" }}
            onClick={() => vise(ANNEE_EN_COURS, true)}
          >
            <span className="cg-frise2-direct-p" aria-hidden="true" />
            en temps réel
          </button>
        )}
      </div>

      </div>

      <p className="cg-frise-n">
        Les dates affichées sont celles publiées par la source. Rien n’est interpolé entre deux
        repères : une année absente reste absente.{" "}
        {sansTaux && (
          <>
            {" "}
            <b>
              Aucun taux de change {piece.libelle.toLowerCase()} n’existe pour {valeur} : les
              montants de cette date ne sont pas convertibles et les pays sortent du classement.
              Revenez au dollar, l’unité d’origine de la base, pour les lire.
            </b>
          </>
        )}
        {annees[annees.length - 1] === ANNEE_EN_COURS && (
          <>
            Sur le pas {ANNEE_EN_COURS}, les teintes du globe et les rangs restent ceux de{" "}
            {annees[annees.length - 2]}, dernière année publiée ; seul le compteur avance, à partir
            de cette valeur ramenée à la seconde.
          </>
        )}
      </p>
    </div>
  );
});

/* Le classement ne dessine que ce qui est à l'écran.

   Deux cents lignes de cinq cellules, c'est mille nœuds que React devait
   rapprocher à chaque changement d'année, pendant que le globe repeignait
   sa texture. Le cadre n'en montre qu'une douzaine : on ne rend que celles-là
   plus une marge, et deux cales tiennent la hauteur pour que la barre de
   défilement reste juste. */
const MARGE = 8;

const nomFr = (r: { fr: string }) => r.fr;

const Tableau = memo(function Tableau({
  lignes,
  colonnes,
  col,
  sens,
  choisi,
  onChoisi,
  onTrier,
  recherche,
}: {
  recherche: string;
  lignes: Rang[];
  colonnes: { id: Col; label: string; unite: Unite; famille: string }[];
  col: Col;
  sens: 1 | -1;
  choisi: string | null;
  onChoisi: (n: string) => void;
  onTrier: (c: Col) => void;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const allumee = useRef<HTMLElement | null>(null);
  const [haut, setHaut] = useState(44);
  const [fen, setFen] = useState({ a: 0, b: 30 });

  const mesure = useCallback(() => {
    const el = cadre.current;
    if (!el) return;
    const tr = el.querySelector("tbody tr[data-pays]") as HTMLElement | null;
    const h = tr?.offsetHeight || haut;
    if (h && Math.abs(h - haut) > 0.5) setHaut(h);
    const a = Math.max(0, Math.floor(el.scrollTop / h) - MARGE);
    const b = Math.min(lignes.length, Math.ceil((el.scrollTop + el.clientHeight) / h) + MARGE);
    setFen((p) => (p.a === a && p.b === b ? p : { a, b }));
  }, [haut, lignes.length]);

  useEffect(() => {
    mesure();
    const el = cadre.current;
    if (!el) return;
    const suit = () => mesure();
    el.addEventListener("scroll", suit, { passive: true });
    window.addEventListener("resize", suit);
    return () => {
      el.removeEventListener("scroll", suit);
      window.removeEventListener("resize", suit);
    };
  }, [mesure]);

  /* Trier ou changer d'année remet la lecture en haut : rester au millieu
     d'un classement qu'on vient de retourner n'a pas de sens. */
  useEffect(() => {
    cadre.current?.scrollTo({ top: 0 });
  }, [col, sens, lignes]);
  const trouvees = useRechercheTableau(cadre, lignes, nomFr, recherche, haut);

  const a = Math.min(fen.a, Math.max(0, lignes.length - 1));
  const b = Math.min(fen.b, lignes.length);
  const nCol = colonnes.length + 2;

  /* La lueur suit le pointeur : deux propriétés écrites sur la ligne
     survolée, rien de plus. On nettoie en sortant pour qu'aucune ligne ne
     reste allumée derrière le curseur. */
  const suitLePointeur = useCallback((e: React.PointerEvent<HTMLTableSectionElement>) => {
    const tr = (e.target as HTMLElement).closest("tr") as HTMLElement | null;
    if (!tr || !tr.dataset.pays) return;
    const r = tr.getBoundingClientRect();
    if (allumee.current && allumee.current !== tr) allumee.current.classList.remove("cg-tab-suivi");
    tr.classList.add("cg-tab-suivi");
    tr.style.setProperty("--x", `${e.clientX - r.left}px`);
    allumee.current = tr;
  }, []);
  const eteint = useCallback(() => {
    allumee.current?.classList.remove("cg-tab-suivi");
    allumee.current = null;
  }, []);

  return (
    <div
      className="cg-tab-cadre"
      ref={cadre}
      style={{ "--cg-tab-h": `${haut}px` } as React.CSSProperties}
    >
      <table className="cg-tab">
        <thead>
          <tr>
            <th className="cg-tab-r">#</th>
            <th className="cg-tab-p">Pays</th>
            {colonnes.map((c) => (
              <th key={c.id}>
                <button
                  type="button"
                  className={`cg-tri${col === c.id ? " cg-tri-on" : ""}`}
                  onClick={() => onTrier(c.id)}
                  aria-sort={col === c.id ? (sens === -1 ? "descending" : "ascending") : "none"}
                >
                  {c.label}
                  <span aria-hidden="true">{col === c.id ? (sens === -1 ? " ↓" : " ↑") : ""}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody onPointerMove={suitLePointeur} onPointerLeave={eteint}>
          {a > 0 && (
            <tr className="cg-tab-cale" aria-hidden="true">
              <td colSpan={nCol} style={{ height: a * haut }} />
            </tr>
          )}
          {lignes.slice(a, b).map((r, i) => (
            <tr
              key={r.nom}
              data-pays={r.nom}
              className={`${choisi === r.nom ? "cg-tab-on" : ""}${trouvees?.has(r.fr) ? " cg-tab-trouve" : ""}` || undefined}
              onClick={() => onChoisi(r.nom)}
            >
              <td className="cg-tab-r">{String(a + i + 1).padStart(2, "0")}</td>
              <td className="cg-tab-p">{r.fr}</td>
              {colonnes.map((c) => (
                <td key={c.id} className={r[c.id] === null ? "cg-tab-vide" : undefined}>
                  {val(r[c.id], c.unite)}
                </td>
              ))}
            </tr>
          ))}
          {b < lignes.length && (
            <tr className="cg-tab-cale" aria-hidden="true">
              <td colSpan={nCol} style={{ height: (lignes.length - b) * haut }} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
});

export function EconomiePage({ socle: socleLeger, socleUrl, pibMonde, sources, articles, debats, faq, variante, avantPied }: EcoProps) {
  const v2 = variante === "v2";
  const socle = useSocleComplet(socleLeger, socleUrl);
  /* La page ne connaît qu'une année : celle qu'elle affiche. L'année visée
     pendant qu'on glisse appartient à la frise, et n'en sort qu'une fois le
     geste posé, c'est ce qui l'empêche de redessiner le globe à chaque
     pixel. */
  const [annee, setAnnee] = useState(socle.annees[socle.annees.length - 1]);

  const [col, setCol] = useState<Col>("pib");
  /* La métrique du globe et la colonne triée sont liées : cliquer « Dette »
     sur le globe trie le classement sur la dette, et l'inverse aussi. C'est
     ce que faisait la carte du site, et c'est ce qui évite deux états qui
     racontent deux choses. */
  const [metrique, setMetrique] = useState<EconomyMetricId>("gdp");
  const [sens, setSens] = useState<1 | -1>(-1);
  const [filtre, setFiltre] = useState("");
  /* La marge par défaut faisait sortir la bande alors qu'il restait encore
     six fois sa hauteur de marge en bas d'écran : elle se refermait pendant
     qu'on la voyait encore, et le défilement naturel la coupait avant que le
     fondu n'ait fini. Une marge resserrée retarde la sortie jusqu'à ce que
     la bande ait presque entièrement quitté l'écran par le haut. */
  const bande = useVu(20);
  const haut = useVu(260);
  const ouverture = useProgression();
  /* Les tuiles n'arrivent qu'une fois la page chargée. Les faire partir
     pendant que le globe monte sa scène, c'est les faire sauter : le fil
     d'exécution est pris ailleurs, et une animation qui démarre dans une
     image à deux cents millisecondes se voit par à-coups. */
  /* L'adresse pilote la première vue.
   *
   * « /economie?pays=france&indicateur=pib&annee=2025 » ouvre la page sur la
   * France, le produit intérieur brut et 2025, et descend jusqu'au globe.
   * C'est ce qui permet à un moteur d'envoyer quelqu'un sur la réponse qu'il
   * cherchait plutôt qu'en haut d'une page longue.
   *
   * La lecture se fait au montage, dans le navigateur, et non par les
   * paramètres de rendu : la page reste entièrement statique, donc servie
   * depuis le cache pour tout le monde, quelle que soit l'adresse demandée.
   */
  const pret = usePret();
  const arrivee = useRef(false);
  const [qArticle, setQArticle] = useState("");
  const [choisi, setChoisi] = useState<string | null>("France");
  const [ouvert, setOuvert] = useState<number | null>(0);

  /* La dernière année réellement publiée, et l'état « on regarde l'année en
     cours ». Le classement, les teintes du globe et les rangs continuent de
     se lire sur la dernière année publiée : il n'existe pas de classement
     mondial de l'année en cours, et en fabriquer un serait inventer. */
  const [monnaie] = useMonnaie();
  const piece = fiche(monnaie);

  const derniereReelle = socle.annees[socle.annees.length - 1];
  const compteurPossible = metrique === "gdp";
  const enCours = annee === ANNEE_EN_COURS && compteurPossible;
  const anneeSocle = enCours ? derniereReelle : annee;

  /* ── L'adresse, lue une fois puis tenue à jour ───────────────────────── */
  useEffect(() => {
    if (arrivee.current) return;
    arrivee.current = true;
    const q = new URLSearchParams(window.location.search);

    const p = q.get("pays");
    if (p) {
      const k = cle(p);
      const t = socle.pays.find((x) => cle(x.nom) === k || cle(x.fr) === k);
      if (t) setChoisi(t.nom);
    }

    const i = q.get("indicateur");
    if (i && PAR_NOM[cle(i)]) {
      const m = PAR_NOM[cle(i)];
      setMetrique(m);
      setCol((COLONNES.find((c) => c.id === (CHAMP_DE[m] as Col))?.id ?? "pib") as Col);
    }

    /* L'année en cours ne fait pas partie du socle, aucune source ne l'a
       publiée, mais c'est une adresse légitime : elle ouvre le compteur. */
    const a = Number(q.get("annee"));
    if (Number.isFinite(a) && (socle.annees.includes(a) || a === ANNEE_EN_COURS)) setAnnee(a);

    /* On ne descend que si l'adresse demandait quelque chose : sans cela une
       visite ordinaire sauterait par-dessus l'ouverture. */
    if (p || i || q.get("annee")) {
      window.requestAnimationFrame(() =>
        document.getElementById("globe")?.scrollIntoView({ block: "start" }),
      );
    }
  }, [socle]);

  /* Le lien reste partageable : ce qu'on regarde est dans l'adresse, sans
     jamais empiler d'entrées dans l'historique. */
  useEffect(() => {
    if (!arrivee.current) return;
    const q = new URLSearchParams();
    if (choisi) q.set("pays", cle(socle.pays.find((x) => x.nom === choisi)?.fr ?? choisi));
    if (VERS_NOM[metrique]) q.set("indicateur", VERS_NOM[metrique]);
    q.set("annee", String(annee));
    window.history.replaceState(null, "", `${window.location.pathname}?${q}`);
  }, [choisi, metrique, annee, socle]);
  const rail = useRef<HTMLDivElement>(null);
  const rail2 = useRef<HTMLDivElement>(null);
  const rail3 = useRef<HTMLDivElement>(null);
  const prise2 = useRef<{ x: number; g: number } | null>(null);
  const prise3 = useRef<{ x: number; g: number } | null>(null);
  const tire = useRef(false);

  /* Les lignes de l'année, reconstituées depuis le format compact. Les
     colonnes dépendent de la date : une date qui ne publie pas un indicateur
     ne lui réserve pas de place. */
  const rangs = useMemo<Rang[]>(() => {
    const l = socle.lignes[anneeSocle] ?? [];
    const place = socle.cols[anneeSocle] ?? {};
    return l.map((ligne) => {
      const p = socle.pays[ligne[0] as number];
      const v = (c: string) => {
        const i = place[c];
        const x = i === undefined ? null : ligne[i];
        return typeof x === "number" && Number.isFinite(x) ? x : null;
      };
      return {
        nom: p.nom,
        fr: p.fr,
        /* Les quatre grandeurs en monnaie sont converties ici, une fois, au
           taux de l'année lue. Tout ce qui les consomme ensuite, le
           classement, les teintes du globe, le panneau, la courbe, le
           compteur, les reçoit déjà dans la bonne monnaie. Les teintes ne
           bougent pas pour autant : l'échelle est relative au maximum, et
           multiplier toutes les valeurs par le même taux ne change aucun
           rang. */
        pib: convertir(v("gdp"), anneeSocle, monnaie),
        pibHab: convertir(v("gdp_per_capita"), anneeSocle, monnaie),
        balance: convertir(v("trade_balance"), anneeSocle, monnaie),
        dette: v("debt_ratio"),
        detteMontant: convertir(v("debt_amount"), anneeSocle, monnaie),
        inflation: v("inflation"),
        chomage: v("unemployment"),
        actifs: v("active_population"),
        retraite: v("retirement_age"),
        entreprises: v("companies"),
      };
    });
  }, [socle, anneeSocle, monnaie]);

  /* Un pays sans valeur pour la colonne triée passe à la fin, jamais au
     rang le plus bas : ne pas savoir n'est pas être dernier. */
  const tries = useMemo(() => {
    return [...rangs].sort((a, b) => {
      const x = a[col];
      const y = b[col];
      if (x === null && y === null) return a.fr.localeCompare(b.fr);
      if (x === null) return 1;
      if (y === null) return -1;
      /* sens = −1 : du plus grand au plus petit. L'écart doit donc être
         pris dans l'ordre naturel puis retourné, pas l'inverse. */
      return (x - y) * sens;
    });
  }, [rangs, col, sens]);

  /* L'année remise au format de la base : le globe du site lit un EconomyYear,
     et on le reconstruit depuis le format compact plutôt que d'expédier au
     navigateur seize dates entiers. */
  const anneeEco = useMemo<EconomyYear>(() => {
    const countries: Record<string, CountryEconomyData> = {};
    for (const r of rangs) {
      countries[r.nom] = {
        gdp: r.pib ?? undefined,
        gdp_per_capita: r.pibHab ?? undefined,
        trade_balance: r.balance ?? undefined,
        debt_ratio: r.dette ?? undefined,
        debt_amount: r.detteMontant ?? undefined,
        inflation: r.inflation ?? undefined,
        unemployment: r.chomage ?? undefined,
        active_population: r.actifs ?? undefined,
        retirement_age: r.retraite ?? undefined,
        companies: r.entreprises ?? undefined,
      };
    }
    return { year: annee, label: String(annee), dataNote: "", countries };
  }, [rangs, annee]);

  /* La série du pays choisi, date par date, pour la courbe. Une
     année sans valeur reste nulle : la courbe se coupe, elle ne descend pas
     à zéro. */
  const serie = useMemo(() => {
    const idx = choisi ? socle.pays.findIndex((p) => p.nom === choisi) : -1;
    const c = CHAMP_DE[metrique];
    return socle.annees.map((a) => {
      if (idx < 0 || !c) return { annee: a, v: null };
      const i = (socle.cols[a] ?? {})[c];
      const l = i === undefined ? undefined : (socle.lignes[a] ?? []).find((x) => x[0] === idx);
      const v = l ? l[i] : null;
      const brut = typeof v === "number" && Number.isFinite(v) ? v : null;
      /* Chaque point est converti au taux de sa propre année. C'est là que
         la courbe change de forme selon la monnaie, et c'est voulu : le
         produit intérieur brut français a reculé en dollars entre 2008 et
         2015 alors qu'il montait en euros. Les deux lectures sont justes,
         elles ne répondent pas à la même question. */
      return { annee: a, v: MONETAIRE.has(metrique) ? convertir(brut, a, monnaie) : brut };
    });
  }, [socle, choisi, metrique, monnaie]);

  /* Les colonnes de la famille en cours, plus le PIB qui sert de repère
     commun, on compare toujours quelque chose au poids de l'économie. */
  const colonnes = useMemo(() => {
    const f = familleDe(metrique).id;
    const l = COLONNES.filter((c) => c.famille === f);
    return f === "pib" ? l : [COLONNES[0], ...l];
  }, [metrique]);

  /* Les trois articles les plus proches de l'indicateur regardé. Le
     rapprochement se fait sur des mots, pas sur le libellé découpé : « PIB »
     fait trois lettres et ne ressortait d'aucune découpe. Sans
     correspondance, on ne recommande rien plutôt que les trois premiers de
     la liste, qui n'auraient aucun rapport. */
  const recos = useMemo(() => {
    const cles = MOTS_DE[metrique] ?? [];
    if (!cles.length) return [];
    return articles
      .map((a) => ({ a, score: cles.filter((c) => (a.mots ?? "").includes(c)).length }))
      .filter((o) => o.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 3)
      .map((o) => o.a);
  }, [articles, metrique]);

  const articlesVus = useMemo(() => {
    const q = qArticle.trim().toLowerCase();
    /* Les articles qui ont leur page passent en tête : ce sont les seuls à lire. */
    const ordre = [...articles].sort((a, b) => Number(Boolean(lienDe(b))) - Number(Boolean(lienDe(a))));
    if (!q) return ordre;
    return ordre.filter((a) => `${a.titre} ${a.chapo} ${a.mots ?? ""}`.toLowerCase().includes(q));
  }, [articles, qArticle]);

  /* « D'où viennent ces chiffres » n'était pas une section : c'est une
     question, et elle se range avec les autres. Les trois principes la
     suivent, et les sources ferment la page. */
  const questions = useMemo<{ question: string; answer: string; tableau?: boolean }[]>(
    () => [
      ...faq,
      {
        question: "D'où viennent ces chiffres ?",
        answer:
          "D'une seule base. Chaque indicateur y est rangé par pays et par date, sous son code ISO3, avec sa source. Rien n'est saisi deux fois : le chiffre que vous lisez sur le globe est le même objet que celui du classement et celui de la courbe. Le détail source par source est donné au bas de cette page.",
      },
      {
        question: "Que se passe-t-il quand une donnée manque ?",
        answer:
          "Rien ne la remplace. Une année qu'une source ne publie pas n'est pas ramenée à zéro et n'est pas devinée d'après ses voisines. Le pays sort en gris sur le globe et porte la mention « n.d. » au classement : il n'est pas dernier, il n'est pas classé.",
      },
      {
        question: "Tous les chiffres sont-ils mesurés ?",
        answer:
          "Non, et ceux qui ne le sont pas le disent. Le montant de la dette est un calcul Datlas (PIB nominal en dollars courants × ratio de dette), affiché dans la devise sélectionnée. Ce n’est pas un encours officiel. La couverture de chaque indicateur est donnée telle qu'elle est dans la question suivante : sept dates ne s'y présentent pas comme soixante-six.",
      },
    ],
    [faq],
  );

  /* La FAQ posait déjà la question des sources : le tableau se range dans sa
     réponse plutôt que d'ouvrir une seconde question qui dirait la même
     chose. S'il n'y en avait pas, on en ajouterait une. */
  const questionsVues = useMemo(() => {
    const i = questions.findIndex((q) => /sources/i.test(q.question));
    if (i >= 0) {
      const l = [...questions];
      l[i] = { ...l[i], tableau: true };
      /* Elle ferme la page : c'est là qu'on vient vérifier. */
      const [src] = l.splice(i, 1);
      l.push(src);
      return l;
    }
    return [
      ...questions,
      {
        question: "Quelles sont nos sources ?",
        answer:
          "Indicateur par indicateur, l'institution qui publie la donnée, la référence exacte de la série, les dates couvertes et le nombre de pays renseignés.",
        tableau: true,
      },
    ];
  }, [questions]);

  const trier = useCallback((c: Col) => {
    if (c === col) setSens((s) => (s === 1 ? -1 : 1));
    else {
      setCol(c);
      setSens(-1);
      const m = TOUTES.find((x) => COL_DE[x.id] === c);
      if (m) setMetrique(m.id);
    }
  }, [col]);

  const changeMetrique = (id: EconomyMetricId) => {
    /* Quitter le PIB alors qu'on regardait l'année en cours : ce pas
       n'existe pas pour les autres indicateurs, on redescend sur la dernière
       année publiée plutôt que de rester sur une date vide. */
    if (id !== "gdp" && annee === ANNEE_EN_COURS) setAnnee(derniereReelle);
    setMetrique(id);
    const c = COL_DE[id];
    if (c) {
      setCol(c);
      setSens(-1);
    }
  };

  return (
    <div className={`cg cg-eco${v2 ? " cg-v2" : ""}`}>
      <EnTete actif="Économie" />
      <Loupe />

      {/* ── L'ouverture ──────────────────────────────────────────────────── */}
      {/* L'ouverture occupe la page. Rien d'autre que le titre, et en bas un
          arc de cercle qui ferme l'écran comme un horizon : c'est lui qui dit
          que la page continue, et il s'allume quand on descend vers le
          globe. */}
      <section
        ref={ouverture as React.RefObject<HTMLElement>}
        className="cg-section cg-eco-haut"
        data-vu={haut.vu ? "1" : "0"}
        data-pret={pret ? "1" : "0"}
      >
        <div className="cg-eco-lueur" aria-hidden="true" />
        <Jetons />
        <div className="cg-wrap">
          <div className="cg-eco-ouv">
            {/* Le sceau : la tuile du milieu, plus grande que les autres et
                seule à porter un cerne. C'est le point de fuite du champ,
                tout s'écarte de lui quand on descend, tout y revient quand
                on remonte. */}
            <span className="cg-sceau" aria-hidden="true">
              <span className="cg-sceau-i">
                <Dessin f="courbe" />
              </span>
            </span>
            {/* Le mot seul tient le titre. « Le socle économique » disait au
                lecteur comment on appelle la page en interne, pas ce qu'elle
                traite ; le sur-titre, lui, portait déjà le sujet, en petit et
                sans être un titre. Ils échangent leurs rôles, et le mot que
                les moteurs cherchent devient le titre de premier niveau. */}
            <h1 className="cg-eco-titre">
              <Titre texte="Économie" />
            </h1>
            {!v2 && (
              <p className="cg-chapo cg-eco-ouv-c">
                {socle.pays.length} pays, {socle.annees[0]}&ndash;
                {socle.annees[socle.annees.length - 1]}, dix indicateurs.
              </p>
            )}
          </div>
        </div>
        <div className="cg-arc" aria-hidden="true">
          <span className="cg-arc-corps" />
          <span className="cg-arc-trait" />
          <span className="cg-arc-nappe" />
          {/* Le point du jour, posé sur le limbe : c'est lui qui donne
              l'échelle et qui dit d'où vient la lumière. */}
          <span className="cg-arc-point" />
        </div>
      </section>

      <TempsReelEco pib={pibMonde} v2={v2} />

      {/* Le témoin que l'arc regarde : dès qu'il entre dans l'écran, l'arc
          s'allume et s'ouvre. */}
      <div ref={haut.ref as React.RefObject<HTMLDivElement>} className="cg-temoin" aria-hidden="true" />

      {/* ── Le globe, sa frise et ses raccourcis ─────────────────────────── */}
      <section id="globe" className="cg-section cg-eco-globe">
        <div className="cg-wrap">
          {v2 ? (
            <header className="v2-tete">
              <h2 className="v2-h2">Notre globe</h2>
              <p className="v2-sous">{`De ${socle.annees[0]} à ${ANNEE_EN_COURS} · Banque mondiale (WDI), FMI`}</p>
            </header>
          ) : (
            <TitreSection
              titre="Notre globe"
              sous={`De ${socle.annees[0]} à ${ANNEE_EN_COURS} · Banque mondiale (WDI), FMI`}
            />
          )}

          <GlobeEco
            afficherParlement
            annee={anneeEco}
            /* Le compteur : la valeur annuelle publiée, ramenée à la seconde,
               comptée depuis le premier janvier. Rien n'est mesuré en
               direct, aucune institution ne publie un produit intérieur brut
               à la seconde, et c'est dit sous le globe. */
            compteur={
              enCours && choisi
                ? {
                    base: rangs.find((r) => r.nom === choisi)?.pib ?? null,
                    baseAnnee: derniereReelle,
                    parSeconde:
                      (rangs.find((r) => r.nom === choisi)?.pib ?? 0) / SECONDES_PAR_AN,
                    depuisMs: Date.UTC(ANNEE_EN_COURS, 0, 1),
                  }
                : undefined
            }
            metrique={TOUTES.find((m) => m.id === metrique) ?? TOUTES[0]}
            onMetrique={changeMetrique}
            choisi={choisi}
            onChoisi={setChoisi}
            nomFr={(n) => socle.pays.find((p) => p.nom === n)?.fr ?? n}
            creancier={choisi ? socle.pays.find((p) => p.nom === choisi)?.creancier : undefined}
            serie={serie}
            sousLeGlobe={
              <Frise
                annees={compteurPossible ? [...socle.annees, ANNEE_EN_COURS] : socle.annees}
                valeur={annee}
                onAnnee={setAnnee}
                piece={piece}
                sansTaux={
                  monnaie !== "usd" && convertir(1, anneeSocle, monnaie) === null
                }
              />
            }
          />
        </div>
      </section>


      {/* ── Le classement ────────────────────────────────────────────────── */}
      {/* Une bande claire, de bord à bord, qui s'ouvre au défilement. Après
          trois sections de nuit, c'est la rupture franche qui dit « ici on
          compare », et un tableau de chiffres se lit mieux sur du clair.
          Le titre et son sélecteur sont centrés ; le tableau vient dessous,
          dans un bloc arrondi posé au milieu de la bande. */}
      {/* L'ouverture est une transition CSS pilotée par un attribut, pas une
          animation JavaScript : elle ne dépend d'aucune boucle de rendu, elle
          rejoue dans les deux sens à chaque passage, et elle ne coûte rien
          pendant que le globe occupe le processeur. */}
      <section
        ref={bande.ref as React.RefObject<HTMLElement>}
        className="cg-bande"
        data-vu={bande.vu ? "1" : "0"}
      >
        <div className="cg-bande-h">
          <h2 className="cg-bande-t">
            Le classement
          </h2>
          <p className="cg-bande-c">
            {socle.pays.length} pays, {socle.annees.length} dates, dix indicateurs. Choisissez
            une année, triez la colonne qui vous intéresse.
          </p>

          <div className="cg-bande-ctrl">
            <label className="cg-an-choix">
              <span className="cg-an-choix-l">Date</span>
              {v2 ? (
                <Selecteur
                  valeur={annee}
                  options={[...socle.annees].reverse()}
                  onChange={setAnnee}
                  label="Date du classement"
                />
              ) : (
              <select
                  value={annee}
                  onChange={(e) => setAnnee(Number(e.target.value))}
                  aria-label="Date du classement"
                >
                  {[...socle.annees].reverse().map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              )}
            </label>
            <input
              className="cg-filtre cg-filtre-clair"
              type="search"
              placeholder="Trouver un pays"
              value={filtre}
              onChange={(e) => setFiltre(e.target.value)}
              aria-label="Trouver un pays dans le classement"
            />
          </div>
        </div>

        <div className="cg-bande-bloc">
          <Tableau
            lignes={tries}
            colonnes={colonnes}
            col={col}
            sens={sens}
            choisi={choisi}
            onChoisi={setChoisi}
            onTrier={trier}
            recherche={filtre}
          />
          <p className="cg-bande-n">
            {filtre.trim() ? `${tries.filter((r) => r.fr.toLowerCase().includes(filtre.trim().toLowerCase())).length} correspondance(s) · ` : `${tries.length} pays · `}« n.d. » signale une valeur que la source ne publie pas
            pour ce pays cette année-là ; ces pays passent en fin de tri, ils ne sont pas classés
            derniers. Cliquez une ligne pour la retrouver sur le globe.
          </p>
        </div>
      </section>

      {/* ── Les articles ─────────────────────────────────────────────────── */}
      <section className="cg-section cg-lectures">
        <div className="cg-wrap">
          <div className="cg-arts-tete">
            <h2 className="cg-arts-h">Articles</h2>
            <input
              className="cg-filtre cg-filtre-gros"
              type="search"
              placeholder="Chercher un article"
              value={qArticle}
              onChange={(e) => setQArticle(e.target.value)}
              aria-label="Chercher un article"
            />
          </div>

          {articlesVus.length === 0 ? (
            <p className="cg-frise-n">Aucun article ne correspond à cette recherche.</p>
          ) : (
            /* Une lecture en grand à gauche, et à droite deux étages : les
               débats en cours au-dessus, la file des autres lectures en
               dessous. Le grand article tient la hauteur des deux. */
            <div className="cg-arts-l">
              <article
                className="cg-art cg-art-une"
                onClick={lienDe(articlesVus[0]) ? () => { window.location.href = lienDe(articlesVus[0])!; } : undefined}
                style={lienDe(articlesVus[0]) ? { cursor: "pointer" } : undefined}
              >
                <ImagePlaceholder nom="IMAGE_PNG_ECO_01" ratio="16 / 10" />
                <span className="cg-rubrique">
                  {articlesVus[0].rubrique} · {articlesVus[0].duree}
                </span>
                <h3 className="cg-art-t">{articlesVus[0].titre}</h3>
                <p className="cg-art-c">{articlesVus[0].chapo}</p>
                {lienDe(articlesVus[0]) && (
                  <a className="cg-art-lien" href={lienDe(articlesVus[0])}>Lire le dossier <span aria-hidden="true">→</span></a>
                )}
              </article>

              {debats.length > 0 && (
                <div className="cg-debats">
                  <div className="cg-debats-t">
                    <span className="cg-debats-st">Nos plus gros débats</span>
                    <span className="cg-debats-n">{debats.length} en cours</span>
                  </div>
                  <div
                    ref={rail3}
                    className="cg-debats-l"
                    onPointerDown={(e) => {
                      prise3.current = { x: e.clientX, g: e.currentTarget.scrollLeft };
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (!prise3.current || !rail3.current) return;
                      rail3.current.scrollLeft = prise3.current.g - (e.clientX - prise3.current.x);
                    }}
                    onPointerUp={() => {
                      prise3.current = null;
                    }}
                    onPointerCancel={() => {
                      prise3.current = null;
                    }}
                  >
                    {debats.map((d) => (
                      <button key={d.id} type="button" className="cg-debat">
                        <span className="cg-debat-q">{d.question}</span>
                        <span className="cg-debat-a">{d.ancre}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="cg-arts-c">
                <h3 className="cg-arts-st">Nos articles</h3>
                <div
                  ref={rail2}
                  className="cg-arts"
                  onPointerDown={(e) => {
                    delete e.currentTarget.dataset.mv;
                    prise2.current = { x: e.clientX, g: e.currentTarget.scrollLeft };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!prise2.current || !rail2.current) return;
                    if (Math.abs(e.clientX - prise2.current.x) > 5) rail2.current.dataset.mv = "1";
                    rail2.current.scrollLeft = prise2.current.g - (e.clientX - prise2.current.x);
                  }}
                  onPointerUp={() => {
                    prise2.current = null;
                  }}
                  onPointerCancel={() => {
                    prise2.current = null;
                  }}
                >
                  {articlesVus.slice(1).map((a, k) => (
                    <article key={a.slug} className="cg-art" onClick={lienDe(a) ? () => { if (!rail2.current?.dataset.mv) window.location.href = lienDe(a)!; } : undefined} style={lienDe(a) ? { cursor: "pointer" } : undefined}>
                      <ImagePlaceholder nom={`IMAGE_PNG_ECO_0${((k + 1) % 9) + 1}`} ratio="16 / 9" />
                      <span className="cg-rubrique">
                        {a.rubrique} · {a.duree}
                      </span>
                      <h4 className="cg-art-t">{a.titre}</h4>
                      {lienDe(a) && (
                        <a className="cg-art-lien" href={lienDe(a)}>Lire le dossier <span aria-hidden="true">→</span></a>
                      )}
                    </article>
                  ))}
                </div>
                <div className="cg-arts-f" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── La FAQ ───────────────────────────────────────────────────────── */}
      <section className="cg-section cg-questions">
        <div className="cg-wrap">
          <TitreSection titre="Les questions d’économie" />

          {/* Le balisage que les moteurs lisent. Il décrit les questions et
              leurs réponses telles qu'elles sont affichées, jamais autre
              chose, sous peine d'être traité comme une tromperie. Cette page
              du prototype n'est pas indexée ; le balisage est là pour que la
              page définitive n'ait rien à rattraper. */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: questionsVues.map((q) => ({
                  "@type": "Question",
                  name: q.question,
                  acceptedAnswer: { "@type": "Answer", text: q.answer },
                })),
              }),
            }}
          />
          <div className="cg-q-liste">
            {questionsVues.map((q, k) => {
              const on = ouvert === k;
              return (
                <div key={q.question} className={`cg-q${on ? " cg-q-on" : ""}`}>
                  <button
                    type="button"
                    className="cg-q-t"
                    aria-expanded={on}
                    onClick={() => setOuvert(on ? null : k)}
                  >
                    {q.question}
                    <span className="cg-q-signe" aria-hidden="true" />
                  </button>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div
                        className="cg-q-r"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.36, ease: LENT }}
                      >
                        <p>{q.answer}</p>
                        {"tableau" in q && q.tableau && (
                          <table className="cg-src-t">
                            <caption className="cg-src-c">
                              Sources des indicateurs économiques, telles que la base les
                              enregistre
                            </caption>
                            <thead>
                              <tr>
                                <th scope="col">Indicateur</th>
                                <th scope="col">Source</th>
                                <th scope="col">Couverture</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sources.map((o) => (
                                <tr key={o.libelle}>
                                  <th scope="row">{o.libelle}</th>
                                  <td>{o.source}</td>
                                  <td className="cg-src-n">{o.couverture}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {avantPied}
      <Pied />
    </div>
  );
}
