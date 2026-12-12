"use client";
import type * as GeoJSON from "geojson";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, MousePointer2 } from "lucide-react";
import { GlobeCompact, type InfoBulle } from "@/components/explorer/GlobeCompact";
import type { Coloration } from "@/components/explorer/GlobeExplorer";
import { usePretGlobe } from "@/components/concept/ouverture";
import type { GlobeAccueil } from "@/data/concept/globesAccueil";
import "./globes-defilants.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LES GLOBES, UN PAR UN, AU FIL DU DÉFILEMENT

   La section se bloque à l'écran ; en descendant, les globes passent de la
   gauche vers la droite, un à un, chacun avec son panneau.

   Un seul vrai globe (WebGL) pour les quatre : en changer de couleurs coûte
   une texture, en construire quatre coûterait quatre sphères et autant de
   mémoire. Il suit la diapositive qui glisse, s'efface au moment où l'on
   passe à la suivante, et revient avec ses nouvelles couleurs.

   Les pays ne se cliquent pas : on les survole, une bulle donne leurs
   chiffres clés, et le panneau mène à la page complète.
   ═══════════════════════════════════════════════════════════════════════════ */

const lisse = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const RIEN = () => {};

export function GlobesDefilants({ globes }: { globes: GlobeAccueil[] }) {
  const N = globes.length;
  const zone = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);

  /* La position : de 0 (premier globe) à N - 1 (dernier), avec un palier sur chaque globe pour avoir le temps de le regarder. */
  useEffect(() => {
    let rendez = 0;
    const lis = () => {
      rendez = 0;
      const z = zone.current;
      if (!z) return;
      const b = z.getBoundingClientRect();
      const course = b.height - window.innerHeight;
      const u = course > 0 ? Math.min(1, Math.max(0, -b.top / course)) : 0;
      const brut = Math.min(N - 1, Math.max(0, u * (N - 1 + 0.5) - 0.25));
      const k = Math.min(N - 2, Math.floor(brut));
      setPos(k + lisse(0.3, 0.8, brut - k));
    };
    const plan = () => {
      if (!rendez) rendez = requestAnimationFrame(lis);
    };
    lis();
    window.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    return () => {
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
      cancelAnimationFrame(rendez);
    };
  }, [N]);

  const actif = Math.round(pos);
  const ecart = pos - actif;
  const g = globes[actif];

  /* Aller à un globe : le défilement qui l'amène au centre de son palier. */
  const va = (i: number) => {
    const z = zone.current;
    if (!z) return;
    const course = z.offsetHeight - window.innerHeight;
    const u = (i + 0.55 + 0.25) / (N - 1 + 0.5);
    window.scrollTo({ top: z.offsetTop + Math.min(1, u) * course, behavior: "smooth" });
  };

  /* Le globe ne se monte qu'à l'approche de la section, puis la carte du monde arrive. */
  const pret = usePretGlobe(scene);
  const [geo, setGeo] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => {
    if (!pret) return;
    let vivant = true;
    fetch("/geo/ne_50m_countries.simplified.geojson")
      .then((r) => r.json())
      .then((x) => vivant && setGeo(x))
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [pret]);

  const [nuit, setNuit] = useState(false);
  useEffect(() => {
    const lit = () => setNuit(document.documentElement.dataset.concept !== "clair");
    lit();
    const o = new MutationObserver(lit);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-concept"] });
    return () => o.disconnect();
  }, []);

  const colorations = useMemo<Coloration[]>(() => {
    if (!geo) return [];
    return geo.features.map((f) => {
      const nom = (f.properties as { name: string }).name;
      const v = g.pays[nom];
      if (!v) return { nom, couleur: "#8b8fa3", opacite: 0.14 };
      return { nom, couleur: g.rampe[Math.round(v[0] * (g.rampe.length - 1))], opacite: 0.86 };
    });
  }, [geo, g]);

  const infoBulle = useCallback(
    (nom: string): InfoBulle | null => {
      const v = g.pays[nom];
      return v ? { titre: v[1], ligne: v[2] } : null;
    },
    [g],
  );

  /* Sur une colonne, le globe occupe ce que le panneau laisse : on mesure le panneau de la diapositive active. */
  const piste = useRef<HTMLDivElement>(null);
  const [hPanneau, setHPanneau] = useState(0);
  useEffect(() => {
    const p = piste.current?.children[actif]?.querySelector<HTMLElement>(".gd-panneau");
    if (!p) return;
    const ro = new ResizeObserver(() => setHPanneau(p.offsetHeight));
    ro.observe(p);
    return () => ro.disconnect();
  }, [actif]);

  /* La molette au-dessus du globe fait défiler la page (elle zoomerait sinon, et la section resterait bloquée). */
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const stop = (e: WheelEvent) => e.stopPropagation();
    el.addEventListener("wheel", stop, { capture: true });
    return () => el.removeEventListener("wheel", stop, { capture: true });
  }, []);

  return (
    <section ref={zone} className="gd" id="globes" aria-labelledby="gd-t" style={{ height: `${N * 95 + 30}vh` }}>
      <div className="gd-colle">
        <div className="gd-tete">
          <h2 id="gd-t" className="ax-h2">
            Nos globes
          </h2>
          <ol className="gd-points" aria-label="Choisir un globe">
            {globes.map((x, i) => (
              <li key={x.id}>
                <button type="button" className={i === actif ? "gd-on" : undefined} aria-current={i === actif ? "true" : undefined} onClick={() => va(i)}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {x.titre}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="gd-scene" ref={scene}>
          <div className="gd-piste" ref={piste} style={{ transform: `translateX(${-pos * 100}%)` }}>
            {globes.map((x, i) => (
              <article key={x.id} className={`gd-diapo gd-${x.id}`} aria-hidden={i !== actif ? "true" : undefined}>
                <div className="gd-place" aria-hidden="true">
                  <i />
                </div>
                <div className="gd-panneau">
                  <span className="gd-num">
                    {String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                  </span>
                  <h3>{x.titre}</h3>
                  {x.chiffre ? (
                    <p className="gd-chiffre">
                      <b>{x.chiffre}</b> {x.legendeChiffre}
                    </p>
                  ) : null}
                  <p className="gd-accroche">{x.accroche}</p>
                  <div className="gd-echelle" aria-hidden="true">
                    <span>{x.echelle[0]}</span>
                    <span className="gd-rampe">
                      {x.rampe.map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}
                    </span>
                    <span>{x.echelle[1]}</span>
                  </div>
                  <p className="gd-aide">
                    <MousePointer2 size={14} aria-hidden="true" /> Survolez un pays pour ses chiffres clés
                  </p>
                  <a className="gd-cta" href={x.href} tabIndex={i === actif ? undefined : -1}>
                    Ouvrir la page {x.titre} <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                  <p className="gd-source">{x.source}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Le vrai globe : il glisse avec sa diapositive, s'efface au passage, revient aux couleurs de la suivante. */}
          <div
            className={`gd-globe gd-${g.id}`}
            ref={cadre}
            style={{ transform: `translateX(${-ecart * 100}%)`, opacity: 1 - lisse(0.22, 0.46, Math.abs(ecart)), "--gd-panneau-h": `${hPanneau}px` } as React.CSSProperties}
          >
            <GlobeCompact geo={geo} nuit={nuit} colorations={colorations} contours={[]} vue={null} onPays={RIEN} infoBulle={infoBulle} className="gd-gc" />
          </div>
        </div>

        <div className="gd-barre" aria-hidden="true">
          <span style={{ transform: `scaleX(${pos / Math.max(1, N - 1)})` }} />
        </div>
      </div>
    </section>
  );
}
