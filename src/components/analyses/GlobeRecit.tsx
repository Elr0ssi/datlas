"use client";

import { useEffect, useRef } from "react";
import type { FeatureCollection } from "geojson";
import { cities, connections, ease, passage, type PaysCompare, type Relief } from "@/app/lab/datlas-home-v2/config";
import { geography, project, rad, type View } from "@/app/lab/datlas-home-v2/earth";
import { carteRelief } from "@/app/lab/datlas-home-v2/relief";

type Scene = "monde" | "atlantique" | "asie" | "suez" | "comparaison";
const CAMERAS: Record<Scene, [number, number, number]> = {
  monde: [11, 18, .37], atlantique: [-34, 24, .38], asie: [108, 24, .40],
  suez: [42, 24, .40], comparaison: [-25, 16, .37],
};
const VIDE = new Set<string>();
const AUCUN: Relief[] = [];
const AUCUNE: PaysCompare[] = [];
let geoEnCours: Promise<FeatureCollection> | undefined;
let fond: ReturnType<typeof geography> | undefined;

export function GlobeRecit({ scene, asie = AUCUN, comparaison = AUCUNE }: {
  scene: Scene; asie?: Relief[]; comparaison?: PaysCompare[];
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const hote = cadre.current, canvas = toile.current;
    const ctx = canvas?.getContext("2d");
    if (!hote || !canvas || !ctx) return;
    let actif = true, enVue = false, pret = false, frame = 0, depart: number | null = null, termine = false;
    let relief: ReturnType<typeof carteRelief> | undefined;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    const choix = { selection: comparaison.map(p => p.nom), cible: null, version: 0 };
    const geoChoisie = new Set(comparaison.map(p => p.geo));
    const [lon,lat,taille] = CAMERAS[scene];

    function demander() {
      if (actif && enVue && pret && !frame) frame = requestAnimationFrame(dessiner);
    }
    function dessiner(temps: number) {
      frame = 0;
      if (!hote || !canvas || !ctx || !fond || !enVue) return;
      const w = hote.clientWidth, h = hote.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      depart ??= temps;
      const t = termine || reduit.matches ? 1 : Math.min(1, (temps - depart) / 1150);
      const reveal = ease(t);
      const nuit = hote.closest(".ax-recit-scene-sombre") !== null || document.documentElement.dataset.concept !== "clair";
      const r = Math.min(w,h) * taille;
      const v: View = { cx:w/2, cy:h*.54, r, lon:(lon - 17 * (1-reveal))*rad, lat:lat*rad };
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,w,h);
      if (scene === "monde") {
        ctx.save();
        ctx.translate(v.cx,v.cy);
        ctx.rotate(-.30);
        ctx.strokeStyle = nuit ? "#9b71f1" : "#b69dfc";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0,0,r*1.25,r*.35,0,Math.PI,2*Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      fond(ctx,v,scene === "asie" ? .2 : 0,scene === "comparaison" ? .22 : 0,nuit,scene === "comparaison" ? geoChoisie : VIDE);
      relief?.(ctx,v,scene === "asie" ? 1 : 0,scene === "comparaison" ? 1 : 0,nuit,t,choix,t);

      ctx.save();
      ctx.lineWidth = 1.7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = nuit ? "#decfff" : "#652fde";
      if (scene === "monde") {
        ctx.translate(v.cx,v.cy);
        ctx.rotate(-.30);
        ctx.beginPath();
        ctx.ellipse(0,0,r*1.25,r*.35,0,0,Math.PI);
        ctx.stroke();
      }
      if (scene === "atlantique") connections.forEach(([a,b],i) => {
        const p = project(cities[a],v), q = project(cities[b],v);
        if (!p.visible || !q.visible) return;
        const tArc = ease(Math.max(0,Math.min(1,t*1.5-i*.1)));
        const cx = (p.x+q.x)/2, cy = (p.y+q.y)/2 - 36;
        ctx.beginPath();
        ctx.moveTo(p.x,p.y);
        for (let k=1; k<=24; k++) {
          const s=tArc*k/24, d=1-s;
          ctx.lineTo(d*d*p.x+2*d*s*cx+s*s*q.x,d*d*p.y+2*d*s*cy+s*s*q.y);
        }
        ctx.stroke();
        ctx.fillStyle = nuit ? "#decfff" : "#652fde";
        ctx.beginPath(); ctx.arc(p.x,p.y,2.5,0,2*Math.PI); ctx.fill();
      });
      if (scene === "suez") {
        ctx.strokeStyle = nuit ? "#ffa9cd" : "#a31167";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        const avance = t * (passage.length - 1);
        for (let i=0; i<Math.ceil(avance);i++) {
          const a=project(passage[i],v), b=project(passage[i+1],v);
          if (!a.visible || !b.visible) continue;
          const part=Math.min(1,avance-i);
          ctx.moveTo(a.x,a.y);
          ctx.lineTo(a.x+part*(b.x-a.x),a.y+part*(b.y-a.y));
        }
        ctx.stroke();
      }
      ctx.restore();
      hote.dataset.peint = "oui";
      if(t<1) demander();
      else termine=true;
    }
    function charger() {
      geoEnCours ??= fetch("/geo/ne_110m_admin_0_countries.geojson").then(r => {
        if (!r.ok) throw new Error("Fond de carte indisponible");
        return r.json() as Promise<FeatureCollection>;
      }).catch(e => { geoEnCours=undefined; throw e; });
      geoEnCours.then(g => {
        if (!actif || pret) return;
        fond ??= geography(g,true);
        if (asie.length || comparaison.length) relief=carteRelief(g,asie,comparaison);
        pret=true;
        demander();
      }).catch(() => { /* Le repère d'attente et le texte restent visibles. */ });
    }
    const io = new IntersectionObserver(([entree]) => {
      enVue=!!entree?.isIntersecting;
      if(enVue) {if(!pret) charger(); else demander();}
      else if(frame) {cancelAnimationFrame(frame); frame=0; depart=null;}
    }, { threshold: .12 });
    const dimensions=new ResizeObserver(demander);
    const theme=new MutationObserver(demander);
    io.observe(hote);
    dimensions.observe(hote);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-concept"]});
    reduit.addEventListener("change",demander);
    return () => {
      actif=false;
      cancelAnimationFrame(frame);
      io.disconnect(); dimensions.disconnect(); theme.disconnect();
      reduit.removeEventListener("change",demander);
    };
  },[scene,asie,comparaison]);
  return <div ref={cadre} className="ax-recit-globe" aria-hidden="true">
    <i className="ax-recit-orbite"/><canvas ref={toile}/>
  </div>;
}
