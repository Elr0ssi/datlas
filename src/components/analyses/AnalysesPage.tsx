"use client";

import dynamic from "next/dynamic";
import { webglDisponible } from "@/components/globe/webgl";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  Check,
  Globe,
  Landmark,
  ListOrdered,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { EnTete, Pied } from "@/components/concept/pieces";
import { entreeEnPause, useRubriquesEnPause } from "@/lib/rubriques-en-pause";
import { Phares, type CarteUne } from "./Une";
import { GlobesCarrousel } from "./GlobesCarrousel";
import { ForumAccueil, type DebatAccueil } from "./ForumAccueil";
import { TexteVivant } from "./TexteVivant";
import { DonneesCles } from "./DonneesCles";
import { Pourquoi } from "./Pourquoi";
import type { GlobeAccueil } from "@/data/concept/globesAccueil";
import { Faq } from "@/components/seo/Elements";
import { FAQ_ACCUEIL } from "@/data/seo/faqAccueil";
import "@/components/seo/seo.css";
import { useGlisser } from "@/lib/useGlisser";
import { PresseCarousel } from "@/components/presse/PresseCarousel";
import { PRESSE_MONDE } from "@/data/concept/presse";
import { ETAPES } from "@/data/concept/conceptData";
import type { Repere } from "@/data/concept/conceptGeo";
import "@/components/concept/concept.css";
import "./analyses.css";
import "./accueil-immersif.css";
import { SceneOuverture, ScenePIB, SceneRoutes, SceneSuez, type DonneesRecit } from "./ScenesAccueil";
import { GlobeRecit } from "./GlobeRecit";
import { TableauArticles, PourquoiAtlas } from "./AccueilDashboard";
import { SceneTempsReel } from "./AccueilTempsReel";

/* ═══════════════════════════════════════════════════════════════════════════
   ANALYSES, LA PAGE D'ACCUEIL DE DEMAIN, EN ESSAI

   Un langage néo-média : des cartes très arrondies, un violet qui tient la
   une, de gros chiffres posés d'emblée, des mouvements qui reviennent quand on
   change de lecture. Tout le mouvement est du CSS ; les seuls écouteurs de
   défilement sont deux lectures de position, sans rendu à chaque image.
   ═══════════════════════════════════════════════════════════════════════════ */

export type ClassementsAccueil = Record<"pib" | "pibHab" | "dette" | "population", { fr: string; v: number }[]>;

export interface Props {
  reperes: Repere[];
  recit?: DonneesRecit;
  classements: ClassementsAccueil;
  rangDetteFrance: { rang: number; n: number } | null;
  annee: number;
  dette: { montant: number; ratio: number; deficit: number; periode: string };
  /** Le PIB mondial du dernier millésime, pour le compteur en direct. */
  pib: { total: number; n: number; annee: number };
  /** La population mondiale et son accroissement par seconde (naissances moins décès). */
  population: { total: number; parSeconde: number };
  /** Les articles phares, avec leur chiffre calculé côté serveur. */
  une: CarteUne[];
  /** Les globes du carrousel défilant. */
  globes: GlobeAccueil[];
  /** Les débats du forum mis en avant (le sujet épinglé d'abord). */
  debats: DebatAccueil[];
  /** L'ouverture : le nom et le globe (par défaut), ou la phrase qui s'écrit (essai « accueil B »). */
  variante?: "globe" | "texte";
  /** Seul le début de l’accueil diffère dans l’onglet Test. */
  ouvertureTest?: React.ReactNode;
}

const fmtPib = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0T$` : `${Math.round(v).toLocaleString("fr-FR")}\u00a0Md$`;

const nf = (v: number, d = 1) =>
  v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ── L'apparition au défilement ──────────────────────────────────────────
   Un seul écouteur pour toute la page : il passe `data-vu` à 1 sur chaque
   élément marqué `data-rev` quand il entre dans l'écran, puis l'oublie.
   Avant le premier rendu client, rien n'est masqué : sans JavaScript, la page
   se lit entière. */
function useApparitions(racine: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    racine.current?.setAttribute("data-js", "1");
  }, [racine]);

  useEffect(() => {
    const r = racine.current;
    if (!r) return;
    let restants = Array.from(r.querySelectorAll<HTMLElement>("[data-rev]"));
    let rendez = false;
    const passe = () => {
      rendez = false;
      const h = window.innerHeight;
      restants = restants.filter((n) => {
        const b = n.getBoundingClientRect();
        /* Les blocs marqués `data-tot` partent avant d'entrer dans l'écran : ils sont déjà là quand on y arrive. */
        const marge = n.hasAttribute("data-tot") ? 260 : -60;
        if (b.top < h + marge && b.bottom > -40) {
          n.setAttribute("data-vu", "1");
          return false;
        }
        return true;
      });
      if (!restants.length) {
        window.removeEventListener("scroll", plan);
        window.removeEventListener("resize", plan);
      }
    };
    const plan = () => {
      if (!rendez) {
        rendez = true;
        requestAnimationFrame(passe);
      }
    };
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    plan();
    return () => {
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
    };
  }, [racine]);
}

/** Un bloc qui se lève. `d` est le retard, en millisecondes. */
function Rev({
  children,
  d = 0,
  className = "",
  as: Tag = "div",
  href,
  pause = false,
  tot = false,
}: {
  children: React.ReactNode;
  d?: number;
  className?: string;
  as?: "div" | "li" | "article" | "p" | "h2" | "a";
  href?: string;
  pause?: boolean;
  /** Apparaît un peu avant d'entrer dans l'écran, et plus vite. */
  tot?: boolean;
}) {
  const T = Tag as React.ElementType;
  return (
    <T data-rev="" data-tot={tot ? "" : undefined} href={pause ? undefined : href} {...(pause ? entreeEnPause : {})} className={className} style={{ "--d": `${d}ms` } as React.CSSProperties}>
      {children}
    </T>
  );
}

/** Un cadre immobile autour d'une carte qui se soulève : c'est lui qui reçoit le survol,
    pour que la carte ne clignote pas en montant sous le curseur. */
function Lift({ children }: { children: React.ReactNode }) {
  return <div className="ax-hit">{children}</div>;
}

/** Un nombre qui roule d'une valeur à l'autre au lieu de sauter. */
function Roule({ v, f }: { v: number | null; f: (x: number) => string }) {
  const [aff, setAff] = useState<number | null>(v);
  const depuis = useRef<number | null>(v);
  useEffect(() => {
    if (v === null) {
      depuis.current = null;
      setAff(null);
      return;
    }
    const d0 = depuis.current ?? v;
    if (d0 === v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      depuis.current = v;
      setAff(v);
      return;
    }
    const t0 = performance.now();
    const DUREE = 900;
    let id = 0;
    const pas = (t: number) => {
      const u = Math.min(1, Math.max(0, (t - t0) / DUREE));
      const e = 1 - Math.pow(1 - u, 4);
      const x = d0 + (v - d0) * e;
      depuis.current = x;
      setAff(x);
      if (u < 1) id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [v]);
  return <>{aff === null ? "" : f(aff)}</>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   1 · L'OUVERTURE, le nom, un slogan, un globe qui porte les chiffres
   ═══════════════════════════════════════════════════════════════════════════ */

/* Le globe en points du site : une scène WebGL, montée seulement côté client
   et une fois le titre posé, pour ne pas disputer le fil principal. */
const GlobePoints = dynamic(() => import("@/components/globe/InteractiveGlobeIcons"), {
  ssr: false,
  loading: () => null,
});

function Mots({ texte, depart = 0 }: { texte: string; depart?: number }) {
  return (
    <>
      {texte.split(" ").map((m, i) => (
        <span key={`${m}-${i}`} className="ax-mot">
          <span style={{ "--i": i + depart } as React.CSSProperties}>{m}&nbsp;</span>
        </span>
      ))}
    </>
  );
}

function Ouverture({ reperes, classements, annee, dette, variante }: Props) {
  const top = classements.pib[0];
  const pibMonde = reperes.find((r) => r.nom === "PIB mondial");
  const pop = reperes.find((r) => r.nom === "Population");

  /* Le globe arrive après le titre ; sa teinte suit le thème du site. */
  const [globe, setGlobe] = useState(false);
  /* Le point de départ du globe : le centre de l'écran. Il y naît tout petit, tourne, puis grandit en glissant jusqu'à sa place. */
  const zoneGlobe = useRef<HTMLDivElement>(null);
  const [depart, setDepart] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const z = zoneGlobe.current;
    if (!z) return;
    const b = z.getBoundingClientRect();
    setDepart({ x: Math.round(window.innerWidth / 2 - (b.left + b.width / 2)), y: Math.round(window.innerHeight / 2 - (b.top + b.height / 2)) });
  }, []);
  const [sombre, setSombre] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setGlobe(webglDisponible()), 120);
    const lit = () => setSombre(document.documentElement.dataset.concept !== "clair");
    lit();
    const o = new MutationObserver(lit);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-concept"] });
    return () => {
      window.clearTimeout(t);
      o.disconnect();
    };
  }, []);

  /* Les chiffres sont posés sur la sphère, à de vraies coordonnées : ils
     tournent avec elle, et il faut la faire tourner pour tous les voir. */
  const marqueurs = useMemo(
    () => [
      { id: "pib", lat: 42, lon: -96, icon: Landmark, texte: { chiffre: pibMonde?.valeur ?? "–", label: `PIB mondial ${annee}` } },
      { id: "top", lat: 34, lon: 108, icon: Landmark, texte: { chiffre: top ? fmtPib(top.v) : "–", label: top?.fr ?? "1re économie" } },
      { id: "pop", lat: 8, lon: 22, icon: Users, texte: { chiffre: pop?.valeur ?? "–", label: pop?.note ? `Population · ${pop.note}` : "Population" } },
      { id: "fr", lat: 47, lon: 3, icon: Banknote, texte: { chiffre: `${nf(dette.ratio)} %`, label: "Dette France / PIB" } },
      { id: "pays", lat: -18, lon: -58, icon: Globe, texte: { chiffre: "200+", label: "pays suivis" } },
    ],
    [pibMonde, pop, top, annee, dette.ratio],
  );

  return (
    <header className={`ax-ouv${variante === "texte" ? " ax-ouv-texte" : ""}`}>
      <div className="ax-ouv-g">
        <div className="ax-ouv-t ax-ouv-tard">
          {variante === "texte" ? (
            <>
              <p className="ax-ouv-marque ax-in">Datlas</p>
              <h1 className="ax-h1 ax-h1-texte">
                <TexteVivant />
              </h1>
            </>
          ) : (
            <>
              <p className="ax-ed-kicker"><span aria-hidden="true" /> Atlas du monde</p>
              <h1 className="ax-h1">
                <Mots texte="Datlas" />
              </h1>
              <p className="ax-ouv-s ax-in" style={{ "--d": "150ms" } as React.CSSProperties}>
                L’atlas des données publiques pour comprendre le monde et comparer les pays.
              </p>
            </>
          )}
          <div className="ax-ouv-c ax-in" style={{ "--d": "250ms" } as React.CSSProperties}>
            <a className="ax-bouton ax-bouton-vif" href="#presentation">
              Explorer notre site <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          {variante !== "texte" && <dl className="ax-ouv-reperes">
            <div><dt>PIB · {pibMonde?.note ?? annee}</dt><dd>{pibMonde?.valeur ?? "–"}</dd></div>
            <div><dt>Population · {pop?.note ?? annee}</dt><dd>{pop?.valeur ?? "–"}</dd></div>
          </dl>}
        </div>

        <div className="ax-globe-zone" ref={zoneGlobe}>
          {variante !== "texte" && <div className="ax-ed-orbit" aria-hidden="true"><i /><i /><span /></div>}
          {variante !== "texte" && !globe && <span className="ax-globe-secours" aria-hidden="true"><i /><i /></span>}
          <div className="ax-globe-c" data-zoom={globe && depart ? "1" : "0"} style={depart ? ({ "--dx": `${depart.x}px`, "--dy": `${depart.y}px` } as React.CSSProperties) : undefined}>
            {globe && (
              <GlobePoints
                markers={marqueurs}
                accent="#8b5cff"
                sphereColor={sombre ? "#15102c" : "#f6f3ff"}
                badgeBackground={sombre ? "rgba(22,17,44,0.82)" : "rgba(255,255,255,0.9)"}
                badgeShadow={
                  sombre
                    ? "0 12px 30px rgba(0,0,0,0.5), 0 0 0 1px rgba(165,131,255,0.35)"
                    : "0 12px 28px rgba(60,30,140,0.22), 0 0 0 1px rgba(91,45,224,0.18)"
                }
                iconColor={sombre ? "#cdbcff" : "#5b2de0"}
                carte={
                  sombre
                    ? undefined
                    : { fond: "rgba(255,255,255,0.82)", bord: "rgba(91,45,224,0.16)", ombre: "0 12px 28px rgba(60,30,140,0.2)", chiffre: "#17112e", label: "rgba(23,17,46,0.62)" }
                }
                markerSize="clamp(30px, 3.4vw, 40px)"
                atmosphere={false}
                doux
              />
            )}
          </div>
        </div>
      </div>
      {variante !== "texte" && <a className="ax-ed-scroll" href="#presentation"><ArrowDown size={16} aria-hidden="true" /> Défiler pour explorer</a>}
    </header>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   1 bis · NOS FONCTIONNALITÉS, le sommaire de la page : chaque entrée mène à sa section
   ═══════════════════════════════════════════════════════════════════════════ */

const SOMMAIRE = [
  { href: "#phares", Icone: BookOpen, titre: "Des articles décortiqués", ligne: "Le chiffre d’abord, l’explication ensuite, la source toujours.", action: "Lire les articles" },
  { href: "#globes", Icone: Globe, titre: "Des globes interactifs", ligne: "Plus de 200 pays à tourner, survoler et comparer.", action: "Voir les globes" },
  { href: "#direct", Icone: Activity, titre: "Des données en temps réel", ligne: "Richesse produite, habitants, dépenses : des compteurs qui avancent à la seconde.", action: "Voir les compteurs" },
  { href: "#classements", Icone: ListOrdered, titre: "Des classements", ligne: "Les pays rangés indicateur par indicateur, d’un coup d’œil.", action: "Voir les classements" },
  { href: "#forum", Icone: MessageCircle, titre: "Un forum pour débattre", ligne: "Un chiffre, plusieurs lectures : prenez position, sources à l’appui.", action: "Ouvrir les débats" },
] as const;

function Presentation({ pause }: { pause: boolean }) {
  return (
    <section className="ax-sec" id="presentation" aria-labelledby="ax-pr-t">
      <Rev as="h2" className="ax-h2">
        <span id="ax-pr-t">Nos fonctionnalités</span>
      </Rev>
      <Rev as="p" className="ax-sous ax-sous-ligne" d={80}>
        Comparez les pays par PIB, population ou dette, et comprenez les chiffres avec nos cartes,
        classements et analyses sourcées.
      </Rev>
      <p className="ax-sous ax-sous-ligne">
        <a href="/pays">Fiches par pays</a>{" · "}
        <a href="/classements/population">Population par pays</a>{" · "}
        <a href="/ressources">Production agricole par pays</a>
      </p>
      <p className="ax-sous ax-sous-ligne">
        <a href="/a-propos">À propos de Datlas</a>{" · "}
        <a href="/methodologie">Méthodologie éditoriale</a>{" · "}
        <a href="/sources">Sources des données</a>
      </p>
      <ol className="ax-som">
        {SOMMAIRE.map(({ href, Icone, titre, ligne, action }, i) => {
          const gele = pause && (href === "#phares" || href === "#forum");
          return (
            <li key={href}>
              <Rev as="a" href={href} pause={gele} className="ax-som-e" d={i * 70}>
                <span className="ax-som-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="ax-som-i"><Icone size={18} aria-hidden="true" /></span>
                <h3>{titre}</h3>
                <p>{ligne}</p>
                <span className="ax-som-l">{gele ? "En préparation" : <>{action} <ArrowDown size={14} aria-hidden="true" /></>}</span>
              </Rev>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   2 · EN DIRECT, la page s'arrête, les chiffres tournent, puis ce que l'on fait
   ═══════════════════════════════════════════════════════════════════════════ */

/** Sur téléphone, la liste des rubriques devient un rail : la rubrique en cours
    est au centre, ses voisines s'estompent de part et d'autre, et le rail glisse
    quand elle change. Sur grand écran la liste reste une liste (le CSS ignore --dx). */
function useCentre(actif: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const pose = () => {
      const w = ref.current;
      const ol = w?.querySelector("ol");
      const li = ol?.children[actif] as HTMLElement | undefined;
      if (!w || !ol || !li) return;
      ol.style.setProperty("--dx", `${w.clientWidth / 2 - (li.offsetLeft + li.offsetWidth / 2)}px`);
    };
    pose();
    window.addEventListener("resize", pose);
    void document.fonts?.ready.then(pose);
    return () => window.removeEventListener("resize", pose);
  }, [actif]);
  return ref;
}

/* ═══════════════════════════════════════════════════════════════════════════
   3 · LES CLASSEMENTS, le podium en haut, la suite en dessous, le tout défile
   ═══════════════════════════════════════════════════════════════════════════ */

const INDICS = [
  { id: "pib", label: "PIB", titre: "Les plus grandes économies", unite: "md", href: "/economie" },
  { id: "pibHab", label: "PIB par habitant", titre: "Les pays les plus riches par habitant", unite: "usd", href: "/economie" },
  { id: "dette", label: "Dette publique", titre: "Les pays les plus endettés", unite: "pct", href: "/economie" },
  { id: "population", label: "Population", titre: "Les pays les plus peuplés", unite: "hab", href: "/demographie" },
] as const;

function fmt(v: number, u: (typeof INDICS)[number]["unite"]) {
  /* Espaces insécables : un compteur ne doit jamais passer sur deux lignes pendant qu'il roule. */
  if (u === "hab") return `${nf(v, v >= 100 ? 0 : 1)}\u00a0M`;
  if (u === "pct") return `${nf(v)}\u00a0%`;
  if (u === "usd") return `${Math.round(v).toLocaleString("fr-FR")}\u00a0$`;
  return fmtPib(v);
}

/** Un texte qui se renouvelle sans que son cadre bouge : seul lui rejoue un fondu. */
function Change({ texte }: { texte: string }) {
  return (
    <span key={texte} className="ax-change">
      {texte}
    </span>
  );
}

/** Sur l’accueil, chaque classement reste à sa place dans le document. */
function ClassementsDansLeFil({ classements, annee }: { classements: ClassementsAccueil; annee: number }) {
  return (
    <section className="ax-recit-palmares" aria-labelledby="ax-palmares-titre">
      <h2 className="ax-h2" id="ax-palmares-titre">Nos classements</h2>
      <p className="ax-recit-palmares-note">Banque mondiale (WDI), FMI · {annee}</p>
      <div className="ax-recit-palmares-grille">
        {INDICS.map((ind) => {
          const lignes = classements[ind.id];
          return (
            <article key={ind.id} className="ax-recit-palmares-carte">
              <h3>{ind.titre}</h3>
              <ol>
                {lignes.map((ligne, i) => <li key={ligne.fr}>
                  <span className="ax-recit-palmares-rang" aria-hidden="true">{i + 1}</span>
                  <span>{ligne.fr}</span><strong>{fmt(ligne.v, ind.unite)}</strong>
                  <i aria-hidden="true" style={{ width: `${100*Math.max(0, Math.min(1, ligne.v / Math.max(1, lignes[0]?.v ?? 1)))}%` }} />
                </li>)}
              </ol>
              <a className="ax-voir ax-voir-l" href={ind.href}>En voir plus <ArrowUpRight size={14} aria-hidden="true" /></a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Classements({ classements, annee, dansPile=false }: { classements: ClassementsAccueil; annee: number; dansPile?: boolean }) {
  const fiches = useMemo(() => INDICS.map((ind) => ({ ...ind, lignes: classements[ind.id] })), [classements]);

  const zone = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const [p, setP] = useState(0);
  useEffect(() => {
    let rendez = false;
    const lis = () => {
      rendez = false;
      const z = zone.current;
      if (!z) return;
      const b = z.getBoundingClientRect();
      const sticky = z.querySelector<HTMLElement>(".ax-cl2-colle");
      const top = dansPile && sticky ? parseFloat(getComputedStyle(sticky).top)||0 : 0;
      const course = b.height - (dansPile && sticky ? sticky.offsetHeight : window.innerHeight);
      const u = course > 0 ? Math.min(1, Math.max(0, (top-b.top) / course)) : 0;
      setP(u);
      setN(Math.min(fiches.length - 1, Math.floor(u * fiches.length)));
    };
    const plan = () => {
      if (!rendez) {
        rendez = true;
        requestAnimationFrame(lis);
      }
    };
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    lis();
    return () => {
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
    };
  }, [fiches.length,dansPile]);

  const rail = useCentre(n);
  const f = fiches[n];
  /* Le podium se lit 2 · 1 · 3 : le premier au milieu, plus haut. Les cellules
     gardent leur place d'un classement à l'autre, seuls les noms et les
     montants changent. */
  const ordre = [1, 0, 2];

  return (
    <section
      ref={zone}
      className="ax-cl2"
      id={dansPile ? undefined : "classements"}
      style={{ height: `${fiches.length * 50 + 40}vh` }}
      aria-labelledby="ax-cl-t"
    >
      <div className="ax-cl2-colle">
        <div className="ax-cl2-g">
          <div className="ax-cl2-gauche">
            <h2 id="ax-cl-t" className="ax-h2">Nos classements</h2>
            {/* Les titres ne se cliquent pas : ils suivent le défilement. */}
            <div className="ax-rail-c" ref={rail}>
            <ol className="ax-cl2-liste">
              {fiches.map((x, i) => (
                <li key={x.id} className={i === n ? "ax-cl2-on" : i < n ? "ax-cl2-fait" : undefined}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {x.label}
                </li>
              ))}
            </ol>
            </div>
            <div className="ax-cl2-rail" aria-hidden="true"><span style={{ transform: `scaleY(${p})` }} /></div>
          </div>

          <div className="ax-cl2-carte">
            <p className="ax-cl2-t"><Change texte={f.titre} /></p>
            <div className="ax-pod2">
              {ordre.map((i) => {
                const o = f.lignes[i];
                return (
                  <div key={i} className={`ax-pod2-c ax-pod2-${i + 1}`}>
                    <span className="ax-pod2-r">{i + 1}</span>
                    <span className="ax-pod2-n"><Change texte={o?.fr ?? ""} /></span>
                    <span className="ax-pod2-v"><Roule v={o?.v ?? null} f={(x) => fmt(x, f.unite)} /></span>
                  </div>
                );
              })}
            </div>
            <ol className="ax-suite" start={4}>
              {[3, 4, 5, 6, 7].map((i) => {
                const o = f.lignes[i];
                return (
                  <li key={i}>
                    <i className="ax-suite-b" style={{ width: o && f.lignes[0] ? `${Math.max(6, (o.v / f.lignes[0].v) * 100)}%` : "0%" }} />
                    <span className="ax-suite-r">{i + 1}</span>
                    <span className="ax-suite-n"><Change texte={o?.fr ?? ""} /></span>
                    <span className="ax-suite-v"><Roule v={o?.v ?? null} f={(x) => fmt(x, f.unite)} /></span>
                  </li>
                );
              })}
            </ol>
            <div className="ax-cl2-pied">
              <p className="ax-source">Banque mondiale (WDI), FMI · {annee}</p>
              <a className="ax-voir ax-voir-l" href={f.href}>
                En voir plus <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   5 bis · NOTRE PLACE, entre le média et le site de données
   ═══════════════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════════════
   6 · NOTRE FONCTIONNEMENT, une ligne qui se remplit, des sources qui défilent
   ═══════════════════════════════════════════════════════════════════════════ */

const SOURCES_DEFILE = [
  "Banque mondiale",
  "FMI",
  "Nations Unies",
  "INSEE",
  "Eurostat",
  "OCDE",
  "Banque de France",
  "Agence France Trésor",
  "OMS",
  "OIT",
];

/** Les sources, en défilement continu : on peut les saisir à la souris, les faire glisser
    au doigt, et elles reprennent leur course ensuite. */
function Defile() {
  const arret = useRef(false);
  const glisse = useGlisser<HTMLDivElement>((actif) => {
    arret.current = actif;
  });
  const piste = glisse.ref;
  useEffect(() => {
    const el = piste.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let pos = el.scrollLeft;
    /* La largeur de la piste est relue quand elle change, pas à chaque image ; hors de l'écran, la piste ne bouge pas. */
    let moitie = el.scrollWidth / 2;
    let visible = false;
    const ro = new ResizeObserver(() => (moitie = el.scrollWidth / 2));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(id);
      if (visible) id = requestAnimationFrame(pas);
    });
    io.observe(el);
    const pas = () => {
      if (!visible) return;
      if (!arret.current && moitie > 0) {
        if (Math.abs(el.scrollLeft - pos) > 1.5) pos = el.scrollLeft;
        pos += 0.55;
        if (pos >= moitie) pos -= moitie;
        el.scrollLeft = pos;
      } else {
        pos = el.scrollLeft;
      }
      /* Au-delà de la moitié (au doigt ou à la souris), on reboucle sans à-coup. */
      if (el.scrollLeft >= moitie) el.scrollLeft -= moitie;
      else if (el.scrollLeft <= 0 && moitie > 0 && arret.current) el.scrollLeft += moitie;
      id = requestAnimationFrame(pas);
    };
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      io.disconnect();
    };
  }, [piste]);
  return (
    <div className="ax-defile" aria-label="Nos sources" {...glisse}>
      <div className="ax-defile-p">
        {[...SOURCES_DEFILE, ...SOURCES_DEFILE].map((s, i) => (
          <span key={`${s}-${i}`} aria-hidden={i >= SOURCES_DEFILE.length ? "true" : undefined}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function Fonctionnement() {
  const zone = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let rendez = false;
    const lis = () => {
      rendez = false;
      const z = zone.current;
      if (!z) return;
      const b = z.getBoundingClientRect();
      const u = Math.min(1, Math.max(0, (window.innerHeight * 0.62 - b.top) / b.height));
      z.style.setProperty("--ligne", u.toFixed(3));
      z.querySelectorAll<HTMLElement>("li").forEach((li, i, tous) => {
        const seuil = (i + 0.4) / tous.length;
        li.toggleAttribute("data-atteint", u >= seuil);
      });
    };
    const plan = () => {
      if (!rendez) {
        rendez = true;
        requestAnimationFrame(lis);
      }
    };
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    lis();
    return () => {
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
    };
  }, []);

  return (
    <section className="ax-sec" id="fonctionnement" aria-labelledby="ax-fo-t">
      <Rev as="h2" className="ax-h2">
        <span id="ax-fo-t">Notre fonctionnement</span>
      </Rev>
      <Rev as="p" className="ax-sous" d={80}>
        Rien ne sort qui n’ait été vu par plusieurs sources. Les convergences font la donnée, les
        divergences font l’article.
      </Rev>

      <Defile />

      <ol ref={zone} className="ax-etapes">
        <span className="ax-etapes-fil" aria-hidden="true" />
        {ETAPES.map((e) => (
          <li key={e.n}>
            <span className="ax-etape-p">
              <Check size={14} aria-hidden="true" />
            </span>
            <div className="ax-etape-c">
              <span className="ax-etape-n">{e.n}</span>
              <h3>{e.titre}</h3>
              <p>{e.ligne}</p>
            </div>
          </li>
        ))}
      </ol>

      <Rev className="ax-sortie">
        <Sparkles size={22} aria-hidden="true" />
        <p>
          <b>Datlas</b> : recoupé, daté, sourcé.
        </p>
        <span>100 % gratuit pour nos lecteurs</span>
      </Rev>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE
   ═══════════════════════════════════════════════════════════════════════════ */

/** Progression décorative : les liens, le texte et les valeurs ne dépendent pas du défilement. */
function Chapitre({ numero, titre, className = "", children }: { numero: string; titre: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`ax-chapitre ${className}`}>
      <div className="ax-col">
        <p className="ax-chapitre-ligne" aria-hidden="true">
          <span>{numero}</span><b>{titre}</b><i />
        </p>
        {children}
      </div>
    </div>
  );
}

export function AnalysesPage(props: Props) {
  const pause = useRubriquesEnPause();
  const racine = useRef<HTMLDivElement>(null);
  useApparitions(racine);
  if (props.recit && props.variante !== "texte" && !props.ouvertureTest) {
    const pib = props.reperes.find(r => r.nom === "PIB mondial");
    const pop = props.reperes.find(r => r.nom === "Population");
    return (
      <div className="cg ax ax-ed ax-recits" ref={racine}>
        <EnTete />
        <main>
          <SceneOuverture infos={props.recit.infos} reperes={[
            { libelle:"PIB couvert", valeur:pib?.valeur ?? "–", note:pib?.note ?? String(props.pib.annee) },
            { libelle:"Population couverte", valeur:pop?.valeur ?? "–", note:pop?.note ?? String(props.annee) },
          ]}/>
          <div className="ax-recit-stack">
            <SceneRoutes infos={props.recit.infos}/>
            <ScenePIB asie={props.recit.asie} infos={props.recit.infos}/>
            <SceneSuez pause={pause} infos={props.recit.infos}/>
          </div>
          <div className="ax-recit-editorial">
            <SceneTempsReel pib={props.pib} reperes={props.reperes} annee={props.annee}/>
            <TableauArticles cartes={props.une} pause={pause}/>
            <div className="ax-recit-rank-zone" id="classements">
              <div className="ax-recit-rank-scroll"><Classements classements={props.classements} annee={props.annee} dansPile/></div>
              <div className="ax-recit-rank-simple ax-recit-scene"><div className="ax-recit-scene-interieur"><ClassementsDansLeFil classements={props.classements} annee={props.annee}/></div></div>
            </div>
          </div>
          <div className="ax-col ax-recit-scenes-fin">
            <PourquoiAtlas dette={props.dette} rang={props.rangDetteFrance} annee={props.annee}/>
            <div className="sg ax-faq"><Faq titre="Questions fréquentes" questions={FAQ_ACCUEIL}/></div>
          </div>
        </main>
        <Pied />
        <div className="ax-recit-finale" aria-hidden="true">
          <GlobeRecit scene="monde" autoRotate decorative />
        </div>
      </div>
    );
  }

  return (
    <div className="cg ax ax-ed" ref={racine}>
      <EnTete actif={props.ouvertureTest ? "Test" : undefined} />
      <div className="ax-fond" aria-hidden="true" />
      <div className="ax-ed-progress" aria-hidden="true" />

      {props.ouvertureTest ?? <Ouverture {...props} />}
      <div className="ax-col ax-col-haut">
        <Presentation pause={pause} />
      </div>

      <Chapitre numero="01" titre="À la une" className="ax-chapitre-noir ax-chapitre-une">
        <Phares cartes={props.une} pause={pause} />
      </Chapitre>
      <Chapitre numero="02" titre="Cartographier" className="ax-chapitre-globes">
        <GlobesCarrousel globes={props.globes} pause={pause} />
      </Chapitre>
      <Chapitre numero="03" titre="Mesurer" className="ax-chapitre-noir ax-chapitre-chiffres">
        <DonneesCles pib={props.pib} population={props.population} variante="C" lisibles />
      </Chapitre>
      <Chapitre numero="04" titre="Comparer" className="ax-chapitre-classements">
        <Classements classements={props.classements} annee={props.annee} />
      </Chapitre>
      <div className="ax-col">
        <ForumAccueil debats={props.debats} pause={pause} />
        <Pourquoi dette={props.dette} rang={props.rangDetteFrance} annee={props.annee} />
        {/* La presse ne s'affiche que lorsqu'au moins un vrai article y est cité. */}
        {PRESSE_MONDE.some((c) => !c.exemple) && <Rev className="ax-presse">
          <PresseCarousel
            id="presse"
            titre="Ils en parlent"
            intro="Les grands médias qui traitent de ces sujets : nos sources, et de quoi aller plus loin."
            citations={PRESSE_MONDE}
          />
        </Rev>}
        <Fonctionnement />

        <div className="sg ax-faq">
          <Faq titre="Questions fréquentes" questions={FAQ_ACCUEIL} />
        </div>

        <Rev className="ax-fin">
          <h2>Prêt à explorer ?</h2>
          <div>
            <a className="ax-bouton ax-bouton-blanc" href="/economie">
              <Globe size={17} aria-hidden="true" /> Globe économie
            </a>
            <a className="ax-bouton ax-bouton-clair" href="/demographie">
              <Users size={17} aria-hidden="true" /> Globe démographie
            </a>
          </div>
        </Rev>
      </div>

      {/* Un horizon pour finir : la moitié d'une planète qui se lève. */}
      <div className="ax-horizon" aria-hidden="true">
        <span className="ax-hz-etoiles" />
        <span className="ax-hz-aurore" />
        <span className="ax-hz-orbite ax-hz-orbite-1"><em /></span>
        <span className="ax-hz-orbite ax-hz-orbite-2"><em /></span>
        <span className="ax-hz-astre"><i /><b /><u /></span>
      </div>

      <Pied />
    </div>
  );
}
