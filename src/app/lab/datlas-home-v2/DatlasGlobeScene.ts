import type { VuePilotee } from "@/components/globe/InteractiveGlobeIcons";
import { arrivee, chapters, cities, connections, ease, passage, presence, straits, type Relief, type Point, type Comparaison, type PaysCompare } from "./config";
import { carteRelief } from "./relief";
import { diameter, geography, project, rad, type View } from "./earth";

const etape = (step: typeof chapters[number]["step"]) => chapters.findIndex(c => c.step === step);
const flowIndex = etape("flow"), seaIndex = etape("sea"), economyIndex = etape("economy");
const compareIndex = etape("compare"), figuresIndex = etape("figures"), articlesIndex = etape("articles");
const rankingIndex = etape("ranking");

export function DatlasGlobeScene(stage: HTMLElement, vue: VuePilotee, gpu: boolean, wake: () => void, relief: Relief[], paysComparables: PaysCompare[]) {
  const overlay = stage.querySelector<HTMLCanvasElement>("[data-overlay]")!;
  const ctx = overlay.getContext("2d")!;
  const pins = Array.from(stage.querySelectorAll<HTMLElement>("[data-pin]"));
  const field = stage.querySelector<HTMLElement>("[data-field]")!;
  const request = new AbortController();
  let relief3D: ReturnType<typeof carteRelief> | undefined;
  let paint: ReturnType<typeof geography> | undefined;
  fetch("/geo/ne_110m_admin_0_countries.geojson", { signal: request.signal })
    .then(res => res.json())
    .then(geo => {
      if (request.signal.aborted) return;
      relief3D = carteRelief(geo, relief, paysComparables);
      paint = geography(geo, !gpu);
      wake();
    })
    .catch(() => { /* Le texte et les liens restent disponibles hors ligne. */ });

  const vues = new Map(paysComparables.map(p => [p.nom, p.centre]));
  const defaut: Point = [chapters[compareIndex].camera.lon, chapters[compareIndex].camera.lat];
  const nomsGeo = new Map(paysComparables.map(p => [p.nom, p.geo]));
  let selectionGeo = new Set<string>();
  let origine = defaut, position = defaut, revision = -1;
  const longitudeVers = (a: number, b: number) => (((b - a + 180) % 360 + 360) % 360) - 180;

  function draw(progress: number, drift: number, pointer: Point, still: boolean, reveal: number, choix: Comparaison, focus: number, deploiement: number) {

    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const mobile = w <= 920 && h >= w;
    const dpr = Math.min(window.devicePixelRatio, mobile ? 1.6 : 1.4, Math.sqrt(3200000 / (w*h)));
    const camera = { ...chapters[0].camera };
    for (let i = 1; i < chapters.length; i++) {
      const t = arrivee(progress, i);
      if (!t) break;
      for (const k of Object.keys(camera) as (keyof typeof camera)[]) {
        camera[k] += (chapters[i].camera[k] - camera[k]) * t;
      }
    }
    const layer = (i: number) => presence(progress, i);
    const sea = layer(seaIndex), economy = layer(economyIndex), compare = layer(compareIndex);
    if (revision !== choix.version) {
      origine = position;
      selectionGeo = new Set(choix.selection.map(n => nomsGeo.get(n) ?? n));
      revision = choix.version;
    }
    const cible = choix.cible ? vues.get(choix.cible) ?? defaut : defaut;
    const t = ease(focus);
    position = [origine[0] + longitudeVers(origine[0], cible[0]) * t, origine[1] + (cible[1] - origine[1]) * t];
    camera.lon += longitudeVers(defaut[0], position[0]) * compare;
    camera.lat += (position[1] - defaut[1]) * compare;
    const intro = layer(0);
    const exit = layer(chapters.length - 1);
    const figures = layer(figuresIndex), articles = layer(articlesIndex), ranking = layer(rankingIndex);
    const centre = figures + articles + ranking + exit;
    const layout = Math.min(w, 1320);
    const compact = mobile && h < 696;
    const landscape = !mobile && w <= 900 && h <= 560;
    const base = mobile ? Math.min(w * .39, h * (compact ? .145 : .178)) : Math.min(layout * .219, h * (landscape ? .28 : .342));
    const r = base * (1 + (camera.zoom - 1) * (mobile ? .85 : 1)) * (mobile ? 1 - intro * .09 : 1);
    const v: View = {
      r,
      cx: w / 2 + (mobile ? 0 : layout * (camera.x - .5)),
      cy: h * (mobile ? .665 - centre * .20 + intro * (compact ? .020 : .036) + compare * .105 : landscape ? .43 + economy * .103 : camera.y),
      lon: (camera.lon + (still ? 0 : (drift * intro + drift * exit * .4 + pointer[0]))) * rad,
      lat: (camera.lat + (still ? 0 : pointer[1])) * rad,
    };
    vue.lon = v.lon;
    vue.lat = v.lat;
    vue.etiquettes = intro;
    // L’orbite et les couvertures naissent à la position exacte du globe, y compris en portrait.
    if (figures || articles) {
      stage.style.setProperty("--dx", (v.cx - w / 2) + "px");
      const destination = mobile ? .465 : landscape ? .43 : chapters[figures ? figuresIndex : articlesIndex].camera.y;
      stage.style.setProperty("--dy", (v.cy - h * destination) + "px");
    }
    field.style.setProperty("--intro", String(intro));
    field.style.setProperty("--size", (diameter * base) + "px");
    field.style.setProperty("--scale", String(r/base));
    field.style.setProperty("--x", v.cx + "px");
    field.style.setProperty("--y", v.cy + "px");
    field.style.setProperty("--radius", r + "px");
    field.style.opacity = String(1 - .12 * exit - .82 * figures - .89 * articles - .90 * ranking);
    stage.style.setProperty("--hot", String(economy));
    stage.style.setProperty("--halo-x", v.cx + "px");
    stage.style.setProperty("--halo-y", v.cy + "px");
    stage.style.setProperty("--halo-r", v.r + "px");
    if (!field.dataset.ready) field.dataset.ready = "true";
    const night = !document.documentElement.dataset.concept;
    const flow = layer(flowIndex);
    if (!flow && !sea && !economy && !compare && gpu && overlay.hidden) return;
    overlay.hidden = false;
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    paint?.(ctx, v, economy * .22, compare * .22, night, selectionGeo);
    relief3D?.(ctx, v, economy, compare, night, reveal, choix, deploiement);
    if (!flow && !sea && !economy && !compare && gpu) overlay.hidden = true;
    ctx.strokeStyle = night ? "#decfff" : "#5725d7";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.shadowColor = night ? "#452ab7" : "#fff";
    ctx.shadowBlur = still ? 0 : 4;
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
