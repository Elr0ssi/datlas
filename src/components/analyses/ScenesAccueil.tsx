"use client";

import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GlobeRecit, type VueGlobe, type InfosGlobe } from "./GlobeRecit";
import { HorizonRotation } from "./HorizonRotation";
import { entreeEnPause } from "@/lib/rubriques-en-pause";
import type { PaysCompare, Relief } from "@/app/lab/datlas-home-v2/config";
import "./scenes-accueil.css";
import { ROUTES,PASSAGES,VUES_PIB,SOURCE_ROUTES,SOURCE_PASSAGES } from "./recit-regions";
import "./recit-regions.css";

export type DonneesRecit = { asie: Relief[]; comparaison: PaysCompare[]; infos: InfosGlobe };

export function SceneAccueil({ id, classe = "", children }: { id: string; classe?: string; children: ReactNode }) {
  return <section id={id} className={`ax-recit-scene ${classe}`} aria-labelledby={`${id}-titre`}>
    <div className="ax-recit-scene-interieur">{children}</div>
  </section>;
}

function Action({ href, enfants, gele = false }: { href: string; enfants: ReactNode; gele?: boolean }) {
  return <a className="ax-recit-scene-action" href={gele ? undefined : href} {...(gele ? entreeEnPause : {})}>
    {enfants}{!gele && <ArrowUpRight size={16} aria-hidden="true"/>}
  </a>;
}

export function SceneOuverture() {
  const section = useRef<HTMLElement>(null);
  const horizon = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene=section.current, fond=horizon.current;
    if (!scene || !fond) return;
    const reduit=window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf=0, avant=-1;
    const tic=()=>{
      raf=0;
      const rect=scene.getBoundingClientRect();
      const p=reduit.matches ? 0 : Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height*.74)));
      if (p===avant) return;
      avant=p;
      fond.style.setProperty("--horizon-opacity",String(Math.pow(1-p,1.35)));
      fond.style.setProperty("--horizon-lift",`${-Math.round(155*p)}px`);
    };
    const plan=()=>{if(!raf)raf=requestAnimationFrame(tic);};
    window.addEventListener("scroll",plan,{passive:true});
    window.addEventListener("resize",plan,{passive:true});
    reduit.addEventListener("change",plan);
    tic();
    return ()=>{cancelAnimationFrame(raf);window.removeEventListener("scroll",plan);window.removeEventListener("resize",plan);reduit.removeEventListener("change",plan);};
  },[]);
  return <header ref={section} className="ax-recit-scene ax-recit-scene-ouverture" aria-labelledby="titre-accueil">
    <div ref={horizon} className="ax-recit-hero-horizon" aria-hidden="true">
      <div className="ax-recit-hero-terre">
        <div className="ax-recit-hero-terre-jour"/>
        <div className="ax-recit-hero-terre-nuit"/>
        <HorizonRotation />
      </div>
    </div>
    <div className="ax-recit-scene-interieur ax-recit-hero-minimal">
      <div className="ax-recit-hero-identite">
        <h1 id="titre-accueil" className="ax-recit-hero-nom">Datlas</h1>
        <p className="ax-recit-hero-accroche">Données mondiales, interactives et expliquées.</p>
      </div>
      <a className="ax-recit-hero-descendre" href="#routes-atlantiques" aria-label="Découvrir les cartes et les données de Datlas">
        <ArrowDown size={25} strokeWidth={1.5} aria-hidden="true"/>
      </a>
    </div>
  </header>;
}

export function SceneRoutes({ infos }: { infos: InfosGlobe }) {
  const [vue,setVue]=useState<VueGlobe>({index:0,pays:[]});
  const region=ROUTES[vue.index];
  return <SceneAccueil id="routes-atlantiques" classe="ax-recit-scene-sombre ax-recit-scene-rotation">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <div className="ax-recit-region-heading"><h2 id="routes-atlantiques-titre" className="ax-recit-scene-titre ax-recit-titre-rotation"><span key={vue.index}>{region.titre}</span></h2><Action href="/classements/balance-commerciale" enfants="Explorer les balances commerciales"/></div>
        <div className="ax-recit-region-corps" key={vue.index}>
          <p>{region.intro}</p>
          <ul className="ax-recit-region-reperes">{region.routes.map(r=><li key={r.nom}>{r.nom}</li>)}</ul>
        </div>
        <small className="ax-recit-scene-note">Liaisons schématiques, pas des flux mesurés. <a href={SOURCE_ROUTES}>CNUCED</a></small>
      </div>
      <GlobeRecit infos={infos} scene="atlantique" onRegion={setVue}/>
    </div>
  </SceneAccueil>;
}

function Barres({ pays }: { pays: (Relief | PaysCompare)[] }) {
  const max = Math.max(1,...pays.map(p=>p.valeur));
  return <ol className="ax-recit-scene-barres">
    {pays.map((p,i)=><li key={p.nom} style={{"--part":p.valeur/max,"--rang":i} as CSSProperties}>
      <a href={p.href}>{p.fr}<span>{p.texte} <small>· {p.annee}</small></span></a><i aria-hidden="true"/>
    </li>)}
  </ol>;
}

export function ScenePIB({ asie, infos }: { asie: Relief[]; infos: InfosGlobe }) {
  const [vue,setVue]=useState<VueGlobe>({index:0,pays:[]});
  const region=VUES_PIB[vue.index], pays=vue.pays.length?vue.pays:asie;
  return <SceneAccueil id="pib-par-pays" classe="ax-recit-scene-violet ax-recit-scene-rotation">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <div className="ax-recit-region-heading"><h2 id="pib-par-pays-titre" className="ax-recit-scene-titre ax-recit-titre-rotation">PIB par pays.</h2><Action href="/economie#globe" enfants="Globe économie"/></div>
        <div className="ax-recit-region-corps" key={vue.index}>
          <h3 className="ax-recit-region-nom">{region.titre}</h3>
          <p>Plus grands PIB disponibles de la zone. Le relief traduit le PIB national, pas sa répartition locale.</p>
          <Barres pays={pays}/>
        </div>
        <small className="ax-recit-scene-note">PIB nominal en dollars · Banque mondiale / FMI, socle Datlas</small>
      </div>
      <GlobeRecit infos={infos} scene="asie" asie={asie} onRegion={setVue}/>
    </div>
  </SceneAccueil>;
}

export function SceneSuez({ pause, infos }: { pause: boolean; infos: InfosGlobe }) {
  const [vue,setVue]=useState<VueGlobe>({index:0,pays:[]});
  const region=PASSAGES[vue.index];
  return <SceneAccueil id="suez" classe="ax-recit-scene-sombre ax-recit-scene-rotation">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <div className="ax-recit-region-heading"><h2 id="suez-titre" className="ax-recit-scene-titre ax-recit-titre-rotation"><span key={vue.index}>{region.titre}</span></h2><Action href="/conflits" enfants={pause ? "Conflits · en préparation" : "Explorer les conflits"} gele={pause}/></div>
        <div className="ax-recit-region-corps" key={vue.index}>
          <p>{region.intro}</p>
          <ul className="ax-recit-region-reperes">{region.points.map(r=><li key={r.nom}>{r.nom} <small>{r.detail}</small></li>)}</ul>
        </div>
        <small className="ax-recit-scene-note">Tracés schématiques, sans suivi du trafic. <a href={SOURCE_PASSAGES}>EIA</a> · <a href={SOURCE_ROUTES}>CNUCED</a></small>
      </div>
      <GlobeRecit infos={infos} scene="suez" onRegion={setVue}/>
    </div>
  </SceneAccueil>;
}

export function SceneComparaison({ pays, infos }: { pays: PaysCompare[]; infos: InfosGlobe }) {
  return <SceneAccueil id="comparer-les-pib" classe="ax-recit-scene-violet">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h2 id="comparer-les-pib-titre" className="ax-recit-scene-titre">Comparer<br/> les PIB.</h2>
        <p>La France et le Brésil, côte à côte. Pour comparer d’autres pays ou passer au PIB par habitant, ouvrez le comparateur.</p>
        <Barres pays={pays}/>
        <Action href="/comparer" enfants="Comparer des pays"/>
      </div>
      <GlobeRecit infos={infos} scene="comparaison" comparaison={pays}/>
    </div>
  </SceneAccueil>;
}

/** On présente les millésimes disponibles, pas un compteur qui feint une mesure à la seconde. */
export function SceneChiffres({ reperes, annee }: {reperes: {nom:string;valeur:string;note:string}[]; annee:number}) {
  const pib=reperes.find(r=>r.nom==="PIB mondial");
  const inflation=reperes.find(r=>r.nom==="Inflation médiane");
  const balance=reperes.find(r=>r.nom==="Balances excédentaires");
  const items=[
    {nom:"Population mondiale",valeur:"8,30 Md",note:"Projection ONU · au 1er juillet 2026",href:"https://population.un.org/wpp/"},
    ...(pib?[{nom:"PIB des pays couverts",valeur:pib.valeur,note:`${pib.note} · ${annee}`,href:"/classements/pib"}]:[]),
    ...(inflation?[{nom:"Inflation médiane des pays",valeur:inflation.valeur,note:`${inflation.note} · ${annee}`,href:"/classements/inflation"}]:[]),
    ...(balance?[{nom:"Balances commerciales excédentaires",valeur:balance.valeur,note:`Pays du socle · ${annee}`,href:"/classements/balance-commerciale"}]:[]),
  ];
  return <SceneAccueil id="direct" classe="ax-recit-scene-chiffres">
    <div className="ax-recit-chiffres-tete"><h2 id="direct-titre" className="ax-h2">Le monde, en ce moment.</h2><p>Les derniers repères disponibles, avec leur périmètre et leur date.</p></div>
    <dl className="ax-recit-chiffres-grid">{items.map(d=><div key={d.nom}><dt>{d.nom}</dt><dd><strong>{d.valeur}</strong><a href={d.href}>{d.note}<ArrowUpRight size={13} aria-hidden="true"/></a></dd></div>)}</dl>
    <p className="ax-recit-source">Sources : ONU, World Population Prospects 2024 ; Banque mondiale et FMI, socle Datlas.</p>
  </SceneAccueil>;
}

export function PourquoiAccueil({dette,rang,annee}:{dette:{montant:number;ratio:number;deficit:number;periode:string};rang:{rang:number;n:number}|null;annee:number}){
  const n=(v:number,d=0)=>v.toLocaleString("fr-FR",{maximumFractionDigits:d,minimumFractionDigits:d});
  return <section className="ax-recit-pourquoi" id="position" aria-labelledby="ax-pourquoi-titre">
    <div className="ax-recit-pourquoi-tete"><h2 id="ax-pourquoi-titre" className="ax-h2">Pourquoi Datlas ?</h2><p>Un atlas de données pour comprendre les mécanismes derrière l’actualité. Pas seulement lire un chiffre : savoir ce qu’il mesure, le replacer dans le temps et le comparer sans perdre son contexte.</p></div>
    <div className="ax-recit-pourquoi-exemple">
      <div><small>Un chiffre isolé</small><p>La dette publique de la France atteint</p><strong>{n(dette.montant)} Md€.</strong><p>Que représente ce montant ? À quelle période ? Est-ce comparable à un autre pays ?</p></div>
      <div><small>Le même chiffre, sur Datlas</small><strong>{n(dette.ratio,1)} % <em>du PIB</em></strong><p>Dette publique française · {dette.periode}</p><ul><li>{n(dette.deficit,1)} Md€ de déficit public en 2025</li>{rang&&<li>{rang.rang}e sur {rang.n} pays pour la dette rapportée au PIB ({annee})</li>}<li>Sources distinctes : INSEE pour la dette, FMI pour le classement.</li></ul><a href="/pays/france/dette-publique">Comprendre la dette française <ArrowUpRight size={15}/></a></div>
    </div>
    <div className="ax-recit-pourquoi-principes">
      <div><h3>01. Des données traçables</h3><p>Les indicateurs sont datés et rattachés à des sources identifiables. Une valeur absente reste absente ; une estimation est distinguée d’une observation.</p><a href="/sources">Consulter les sources</a></div>
      <div><h3>02. Des comparaisons utiles</h3><p>Un même indicateur, une unité et une période explicites. Les cartes et classements révèlent les écarts entre pays, sans confondre PIB total et PIB par habitant.</p><a href="/pays">Explorer les fiches pays</a></div>
      <div><h3>03. Une lecture pédagogique</h3><p>Comprendre vite, comprendre vraiment, penser par soi-même. Datlas replace les données dans leur contexte et explique ce que les chiffres permettent ou non de conclure.</p><a href="/methodologie">Lire la méthodologie</a> · <a href="/a-propos">À propos</a></div>
    </div>
  </section>;
}
