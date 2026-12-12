import { assets, chapters, cities, connections, ease, motion, passage, straits, type Point } from "./config";

const rad = Math.PI / 180;
export type View = {
  w: number; h: number; dpr: number; cx: number; cy: number; r: number;
  lon: number; lat: number; economy: number; compare: number; sea: number;
};

function project([lon, lat]: Point, v: View) {
  const x = (lon * rad - v.lon), y = lat * rad;
  const z = Math.cos(y) * Math.cos(x);
  return {
    x: v.cx + v.r * Math.cos(y) * Math.sin(x),
    y: v.cy - v.r * (Math.sin(y) * Math.cos(v.lat) - z * Math.sin(v.lat)),
    visible: Math.sin(y) * Math.sin(v.lat) + z * Math.cos(v.lat) > .02,
  };
}

// Une vue fixe par chapitre si le GPU manque. L'inverse de project() retrouve
// la longitude et la latitude de chaque pixel sur la face visible de la Terre.
function fallback(map: HTMLImageElement, mask: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const pixels = (image: HTMLImageElement) => {
    canvas.width = 2048;
    canvas.height = 1024;
    ctx.drawImage(image, 0, 0, 2048, 1024);
    return ctx.getImageData(0, 0, 2048, 1024).data;
  };
  const earth = pixels(map), zones = pixels(mask);
  const size = canvas.width = canvas.height = 720;
  let previous = -1;
  return (v: View, index: number, target: CanvasRenderingContext2D) => {
    if (previous !== index) {
      previous = index;
      const frame = ctx.createImageData(size, size);
      const c = Math.cos(v.lat), s = Math.sin(v.lat);
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        const x = i * 2 / size - 1, y = 1 - j * 2 / size;
        const z = Math.sqrt(1 - x * x - y * y);
        if (!Number.isFinite(z)) continue;
        const lon = Math.atan2(x, z * c - y * s) + v.lon;
        const lat = Math.asin(y * c + z * s);
        const u = Math.floor((lon / (2 * Math.PI) + 1.5) * 2048) % 2048;
        const k = 4 * (u + Math.floor((.5 - lat / Math.PI) * 1024) * 2048);
        const a = (j * size + i) * 4;
        const light = Math.max(.26, 1 + .68 * (y - x)) + earth[k] / 255;
        const glow = (1 - z) ** 4 * 120 + .4 * (zones[k] * v.economy + zones[k+1] * v.compare);
        frame.data[a] = earth[k] * light + glow * .3;
        frame.data[a+1] = earth[k+1] * light + glow;
        frame.data[a+2] = earth[k+2] * light + glow * .7;
        frame.data[a+3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
    }
    target.drawImage(canvas, v.cx - v.r, v.cy - v.r, 2 * v.r, 2 * v.r);
  };
}

function loadImage(name: string) {
  const image = new Image();
  image.src = assets + name;
  return image.decode().then(() => image);
}

export function DatlasGlobeScene(stage: HTMLElement, wake: () => void) {
  const [canvas, overlay] = stage.querySelectorAll("canvas");
  const ctx = overlay.getContext("2d")!;
  const pins = Array.from(stage.querySelectorAll<HTMLElement>("[data-pin]"));
  const coords = stage.querySelector<HTMLElement>("[data-coords]")!;
  const field = stage.querySelector<HTMLElement>("[data-field]")!;
  let gpu: ReturnType<typeof import("./earth").createEarth> | undefined;
  let cpu: ReturnType<typeof fallback> | undefined;
  let disposed = false;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const small = stage.clientWidth < 820 || (gl && gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6144);
  const images = Promise.all([
    small ? loadImage("terre-mobile.webp") : loadImage("terre.webp").catch(() => loadImage("terre-mobile.webp")),
    loadImage("zones.png"),
  ]);
  const unavailable = () => {
    if (!disposed) field.dataset.ready = "offline";
  };
  const useFallback = async () => {
    const [map, mask] = await images;
    if (disposed || cpu) return;
    gpu?.dispose();
    gpu = undefined;
    canvas.hidden = true;
    cpu = fallback(map, mask);
    wake();
  };
  if (gl) {
    Promise.all([import("./earth"), images]).then(([module, [map, mask]]) => {
      if (disposed || cpu) return;
      gpu = module.createEarth(canvas, gl, map, mask);
      wake();
    }).catch(useFallback).catch(unavailable);
    canvas.addEventListener("webglcontextlost", useFallback);
  } else void useFallback().catch(unavailable);

  function draw(progress: number, index: number, drift: number, pointer: Point, still: boolean) {
    if (!gpu && !cpu) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    const mobile = w <= 920 && h >= w;
    const dpr = Math.min(window.devicePixelRatio, mobile ? 1.6 : 1.4, Math.sqrt(3200000 / (w*h)));
    const camera = { ...chapters[0].camera };
    const fixed = still || !!cpu;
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
    const r = mobile ? Math.min(w * .43, h * .203) * (1 + (camera.zoom - 1) * .55)
      : Math.min(w * .249, h * .393) * camera.zoom;
    const v: View = {
      w, h, r, dpr, economy, sea, compare,
      cx: w * (mobile ? .5 : camera.x),
      cy: h * (mobile ? .706 - exit * .21 : camera.y),
      lon: (camera.lon + (fixed ? 0 : (drift * intro + drift * exit * .4 + pointer[0]))) * rad,
      lat: (camera.lat + (fixed ? 0 : pointer[1])) * rad,
    };
    stage.style.setProperty("--strait", String(sea));
    field.style.setProperty("--x", v.cx + "px");
    field.style.setProperty("--y", v.cy + "px");
    field.style.setProperty("--radius", r + "px");
    field.style.setProperty("--exit", String(exit));
    if (!field.dataset.ready) field.dataset.ready = "true";
    const coordinates = Math.abs(v.lat/rad).toFixed(1) + "° N  " + Math.abs(v.lon/rad).toFixed(1) + (v.lon < 0 ? "° O" : "° E");
    if (coords.textContent !== coordinates) coords.textContent = coordinates;
    gpu?.draw(v);
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    cpu?.(v, index, ctx);

    const flow = layer(1);
    ctx.strokeStyle = "#a3ffda";
    ctx.lineWidth = 1.1;
    ctx.lineCap = "round";
    ctx.shadowColor = "#6efdb7";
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
      ctx.lineWidth = 2;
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
    animated: () => !!gpu,
    dispose() {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", useFallback);
      gpu?.dispose();
    },
  };
}
