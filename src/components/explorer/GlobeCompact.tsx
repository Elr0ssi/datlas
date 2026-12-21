"use client";
import type * as GeoJSON from "geojson";

import dynamic from "next/dynamic";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Globe2, Map, Maximize, Minimize, Minus, Plus, RotateCcw } from "lucide-react";
import type { Coloration, GlobeExplorerHandle, VueGlobe } from "./GlobeExplorer";
import type { CartePlaneHandle } from "./CartePlane";
import type { CameraCarte } from "./projection-carte";
import type { Repere } from "@/data/explorer/couches";
import "./explorer.css";
import "./globe-compact.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LE GLOBE COMPACT : UNE SEULE SCÈNE POUR CONFLITS ET RESSOURCES

   Le même cadre, les mêmes boutons de zoom, la même infobulle, et jamais de rotation seule : le globe ne bouge que sous la main ou quand
   la page le cadre. L'infobulle vit ici et non dans la page : un survol ne redessine plus toute la page.
   ═══════════════════════════════════════════════════════════════════════════ */

const GlobeExplorer = dynamic(() => import("./GlobeExplorer").then((m) => m.GlobeExplorer), {
  ssr: false,
  loading: () => <div className="xp-attente" aria-hidden="true"><span /></div>,
});

const CartePlane = dynamic(() => import("./CartePlane").then((m) => m.CartePlane), {
  ssr: false,
  loading: () => <div className="xp-attente" aria-hidden="true"><span /></div>,
});

const AUCUN_REPERE: Repere[] = [];
const AUCUNE_RIVIERE: never[] = [];
const AUCUN_ENSEMBLE = new Set<never>();
const AUCUN_ARC: [string, string][] = [];
const AUCUNE_CARTE: string[] = [];
const RIEN = () => {};

export interface InfoBulle {
  titre: string;
  ligne: string;
}

interface Props {
  geo: GeoJSON.FeatureCollection | null;
  nuit: boolean;
  colorations: Coloration[];
  contours: string[];
  vue: VueGlobe | null;
  onPays: (nom: string | null) => void;
  /** Le texte de l'infobulle pour un pays (nom Natural Earth), ou null pour ne rien montrer. */
  infoBulle?: (nom: string) => InfoBulle | null;
  reperes?: Repere[];
  arcsLL?: [number, number, number, number][];
  survol?: string | null;
  choisi?: string | null;
  cartes?: string[];
  onSurvol?: (id: string | null) => void;
  onChoix?: (id: string) => void;
  /** Pendant un repère survolé, l'infobulle de pays se tait. */
  repereSurvole?: boolean;
  className?: string;
  carte2D?: boolean;
  /** Attributs de la scène (data-intro, onPointerDown…). */
  sceneProps?: React.HTMLAttributes<HTMLDivElement> & { "data-intro"?: string };
  children?: React.ReactNode;
}

export const GlobeCompact = forwardRef<GlobeExplorerHandle, Props>(function GlobeCompact(p, ref) {
  const [info, setInfo] = useState<{ nom: string; x: number; y: number } | null>(null);
  const [phase, setPhase] = useState<"globe" | "plan" | "morph">("globe");
  const phaseRef = useRef(phase);
  const [planVoulu, setPlanVoulu] = useState(false);
  const cible = useRef(false);
  const [cameraPlan, setCameraPlan] = useState<CameraCarte | null>(null);
  const [planCharge, setPlanCharge] = useState(false);
  const [sansGlobe, setSansGlobe] = useState(false);
  const hd = useRef(false);
  const [plein, setPlein] = useState(false);
  const [simule, setSimule] = useState<number | null>(null);
  const hote = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeExplorerHandle>(null);
  const planRef = useRef<CartePlaneHandle>(null);
  const choisirPhase = useCallback((v: typeof phase) => { phaseRef.current = v; setPhase(v); }, []);
  const choisir = useCallback((plan: boolean) => {
    if ((!plan && hd.current) || plan === cible.current) return;
    cible.current = plan;
    setPlanVoulu(plan);
    if (plan) setPlanCharge(true);
    setInfo(null);
    const depuis = phaseRef.current;
    const c = globeRef.current?.animerProjection?.(plan, depuis === "plan" ? planRef.current?.lireCamera() ?? null : null, () => {
      if (cible.current === plan) choisirPhase(plan ? "plan" : "globe");
    });
    if (c) {
      if (plan && depuis !== "morph") setCameraPlan(c);
      choisirPhase("morph");
    } else {
      choisirPhase(plan ? "plan" : "globe");
    }
  }, [choisirPhase]);
  const repli = useCallback(() => {
    hd.current = true;
    setSansGlobe(true);
    cible.current = true;
    setPlanVoulu(true);
    setPlanCharge(true);
    setInfo(null);
    choisirPhase("plan");
  }, [choisirPhase]);
  const pleineTaille = useCallback(async () => {
    const el = hote.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      await document.exitFullscreen().catch(() => undefined);
    } else if (simule !== null) {
      setSimule(null);
      setPlein(false);
    } else {
      try {
        if (!el.requestFullscreen) throw new Error("Plein écran indisponible");
        await el.requestFullscreen();
        setPlein(true);
      } catch {
        // iPhone Safari et les aperçus embarqués peuvent ne pas exposer l'API.
        setSimule(el.getBoundingClientRect().height);
        setPlein(true);
      }
    }
  }, [simule]);
  useEffect(() => {
    const maj = () => setPlein(document.fullscreenElement === hote.current || simule !== null);
    document.addEventListener("fullscreenchange", maj);
    return () => document.removeEventListener("fullscreenchange", maj);
  }, [simule]);
  useEffect(() => {
    if (simule === null) return;
    const ancien = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setSimule(null);
      setPlein(false);
    };
    document.addEventListener("keydown", escape, true);
    return () => {
      document.documentElement.style.overflow = ancien;
      document.removeEventListener("keydown", escape, true);
    };
  }, [simule]);

  const bulle = info && !p.repereSurvole ? p.infoBulle?.(info.nom) ?? null : null;
  const actif = () => phaseRef.current === "plan" ? planRef.current : phaseRef.current === "globe" ? globeRef.current : null;
  const zoomer = (f: number) => actif()?.zoomer(f);
  useImperativeHandle(ref, () => ({ zoomer, recentrer: () => actif()?.recentrer() }), []);
  const plan = phase === "plan";
  const morph = phase === "morph";
  const large = hote.current?.clientWidth ?? 0;
  const sceneGlobe = p.geo ? (
        <GlobeExplorer
          ref={globeRef}
          suspendu={plan}
          onIndisponible={p.carte2D ? repli : undefined}
          compact
          rotation={false}
          geo={p.geo}
          nuit={p.nuit}
          reperes={p.reperes ?? AUCUN_REPERE}
          rivieres={AUCUNE_RIVIERE}
          rivieresVives={AUCUN_ENSEMBLE}
          pays={null}
          survol={p.survol ?? null}
          choisi={p.choisi ?? null}
          cartes={p.cartes ?? AUCUNE_CARTE}
          monde={false}
          arcs={AUCUN_ARC}
          arcsLL={p.arcsLL}
          relief3D={false}
          colorations={p.colorations}
          contours={p.contours}
          vue={p.vue}
          onSurvol={p.onSurvol ?? RIEN}
          onChoix={p.onChoix ?? RIEN}
          onPays={p.onPays}
          onPaysSurvol={setInfo}
        />
  ) : <div className="xp-attente" aria-hidden="true"><span /></div>;

  return (
    <>
    {simule !== null && <div style={{ height: simule }} aria-hidden="true" />}
    <div className={`ge-scene gc-scene ${p.className ?? ""}`} ref={hote} {...p.sceneProps}
      data-plan={plan || undefined} data-morph={morph || undefined} data-nuit={p.nuit || undefined} data-plein-simule={simule !== null || undefined}
      aria-label={plein ? "Carte Datlas en plein écran" : undefined}>
      {p.carte2D ? <div className="gc-couche-globe" aria-hidden={plan || morph || undefined} inert={plan || morph || undefined}>{sceneGlobe}</div> : sceneGlobe}
      {p.carte2D && p.geo && <>
        <div className="gc-couche-plan" aria-hidden={!plan || undefined} inert={!plan || undefined}>
          {planCharge && <CartePlane ref={planRef} geo={p.geo} cameraInitiale={cameraPlan} nuit={p.nuit} colorations={p.colorations} contours={p.contours}
            reperes={p.reperes} arcsLL={p.arcsLL} survol={p.survol} choisi={p.choisi} cartes={p.cartes}
            onPays={p.onPays} onPaysSurvol={setInfo} onSurvol={p.onSurvol} onChoix={p.onChoix} />}
        </div>
        <div className="gc-projection" role="group" aria-label="Vue de la carte">
          <button type="button" aria-pressed={!planVoulu} disabled={sansGlobe} title={sansGlobe ? "Globe 3D indisponible sur ce navigateur" : undefined}
            onClick={() => choisir(false)}><Globe2 size={15} aria-hidden="true" /> Globe 3D</button>
          <button type="button" aria-pressed={planVoulu} onClick={() => choisir(true)}>
            <Map size={15} aria-hidden="true" /> Carte 2D</button>
          {(plan || plein) && <button className="gc-plein" type="button" aria-label={plein ? "Quitter le plein écran" : "Afficher la carte en plein écran"}
            title={plein ? "Quitter le plein écran" : "Carte en plein écran"} onClick={() => { void pleineTaille(); }}>
            {plein ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
          </button>}
        </div>
      </>}
      <div className="gc-zoom">
        <button type="button" aria-label="Zoomer" disabled={morph} onClick={() => zoomer(0.78)}><Plus size={16} aria-hidden="true" /></button>
        <button type="button" aria-label="Dézoomer" disabled={morph} onClick={() => zoomer(1.28)}><Minus size={16} aria-hidden="true" /></button>
      </div>
      {plan && <button type="button" className="gc-monde" aria-label="Revenir à la vue mondiale" title="Vue mondiale" onClick={() => planRef.current?.recentrer()}>
        <RotateCcw size={15} aria-hidden="true" />
      </button>}
      {info && bulle && (
        <div className={`gc-tip${info.x > large - 190 ? " gc-tip-g" : ""}`} style={{ left: info.x, top: info.y }} aria-hidden="true">
          <b>{bulle.titre}</b>
          <span>{bulle.ligne}</span>
        </div>
      )}
      {p.children}
    </div>
    </>
  );
});
