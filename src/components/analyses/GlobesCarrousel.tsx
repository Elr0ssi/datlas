"use client";
import type * as GeoJSON from "geojson";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, MousePointer2 } from "lucide-react";
import { webglDisponible } from "@/components/globe/webgl";
import { GlobeCompact, type InfoBulle } from "@/components/explorer/GlobeCompact";
import type { Coloration } from "@/components/explorer/GlobeExplorer";
import { usePretGlobe } from "@/components/concept/ouverture";
import { useGlisser } from "@/lib/useGlisser";
import { entreeEnPause, rubriqueEnPause } from "@/lib/rubriques-en-pause";
import type { GlobeAccueil } from "@/data/concept/globesAccueil";
import "./globes-carrousel.css";

/* ═══════════════════════════════════════════════════════════════════════════
   NOS GLOBES : UN CARROUSEL DE GRANDS RECTANGLES

   Chaque globe a son grand rectangle : le globe à gauche, l'explication à
   droite. On passe de l'un à l'autre en faisant glisser (doigt ou souris),
   avec les flèches, les pastilles, ou en touchant le rectangle voisin qui
   dépasse sur le côté. La page, elle, défile normalement.

   Un seul vrai globe (WebGL) pour les quatre rectangles : il se pose sur la
   place du rectangle le plus centré, le suit pendant le glissement, s'efface
   quand on passe au suivant et revient avec ses nouvelles couleurs. Les pays
   ne se cliquent pas ; une bulle donne leurs chiffres au survol.
   ═══════════════════════════════════════════════════════════════════════════ */

const lisse = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const RIEN = () => {};

export function GlobesCarrousel({ globes, pause = false }: { globes: GlobeAccueil[]; pause?: boolean }) {
  const glisse = useGlisser<HTMLDivElement>();
  const piste = glisse.ref;
  const scene = useRef<HTMLDivElement>(null);
  const calque = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const actifRef = useRef(0);

  /* À chaque défilement : le rectangle le plus centré, et le globe posé sur sa place. Rien ne repasse par React, sauf le changement de globe. */
  useEffect(() => {
    const p = piste.current;
    const s = scene.current;
    const c = calque.current;
    if (!p || !s || !c) return;
    let f = 0;
    const pose = () => {
      f = 0;
      const sb = s.getBoundingClientRect();
      const centre = sb.left + sb.width / 2;
      const cartes = Array.from(p.children) as HTMLElement[];
      let i = 0;
      let d = Infinity;
      cartes.forEach((x, k) => {
        const r = x.getBoundingClientRect();
        const e = r.left + r.width / 2 - centre;
        if (Math.abs(e) < Math.abs(d)) {
          d = e;
          i = k;
        }
      });
      const carte = cartes[i];
      const place = carte?.querySelector<HTMLElement>(".gc2-place");
      if (!carte || !place) return;
      const r = place.getBoundingClientRect();
      c.style.width = `${r.width}px`;
      c.style.height = `${r.height}px`;
      c.style.transform = `translate(${r.left - sb.left}px, ${r.top - sb.top}px)`;
      c.style.opacity = String(1 - lisse(0.14, 0.4, Math.abs(d) / carte.offsetWidth));
      if (actifRef.current !== i) {
        actifRef.current = i;
        setActif(i);
      }
    };
    const plan = () => {
      if (!f) f = requestAnimationFrame(pose);
    };
    pose();
    p.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    const ro = new ResizeObserver(plan);
    ro.observe(s);
    return () => {
      p.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
      ro.disconnect();
      cancelAnimationFrame(f);
    };
  }, [piste]);

  const va = (i: number) => {
    const p = piste.current;
    const x = p?.children[Math.max(0, Math.min(globes.length - 1, i))] as HTMLElement | undefined;
    if (!p || !x) return;
    p.scrollTo({ left: x.offsetLeft - (p.clientWidth - x.offsetWidth) / 2, behavior: "smooth" });
  };

  /* Le globe ne se monte qu'à l'approche de la section. */
  const pret = usePretGlobe(scene);
  const [sansGlobe, setSansGlobe] = useState(false);
  const [geo, setGeo] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => {
    if (!pret) return;
    if (!webglDisponible()) {
      setSansGlobe(true);
      return;
    }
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

  const g = globes[actif];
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

  /* La molette au-dessus du globe fait défiler la page, elle ne zoome pas. */
  useEffect(() => {
    const el = calque.current;
    if (!el) return;
    const stop = (e: WheelEvent) => e.stopPropagation();
    el.addEventListener("wheel", stop, { capture: true });
    return () => el.removeEventListener("wheel", stop, { capture: true });
  }, []);

  return (
    <section className="ax-sec gc2" id="globes" aria-labelledby="gc2-t">
      <div className="gc2-tete">
        <div>
          <p className="gc2-sur">Nos globes interactifs</p>
          <h2 id="gc2-t" className="ax-h2">
            Le monde, quatre fois
          </h2>
        </div>
        <div className="gc2-fl">
          <button type="button" onClick={() => va(actif - 1)} disabled={actif === 0} aria-label="Globe précédent">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => va(actif + 1)} disabled={actif === globes.length - 1} aria-label="Globe suivant">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="gc2-scene" ref={scene}>
        <div className="gc2-piste" {...glisse}>
          {globes.map((x, i) => {
            const gele = pause && rubriqueEnPause(x.href);
            return (
            <article
              key={x.id}
              className={`gc2-carte gc2-${x.id}${i === actif ? " gc2-on" : ""}`}
              onClick={() => i !== actif && va(i)}
              aria-hidden={i !== actif ? "true" : undefined}
            >
              <div className="gc2-place" aria-hidden="true" />
              <div className="gc2-panneau">
                <span className="gc2-num">
                  {String(i + 1).padStart(2, "0")} / {String(globes.length).padStart(2, "0")}
                </span>
                <h3>{x.titre}</h3>
                {x.chiffre ? (
                  <p className="gc2-chiffre">
                    <b>{x.chiffre}</b> {x.legendeChiffre}
                  </p>
                ) : null}
                <p className="gc2-accroche">{x.accroche}</p>
                <div className="gc2-echelle" aria-hidden="true">
                  <span>{x.echelle[0]}</span>
                  <span className="gc2-rampe">
                    {x.rampe.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  <span>{x.echelle[1]}</span>
                </div>
                {!sansGlobe && <p className="gc2-aide">
                  <MousePointer2 size={14} aria-hidden="true" /> Survolez un pays pour ses chiffres clés
                </p>}
                <a className="gc2-cta" href={gele ? undefined : x.href} {...(gele ? entreeEnPause : {})} tabIndex={!gele && i !== actif ? -1 : undefined} onPointerDown={gele ? undefined : (e) => e.stopPropagation()}>
                  {gele ? "Conflits · En préparation" : <>Ouvrir la page {x.titre} <ArrowUpRight size={16} aria-hidden="true" /></>}
                </a>
                <p className="gc2-source">{x.source}</p>
              </div>
            </article>
            );
          })}
        </div>

        {/* Le vrai globe, posé sur la place du rectangle actif et qui le suit pendant le glissement. */}
        <div className={`gc2-globe gc2-${g.id}`} ref={calque}>
          {sansGlobe ? (
            <svg viewBox="0 0 100 100" fill="none" stroke="var(--gc2-c)" strokeWidth="1.5" aria-hidden>
              <circle cx="50" cy="50" r="37" />
              <ellipse cx="50" cy="50" rx="18" ry="37" />
              <path d="M13 50h74M19 30q31 12 62 0M19 70q31-12 62 0" />
            </svg>
          ) : <GlobeCompact geo={geo} nuit={nuit} colorations={colorations} contours={[]} vue={null} onPays={RIEN} infoBulle={infoBulle} className="gc2-gc" />}
        </div>
      </div>

      <div className="gc2-points" role="tablist" aria-label="Choisir un globe">
        {globes.map((x, i) => (
          <button key={x.id} type="button" role="tab" aria-selected={i === actif} onClick={() => va(i)}>
            {x.titre}
          </button>
        ))}
      </div>
    </section>
  );
}
