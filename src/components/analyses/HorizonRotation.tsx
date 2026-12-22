"use client";

import { useEffect, useRef } from "react";

/* The decorative horizon uses the same orthographic projection and palette
   as the static images. Longitude alone changes, so the planet's silhouette,
   atmosphere and title never move with the rotation. The Canvas renderer
   works on devices without WebGL, and only paints the visible upper cap. */
const W=2048, H=1024, RAD=Math.PI/180, LAT=-9*RAD;
const clamp=(x:number,min=0,max=1)=>Math.min(max,Math.max(min,x));
const loadTexture=async(url:string)=>{
  const im=new Image();im.src=url;await im.decode();
  const c=document.createElement("canvas");c.width=W;c.height=H;
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas indisponible");
  ctx.drawImage(im,0,0,W,H);const data=ctx.getImageData(0,0,W,H).data;
  return data;
};

type Projection={out:ImageData;u:Float32Array;row:Uint32Array;dFactor:Float32Array;nFactor:Float32Array;dAdd:Float32Array;nAdd:Float32Array;alpha:Uint8Array};
function projector(ctx:CanvasRenderingContext2D,w:number,h:number):Projection {
  const out=ctx.createImageData(w,h), n=w*h;
  const u=new Float32Array(n),row=new Uint32Array(n),dFactor=new Float32Array(n),nFactor=new Float32Array(n),dAdd=new Float32Array(n*3),nAdd=new Float32Array(n*3),alpha=new Uint8Array(n);
  u.fill(-1);
  const R=w*770/1600, cy=w*.5, cx=w*.5, cos=Math.cos(LAT),sin=Math.sin(LAT), invR=1/R;
  for(let py=0,p=0;py<h;py++){
    const y=(cy-py)*invR;
    for(let px=0;px<w;px++,p++){
      const x=(px-cx)*invR,rho=Math.hypot(x,y),z=Math.sqrt(Math.max(0,1-rho*rho));
      const mask=clamp((1-rho)*R+.75),outer=rho>=1?Math.exp(-(rho-1)*R/8.5)*clamp((rho-1)*R+1)*.52:0;
      const a=clamp(mask+outer);if(a<.006)continue;
      alpha[p]=Math.round(a*255);
      if(mask===0){
        dAdd[p*3]=.52*255;dAdd[p*3+1]=.72*255;dAdd[p*3+2]=255;
        nAdd[p*3]=.32*255;nAdd[p*3+1]=.56*255;nAdd[p*3+2]=255;continue;
      }
      const lat=Math.asin(clamp(y*cos+z*sin,-1,1)),lon=Math.atan2(x,z*cos-y*sin);
      u[p]=((lon/(2*Math.PI)+.5)*W+W)%W;
      row[p]=Math.min(H-1,Math.max(0,Math.round((.5-lat/Math.PI)*(H-1))))*W;
      const beam=clamp(-.32*x+.52*y+.79*z),limb=(1-z)**3,edge=Math.exp(-Math.max(1-rho,0)*R/3.)*mask;
      const de=edge*.56,ne=edge*.8;
      dFactor[p]=(.74+.26*beam)*(1-de);nFactor[p]=(.83+.27*beam)*(1-ne);
      dAdd[p*3]=255*(limb*.07*(1-de)+.52*de);dAdd[p*3+1]=255*(limb*.12*(1-de)+.72*de);dAdd[p*3+2]=255*(limb*.17*(1-de)+de);
      nAdd[p*3]=255*(limb*.055*(1-ne)+.32*ne);nAdd[p*3+1]=255*(limb*.10*(1-ne)+.56*ne);nAdd[p*3+2]=255*(limb*.21*(1-ne)+ne);
    }
  }
  return {out,u,row,dFactor,nFactor,dAdd,nAdd,alpha};
}
function render(ctx:CanvasRenderingContext2D,m:Projection,day:Uint8ClampedArray,night:Uint8ClampedArray,angle:number,amount:number){
  const {out,u,row,dFactor,nFactor,dAdd,nAdd,alpha}=m, pixels=out.data;
  const shift=angle/360*W, mix=clamp(amount),both=mix>0&&mix<1,one=mix>=.5?night:day, factor=mix>=.5?nFactor:dFactor,add=mix>=.5?nAdd:dAdd;
  for(let p=0,k=0,j=0;p<u.length;p++,k+=4,j+=3){
    const a=alpha[p];if(a===0)continue;pixels[k+3]=a;
    if(u[p]<0){for(let c=0;c<3;c++)pixels[k+c]=dAdd[j+c]*(1-mix)+nAdd[j+c]*mix;continue;}
    const xx=u[p]+shift,x0=Math.floor(xx),f=xx-x0;
    const s=(row[p]+(x0&(W-1)))*4,t=(row[p]+((x0+1)&(W-1)))*4;
    if(both){for(let c=0;c<3;c++){
      const dr=(day[s+c]+(day[t+c]-day[s+c])*f)*dFactor[p]+dAdd[j+c];
      const nr=(night[s+c]+(night[t+c]-night[s+c])*f)*nFactor[p]+nAdd[j+c];
      pixels[k+c]=dr*(1-mix)+nr*mix;
    }}else{for(let c=0;c<3;c++)pixels[k+c]=(one[s+c]+(one[t+c]-one[s+c])*f)*factor[p]+add[j+c];}
  }
  ctx.putImageData(out,0,0);
}

export function HorizonRotation(){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=canvasRef.current, host=canvas?.parentElement, horizon=host?.parentElement;
    if(!canvas||!host||!horizon)return;
    const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const isNight=()=>document.documentElement.dataset.concept!=="clair";
    let theme=isNight()?1:0, target=theme, startTheme=theme, themeAt=0;
    let active=true,loading=false,failed=false,visible=false,raf=0,last=0,angle=19,projection:Projection|null=null;
    let maps: [Uint8ClampedArray,Uint8ClampedArray]|null=null;
    const canAnimate=()=>visible&&!document.hidden&&!reduced.matches&&Number(horizon.style.getPropertyValue("--horizon-opacity")||"1")>.025;
    const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
    const schedule=()=>{if(active&&maps&&projection&&canAnimate()&&!raf)raf=requestAnimationFrame(tick);};
    const size=()=>{
      if(!canvas||!host||!horizon||!ctx)return;
      const width=host.clientWidth;
      // Only the cap above the section's clipping edge needs rasterising.
      const cap=Math.min(host.clientHeight,horizon.clientHeight-host.offsetTop);
      if(width<=0||cap<=0)return;
      const max=window.innerWidth<650?740:1220;
      const w=Math.min(max,Math.max(320,Math.round(width))),h=Math.max(1,Math.ceil(cap/width*w));
      if(canvas.width===w&&canvas.height===h&&projection)return;
      canvas.width=w;canvas.height=h;projection=projector(ctx,w,h);
      if(maps)render(ctx,projection,maps[0],maps[1],angle,theme);
    };
    function tick(now:number){
      raf=0;if(!active||!maps||!projection||!canAnimate()){last=0;return;}
      if(last&&now-last<32){schedule();return;}
      const dt=last?Math.min(100,now-last):0;last=now;
      angle=(angle+dt*360/105000)%360;
      if(theme!==target){const t=clamp((now-themeAt)/550);theme=startTheme+(target-startTheme)*(t*t*(3-2*t));if(t===1)theme=target;}
      render(ctx!,projection,maps[0],maps[1],angle,theme);
      canvas!.dataset.angle=angle.toFixed(3);host!.dataset.rotation="active";schedule();
    }
    function begin(){
      if(!active||!canAnimate())return;
      if(!maps&&!loading&&!failed){loading=true;
        Promise.all([loadTexture("/accueil/rotation-jour.webp"),loadTexture("/accueil/rotation-nuit.webp")]).then(result=>{
          if(!active)return;maps=result;theme=target=isNight()?1:0;size();schedule();
        }).catch(()=>{failed=true;/* The high-resolution static horizon remains visible. */}).finally(()=>{loading=false;});
      }else schedule();
    }
    function sync(){
      if(canAnimate())begin();else stop();
      if(reduced.matches)delete host!.dataset.rotation;
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:.01});observer.observe(host);
    const dimensions=new ResizeObserver(()=>{if(maps)size();sync();});dimensions.observe(host);
    const mutation=new MutationObserver(()=>{target=isNight()?1:0;startTheme=theme;themeAt=performance.now();sync();});mutation.observe(document.documentElement,{attributes:true,attributeFilter:["data-concept"]});
    const scroll=()=>{if(canAnimate())begin();else stop();};
    const fade=new MutationObserver(sync);fade.observe(horizon,{attributes:true,attributeFilter:["style"]});
    window.addEventListener("scroll",scroll,{passive:true});document.addEventListener("visibilitychange",sync);reduced.addEventListener("change",sync);
    return ()=>{active=false;stop();observer.disconnect();dimensions.disconnect();mutation.disconnect();fade.disconnect();window.removeEventListener("scroll",scroll);document.removeEventListener("visibilitychange",sync);reduced.removeEventListener("change",sync);delete host.dataset.rotation;};
  },[]);
  return <canvas className="ax-recit-hero-rotation" ref={canvasRef} aria-hidden="true"/>;
}
