"use client";

import { useEffect, useRef } from "react";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { countryFr } from "@/data/countryNamesFr";
import { cities, connections, ease, passage, straits, type PaysCompare, type Relief } from "@/app/lab/datlas-home-v2/config";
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
export type InfosGlobe = Record<string, { pib?: string; pop?: string; annee: number }>;
const VIDE_INFOS: InfosGlobe = {};

// Intersection du rayon de la caméra perspective avec la sphère, puis rotation inverse.
function inverse(x: number, y: number, v: View): [number, number] | null {
  const u=(x-v.cx)/v.r, w=(v.cy-y)/v.r, q=u*u+w*w;
  if(q>1) return null;
  const k=2.2/7.6, s=Math.sqrt(1-k*k);
  const z=(q*k+s*s*Math.sqrt(Math.max(0,1-q)))/(s*s+q*k*k);
  const a=u*(1-k*z)/s, b=w*(1-k*z)/s;
  const lat=Math.asin(Math.max(-1,Math.min(1,b*Math.cos(v.lat)+z*Math.sin(v.lat))));
  const lon=v.lon+Math.atan2(a,z*Math.cos(v.lat)-b*Math.sin(v.lat));
  return [((lon/rad+540)%360+360)%360-180,lat/rad];
}
function dansAnneau([x,y]:number[], ring:number[][]) {
  let dedans=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i], [c,d]=ring[j];
    if((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) dedans=!dedans;
  }
  return dedans;
}
function paysAuPoint(geo:FeatureCollection, point:[number,number]) {
  for(const f of geo.features){
    const g=f.geometry;
    if(g.type!=="Polygon" && g.type!=="MultiPolygon") continue;
    const polygones=g.type==="Polygon" ? [(g as Polygon).coordinates] : (g as MultiPolygon).coordinates;
    if(polygones.some(p=>dansAnneau(point,p[0])&&!p.slice(1).some(r=>dansAnneau(point,r)))) return f.properties?.name as string|undefined;
  }
}
const NOMS: Record<Scene,string>={monde:"Globe mondial",atlantique:"Routes atlantiques",asie:"PIB par pays",suez:"Canal de Suez",comparaison:"Comparaison des PIB"};

export function GlobeRecit({ scene, asie = AUCUN, comparaison = AUCUNE, infos = VIDE_INFOS }: {
  scene: Scene; asie?: Relief[]; comparaison?: PaysCompare[]; infos?: InfosGlobe;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const indication = useRef<HTMLDivElement>(null);
  const reset = useRef<HTMLButtonElement>(null);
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
    let longitude=lon, latitude=lat;
    let vue:View|undefined, carte:FeatureCollection|undefined, survol:string|undefined, progression=0;
    let prise:{id:number;x:number;y:number;bouge:boolean}|undefined;
    const contexte = indication.current;
    const bouton=reset.current;
    const points=scene==="atlantique"?Object.entries(cities):scene==="suez"?Object.entries(straits):[];
    const details=new Map([...asie,...comparaison].map(p=>[p.nom,p]));
    function rotation(dx:number,dy:number){
      termine=true;
      longitude=((longitude-dx+540)%360+360)%360-180;
      latitude=Math.min(80,Math.max(-80,latitude+dy));
      hote!.dataset.orientation=longitude.toFixed(2)+","+latitude.toFixed(2);
      demander();
    }
    function cacher(){if(contexte) contexte.hidden=true;if(survol){survol=undefined;demander();}}
    function informer(x:number,y:number){
      if(!vue||!carte||!contexte) return;
      const ancien=survol;
      const marque=points.map(([nom,coord])=>({nom,p:project(coord,vue!)}))
        .find(m=>m.p.visible&&Math.hypot(m.p.x-x,m.p.y-y)<14);
      let liaison:string|undefined;
      if(!marque&&scene==="atlantique"){
        for(let i=0;i<connections.length&&!liaison;i++){
          const [a,b]=connections[i], p=project(cities[a],vue), q=project(cities[b],vue);
          if(!p.visible||!q.visible) continue;
          const fin=ease(Math.max(0,Math.min(1,progression*1.5-i*.1)));
          const cx=(p.x+q.x)/2,cy=(p.y+q.y)/2-36;
          for(let j=1;j<=36;j++){
            const t=fin*j/36,d=1-t;
            if(Math.hypot(d*d*p.x+2*d*t*cx+t*t*q.x-x,d*d*p.y+2*d*t*cy+t*t*q.y-y)<7){
              liaison=a+" ↔ "+b;break;
            }
          }
        }
      }
      let label="", valeur="";
      if(marque){
        label=marque.nom;
        valeur=scene==="suez"?
          (marque.nom==="Canal de Suez"?"Relie la Méditerranée à la mer Rouge":marque.nom==="Bab el-Mandeb"?"Entre la mer Rouge et le golfe d’Aden":"Entre l’Égypte, le Soudan et la péninsule Arabique"):
          "Ville repère · liaison illustrative";
        survol=undefined;
      } else if(liaison) {label=liaison;valeur="Liaison illustrative · aucun volume de trafic mesuré";survol=undefined;} else {
        const coord=inverse(x,y,vue);
        survol=coord?paysAuPoint(carte,coord):undefined;
        if(!survol){cacher(); if(ancien) demander();return;}
        label=countryFr(survol);
        const d=details.get(survol), f=infos[survol];
        valeur=d?`PIB : ${d.texte} · ${d.annee}`:f&&(f.pib||f.pop)?
          [f.pib&&`PIB : ${f.pib}`,f.pop&&`Population : ${f.pop}`,String(f.annee)].filter(Boolean).join(" · "):"Pays ou territoire · fond Natural Earth";
      }
      contexte.querySelector("strong")!.textContent=label;
      contexte.querySelector("span")!.textContent=valeur;
      contexte.hidden=false;
      contexte.style.left=Math.max(8,Math.min(hote!.clientWidth-contexte.offsetWidth-8,x+13))+"px";
      contexte.style.top=Math.max(8,Math.min(hote!.clientHeight-contexte.offsetHeight-8,y+13))+"px";
      if(ancien!==survol) demander();
    }
    function position(e:PointerEvent){const r=canvas!.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top] as const;}
    function descendre(e:PointerEvent){
      if(e.button!==0) return;
      const [x,y]=position(e);
      if(!vue||!inverse(x,y,vue)) return;
      prise={id:e.pointerId,x,y,bouge:false};
      canvas!.setPointerCapture(e.pointerId);
      cacher(); hote!.dataset.prise="oui";
    }
    function bouger(e:PointerEvent){
      const [x,y]=position(e);
      if(prise&&prise.id===e.pointerId){
        const dx=x-prise.x,dy=y-prise.y;
        if(Math.abs(dx)+Math.abs(dy)>.5){prise.bouge=true;rotation(dx*.34,dy*.34);}
        prise.x=x;prise.y=y;
      }else if(e.pointerType==="mouse") informer(x,y);
    }
    function relacher(e:PointerEvent){
      if(!prise||prise.id!==e.pointerId) return;
      const clic=!prise.bouge && e.type==="pointerup";
      prise=undefined;delete hote!.dataset.prise;
      if(canvas!.hasPointerCapture(e.pointerId))canvas!.releasePointerCapture(e.pointerId);
      if(clic){const [x,y]=position(e);informer(x,y);}
      else cacher();
    }
    function clavier(e:KeyboardEvent){
      const deltas:Record<string,[number,number]>={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-10],ArrowDown:[0,10]};
      if(!deltas[e.key])return;
      e.preventDefault();cacher();rotation(...deltas[e.key]);
    }
    function recentrer(){
      longitude=lon;latitude=lat;termine=true;cacher();hote!.dataset.orientation=longitude.toFixed(2)+","+latitude.toFixed(2);demander();
    }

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
      const t = termine || reduit.matches ? 1 : Math.min(1, (temps - depart) / 2650);
      const reveal = ease(t);
      progression=t;
      const nuit = hote.closest(".ax-recit-scene-sombre") !== null || document.documentElement.dataset.concept !== "clair";
      const r = Math.min(w,h) * taille;
      const v: View = { cx:w/2, cy:h*.54, r, lon:(longitude - 22 * (1-reveal))*rad, lat:latitude*rad };
      vue=v;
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
      fond(ctx,v,scene === "asie" ? .2 : 0,survol ? .38 : scene === "comparaison" ? .22 : 0,nuit,survol ? new Set([...geoChoisie,survol]) : scene === "comparaison" ? geoChoisie : VIDE);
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
      // Repères clairs sur la surface, y compris au terme de l'animation.
      ctx.fillStyle=nuit?"#f1e7ff":"#6033df";
      for(const [,coord] of points){
        const p=project(coord,v);
        if(p.visible){ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
      }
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
        carte=g;
        fond ??= geography(g,true);
        if (asie.length || comparaison.length) relief=carteRelief(g,asie,comparaison);
        pret=true;
        demander();
      }).catch(() => { /* Le repère d'attente et le texte restent visibles. */ });
    }
    const io = new IntersectionObserver(([entree]) => {
      enVue=!!entree?.isIntersecting;
      if(enVue) {if(!pret) charger(); else demander();}
      else {cacher(); if(frame) {cancelAnimationFrame(frame); frame=0; depart=null;}}
    }, { threshold: .12 });
    const dimensions=new ResizeObserver(demander);
    const theme=new MutationObserver(demander);
    io.observe(hote);
    dimensions.observe(hote);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-concept"]});
    reduit.addEventListener("change",demander);
    canvas.addEventListener("pointerdown",descendre);
    canvas.addEventListener("pointermove",bouger);
    canvas.addEventListener("pointerup",relacher);
    canvas.addEventListener("pointercancel",relacher);
    canvas.addEventListener("pointerleave",cacher);
    canvas.addEventListener("keydown",clavier);
    bouton?.addEventListener("click",recentrer);
    return () => {
      actif=false;
      cancelAnimationFrame(frame);
      io.disconnect(); dimensions.disconnect(); theme.disconnect();
      reduit.removeEventListener("change",demander);
      canvas.removeEventListener("pointerdown",descendre);
      canvas.removeEventListener("pointermove",bouger);
      canvas.removeEventListener("pointerup",relacher);
      canvas.removeEventListener("pointercancel",relacher);
      canvas.removeEventListener("pointerleave",cacher);
      canvas.removeEventListener("keydown",clavier);
      bouton?.removeEventListener("click",recentrer);
    };
  },[scene,asie,comparaison,infos]);
  return <div ref={cadre} className="ax-recit-globe">
    <i className="ax-recit-orbite" aria-hidden="true"/>
    <canvas ref={toile} tabIndex={0} role="img" aria-label={NOMS[scene]+" · glissez ou utilisez les flèches pour tourner. Les données détaillées sont disponibles dans les liens de la section."}/>
    <div ref={indication} className="ax-recit-globe-info" hidden><strong/><span/></div>
    <div className="ax-recit-globe-aide"><span>Glisser pour tourner · Survoler ou toucher</span><button ref={reset} type="button" aria-label={NOMS[scene]+" : recentrer"}>↺</button></div>
  </div>;
}
