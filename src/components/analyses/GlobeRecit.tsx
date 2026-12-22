"use client";

import { useEffect, useRef } from "react";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { countryFr } from "@/data/countryNamesFr";
import { ease, type PaysCompare, type Relief, type Point } from "@/app/lab/datlas-home-v2/config";
import { ROUTES, PASSAGES, VUES_PIB, indexVue, ecartLongitude, type Liaison, type RepereMaritime } from "./recit-regions";
import { geography, project, rad, type View } from "@/app/lab/datlas-home-v2/earth";
import { carteRelief } from "@/app/lab/datlas-home-v2/relief";

type Scene = "monde" | "atlantique" | "asie" | "suez" | "comparaison";
const vuesPourInstructions=(s:Scene)=>s==="atlantique"||s==="asie"||s==="suez";
const CAMERAS: Record<Scene, [number, number, number]> = {
  monde: [11, 18, .37], atlantique: [-34, 24, .42], asie: [108, 24, .43],
  suez: [24, 28, .43], comparaison: [-25, 16, .37],
};
const VIDE = new Set<string>();
const AUCUN: Relief[] = [];
const AUCUNE: PaysCompare[] = [];
let geoEnCours: Promise<FeatureCollection> | undefined;
let fond: ReturnType<typeof geography> | undefined;
export type InfosGlobe = Record<string, { pib?: string; pop?: string; annee: number; valeur?:number; href?:string; zone?:number }>;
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

export type VueGlobe={index:number; pays:PaysCompare[]};
function centrePays(geometry:Polygon|MultiPolygon):Point{
  const polys=geometry.type==="Polygon"?[geometry.coordinates]:geometry.coordinates;
  // Le plus grand anneau extérieur évite de placer la France en Guyane ou un archipel sur son antipode.
  const anneau=polys.map(p=>p[0]).sort((a,b)=>aireApprox(b)-aireApprox(a))[0];
  let x=0,y=0,z=0;
  for(const [lon,lat] of anneau){x+=Math.cos(lat*rad)*Math.cos(lon*rad);y+=Math.cos(lat*rad)*Math.sin(lon*rad);z+=Math.sin(lat*rad)}
  return [Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad]
}
function aireApprox(r:number[][]){let a=0;for(let i=1;i<r.length;i++)a+=ecartLongitude(r[i][0],r[i-1][0])*(Math.sin(r[i][1]*rad)+Math.sin(r[i-1][1]*rad));return Math.abs(a)}
function segmentDist(x:number,y:number,a:{x:number;y:number},b:{x:number;y:number}){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}
function interpoler(a:Point,b:Point,t:number):Point{const l=a[0]+ecartLongitude(b[0],a[0])*t;return [l,a[1]+(b[1]-a[1])*t]}
function distance(a:Point,b:Point){return Math.hypot(ecartLongitude(a[0],b[0])*Math.cos((a[1]+b[1])*.5*rad),a[1]-b[1])}
type TraceEtat={id:string;route:Liaison;zone:number;echantillons:Point[];duree:number;progression:number;finiA:number;annonce:boolean;arrivee:RepereMaritime};
function preparerTraces(zones:typeof ROUTES):TraceEtat[]{
  const ports=zones.flatMap(zone=>zone.points);
  return zones.flatMap((zone,i)=>zone.routes.map((route,k)=>{
    const pts:Point[]=[route.chemin[0]];
    let longueur=0;
    for(let j=1;j<route.chemin.length;j++){
      const a=route.chemin[j-1],b=route.chemin[j],d=distance(a,b),steps=Math.max(1,Math.ceil(d/.65));
      longueur+=d;
      for(let m=1;m<=steps;m++)pts.push(interpoler(a,b,m/steps));
    }
    const fin=route.chemin.at(-1)!;
    const dest=route.nom.split("↔").at(-1)?.trim();
    const explicite=ports.find(port=>port.nom===dest&&distance(port.coord,fin)<2);
    const proche=ports.reduce<RepereMaritime|undefined>((best,port)=>!best||distance(port.coord,fin)<distance(best.coord,fin)?port:best,undefined);
    // Le pin est posé exactement au point d’arrivée, jamais au milieu d’un trajet.
    const arrivee=explicite??(proche&&distance(proche.coord,fin)<1.9?proche:{nom:route.nom,coord:fin,detail:"Fin indicative du tracé maritime"});
    return {id:i+":"+k,route,zone:i,echantillons:pts,duree:Math.max(1200,Math.min(4300,1150+longueur*22)),progression:0,finiA:-1,annonce:false,arrivee:{...arrivee,coord:fin}};
  }));
}
function profondeur(centre:Point,lon:number,lat:number){
  return Math.sin(centre[1]*rad)*Math.sin(lat*rad)+Math.cos(centre[1]*rad)*Math.cos((centre[0]-lon)*rad)*Math.cos(lat*rad);
}
export function GlobeRecit({ scene, asie = AUCUN, comparaison = AUCUNE, infos = VIDE_INFOS, autoRotate=false, decorative=false, onRegion }: {
  scene: Scene; asie?: Relief[]; comparaison?: PaysCompare[]; infos?: InfosGlobe; autoRotate?:boolean; decorative?:boolean; onRegion?:(vue:VueGlobe)=>void;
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
    // Inclinaison très douce et périodique, indépendante du titre régional. Elle garde
    // les passages australs visibles et respecte l'orientation choisie manuellement.
    const inclinaison=(l:number)=>5+16*Math.cos((l-65)*rad);
    let decalageLatitude=lat-inclinaison(lon);
    let vue:View|undefined, carte:FeatureCollection|undefined, survol:string|undefined;
    let prise:{id:number;x:number;y:number;bouge:boolean}|undefined;
    let derniereSouris:[number,number]|undefined;let tInfo=0;
    const contexte = indication.current;
    const bouton=reset.current;
    const vues=scene==="atlantique"?ROUTES:scene==="suez"?PASSAGES:scene==="asie"?VUES_PIB:undefined;
    const continu=!!vues||autoRotate;
    let indice=vues?indexVue(vues,lon,lat):0;
    const zonesMaritimes=scene==="atlantique"?ROUTES:scene==="suez"?PASSAGES:undefined;
    const traces=zonesMaritimes?preparerTraces(zonesMaritimes):[];
    let traceActive:TraceEtat|undefined, arriveeActive:TraceEtat|undefined, arriveeDepuis=0;
    let paysVisibles:PaysCompare[]=[];
    const details=new Map([...asie,...comparaison].map(p=>[p.nom,p]));
    let tDernier=0, tRegion=0, tProbe=0, pauseJusqua=0, peinture:ReturnType<typeof carteRelief>|undefined;
    let selectionRegion=new Set<string>();
    const reliefCache=new Map<string,ReturnType<typeof carteRelief>>();
    let peintureAvant:typeof peinture, paysAvant:PaysCompare[]=[], cleRegion="", prochaineVue=0;
    let candidats:PaysCompare[]=[];
    let dessus=true;
    let tFlux=0;
    function voirRegion(force=false){
      if(!vues)return;
      const prochain=indexVue(vues,longitude,latitude);
      if(scene!=="asie"){
        if(!force&&prochain===indice)return;
        indice=prochain;hote!.dataset.region=String(indice);
        onRegion?.({index:indice,pays:[]});
        return;
      }
      if(!carte)return;
      const groupe=candidats.filter(p=>infos[p.nom]?.zone===prochain).sort((a,b)=>b.valeur-a.valeur);
      // Seuls les pays dont le centre est sur la face visible sont affichés, sauf lorsque
      // le globe est tourné au-delà du groupe : son classement reste alors le repère éditorial.
      const visibles=groupe.filter(p=>profondeur(p.centre,longitude,latitude)>.3);
      const top=(visibles.length?visibles:groupe).slice(0,3);
      const cle=prochain+":"+top.map(p=>p.nom).join("|");
      if(!force&&cle===cleRegion)return;
      indice=prochain;cleRegion=cle;tRegion=0;
      peintureAvant=peinture;paysAvant=paysVisibles;
      paysVisibles=top;selectionRegion=new Set(paysVisibles.map(p=>p.geo));
      peinture=reliefCache.get(cle);
      if(!peinture&&paysVisibles.length){peinture=carteRelief(carte,[],paysVisibles);reliefCache.set(cle,peinture)}
      hote!.dataset.region=String(indice);
      onRegion?.({index:indice,pays:paysVisibles});
    }
    function avancerTraces(dt:number,v:View){
      if(!traces.length)return;
      if(reduit.matches){
        for(const t of traces){t.progression=1;t.finiA=tFlux}
        traceActive=undefined;
      }else{
        // Chaque tracé est indépendant du panneau de région : il ne revient jamais à zéro.
        if(traceActive){
          traceActive.progression=Math.min(1,traceActive.progression+dt/traceActive.duree);
          if(traceActive.progression>=1){
            traceActive.finiA=tFlux;traceActive=undefined;
          }
        }
        if(!traceActive){
          const pending=traces.filter(t=>t.progression<1);
          // Priorité aux itinéraires de la région courante dont le départ est devant la caméra.
          const visible=(t:TraceEtat)=>project(t.echantillons[0],v).depth>.35;
          traceActive=pending.find(t=>t.zone===indice&&visible(t))??pending.find(visible);
          if(traceActive&&traceActive.progression===0)traceActive.progression=.001;
        }
      }
      const fini=traces.filter(t=>t.progression>=1);
      const visibleArrivee=(t:TraceEtat)=>project(t.arrivee.coord,v).depth>.36;
      const enAttente=fini.filter(t=>!t.annonce&&visibleArrivee(t)).sort((a,b)=>a.finiA-b.finiA);
      if(!arriveeActive||!visibleArrivee(arriveeActive)||(enAttente.length&&tFlux-arriveeDepuis>1300&&!reduit.matches)){
        arriveeActive=enAttente[0]??fini.filter(visibleArrivee).sort((a,b)=>b.finiA-a.finiA)[0];
        if(arriveeActive){arriveeActive.annonce=true;arriveeDepuis=tFlux}
      }
      hote!.dataset.tracesFinies=String(fini.length);
      hote!.dataset.arrivees=String(fini.filter(t=>t.annonce).length);
      hote!.dataset.traceActive=traceActive?.route.nom??"";
      hote!.dataset.tracesVisibles=String(traces.filter(t=>t.progression>0).length);
      // Les marqueurs remontent à l’arrivée réellement dessinée, pas à une minuterie autonome.
    }
    function visibleReelle(){
      const b=canvas!.getBoundingClientRect();
      if(decorative)return b.bottom>0&&b.top<window.innerHeight&&b.right>0&&b.left<window.innerWidth;
      const x=b.left+b.width*.5;
      if(x<0||x>=window.innerWidth)return false;
      for(const f of [.25,.5,.75]){
        const y=b.top+b.height*f;
        if(y>=0&&y<window.innerHeight){
          const el=document.elementFromPoint(x,y);
          if(el&&hote!.contains(el))return true;
        }
      }
      return false;
    }
    function reevaluer(){dessus=visibleReelle();if(dessus)demander()}
    function rafraichir(){tDernier=0;reevaluer()}

    function rotation(dx:number,dy:number){
      termine=true;
      longitude-=dx;
      latitude=Math.min(80,Math.max(-80,latitude+dy));
      decalageLatitude=latitude-inclinaison(longitude);
      hote!.dataset.orientation=longitude.toFixed(2)+","+latitude.toFixed(2);
      pauseJusqua=0;voirRegion();demander();
    }
    function cacher(){if(contexte) contexte.hidden=true;if(survol){survol=undefined;demander();}}
    function informer(x:number,y:number){
      if(!vue||!carte||!contexte) return;
      const ancien=survol;
      const pin=arriveeActive?.arrivee;
      const marque=pin?{...pin,p:project(pin.coord,vue)}:undefined;
      const pinTouche=marque?.p.visible&&Math.hypot(marque.p.x-x,marque.p.y-y)<14?marque:undefined;
      let liaison:string|undefined;
      if(!pinTouche){
        for(const trace of traces){
          if(!trace.progression)continue;
          const max=(trace.echantillons.length-1)*trace.progression;
          let avant=project(trace.echantillons[0],vue);
          for(let j=1;j<=Math.ceil(max)&&!liaison;j++){
            const pos=Math.min(j,max),i=Math.min(trace.echantillons.length-2,Math.floor(pos));
            const point=project(interpoler(trace.echantillons[i],trace.echantillons[i+1],pos-i),vue);
            if(point.visible&&avant.visible&&segmentDist(x,y,avant,point)<9)liaison=trace.route.nom;
            avant=point;
          }
          if(liaison)break;
        }
      }
      let label="", valeur="";
      if(pinTouche){
        label=pinTouche.nom; valeur=pinTouche.detail;
        survol=undefined;
      } else if(liaison) {label=liaison;valeur="Liaison illustrative · aucun volume de trafic mesuré";survol=undefined;} else {
        const coord=inverse(x,y,vue);
        survol=coord?paysAuPoint(carte,coord):undefined;
        if(!survol){cacher(); if(ancien) demander();return;}
        label=countryFr(survol);
        const d=scene==="comparaison"?details.get(survol):undefined, f=infos[survol];
        // Dans les deux scènes maritimes, un pays survolé est un repère
        // géographique : les chiffres économiques restent dans la scène PIB.
        const maritime=scene==="atlantique"||scene==="suez";
        valeur=maritime?"Pays ou territoire · fond Natural Earth":d?`PIB : ${d.texte} · ${d.annee}`:f&&(f.pib||f.pop)?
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
      prise={id:e.pointerId,x,y,bouge:false};derniereSouris=undefined;
      canvas!.setPointerCapture(e.pointerId);
      cacher(); hote!.dataset.prise="oui";
    }
    function bouger(e:PointerEvent){
      const [x,y]=position(e);
      if(prise&&prise.id===e.pointerId){
        const dx=x-prise.x,dy=y-prise.y;
        if(Math.abs(dx)+Math.abs(dy)>.5){prise.bouge=true;rotation(dx*.34,dy*.34);}
        prise.x=x;prise.y=y;
      }else if(e.pointerType==="mouse"){derniereSouris=[x,y];informer(x,y)}
    }
    function relacher(e:PointerEvent){
      if(!prise||prise.id!==e.pointerId) return;
      const clic=!prise.bouge && e.type==="pointerup";
      prise=undefined;delete hote!.dataset.prise;
      if(canvas!.hasPointerCapture(e.pointerId))canvas!.releasePointerCapture(e.pointerId);
      if(clic){const [x,y]=position(e);pauseJusqua=0;informer(x,y);}
      else cacher();
    }
    function quitter(){derniereSouris=undefined;cacher()}
    function clavier(e:KeyboardEvent){
      const deltas:Record<string,[number,number]>={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-10],ArrowDown:[0,10]};
      if(!deltas[e.key])return;
      e.preventDefault();cacher();rotation(...deltas[e.key]);
    }
    function recentrer(){
      longitude=lon;latitude=lat;decalageLatitude=lat-inclinaison(lon);termine=true;cacher();voirRegion(true);pauseJusqua=0;hote!.dataset.orientation=longitude.toFixed(2)+","+latitude.toFixed(2);demander();
    }

    function demander() {
      if (actif && enVue && dessus && !document.hidden && pret && !frame) frame = requestAnimationFrame(dessiner);
    }
    function dessiner(temps: number) {
      frame = 0;
      if (!hote || !canvas || !ctx || !fond || !enVue || document.hidden) {tDernier=0;return;}
      if(temps-tProbe>160){tProbe=temps;dessus=visibleReelle()}
      if(!dessus){tDernier=0;return}
      // Cadence fluide (jusqu’à ~60 i/s), sans rattrapage brusque après une image lourde.
      if(tDernier&&temps-tDernier<12){demander();return}
      const dt=tDernier?Math.min(42,temps-tDernier):0;tDernier=temps;
      if(continu&&!reduit.matches&&!prise&&temps>pauseJusqua){
        if(!derniereSouris&&contexte&&!contexte.hidden)cacher();
        // Une rotation longitudinale et une inclinaison périodique indépendantes du panneau.
        // Le changement de région ne repositionne jamais la caméra ni le zoom.
        longitude+=dt*.0075;
        if(vues)latitude=Math.max(-80,Math.min(80,inclinaison(longitude)+decalageLatitude));
        if(scene!=="asie"||temps>=prochaineVue){prochaineVue=temps+380;voirRegion();}

      }
      hote.dataset.orientation=longitude.toFixed(2)+","+latitude.toFixed(2);
      tRegion+=dt;
      if(!reduit.matches)tFlux+=dt;
      const w = hote.clientWidth, h = hote.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, decorative ? 1 : 1.6);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      depart ??= temps;
      const t = termine || reduit.matches ? 1 : Math.min(1, (temps - depart) / 2650);
      const tR=reduit.matches?1:Math.min(1,tRegion/2300);

      /* Les scènes sombres de jour s'éclairent la nuit : le globe suit l'inverse du thème. */
      const nuit = (hote.closest(".ax-recit-scene-sombre") !== null) !== (document.documentElement.dataset.concept !== "clair");
      const r = Math.min(w,h) * taille;
      const v: View = { cx:w/2, cy:h*.54, r, lon:longitude*rad, lat:latitude*rad };
      vue=v;
      avancerTraces(dt,v);
      if(derniereSouris&&temps-tInfo>130){tInfo=temps;informer(...derniereSouris)}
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
      const sel=scene==="asie"?selectionRegion:scene==="comparaison"?geoChoisie:VIDE;
      fond(ctx,v,0,survol ? .38 : scene==="asie" ? .22 : scene==="comparaison" ? .22 : 0,nuit,survol?new Set([...sel,survol]):sel);
      relief?.(ctx,v,0,scene==="comparaison"?1:0,nuit,t,choix,t);
      const fondu=reduit.matches?1:ease(Math.min(1,tRegion/780));
      if(peintureAvant&&fondu<1)peintureAvant(ctx,v,0,1-fondu,nuit,1,{selection:paysAvant.map(p=>p.nom),cible:null,version:indice},1);
      peinture?.(ctx,v,0,fondu,nuit,tR,{selection:paysVisibles.map(p=>p.nom),cible:null,version:indice},tR);
      if(fondu>=1)peintureAvant=undefined;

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
      if(traces.length){
        // Trait continu, opaque, aucun tiret mobile ou faux flux de navires.
        ctx.setLineDash([]);ctx.globalAlpha=1;
        ctx.strokeStyle=scene==="suez"?(nuit?"#ffa9cd":"#a31167"):(nuit?"#c8afff":"#652fde");
        ctx.lineWidth=scene==="suez"?2.45:2;
        for(const trace of traces){
          if(trace.progression<=0)continue;
          const max=(trace.echantillons.length-1)*trace.progression;
          let avant=project(trace.echantillons[0],v), raccord=false;
          ctx.beginPath();
          for(let j=1;j<=Math.ceil(max);j++){
            const pos=Math.min(j,max),k=Math.min(trace.echantillons.length-2,Math.floor(pos));
            const point=project(interpoler(trace.echantillons[k],trace.echantillons[k+1],pos-k),v);
            if(point.visible&&avant.visible){
              if(!raccord)ctx.moveTo(avant.x,avant.y);
              ctx.lineTo(point.x,point.y);raccord=true;
            }else raccord=false;
            avant=point;
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      // Un seul pin à une arrivée achevée et visible sur la face du globe.
      if(arriveeActive){
        const {nom,detail,coord}=arriveeActive.arrivee;
        const p=project(coord,v);
        if(p.visible){
          hote.dataset.epingle=nom;
          ctx.save();
          const pulse=reduit.matches?0:(tFlux%1750)/1750;
          ctx.beginPath();ctx.strokeStyle="rgba(255,255,255,"+(reduit.matches ? .72 : 1-pulse)+")";ctx.lineWidth=1.5;
          ctx.arc(p.x,p.y,5+pulse*10,0,Math.PI*2);ctx.stroke();
          ctx.beginPath();ctx.fillStyle="#fff";ctx.strokeStyle=nuit?"#251f3d":"#6033df";ctx.lineWidth=1;
          ctx.arc(p.x,p.y,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();
          if(!contexte||contexte.hidden){
            const petit=w<350, fs=petit?12:14, ds=petit?10:11;
            ctx.font=`600 ${fs}px Inter,Arial,sans-serif`;const tw=ctx.measureText(nom).width;
            ctx.font=`400 ${ds}px Inter,Arial,sans-serif`;const dw=ctx.measureText(detail).width;
            const largeur=Math.min(w-18,Math.max(tw,dw));
            const gauche=p.x>v.cx;
            const tx=Math.max(9,Math.min(w-largeur-9,gauche?p.x-largeur-23:p.x+23));
            const ty=Math.max(18,Math.min(h-43,p.y-22));
            ctx.strokeStyle=nuit?"#ffffff99":"#6033df99";ctx.lineWidth=1;
            ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(gauche?tx+largeur+4:tx-4,ty+3);ctx.stroke();
            ctx.textBaseline="alphabetic";ctx.textAlign="left";ctx.lineJoin="round";
            ctx.strokeStyle=nuit?"#191329":"#f6f3ff";ctx.lineWidth=4;
            ctx.font=`600 ${fs}px Inter,Arial,sans-serif`;ctx.strokeText(nom,tx,ty,largeur);ctx.fillStyle=nuit?"#fff":"#211632";ctx.fillText(nom,tx,ty,largeur);
            ctx.font=`400 ${ds}px Inter,Arial,sans-serif`;ctx.strokeText(detail,tx,ty+15,largeur);ctx.fillStyle=nuit?"#e2d9f9":"#4f3d7c";ctx.fillText(detail,tx,ty+15,largeur);
          }
          ctx.restore();
        }else delete hote.dataset.epingle;
      }else delete hote.dataset.epingle;
      hote.dataset.peint = "oui";
      if(t>=1)termine=true;
      if(t<1 || (vues&&tR<1) || (continu&&!reduit.matches)) demander();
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
        if (scene==="comparaison" && comparaison.length) relief=carteRelief(g,[],comparaison);
        if(scene==="asie")candidats=g.features.flatMap(f=>{
          const nom=f.properties?.name as string|undefined, d=nom?infos[nom]:undefined;
          if(!nom||!d?.valeur||!d.pib||!d.href||(f.geometry.type!=="Polygon"&&f.geometry.type!=="MultiPolygon"))return [];
          const centre=centrePays(f.geometry as Polygon|MultiPolygon);return [{nom,geo:nom,centre,fr:countryFr(nom),valeur:d.valeur,texte:d.pib,annee:d.annee,href:d.href}];
        });
        voirRegion(true);pret=true;dessus=visibleReelle();
        demander();
      }).catch(() => { /* Le repère d'attente et le texte restent visibles. */ });
    }
    const io = new IntersectionObserver(([entree]) => {
      enVue=!!entree?.isIntersecting;
      if(enVue) {dessus=visibleReelle();if(!pret) charger(); else demander();}
      else {cacher(); if(frame) {cancelAnimationFrame(frame); frame=0; depart=null;tDernier=0;}}
    }, { threshold: .12 });
    const dimensions=new ResizeObserver(demander);
    const theme=new MutationObserver(demander);
    io.observe(hote);
    dimensions.observe(hote);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-concept"]});
    reduit.addEventListener("change",demander);
    document.addEventListener("visibilitychange",rafraichir);
    window.addEventListener("scroll",reevaluer,{passive:true});
    window.addEventListener("resize",reevaluer,{passive:true});
    if(!decorative){
    canvas.addEventListener("pointerdown",descendre);
    canvas.addEventListener("pointermove",bouger);
    canvas.addEventListener("pointerup",relacher);
    canvas.addEventListener("pointercancel",relacher);
    canvas.addEventListener("pointerleave",quitter);
    canvas.addEventListener("keydown",clavier);
    bouton?.addEventListener("click",recentrer);
    }
    return () => {
      actif=false;
      cancelAnimationFrame(frame);
      io.disconnect(); dimensions.disconnect(); theme.disconnect();
      reduit.removeEventListener("change",demander);
      document.removeEventListener("visibilitychange",rafraichir);window.removeEventListener("scroll",reevaluer);window.removeEventListener("resize",reevaluer);
      canvas.removeEventListener("pointerdown",descendre);
      canvas.removeEventListener("pointermove",bouger);
      canvas.removeEventListener("pointerup",relacher);
      canvas.removeEventListener("pointercancel",relacher);
      canvas.removeEventListener("pointerleave",quitter);
      canvas.removeEventListener("keydown",clavier);
      bouton?.removeEventListener("click",recentrer);
    };
  },[scene,asie,comparaison,infos,autoRotate,decorative,onRegion]);
  return <div ref={cadre} className="ax-recit-globe" aria-hidden={decorative||undefined}>
    <i className="ax-recit-orbite" aria-hidden="true"/>
    <canvas ref={toile} tabIndex={decorative?undefined:0} role={decorative?undefined:"img"} aria-label={NOMS[scene]+" · glissez ou utilisez les flèches pour tourner. Les données détaillées sont disponibles dans les liens de la section."}/>
    <div ref={indication} className="ax-recit-globe-info" hidden><strong/><span/></div>
    {!decorative&&<div className="ax-recit-globe-aide">{!vuesPourInstructions(scene)&&<span>Glisser pour tourner · Survoler ou toucher</span>}<button ref={reset} type="button" aria-label={NOMS[scene]+" : recentrer"}>↺</button></div>}
  </div>;
}
