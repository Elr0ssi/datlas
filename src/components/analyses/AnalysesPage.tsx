"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Globe, Sparkles, Users } from "lucide-react";
import { MarqueDatlas, EnTete, Pied } from "@/components/concept/pieces";
import { CarrouselGlobes, Une, type CarteGlobe, type CarteUne } from "./Une";
import { Odometre } from "@/components/concept/Roulement";
import { Lettres } from "@/components/concept/Lettres";
import { Faq } from "@/components/seo/Elements";
import { FAQ_ACCUEIL } from "@/data/seo/faqAccueil";
import "@/components/seo/seo.css";
import { useGlisser } from "@/lib/useGlisser";
import { PresseCarousel } from "@/components/presse/PresseCarousel";
import { PRESSE_MONDE } from "@/data/concept/presse";
import { ETAPES } from "@/data/concept/conceptData";
import type { FichePays } from "@/data/concept/conceptGeo";
import "@/components/concept/concept.css";
import "./analyses.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA PAGE D'ACCUEIL

   Dans l'ordre : la une (les sujets du moment, chacun avec son chiffre), le
   carrousel des globes, les classements qui défilent au fil de la lecture,
   les compteurs en direct, puis ce que fait Datlas et la foire aux questions.
   Tout le mouvement est du CSS ; les écouteurs de défilement ne font que lire
   une position, sans rendu à chaque image.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface Props {
  /** Les sujets à la une, avec leur chiffre calculé côté serveur. */
  une: CarteUne[];
  /** Les globes du carrousel. */
  globes: CarteGlobe[];
  donnees: Record<string, FichePays>;
  annee: number;
  /** Le PIB mondial du dernier millésime publié, pour le compteur en direct. */
  pib: { total: number; n: number; annee: number };
  /** La population mondiale et son accroissement par seconde (naissances moins décès). */
  population: { total: number; parSeconde: number };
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
  tot = false,
}: {
  children: React.ReactNode;
  d?: number;
  className?: string;
  as?: "div" | "li" | "article" | "p" | "h2" | "a";
  href?: string;
  /** Apparaît un peu avant d'entrer dans l'écran, et plus vite. */
  tot?: boolean;
}) {
  const T = Tag as React.ElementType;
  return (
    <T data-rev="" data-tot={tot ? "" : undefined} href={href} className={className} style={{ "--d": `${d}ms` } as React.CSSProperties}>
      {children}
    </T>
  );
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
   2 · EN DIRECT, la page s'arrête, les chiffres tournent, puis ce que l'on fait
   ═══════════════════════════════════════════════════════════════════════════ */

const AN_SECONDES = 365.2425 * 24 * 3600;
const EPOQUE_DEPENSES = Date.UTC(2026, 0, 1);
const DIRECT = [
  { nom: "PIB mondial", unite: " Md $", dec: 3, note: "Produit intérieur brut du monde, ramené à la seconde" },
  { nom: "Dépenses militaires", parSeconde: 55_160, unite: " $", dec: 0, note: "Dans le monde, depuis le 1er janvier 2026" },
  { nom: "Dépenses médicales", parSeconde: 200_130, unite: " $", dec: 0, note: "Dans le monde, depuis le 1er janvier 2026" },
  { nom: "Dépenses éducatives", parSeconde: 132_610, unite: " $", dec: 0, note: "Dans le monde, depuis le 1er janvier 2026" },
  { nom: "Population mondiale", unite: "", dec: 0, note: "Au rythme des naissances et des décès de l'année, depuis le 1er janvier" },
] as const;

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

function EnDirect({ pib, population }: { pib: Props["pib"]; population: Props["population"] }) {
  const zone = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const [p, setP] = useState(0);
  const total = DIRECT.length;

  const departAnnee = useMemo(() => {
    const t = new Date(new Date().getFullYear(), 0, 1).getTime();
    return performance.now() - (Date.now() - t);
  }, []);
  const departDepenses = useMemo(() => performance.now() - (Date.now() - EPOQUE_DEPENSES), []);

  useEffect(() => {
    let rendez = false;
    const lis = () => {
      rendez = false;
      const z = zone.current;
      if (!z) return;
      const b = z.getBoundingClientRect();
      const course = b.height - window.innerHeight;
      const u = course > 0 ? Math.min(1, Math.max(0, -b.top / course)) : 0;
      setP(u);
      setN(Math.min(total - 1, Math.floor(u * total)));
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
  }, [total]);

  const saute = (i: number) => {
    const z = zone.current;
    if (!z) return;
    const course = z.offsetHeight - window.innerHeight;
    window.scrollTo({ top: z.offsetTop + ((i + 0.5) / total) * course, behavior: "smooth" });
  };

  const d = n < DIRECT.length ? DIRECT[n] : null;
  const rail = useCentre(Math.min(n, DIRECT.length - 1));

  return (
    <section
      ref={zone}
      className="ax-cles" id="direct"
      style={{ height: `${total * 58 + 40}vh`, "--p": p, "--t": n } as React.CSSProperties}
      aria-label="Données en temps réel"
    >
      <div className="ax-cles-col">
        <div className="ax-cles-lueur" aria-hidden="true" />
        <div className="ax-cles-g">
          <div className="ax-cles-gauche">
            <p className="ax-etiq">En temps réel</p>
            <div key={n} className="ax-cles-bloc">
              {d ? (
                <>
                  {(() => {
                    const estPib = d.nom === "PIB mondial";
                    const estPop = d.nom === "Population mondiale";
                    const rythme = estPop ? population.parSeconde : "parSeconde" in d ? d.parSeconde : pib.total / AN_SECONDES;
                    const base = estPop ? population.total : 0;
                    const origine = "parSeconde" in d ? departDepenses : departAnnee;
                    return (
                      <>
                        <p className="ax-cles-v ax-cles-v-d">
                          <Odometre valeur={base} parSeconde={rythme} depuis={origine} dec={d.dec} unite={d.unite} />
                        </p>
                        <p className="ax-cles-n">{d.nom}</p>
                        {/* Le même montant, dit en toutes lettres : il bouge moins vite, et se lit d'un coup d'œil. */}
                        <Lettres
                          className="ax-cles-lettres"
                          base={base}
                          parSeconde={estPib ? rythme * 1e9 : rythme}
                          depuis={origine}
                          mot={estPop ? "habitants" : "dollars"}
                        />
                        <p className="ax-cles-note">{d.note}</p>
                      </>
                    );
                  })()}
                </>
              ) : null}
            </div>
          </div>
          <div className="ax-rail-c" ref={rail}>
          <ol className="ax-cles-liste" aria-label="Choisir un chiffre">
            {DIRECT.map((x) => x.nom).map((nom, i) => (
              <li key={nom}>
                <button type="button" className={i === n ? "ax-cles-on" : undefined} onClick={() => saute(i)}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {nom}
                </button>
              </li>
            ))}
          </ol>
          </div>
        </div>
        <div className="ax-cles-rail" aria-hidden="true" style={{ opacity: p > 0.985 ? 0 : 1 }}>
          <span style={{ transform: `scaleX(${p})` }} />
        </div>
      </div>
    </section>
  );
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

function Classements({ donnees, annee }: { donnees: Record<string, FichePays>; annee: number }) {
  const fiches = useMemo(
    () =>
      INDICS.map((ind) => {
        const l = Object.values(donnees)
          .map((d) => ({ fr: d.fr, v: d[ind.id] ?? null }))
          .filter((o): o is { fr: string; v: number } => typeof o.v === "number" && Number.isFinite(o.v))
          .sort((a, b) => b.v - a.v)
          .slice(0, 8);
        return { ...ind, lignes: l };
      }),
    [donnees],
  );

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
      const course = b.height - window.innerHeight;
      const u = course > 0 ? Math.min(1, Math.max(0, -b.top / course)) : 0;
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
  }, [fiches.length]);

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
      id="classements"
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

const SOURCES_FLUX = [
  { nom: "Médias", pastilles: ["Presse", "Télévision", "Agences"] },
  { nom: "Sites de données", pastilles: ["Worldometer", "Statista", "Bases ouvertes"] },
  { nom: "Institutions", pastilles: ["Banque mondiale", "FMI", "ONU", "INSEE"] },
] as const;

const SORTIES = ["Interprétation et décortication des chiffres", "Globes interactifs", "Données en temps réel", "Plus de 1 000 sources fiables"];

function Position() {
  return (
    <section className="ax-sec ax-sec-large" id="position" aria-labelledby="ax-po-t">
      <Rev as="h2" className="ax-h2" tot>
        <span id="ax-po-t">Pourquoi Datlas ?</span>
      </Rev>
      <Rev as="p" className="ax-sous ax-sous-ligne" d={40} tot>
        Ce qui nous différencie : à la jonction des médias et des sites de données, tout arrive au même endroit, clair et condensé.
      </Rev>
      <Rev className="ax-flux" d={60} tot>
        <svg className="ax-flux-svg" viewBox="0 0 1000 320" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <marker id="ax-fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M1 1 L9 5 L1 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>
          <path className="ax-flux-l" style={{ "--k": 0 } as React.CSSProperties} d="M340 52 C 420 52, 420 160, 452 160" markerEnd="url(#ax-fl)" />
          <path className="ax-flux-l" style={{ "--k": 1 } as React.CSSProperties} d="M340 160 L 452 160" markerEnd="url(#ax-fl)" />
          <path className="ax-flux-l" style={{ "--k": 2 } as React.CSSProperties} d="M340 268 C 420 268, 420 160, 452 160" markerEnd="url(#ax-fl)" />
          <path className="ax-flux-l" style={{ "--k": 3 } as React.CSSProperties} d="M548 160 L 652 160" markerEnd="url(#ax-fl)" />
        </svg>
        <div className="ax-flux-g">
          {SOURCES_FLUX.map((g, k) => (
            <div key={g.nom} className="ax-flux-grp" style={{ "--k": k } as React.CSSProperties}>
              <b>{g.nom}</b>
              <span>
                {g.pastilles.map((x) => (
                  <i key={x}>{x}</i>
                ))}
              </span>
            </div>
          ))}
        </div>
        <div className="ax-flux-v">
          <span className="ax-flux-halo" />
          <span className="ax-flux-logo">
            <MarqueDatlas />
          </span>
          <strong>Datlas</strong>
        </div>
        <div className="ax-flux-s">
          {SORTIES.map((x, k) => (
            <span key={x} style={{ "--k": k } as React.CSSProperties}>
              {x}
            </span>
          ))}
        </div>
      </Rev>
    </section>
  );
}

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

export function AnalysesPage(props: Props) {
  const racine = useRef<HTMLDivElement>(null);
  useApparitions(racine);

  return (
    <div className="cg ax" ref={racine}>
      <EnTete />
      <div className="ax-fond" aria-hidden="true" />

      <div className="ax-col">
        <Une cartes={props.une} />
        <CarrouselGlobes globes={props.globes} />
        <Classements donnees={props.donnees} annee={props.annee} />
      </div>

      <EnDirect pib={props.pib} population={props.population} />

      <div className="ax-col">
        <Position />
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
