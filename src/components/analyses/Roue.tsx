"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { CarteUne, Teinte } from "./Une";
import "./roue.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA ROUE DES ARTICLES (accueil)

   Des affiches d'articles posées sur une grande roue dont on ne voit que le
   sommet : trois affiches, la suivante qui pointe, et l'arc qui plonge vers
   le bas. On la fait tourner en glissant (souris ou doigt), avec de l'élan ;
   elle se cale ensuite sur l'affiche la plus proche. Au repos, elle tourne
   très lentement. Les flèches et le clavier font de même. Chaque affiche a
   son illustration vectorielle, qui s'anime au survol. Tout est piloté hors
   de React : un seul angle, d'où chaque affiche tire sa place.
   ═══════════════════════════════════════════════════════════════════════════ */

function Illustration({ t }: { t: Teinte }) {
  if (t === "ukraine")
    return (
      <g transform="translate(180 100)">
      <g className="ro-fleur">
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} transform={`rotate(${(i * 360) / 24})`} d="M0 -24 Q-22 -66 0 -92 Q22 -66 0 -24" fill={i % 2 ? "#ffb719" : "#ffe36e"} />
        ))}
        <circle r="42" fill="#141039" />
        {Array.from({ length: 90 }, (_, i) => (
          <circle key={i} transform={`rotate(${i * 137.5})`} cx={Math.sqrt(i) * 4} r="1.8" fill="#ffca30" />
        ))}
      </g>
      </g>
    );
  if (t === "alliances")
    return (
      <g transform="translate(180 100)">
        <circle r="70" fill="#281275" />
        <g stroke="#c7afff" fill="none" strokeWidth="1">
          {Array.from({ length: 8 }, (_, i) => <ellipse key={i} rx={i * 9} ry="70" />)}
          {[-50, -25, 0, 25, 50].map((y) => <path key={y} d={`M-${Math.sqrt(70 ** 2 - y ** 2)} ${y} h${2 * Math.sqrt(70 ** 2 - y ** 2)}`} />)}
        </g>
        <g className="ro-orbite">
          <ellipse rx="140" ry="32" stroke="#faffb4" strokeWidth="2" fill="none" />
          {Array.from({ length: 7 }, (_, i) => (
            <circle key={i} cx={140 * Math.cos((i * 2 * Math.PI) / 7)} cy={32 * Math.sin((i * 2 * Math.PI) / 7)} r="8" fill="#edff79" />
          ))}
        </g>
      </g>
    );
  if (t === "dette")
    return (
      <g transform="translate(180 102)">
        <circle r="82" fill="#ff705f" />
        <g className="ro-temple" fill="#fff1d2">
          <path d="M-112 -36 L0 -82 112 -36V-29H-112ZM-102 -24H102V-18H-102ZM-102 58H102V64H-102ZM-113 70H113V80H-113Z" />
          {[-82, -49, -16, 16, 49, 82].map((x) => (
            <path key={x} transform={`translate(${x})`} d="M-14 -14H14V-9H9L11 48H14V54H-14V48H-11L-9 -9H-14Z" />
          ))}
        </g>
      </g>
    );
  if (t === "vin")
    return (
      <g transform="translate(180 100)">
        <circle r="80" fill="#3b0a1c" />
        <g className="ro-grappe">
          {[
            [0, -38], [-18, -38], [18, -38], [-27, -18], [-9, -18], [9, -18], [27, -18], [-18, 2], [0, 2], [18, 2], [-9, 22], [9, 22], [0, 42],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="11" fill={i % 3 ? "#b03a6b" : "#d65a8c"} />
          ))}
          <path d="M0 -50 Q4 -68 22 -74" stroke="#7bc47f" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M8 -62 q22 -18 40 -6 q-18 16 -40 6z" fill="#7bc47f" />
        </g>
      </g>
    );
  if (t === "avenir")
    return (
      <g transform="translate(180 104)">
        <circle cx="70" cy="-44" r="34" fill="#fff3c4" className="ro-soleil" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} className="ro-barre" x={-120 + i * 46} y={70 - (i + 1) * 26} width="30" height={(i + 1) * 26} rx="6" fill="#3a1600" opacity={0.25 + i * 0.15} style={{ "--i": i } as React.CSSProperties} />
        ))}
        <path className="ro-fleche" d="M-118 52 L-58 22 L-10 30 L48 -8 L100 -40" stroke="#3a1600" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
      </g>
    );
  if (t === "peuple")
    return (
      <g transform="translate(180 100)">
        {Array.from({ length: 7 * 4 }, (_, k) => {
          const x = (k % 7) - 3;
          const y = Math.floor(k / 7) - 1.5;
          return (
            <g key={k} transform={`translate(${x * 34} ${y * 40})`}>
              <g className="ro-perso" style={{ "--k": k } as React.CSSProperties}>
                <circle cy="-9" r="7" fill="#e9fff6" opacity={k % 5 ? 0.85 : 1} />
                <path d="M-11 13 Q-11 -1 0 -1 Q11 -1 11 13Z" fill="#e9fff6" opacity={k % 5 ? 0.85 : 1} />
              </g>
            </g>
          );
        })}
      </g>
    );
  return (
    <g transform="translate(180 100)">
      <circle r="78" fill="#1a2140" />
      <g className="ro-globe" stroke="#9fb4ff" fill="none" strokeWidth="1.2">
        {[0, 1, 2, 3].map((i) => <ellipse key={i} rx={78 - i * 22} ry="78" />)}
        {[-52, -26, 0, 26, 52].map((y) => <path key={y} d={`M-${Math.sqrt(78 ** 2 - y ** 2)} ${y} h${2 * Math.sqrt(78 ** 2 - y ** 2)}`} />)}
      </g>
      <circle r="78" fill="none" stroke="#c9d6ff" strokeWidth="2" />
    </g>
  );
}

export function Roue({ cartes }: { cartes: CarteUne[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const anneau = useRef<HTMLDivElement>(null);
  const piloter = useRef<(pas: number) => void>(() => {});
  const router = useRouter();
  const aller = useRef(router.push);
  aller.current = router.push;
  const n = cartes.length;

  useEffect(() => {
    const sc = scene.current;
    const an = anneau.current;
    if (!sc || !an || !n) return;
    const pas = 360 / n;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0;
    let vitesse = 0;
    let cible: number | null = null;
    let tient = false;
    let survol = false;
    let visible = false;
    let dernierX = 0;
    let dernierT = 0;
    let bouge = 0;
    let raf = 0;
    let avant = performance.now();
    let repos = 0;
    const cartesEl = Array.from(an.children) as HTMLElement[];

    /* Une grande roue vue de face : son centre est loin sous la scène. La
       carte du milieu est droite ; ses voisines descendent et s'inclinent le
       long de l'arc, et la suivante dépasse à peine du cadre. */
    const PAS_ARC = 11;
    let largeur = an.offsetWidth;
    const ro = new ResizeObserver(() => {
      largeur = an.offsetWidth;
      ecrire();
    });
    const ecrire = () => {
      const rayon = (largeur * 1.1) / Math.sin((PAS_ARC * Math.PI) / 180);
      const face = (((-Math.round(angle / pas)) % n) + n) % n;
      cartesEl.forEach((el, i) => {
        const d = ((((i * pas + angle) % 360) + 540) % 360) - 180;
        const u = d / pas;
        const a = Math.abs(u);
        const th = (u * PAS_ARC * Math.PI) / 180;
        const x = rayon * Math.sin(th);
        const y = rayon * (1 - Math.cos(th));
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(u * PAS_ARC).toFixed(2)}deg) scale(${(1 - Math.min(a, 3) * 0.05).toFixed(3)})`;
        el.style.opacity = String(a < 1.6 ? 1 : Math.max(0, 1 - (a - 1.6) * 1.1));
        el.style.zIndex = String(10 - Math.round(a));
        el.style.pointerEvents = a < 1.5 ? "auto" : "none";
        el.tabIndex = -1;
        el.toggleAttribute("data-face", i === face);
      });
    };
    const caler = () => {
      cible = Math.round(angle / pas) * pas;
    };
    const image = (t: number) => {
      raf = requestAnimationFrame(image);
      const dt = Math.min(0.05, (t - avant) / 1000);
      avant = t;
      if (!visible) return;
      if (tient) return;
      if (Math.abs(vitesse) > 2) {
        angle += vitesse * dt;
        vitesse *= Math.exp(-dt * 3.2);
        if (Math.abs(vitesse) <= 2) caler();
      } else if (cible !== null) {
        const e = cible - angle;
        angle += e * (1 - Math.exp(-dt * 9));
        if (Math.abs(e) < 0.05) {
          angle = cible;
          cible = null;
          repos = t;
        }
      } else if (!survol && !calme && t - repos > 2500) {
        angle -= 4 * dt;
      }
      ecrire();
    };
    piloter.current = (sens: number) => {
      vitesse = 0;
      cible = (cible ?? Math.round(angle / pas) * pas) - sens * pas;
      if (calme) {
        angle = cible;
        cible = null;
        ecrire();
      }
    };

    /* Un article ne s'ouvre que sur une roue immobile, d'un clic sans glissé. */
    let departX = 0;
    let finGlisse = 0;
    let roulait = false;
    let visee: HTMLAnchorElement | null = null;
    const bas = (e: PointerEvent) => {
      if (e.button !== 0) return;
      visee = (e.target as HTMLElement).closest?.("a.ro-c") ?? null;
      roulait = Math.abs(vitesse) > 2 || (cible !== null && Math.abs(cible - angle) > 0.5);
      tient = true;
      bouge = 0;
      departX = e.clientX;
      vitesse = 0;
      cible = null;
      dernierX = e.clientX;
      dernierT = performance.now();
      sc.setPointerCapture(e.pointerId);
      sc.dataset.tient = "1";
    };
    const glisse = (e: PointerEvent) => {
      if (!tient) return;
      const dx = e.clientX - dernierX;
      const now = performance.now();
      const deg = (dx / (largeur * 1.1)) * pas;
      angle += deg;
      bouge += Math.abs(dx);
      vitesse = (deg / Math.max(8, now - dernierT)) * 1000;
      dernierX = e.clientX;
      dernierT = now;
      ecrire();
    };
    const haut = (e: PointerEvent) => {
      if (!tient) return;
      bouge = Math.max(bouge, Math.abs(e.clientX - departX));
      if (bouge > 6) finGlisse = performance.now();
      tient = false;
      delete sc.dataset.tient;
      if (Math.abs(vitesse) <= 2) caler();
    };
    /* Le lien natif ne part jamais d'ici : un glissé, une roue qui tourne ou se
       cale, et rien ne se passe, ni chargement ni page. Seul un vrai clic, sur
       la même affiche du début à la fin, roue arrêtée, ouvre l'article. */
    const clic = (e: MouseEvent) => {
      if (e.detail === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const sous = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest?.("a.ro-c");
      const net = bouge <= 6 && !roulait && performance.now() - finGlisse >= 400;
      if (net && visee && sous === visee) aller.current(visee.getAttribute("href") ?? "/");
      visee = null;
    };
    /* Au survol, la roue s'arrête et se cale : l'affiche visée ne fuit plus. */
    const entre = () => {
      survol = true;
      if (!tient && Math.abs(vitesse) <= 2 && cible === null) caler();
    };
    const pasDeGlisserDeposer = (e: DragEvent) => e.preventDefault();
    const sort = () => {
      survol = false;
      repos = performance.now();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      avant = performance.now();
    });
    io.observe(sc);
    ro.observe(an);
    sc.addEventListener("pointerdown", bas);
    sc.addEventListener("pointermove", glisse);
    sc.addEventListener("pointerup", haut);
    sc.addEventListener("pointercancel", haut);
    sc.addEventListener("click", clic, true);
    sc.addEventListener("dragstart", pasDeGlisserDeposer);
    sc.addEventListener("pointerenter", entre);
    sc.addEventListener("pointerleave", sort);
    ecrire();
    raf = requestAnimationFrame(image);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      sc.removeEventListener("pointerdown", bas);
      sc.removeEventListener("pointermove", glisse);
      sc.removeEventListener("pointerup", haut);
      sc.removeEventListener("pointercancel", haut);
      sc.removeEventListener("click", clic, true);
      sc.removeEventListener("dragstart", pasDeGlisserDeposer);
      sc.removeEventListener("pointerenter", entre);
      sc.removeEventListener("pointerleave", sort);
    };
  }, [n]);

  return (
    <section className="ax-sec ro" id="phares" aria-labelledby="ro-t">
      <div className="ro-cadre">
        <div className="ro-tete">
          <div>
            <p className="ro-sur">En ce moment</p>
            <h2 id="ro-t" className="ax-h2">
              À la <em>une.</em>
            </h2>
          </div>
          <div className="ro-nav">
            <button type="button" onClick={() => piloter.current(-1)} aria-label="Article précédent">
              <ArrowLeft size={18} />
            </button>
            <button type="button" onClick={() => piloter.current(1)} aria-label="Article suivant">
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
        <div
          className="ro-scene"
          ref={scene}
          data-sans-chargement=""
          role="region"
          aria-roledescription="carrousel"
          aria-label="Articles à la une, à faire tourner"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") (e.preventDefault(), piloter.current(1));
            if (e.key === "ArrowLeft") (e.preventDefault(), piloter.current(-1));
          }}
        >
          <div className="ro-anneau" ref={anneau} style={{ "--n": n } as React.CSSProperties}>
            {cartes.map((c, i) => (
              <a key={c.href} href={c.href} className={`ro-c ro-${c.teinte}`} draggable={false} style={{ "--i": i } as React.CSSProperties}>
                <span className="ro-h">
                  <span>{c.rubrique}</span>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
                <svg viewBox="0 0 360 200" className="ro-ill" aria-hidden="true">
                  <Illustration t={c.teinte} />
                </svg>
                <span className="ro-t">{c.titre}</span>
                <span className="ro-p">
                  {c.chiffre ? <b>{c.chiffre}</b> : null} {c.legende}
                </span>
              </a>
            ))}
          </div>
        </div>
        {/* La liste, lisible sans la roue : clavier, lecteurs d'écran. */}
        <ul className="ro-liste">
          {cartes.map((c) => (
            <li key={c.href}>
              <a href={c.href}>{c.titre}</a>
            </li>
          ))}
        </ul>
        <div className="ro-pied">
          <span className="ro-aide" aria-hidden="true">
            Faites glisser pour tourner
          </span>
          <a className="ax-bouton" href="/articles">
            Tous les articles <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
