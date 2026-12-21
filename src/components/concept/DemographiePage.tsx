"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Baby, HeartPulse, Users } from "lucide-react";
import type { SocleDemo } from "@/data/concept/conceptDemographie";
import type { FicheArticle } from "@/data/concept/conceptGeo";
import type { FicheDebat } from "@/data/concept/conceptEconomie";
import type { DemographyMetricId, DemographyYear } from "@/data/demographie/meta";
import { Dessin, Jetons } from "./Jetons";
import { EnTete, ImagePlaceholder, LENT, Pied, TitreSection } from "./pieces";
import { Loupe } from "./Loupe";
import { Selecteur } from "./Selecteur";
import { Odometre, gelerOdometres } from "./Roulement";
import { Lettres } from "./Lettres";
import { useRechercheTableau } from "./rechercheTableau";
import { compteurPossibleDemo, familleDe, GlobeDemographie, TOUTES, type MetriqueDemo } from "./GlobeDemographie";
import { Titre, usePret, useProgression, useSocleComplet, useVu } from "./ouverture";
import { cle } from "@/data/concept/cle";
import { projectionCompteurDemo, SOURCE_COMPTEUR_DEMO } from "@/data/demographie/compteurMonde";
import "./concept.css";
import "./v2eco.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE DÉMOGRAPHIE DU PROTOTYPE

   Même langage que la page Économie, même en-tête, même bandeau en direct,
   même globe, même classement, mais une seule matière : le socle des
   Nations Unies (World Population Prospects 2024), 1960 à 2026. Il ne porte
   aucune saisie manuelle : une année qu'une source ne publie pas pour un
   pays reste absente, elle ne devient jamais zéro.

   Pas de monnaie ici : une population ne se convertit pas. Pas d'article
   éditorial non plus, le sujet attend la répartition par âge et la base de
   mortalité annoncées pour la suite.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface DemoProps {
  avantPied?: React.ReactNode;
  /** Le socle allégé à la dernière année ; le reste arrive par socleUrl. */
  socle: SocleDemo;
  socleUrl: string;
  articles: FicheArticle[];
  debats: FicheDebat[];
  faq: { question: string; answer: string }[];
  sources: { libelle: string; source: string }[];
}

type Rang = { nom: string; fr: string } & Record<DemographyMetricId, number | null>;

function val(v: number | null, unite: MetriqueDemo["unite"]): string {
  if (v === null) return "n.d.";
  if (unite === "pour1000") return `${v.toFixed(1).replace(".", ",")} pour 1 000`;
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toFixed(2).replace(".", ",")} M`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(1).replace(".", ",")} k`;
  return Math.round(v).toLocaleString("fr-FR");
}

/* Projection animée de la série « Monde » de l'ONU, synchronisée en UTC.
   Le stock de population et les flux de l'année ont des repères distincts. */
function TempsReelDemo() {
  const vue = useVu(140);
  const [lecture, setLecture] = useState<{
    projection: ReturnType<typeof projectionCompteurDemo>;
    instant: number;
    depart: number;
  } | null>(null);
  useEffect(() => {
    let minuterie: ReturnType<typeof setTimeout>;
    function synchroniser() {
      clearTimeout(minuterie);
      const maintenant = Date.now();
      const p = projectionCompteurDemo(maintenant);
      setLecture({ projection: p, instant: maintenant, depart: performance.now() });
      const prochain = p.anime ? p.prochainRepere : Date.UTC(new Date(maintenant).getUTCFullYear(), 6, 1);
      const delai = prochain > maintenant ? prochain - maintenant : 86_400_000;
      minuterie = setTimeout(synchroniser, Math.min(86_400_000, delai));
    }
    synchroniser();
    document.addEventListener("visibilitychange", synchroniser);
    return () => {
      clearTimeout(minuterie);
      document.removeEventListener("visibilitychange", synchroniser);
    };
  }, []);

  const donnees = lecture?.projection;
  const projection = donnees?.anime ? donnees : null;
  const depuis = lecture?.depart ?? 0;
  // Le nombre affiché sans animation est la projection à l’ouverture,
  // pas la valeur du dernier point de référence.
  const secPopulation = projection && lecture ? (lecture.instant - projection.departPopulation) / 1000 : 0;
  const secAnnee = projection && lecture ? (lecture.instant - projection.debut) / 1000 : 0;
  const cartes = [
    { titre: "Population mondiale", mot: "habitants", style: "pib", base: projection ? projection.population + secPopulation * projection.populationParSeconde : 0, debit: projection?.populationParSeconde ?? 0 },
    { titre: "Naissances dans le monde", mot: "naissances", style: "medicales", base: secAnnee * (projection?.naissancesParSeconde ?? 0), debit: projection?.naissancesParSeconde ?? 0 },
    { titre: "Décès dans le monde", mot: "décès", style: "militaires", base: secAnnee * (projection?.decesParSeconde ?? 0), debit: projection?.decesParSeconde ?? 0 },
  ] as const;

  return (
    <section
      ref={vue.ref as React.RefObject<HTMLElement>}
      className="cg-section cg-tr"
      id="temps-reel-demo"
      data-vu={vue.vu ? "1" : "0"}
    >
      <div className="cg-wrap">
        <header className="v2-tete">
          <h2 className="v2-h2">Projections démographiques</h2>
          <p className="v2-sous">
            <a href={SOURCE_COMPTEUR_DEMO}>ONU · World Population Prospects 2024</a>
            {projection ? ` · Naissances et décès depuis le 1er janvier ${projection.annee} (UTC)` : null}
          </p>
        </header>
        <div className="cg-cpt-l" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          {cartes.map(({ titre, mot, style, base, debit }, i) => (
            <div key={titre} className={`cg-cpt v2-cpt v2-cpt-${style}`} style={{ "--i": i } as React.CSSProperties}>
              <span className="cg-cpt-l2">{titre}</span>
              {projection ? (
                <>
                  <Odometre className="cg-cpt-v" valeur={base} parSeconde={debit} depuis={depuis} dec={0} unite="" />
                  <Lettres className="cg-cpt-n" base={base} parSeconde={debit} depuis={depuis} mot={mot} />
                </>
              ) : (
                <>
                  <span className="cg-cpt-v">{i === 0 && donnees?.population != null ? donnees.population.toLocaleString("fr-FR") : "—"}</span>
                  <span className="cg-cpt-n">
                    {!lecture ? " " : i === 0 && donnees?.annee != null ? `Projection au 1er juillet ${donnees.annee}` : "Projection indisponible"}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
        <p className="sr-only">
          Ces projections ne sont pas des mesures en direct. La population est interpolée entre
          les repères de l’ONU. Les naissances et décès annuels projetés sont répartis sur l’année.
        </p>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   LA FRISE

   Plus simple que celle d'Économie : pas de monnaie, donc pas de mise en
   garde sur un taux de change absent, et 2026 est une année publiée comme
   les autres, pas un pas synthétique qui prolongerait la base. ═══════════ */
const FriseDemo = ({
  annees,
  valeur,
  onAnnee,
  compteurPossible,
}: {
  annees: number[];
  valeur: number;
  onAnnee: (a: number) => void;
  /** Vrai quand la grandeur affichée est un effectif annuel, donc éligible
      au compteur en direct sur le dernier pas. */
  compteurPossible: boolean;
}) => {
  const [vue, setVue] = useState(valeur);
  const vueRef = useRef(valeur);
  const rail = useRef<HTMLDivElement>(null);
  const tire = useRef(false);
  const attente = useRef<number | null>(null);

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
          {annees
            .filter((a) => {
              const derniere = annees[annees.length - 1];
              if (a === derniere || a === vue) return true;
              /* Un repère à moins de trois ans du dernier se lirait collé à
                 lui : 2025 et 2026, publiés tous les deux, ne tiennent pas
                 côte à côte sur soixante-six ans de piste. */
              if (Math.abs(a - derniere) <= 3) return false;
              return a % 10 === 0 || (a >= 2000 && a % 5 === 0);
            })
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

          {/* Le dernier pas n'est pas une année publiée comme les autres :
              pour les effectifs annuels (naissances, décès, causes), c'est
              une valeur modélisée étalée depuis le premier janvier, comptée
              en direct, pas une mesure. */}
          <button
            type="button"
            className={`cg-frise2-direct${vue === annees[annees.length - 1] ? " cg-frise2-direct-on" : ""}`}
            style={{ left: "100%" }}
            onClick={() => vise(annees[annees.length - 1], true)}
          >
            <span className="cg-frise2-direct-p" aria-hidden="true" />
            en temps réel
          </button>
        </div>
      </div>

      <p className="cg-frise-n">
        Les dates affichées sont celles publiées par la source. Rien n’est interpolé entre deux repères : une
        année absente reste absente.
        {vue === annees[annees.length - 1] && (
          <>
            {" "}
            <b>
              {annees[annees.length - 1]} est une projection, pas une mesure.
              {compteurPossible &&
                " Le nombre affiché ici n'est pas mesuré à la seconde : c'est cette projection annuelle, étalée depuis le "}
              {compteurPossible && (
                <>
                  1<sup>er</sup> janvier et cumulée en direct.
                </>
              )}
            </b>
          </>
        )}
      </p>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   LE CLASSEMENT

   Deux cents lignes, cinq colonnes : le cadre ne dessine que ce qui est à
   l'écran, comme sur la page Économie, la même fenêtre glissante, adaptée
   aux cinq indicateurs démographiques plutôt qu'aux dix économiques.
   ═══════════════════════════════════════════════════════════════════════════ */
const MARGE = 8;

const nomFr = (r: { fr: string }) => r.fr;

function TableauDemo({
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
  colonnes: MetriqueDemo[];
  col: DemographyMetricId;
  sens: 1 | -1;
  choisi: string | null;
  onChoisi: (n: string) => void;
  onTrier: (c: DemographyMetricId) => void;
}) {
  const cadre = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    cadre.current?.scrollTo({ top: 0 });
  }, [col, sens, lignes]);
  const trouvees = useRechercheTableau(cadre, lignes, nomFr, recherche, haut);

  const a = Math.min(fen.a, Math.max(0, lignes.length - 1));
  const b = Math.min(fen.b, lignes.length);
  const nCol = colonnes.length + 2;

  return (
    <div className="cg-tab-cadre" ref={cadre} style={{ "--cg-tab-h": `${haut}px` } as React.CSSProperties}>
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
        <tbody>
          {a > 0 && (
            <tr className="cg-tab-cale" aria-hidden="true">
              <td colSpan={nCol} style={{ height: a * haut }} />
            </tr>
          )}
          {lignes.slice(a, b).map((r, i) => (
            <tr key={r.nom} data-pays={r.nom} className={`${choisi === r.nom ? "cg-tab-on" : ""}${trouvees?.has(r.fr) ? " cg-tab-trouve" : ""}` || undefined} onClick={() => onChoisi(r.nom)}>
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
}

export function DemographiePage({
  socle: socleLeger,
  socleUrl,
  articles,
  debats,
  faq,
  sources,
  avantPied,
}: DemoProps) {
  const socle = useSocleComplet(socleLeger, socleUrl);
  const [annee, setAnnee] = useState(socle.annees[socle.annees.length - 1]);
  const [metrique, setMetrique] = useState<DemographyMetricId>("population");
  const [sens, setSens] = useState<1 | -1>(-1);
  const [filtre, setFiltre] = useState("");
  const [choisi, setChoisi] = useState<string | null>("France");
  const [qArticle, setQArticle] = useState("");
  const [ouvertQ, setOuvertQ] = useState<number | null>(null);
  const rail2 = useRef<HTMLDivElement>(null);
  const prise2 = useRef<{ x: number; g: number } | null>(null);
  const rail3 = useRef<HTMLDivElement>(null);
  /* Vrai le temps d'un geste qui a réellement déplacé le rang : une
     capture de pointeur sur le rang détournait jusqu'au clic lui-même vers
     lui, et les liens à l'intérieur ne menaient donc plus nulle part. Voir
     la même note dans ForumPage.tsx. */
  const glisse3 = useRef(false);
  const debutGlisse3 = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = rail3.current;
    if (!el) return;
    const x0 = e.clientX;
    const g0 = el.scrollLeft;
    glisse3.current = false;
    const bouger = (ev: PointerEvent) => {
      const dx = ev.clientX - x0;
      if (Math.abs(dx) > 4) glisse3.current = true;
      el.scrollLeft = g0 - dx;
    };
    const lacher = () => {
      window.removeEventListener("pointermove", bouger);
      window.removeEventListener("pointerup", lacher);
    };
    window.addEventListener("pointermove", bouger);
    window.addEventListener("pointerup", lacher);
  }, []);

  /* La question des sources porte sa réponse dans un tableau plutôt que
     d'ouvrir une seconde question qui dirait la même chose, même principe
     que sur la page Économie. */
  const questionsVues = useMemo(() => {
    const i = faq.findIndex((q) => /sources|manque/i.test(q.question));
    if (i < 0) return faq.map((q) => ({ ...q, tableau: false }));
    return faq.map((q, k) => ({ ...q, tableau: k === i }));
  }, [faq]);

  const bande = useVu(20);
  const haut = useVu(260);
  const ouverture = useProgression();
  const pret = usePret();
  const arrivee = useRef(false);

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
    if (i && TOUTES.some((m) => m.id === i)) setMetrique(i as DemographyMetricId);
    const a = Number(q.get("annee"));
    if (Number.isFinite(a) && socle.annees.includes(a)) setAnnee(a);
    if (p || i || q.get("annee")) {
      window.requestAnimationFrame(() => document.getElementById("globe")?.scrollIntoView({ block: "start" }));
    }
  }, [socle]);

  const rangs = useMemo<Rang[]>(() => {
    const l = socle.lignes[annee] ?? [];
    const place = socle.cols[annee] ?? {};
    return l.map((ligne) => {
      const p = socle.pays[ligne[0] as number];
      const v = (c: string) => {
        const i = place[c];
        const x = i === undefined ? null : ligne[i];
        return typeof x === "number" && Number.isFinite(x) ? x : null;
      };
      const r = { nom: p.nom, fr: p.fr } as Rang;
      for (const m of TOUTES) r[m.id] = v(m.id);
      return r;
    });
  }, [socle, annee]);

  const tries = useMemo(() => {
    return [...rangs].sort((a, b) => {
      const x = a[metrique];
      const y = b[metrique];
      if (x === null && y === null) return a.fr.localeCompare(b.fr);
      if (x === null) return 1;
      if (y === null) return -1;
      return (x - y) * sens;
    });
  }, [rangs, metrique, sens]);

  /* Cliquer une colonne du classement trie dessus et affiche cette grandeur
     sur le globe ; cliquer une famille ou une grandeur voisine sur le globe
     trie le classement dessus. Les deux widgets parlent de la même chose, ce
     qui évite qu'ils racontent chacun une histoire différente. */
  const trier = useCallback(
    (c: DemographyMetricId) => {
      if (c === metrique) setSens((s) => (s === 1 ? -1 : 1));
      else {
        setMetrique(c);
        setSens(-1);
      }
    },
    [metrique],
  );
  const changeMetrique = useCallback((id: DemographyMetricId) => {
    setMetrique(id);
    setSens(-1);
  }, []);

  /* Les colonnes du classement suivent la famille regardée, comme sur la
     page Économie : neuf causes de mortalité côte à côte avec les deux
     autres familles n'auraient plus rien de lisible. */
  const colonnesActives = useMemo(() => familleDe(metrique).membres, [metrique]);

  /* Sur le dernier pas publié, tout effectif annuel (naissances, décès,
     chaque cause) accepte un compteur en direct, jamais un taux ni la
     population. Le globe le décide lui-même, tuile par tuile ; la page n'a
     qu'à dire si on est sur ce pas. */
  const derniereAnnee = socle.annees[socle.annees.length - 1];
  const enDirect = annee === derniereAnnee;

  /* L'année remise au format complet, pour le globe : le socle compact ne
     transporte que ce qu'une date publie, le globe veut un objet par pays. */
  const anneeDemo = useMemo<DemographyYear>(() => {
    const countries: DemographyYear["countries"] = {};
    for (const r of rangs) {
      const fiche: DemographyYear["countries"][string] = {};
      for (const m of TOUTES) {
        const v = r[m.id];
        if (v !== null) fiche[m.id] = v;
      }
      countries[r.nom] = fiche;
    }
    return { year: annee, countries };
  }, [rangs, annee]);

  /* La série du pays choisi, date par date, pour la courbe d'évolution du
     globe. Une année sans valeur coupe le trait, elle ne le ramène pas à
     zéro. */
  const serie = useMemo(() => {
    const idx = choisi ? socle.pays.findIndex((p) => p.nom === choisi) : -1;
    return socle.annees.map((a) => {
      if (idx < 0) return { annee: a, v: null };
      const i = (socle.cols[a] ?? {})[metrique];
      const l = i === undefined ? undefined : (socle.lignes[a] ?? []).find((x) => x[0] === idx);
      const v = l ? l[i] : null;
      return { annee: a, v: typeof v === "number" && Number.isFinite(v) ? v : null };
    });
  }, [socle, choisi, metrique]);

  const articlesVus = useMemo(() => {
    const q = qArticle.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter((a) => `${a.titre} ${a.chapo} ${a.mots ?? ""}`.toLowerCase().includes(q));
  }, [articles, qArticle]);

  return (
    <div className="cg cg-eco cg-v2">
      <EnTete actif="Démographie" />
      <Loupe />

      <section
        ref={ouverture as React.RefObject<HTMLElement>}
        className="cg-section cg-eco-haut"
        data-vu={haut.vu ? "1" : "0"}
        data-pret={pret ? "1" : "0"}
      >
        <div className="cg-eco-lueur" aria-hidden="true" />
        <Jetons theme="demographie" />
        <div className="cg-wrap">
          <div className="cg-eco-ouv">
            <span className="cg-sceau" aria-hidden="true">
              <span className="cg-sceau-i">
                <Dessin f="courbe" />
              </span>
            </span>
            <h1 className="cg-eco-titre">
              <Titre texte="Démographie" />
            </h1>
          </div>
        </div>
        <div className="cg-arc" aria-hidden="true">
          <span className="cg-arc-corps" />
          <span className="cg-arc-trait" />
          <span className="cg-arc-nappe" />
          <span className="cg-arc-point" />
        </div>
      </section>

      <TempsReelDemo />

      <div ref={haut.ref as React.RefObject<HTMLDivElement>} className="cg-temoin" aria-hidden="true" />

      <section id="globe" className="cg-section cg-eco-globe">
        <div className="cg-wrap">
          <header className="v2-tete">
            <h2 className="v2-h2">Notre globe</h2>
            <p className="v2-sous">{`De ${socle.annees[0]} à ${socle.annees[socle.annees.length - 1]} · Nations Unies, World Population Prospects 2024`}</p>
          </header>

          <GlobeDemographie
            annee={anneeDemo}
            metrique={TOUTES.find((m) => m.id === metrique) ?? TOUTES[0]}
            onMetrique={changeMetrique}
            choisi={choisi}
            onChoisi={setChoisi}
            nomFr={(n) => socle.pays.find((p) => p.nom === n)?.fr ?? n}
            serie={serie}
            enDirect={enDirect}
            sousLeGlobe={
              <FriseDemo
                annees={socle.annees}
                valeur={annee}
                onAnnee={setAnnee}
                compteurPossible={compteurPossibleDemo(metrique)}
              />
            }
          />
        </div>
      </section>

      <section ref={bande.ref as React.RefObject<HTMLElement>} className="cg-bande" data-vu={bande.vu ? "1" : "0"}>
        <div className="cg-bande-h">
          <h2 className="cg-bande-t">Le classement</h2>
          <p className="cg-bande-c">
            {socle.pays.length} pays, {socle.annees.length} dates. Choisissez une famille sur le globe, une année,
            triez la colonne qui vous intéresse.
          </p>

          <div className="cg-bande-ctrl">
            <label className="cg-an-choix">
              <span className="cg-an-choix-l">Date</span>
              <Selecteur
                valeur={annee}
                options={[...socle.annees].reverse()}
                onChange={setAnnee}
                label="Date du classement"
              />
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
          <TableauDemo
            lignes={tries}
            colonnes={colonnesActives}
            col={metrique}
            sens={sens}
            choisi={choisi}
            onChoisi={setChoisi}
            onTrier={trier}
            recherche={filtre}
          />
          <p className="cg-bande-n">
            {filtre.trim() ? `${tries.filter((r) => r.fr.toLowerCase().includes(filtre.trim().toLowerCase())).length} correspondance(s) · ` : `${tries.length} pays · `}« n.d. » signale une valeur que la source ne publie pas pour ce pays cette
            année-là ; ces pays passent en fin de tri, ils ne sont pas classés derniers. Cliquez une ligne pour la
            retrouver sur le globe.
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
            <div className="cg-arts-l">
              <article className="cg-art cg-art-une">
                <ImagePlaceholder nom="IMAGE_PNG_DEMO_01" ratio="16 / 10" />
                <span className="cg-rubrique">
                  {articlesVus[0].rubrique} · {articlesVus[0].duree}
                </span>
                <h3 className="cg-art-t">{articlesVus[0].titre}</h3>
                <p className="cg-art-c">{articlesVus[0].chapo}</p>
              </article>

              {debats.length > 0 && (
                <div className="cg-debats">
                  <div className="cg-debats-t">
                    <span className="cg-debats-st">Sur le forum</span>
                    <span className="cg-debats-n">{debats.length} débats</span>
                  </div>
                  <div ref={rail3} className="cg-debats-l" onPointerDown={debutGlisse3}>
                    {debats.map((d) => (
                      <a
                        key={d.id}
                        href="/forum"
                        className="cg-debat"
                        onClick={(e) => {
                          if (glisse3.current) e.preventDefault();
                        }}
                      >
                        <span className="cg-debat-q">{d.question}</span>
                        <span className="cg-debat-a">{d.ancre}</span>
                      </a>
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
                    prise2.current = { x: e.clientX, g: e.currentTarget.scrollLeft };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!prise2.current || !rail2.current) return;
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
                    <article key={a.slug} className="cg-art">
                      <ImagePlaceholder nom={`IMAGE_PNG_DEMO_0${((k + 1) % 9) + 1}`} ratio="16 / 9" />
                      <span className="cg-rubrique">
                        {a.rubrique} · {a.duree}
                      </span>
                      <h4 className="cg-art-t">{a.titre}</h4>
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
          <TitreSection titre="Les questions de démographie" />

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
              const on = ouvertQ === k;
              return (
                <div key={q.question} className={`cg-q${on ? " cg-q-on" : ""}`}>
                  <button
                    type="button"
                    className="cg-q-t"
                    aria-expanded={on}
                    onClick={() => setOuvertQ(on ? null : k)}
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
                        {q.tableau && (
                          <table className="cg-src-t">
                            <caption className="cg-src-c">
                              Sources des indicateurs démographiques, telles que la base les
                              enregistre
                            </caption>
                            <thead>
                              <tr>
                                <th scope="col">Indicateur</th>
                                <th scope="col">Source</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sources.map((o) => (
                                <tr key={o.libelle}>
                                  <th scope="row">{o.libelle}</th>
                                  <td>{o.source}</td>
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
