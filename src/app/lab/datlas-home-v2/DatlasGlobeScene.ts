import type { VuePilotee } from "@/components/globe/InteractiveGlobeIcons";
import { chapters, cities, connections, ease, motion, passage, straits, type Point } from "./config";
import { diameter, geography, project, rad, type View } from "./earth";

export function DatlasGlobeScene(stage: HTMLElement, vue: VuePilotee, gpu: boolean, wake: () => void) {
  const overlay = stage.querySelector<HTMLCanvasElement>("[data-overlay]")!;
  const ctx = overlay.getContext("2d")!;
  const pins = Array.from(stage.querySelectorAll<HTMLElement>("[data-pin]"));
  const field = stage.querySelector<HTMLElement>("[data-field]")!;
  const request = new AbortController();
  let paint: ReturnType<typeof geography> | undefined;
  fetch("/geo/ne_110m_admin_0_countries.geojson", { signal: request.signal })
    .then(res => res.json())
    .then(geo => {
      if (request.signal.aborted) return;
      paint = geography(geo, !gpu);
      wake();
    })
    .catch(() => { /* Le texte et les liens restent disponibles hors ligne. */ });

  function draw(progress: number, index: number, drift: number, pointer: Point, still: boolean) {

    const w = stage.clientWidth, h = stage.clientHeight;
    const mobile = w <= 920 && h >= w;
    const dpr = Math.min(window.devicePixelRatio, mobile ? 1.6 : 1.4, Math.sqrt(3200000 / (w*h)));
    const camera = { ...chapters[0].camera };
    const fixed = still || !gpu;
    for (const chapter of chapters.slice(1)) {
      const t = ease((progress - chapter.start) / (motion.transition * 3) + .5);
      for (const k of Object.keys(camera) as (keyof typeof camera)[]) {
        camera[k] += (chapter.camera[k] - camera[k]) * t;
      }
    }
    if (fixed) Object.assign(camera, chapters[index].camera);
    const layer = (i: number) => fixed ? Number(i === index) :
      ease((progress - chapters[i].start + .012) / .064) *
      (1 - ease((progress - chapters[i+1].start + .05) / .052));
    const sea = layer(3), economy = layer(2), compare = layer(4);
    const intro = 1 - ease((progress - .06) / .095);
    const exit = fixed ? Number(index === chapters.length - 1) : ease((progress - .89) / .08);
    const layout = Math.min(w, 1320);
    const compact = mobile && h < 696;
    const landscape = !mobile && w <= 900 && h <= 560;
    const base = mobile ? Math.min(w * .39, h * (compact ? .145 : .178)) : Math.min(layout * .219, h * (landscape ? .28 : .342));
    const r = base * (1 + (camera.zoom - 1) * (mobile ? .85 : 1));
    const v: View = {
      r,
      cx: w / 2 + (mobile ? 0 : layout * (camera.x - .5)),
      cy: h * (mobile ? .665 - exit * .17 : landscape ? .43 : camera.y),
      lon: (camera.lon + (fixed ? 0 : (drift * intro + drift * exit * .4 + pointer[0]))) * rad,
      lat: (camera.lat + (fixed ? 0 : pointer[1])) * rad,
    };
    vue.lon = v.lon;
    vue.lat = v.lat;
    vue.etiquettes = intro;
    field.style.setProperty("--size", (diameter * base) + "px");
    field.style.setProperty("--scale", String(r/base));
    field.style.setProperty("--x", v.cx + "px");
    field.style.setProperty("--y", v.cy + "px");
    field.style.setProperty("--radius", r + "px");
    field.style.setProperty("--exit", String(exit));
    if (!field.dataset.ready) field.dataset.ready = "true";
    const night = !document.documentElement.dataset.concept;
    const flow = layer(1);
    if (!flow && !sea && !economy && !compare && gpu && overlay.hidden) return;
    overlay.hidden = false;
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    paint?.(ctx, v, economy, compare, night);
    if (!flow && !sea && !economy && !compare && gpu) overlay.hidden = true;
    ctx.strokeStyle = night ? "#decfff" : "#5725d7";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.shadowColor = night ? "#452ab7" : "#fff";
    ctx.shadowBlur = 5;
    if (flow) connections.slice(0, mobile ? 4 : undefined).forEach(([a,b], i) => {
      const start = project(cities[a], v), end = project(cities[b], v);
      if (!start.visible || !end.visible) return;
      const t = ease(flow * 1.4 - i * .06);
      const dx = end.x - start.x, dy = end.y - start.y;
      ctx.globalAlpha = t * .8;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(start.x + (dx/2 + dy*.29)*t, start.y + (dy/2 - dx*.29)*t,
        start.x + t*(dx + .58*dy*(1-t)), start.y + t*(dy - .58*dx*(1-t)));
      ctx.stroke();
    });
    if (sea) {
      ctx.globalAlpha = sea;
      ctx.strokeStyle = night ? "#ffa9cd" : "#c01569";
      ctx.lineWidth = 3;
      ctx.beginPath();
      const last = (passage.length - 1) * sea;
      for (let i=0; i<Math.ceil(last); i++) {
        const a = project(passage[i], v), b = project(passage[i+1], v);
        const t = Math.min(1, last - i);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (b.x-a.x)*t, a.y + (b.y-a.y)*t);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    pins.forEach(pin => {
      const key = pin.dataset.pin!;
      const city = cities[key];
      const pos = project(city ?? straits[key], v);
      const alpha = city ? flow : sea;
      pin.hidden = alpha < .02 || !pos.visible || (mobile && ["Londres","Miami"].includes(key));
      pin.inert = alpha < .35;
      if (!pin.hidden) {
        pin.style.opacity = String(alpha);
        pin.style.transform = "translate3d("+pos.x+"px,"+pos.y+"px,0)";
      }
    });
  }
  return {
    draw,
    dispose() { request.abort(); },
  };
}
