"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Plane, Rocket, Satellite } from "lucide-react";
import { webglDisponible } from "@/components/globe/webgl";
import "./horizon.css";

/* ═══════════════════════════════════════════════════════════════════════════
   L'HORIZON, JUSTE AU-DESSUS DU PIED DE PAGE

   La moitié du globe en points de l'ouverture, un peu floue, qui se lève.
   Autour, des orbites inclinées où passent un avion, une fusée, un
   satellite. La scène WebGL n'est montée qu'à l'approche du bas de page, et
   ne tourne que tant qu'elle est visible.
   ═══════════════════════════════════════════════════════════════════════════ */

const GlobePoints = dynamic(() => import("@/components/globe/InteractiveGlobeIcons"), { ssr: false, loading: () => null });

/* Les orbites, dans un repère de 1000 × 500 où le globe a son centre en (500, 600) et un rayon de 400. */
const ORBITES = [
  { Icone: Plane, rx: 560, ry: 210, rot: -9, vitesse: 0.26, depart: 3.6, nez: 45 },
  { Icone: Rocket, rx: 650, ry: 270, rot: 7, vitesse: 0.19, depart: 4.3, nez: 45 },
  { Icone: Satellite, rx: 720, ry: 320, rot: -3, vitesse: 0.13, depart: 5.2, nez: 0 },
  { Icone: Plane, rx: 610, ry: 240, rot: 13, vitesse: -0.22, depart: 4.9, nez: 225 },
];
const CX = 500;
const CY = 600;

export function Horizon() {
  const ref = useRef<HTMLDivElement>(null);
  const [monte, setMonte] = useState(false);
  const [actif, setActif] = useState(false);
  const [sombre, setSombre] = useState(true);
  const porteurs = useRef<(SVGGElement | null)[]>([]);

  /* Les porteurs avancent sur leur ellipse, nez dans le sens de la marche. */
  useEffect(() => {
    if (!actif) return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const t0 = performance.now();
    const image = (t: number) => {
      const s = calme ? 0 : (t - t0) / 1000;
      ORBITES.forEach((o, i) => {
        const g = porteurs.current[i];
        if (!g) return;
        const th = o.depart + s * o.vitesse;
        const r = (o.rot * Math.PI) / 180;
        const x0 = o.rx * Math.cos(th);
        const y0 = o.ry * Math.sin(th);
        const x = CX + x0 * Math.cos(r) - y0 * Math.sin(r);
        const y = CY + x0 * Math.sin(r) + y0 * Math.cos(r);
        const dx = -o.rx * Math.sin(th) * Math.sign(o.vitesse);
        const dy = o.ry * Math.cos(th) * Math.sign(o.vitesse);
        const ang = (Math.atan2(dx * Math.sin(r) + dy * Math.cos(r), dx * Math.cos(r) - dy * Math.sin(r)) * 180) / Math.PI;
        g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang + o.nez).toFixed(1)})`);
      });
      if (!calme) raf = requestAnimationFrame(image);
    };
    raf = requestAnimationFrame(image);
    return () => cancelAnimationFrame(raf);
  }, [actif]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setActif(e.isIntersecting);
        if (e.isIntersecting && webglDisponible()) setMonte(true);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    const lit = () => setSombre(document.documentElement.dataset.concept !== "clair");
    lit();
    const o = new MutationObserver(lit);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-concept"] });
    return () => {
      io.disconnect();
      o.disconnect();
    };
  }, []);

  return (
    <div className="hz" ref={ref} aria-hidden="true">
      <div className="hz-globe">
        {monte && (
          <GlobePoints
            markers={[]}
            accent="#8b5cff"
            sphereColor={sombre ? "#15102c" : "#f6f3ff"}
            atmosphere={false}
            doux
            active={actif}
          />
        )}
      </div>
      <svg className="hz-orbites" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMin meet">
        {ORBITES.map((o, i) => (
          <ellipse key={i} cx={CX} cy={CY} rx={o.rx} ry={o.ry} transform={`rotate(${o.rot} ${CX} ${CY})`} className="hz-trace" />
        ))}
        {ORBITES.map(({ Icone }, i) => (
          <g key={i} ref={(el) => void (porteurs.current[i] = el)} className="hz-porteur">
            <Icone x={-12} y={-12} width={24} height={24} strokeWidth={1.8} />
          </g>
        ))}
      </svg>
    </div>
  );
}
