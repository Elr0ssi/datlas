"use client";

import { ArrowDown, ArrowUpRight, Baby, ChartNoAxesCombined, Globe2, Landmark, Sun, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CarteUne } from "@/components/analyses/Une";
import { clamp, ease, escales } from "./config";
import s from "./exploration.module.css";

type Repere = { chiffre: string; label: string; source: string; href: string };
type Palmares = {
  slug: string; titre: string; source: string;
  pays: { nom: string; drapeau: string; href: string; valeur: string; annee: number; part: number }[];
};
const icones = [ChartNoAxesCombined, Users, Baby];
const sujets = {
  ukraine: { label: "Ukraine", Icon: Sun },
  alliances: { label: "G7", Icon: Globe2 },
  dette: { label: "Dette française", Icon: Landmark },
};

// Affiches vectorielles dessinées dans la page, sans image à télécharger.
function Illustration({ theme }: { theme: CarteUne["teinte"] }) {
  return <svg viewBox="0 0 360 200" aria-hidden="true" className={s.illustration}>
    {theme === "ukraine" ? <g transform="translate(180 107)">
      <g className={s.fleur}>
        {Array.from({ length: 28 }, (_, i) =>
          <path key={i} transform={`rotate(${i * 360 / 28})`} d="M0 -27 Q-26 -76 0 -107 Q26 -76 0 -27" fill={i % 2 ? "#ffb719" : "#ffeb72"}/>)}
        <circle r="49" fill="#141039"/>
        {Array.from({ length: 115 }, (_, i) =>
          <circle key={i} transform={`rotate(${i * 137.5})`} cx={Math.sqrt(i)*4.2} r="2" fill="#ffca30"/>)}
      </g>
    </g> : theme === "alliances" ? <g transform="translate(180 100)">
      <circle r="81" fill="#281275"/>
      <g stroke="#c7afff" fill="none">
        {Array.from({length: 9}, (_,i) => <ellipse key={i} rx={i*9} ry="81"/>)}
        {[-60,-30,0,30,60].map(y => <path key={y} d={`M-${Math.sqrt(81**2-y**2)} ${y} h${2*Math.sqrt(81**2-y**2)}`}/>)}
      </g>
      <g className={s.anneau}>
        <ellipse rx="159" ry="38" stroke="#faffb4" strokeWidth="2" fill="none"/>
        {Array.from({length:7},(_,i) => <circle key={i} cx={159*Math.cos(i*2*Math.PI/7)} cy={38*Math.sin(i*2*Math.PI/7)} r="9" fill="#edff79"/>)}
      </g>
    </g> : <g transform="translate(180 100)">
      <circle r="94" fill="#ff705f"/>
      <g className={s.temple} fill="#fff1d2">
        <path d="M-131 -42 L0 -95 131 -42V-34H-131ZM-119 -28H119V-21H-119ZM-119 69H119V76H-119ZM-132 82H132V93H-132Z"/>
        {[-95,-57,-19,19,57,95].map(x => <path key={x} transform={`translate(${x})`} d="M-16 -16H16V-11H10L13 56H16V63H-16V56H-13L-10 -11H-16Z"/>)}
      </g>
    </g>}
  </svg>;
}

function Classement({ palmares }: { palmares: Palmares[] }) {
  const [indice, choisir] = useState(0);
  const actuel = palmares[indice];
  return <div className={s.ranking}>
    <div>
      <div className="ax-etiq">Classements · Top 5</div>
      <h2>Qui arrive <em>en tête ?</em></h2>
      <div className={s.options}>
        {palmares.map(({titre}, i) =>
          <button key={titre} aria-pressed={i === indice} onClick={() => choisir(i)}>{titre}</button>)}
      </div>
    </div>
    <div aria-live="polite">
      <ol key={actuel.slug}>
        {actuel.pays.map((p, i) => <li key={p.href} style={{ "--i": i } as CSSProperties}>
          <Link href={p.href} prefetch={false}>
            <span>0{i+1}</span><b>{p.drapeau} {p.nom}</b><small>{p.annee}</small><strong>{p.valeur}</strong>
            <i style={{ width: p.part*100+"%" }}/>
          </Link>
        </li>)}
      </ol>
      <small>{actuel.source}</small>
    </div>
    <Link className="ax-bouton ax-bouton-vif" href={`/classements/${actuel.slug}`} prefetch={false}>
      Classement complet <ArrowUpRight size={17}/>
    </Link>
  </div>;
}

export function Exploration({ reperes, articles, palmares }: {
  reperes: Repere[]; articles: CarteUne[]; palmares: Palmares[];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [actif, choisir] = useState(0);
  const chiffres = [
    ...reperes.map((r,i) => ({...r, Icon: icones[i], titre: ["PIB mondial","Population","Naissances"][i]})),
    ...articles.map(a => {
      const sujet = sujets[a.teinte as keyof typeof sujets];
      return { chiffre: a.chiffre, label: a.legende, source: a.teinte === "dette" ? "Dette publique française" : a.rubrique,
        titre: sujet.label, Icon: sujet.Icon, href: a.href };
    }),
  ];
  const focus = chiffres[actif];

  useEffect(() => {
    const zone = rail.current!;
    const cadre = zone.querySelector<HTMLElement>("[data-cadre]")!;
    const scenes = Array.from(cadre.querySelectorAll<HTMLElement>("[data-scene]"));
    const statique = matchMedia("(prefers-reduced-motion: reduce), (max-height: 570px)");
    let frame = 0, precedent = -2, etape = -1, chiffre = -1;
    function afficher() {
      frame = 0;
      const hauteur = cadre.offsetHeight;
      const y = -zone.getBoundingClientRect().top;
      const p = statique.matches ? 0 : clamp(y / (zone.offsetHeight - hauteur));
      const entree = statique.matches ? 1 : ease(1 + y / hauteur);
      const position = p + entree - 1;
      if (precedent === position) return;
      precedent = position;
      const cartes = ease((p - .31) / .16);
      const rangs = ease((p - .66) / .17);
      const index = rangs >= .5 ? 2 : cartes >= .5 ? 1 : 0;
      if (etape !== index) {
        setScene(index);
        etape = index;
        scenes.forEach((el,i) => { el.inert = !statique.matches && index !== i; });
      }
      const prochain = p < .13 ? 0 : p < .23 ? 1 : 2;
      if (chiffre !== prochain) {
        choisir(prochain);
        chiffre = prochain;
      }
      cadre.style.setProperty("--entree", String(entree));
      cadre.style.setProperty("--tour", String(clamp(p / .35)));
      cadre.style.setProperty("--cartes", String(cartes));
      cadre.style.setProperty("--rangs", String(rangs));
    }
    function planifier() { if (!frame) frame = requestAnimationFrame(afficher); }
    function adapter() { etape = precedent = -2; planifier(); }
    const taille = new ResizeObserver(planifier);
    taille.observe(cadre);
    statique.addEventListener("change", adapter);
    window.addEventListener("scroll", planifier, { passive: true });
    afficher();
    return () => {
      cancelAnimationFrame(frame);
      taille.disconnect();
      statique.removeEventListener("change", adapter);
      window.removeEventListener("scroll", planifier);
    };
  }, []);

  return <div ref={rail} className={s.rail}>
    <div className={s.cibles}>{escales.map(({id,position}) => <div key={id} id={id} style={{ "--position": position } as CSSProperties}/>)}</div>
    <div className={s.cadre} data-cadre>
      <section data-scene="0" aria-label="Chiffres clés" className={s.orbite}>
        <div className={s.systeme}>
          <div className={s.piste} aria-hidden="true"><i/><i/><i/></div>
          <div className={s.centre}>
            <h2 className="ax-etiq">Chiffres clés</h2>
            <div key={actif} aria-live="polite">
              <strong>{focus.chiffre}</strong>
              <p>{focus.label}</p>
              <small>{focus.source}</small>
              <Link href={focus.href} prefetch={false}>{actif < 3 ? "Explorer les données" : "Lire l’article"} <ArrowUpRight size={16}/></Link>
            </div>
          </div>
          {chiffres.map(({titre, chiffre, Icon}, i) =>
            <button key={titre} aria-label={titre + " " + chiffre} onClick={() => choisir(i)} aria-pressed={i === actif}
              style={{ "--angle": i * 360 / chiffres.length + "deg" } as CSSProperties}>
              <Icon size={20}/><span>{titre}<b>{chiffre}</b></span>
            </button>)}
        </div>
      </section>
      <section data-scene="1" className={s.magazine} aria-label="Articles à la une">
        <h2>Derrière les chiffres, <em>les histoires.</em></h2>
        <div className={s.jeu}>
          {articles.map((a,i) =>
            <Link key={a.href} href={a.href} prefetch={false} data-theme={a.teinte}
              style={{ "--i": i - 1 } as CSSProperties}>
              <div><span>{a.rubrique}</span><ArrowUpRight size={22}/></div>
              <Illustration theme={a.teinte}/>
              <h3>{a.titre}</h3>
              <p><b>{a.chiffre}</b> {a.legende}</p>
            </Link>)}
        </div>
        <Link className="ax-bouton" href="/articles" prefetch={false}>Tous les articles <ArrowUpRight size={16}/></Link>
      </section>
      <section data-scene="2" aria-label="Classements" className={s.palmares}>
        <Classement palmares={palmares}/>
      </section>
      <nav className={s.nav} aria-label="Parcours">
        {escales.map(({id, nom},i) => <a href={`#${id}`} key={id} aria-current={scene === i ? "step" : undefined}>{nom}</a>)}
        <a href={`#${escales[scene+1]?.id ?? "explorer"}`} aria-label="Suite du parcours"><ArrowDown size={16}/></a>
      </nav>
    </div>

  </div>;
}
