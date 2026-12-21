"use client";

import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { GlobeRecit } from "./GlobeRecit";
import { entreeEnPause } from "@/lib/rubriques-en-pause";
import type { PaysCompare, Relief } from "@/app/lab/datlas-home-v2/config";
import "./scenes-accueil.css";

export type DonneesRecit = { asie: Relief[]; comparaison: PaysCompare[] };

type Repere = { libelle: string; valeur: string; note: string };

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

export function SceneOuverture({ reperes }: { reperes: Repere[] }) {
  return <header className="ax-recit-scene ax-recit-scene-ouverture" aria-labelledby="titre-accueil">
    <div className="ax-recit-scene-interieur ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h1 id="titre-accueil" className="ax-recit-scene-titre"><span className="sr-only">Datlas : </span>Le monde<br/> en chiffres.</h1>
        <p>Datlas, l’atlas des données publiques pour comprendre le monde et comparer les pays.</p>
        <a className="ax-recit-scene-action ax-recit-scene-principale" href="#routes-atlantiques">Explorer <ArrowDown size={17} aria-hidden="true"/></a>
        <dl className="ax-recit-scene-reperes">
          {reperes.map(r=><div key={r.libelle}><dt>{r.libelle}</dt><dd>{r.valeur}<small>{r.note}</small></dd></div>)}
        </dl>
      </div>
      <GlobeRecit scene="monde"/>
    </div>
  </header>;
}

export function SceneRoutes() {
  return <SceneAccueil id="routes-atlantiques" classe="ax-recit-scene-sombre">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h2 id="routes-atlantiques-titre" className="ax-recit-scene-titre">Routes<br/> atlantiques.</h2>
        <p>De New York à Paris, de São Paulo à Lagos : changez d’échelle pour lire les relations entre les économies.</p>
        <Action href="/classements/balance-commerciale" enfants="Explorer les balances commerciales"/>
        <small className="ax-recit-scene-note">Liaisons schématiques, pas des flux mesurés.</small>
      </div>
      <GlobeRecit scene="atlantique"/>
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

export function ScenePIB({ asie }: { asie: Relief[] }) {
  return <SceneAccueil id="pib-par-pays" classe="ax-recit-scene-violet">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h2 id="pib-par-pays-titre" className="ax-recit-scene-titre">PIB par pays.</h2>
        <p>La Chine, le Japon et l’Inde à la même échelle : le relief traduit le PIB total de chaque pays, pas sa répartition locale.</p>
        <Barres pays={asie}/>
        <Action href="/economie#globe" enfants="Ouvrir le globe économie"/>
      </div>
      <GlobeRecit scene="asie" asie={asie}/>
    </div>
  </SceneAccueil>;
}

export function SceneSuez({ pause }: { pause: boolean }) {
  return <SceneAccueil id="suez" classe="ax-recit-scene-sombre">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h2 id="suez-titre" className="ax-recit-scene-titre">Le passage<br/> de Suez.</h2>
        <p>Un canal relie la Méditerranée à la mer Rouge. Sur le globe, on voit pourquoi ce passage compte pour les échanges entre l’Europe et l’Asie.</p>
        <small className="ax-recit-scene-note">Tracé schématique, sans suivi du trafic.</small>
        <Action href="/conflits" enfants={pause ? "Conflits · en préparation" : "Explorer les conflits"} gele={pause}/>
      </div>
      <GlobeRecit scene="suez"/>
    </div>
  </SceneAccueil>;
}

export function SceneComparaison({ pays }: { pays: PaysCompare[] }) {
  return <SceneAccueil id="comparer-les-pib" classe="ax-recit-scene-violet">
    <div className="ax-recit-scene-duo">
      <div className="ax-recit-scene-texte">
        <h2 id="comparer-les-pib-titre" className="ax-recit-scene-titre">Comparer<br/> les PIB.</h2>
        <p>La France et le Brésil, côte à côte. Pour comparer d’autres pays ou passer au PIB par habitant, ouvrez le comparateur.</p>
        <Barres pays={pays}/>
        <Action href="/comparer" enfants="Comparer des pays"/>
      </div>
      <GlobeRecit scene="comparaison" comparaison={pays}/>
    </div>
  </SceneAccueil>;
}
