import * as THREE from "three";
import type * as GeoJSON from "geojson";
import type { Coloration } from "./GlobeExplorer";
import { COUCHE, type Repere } from "@/data/explorer/couches";
import { LARGEUR_CARTE, HAUTEUR_CARTE, K_EGAL, ECHELLE_EGAL, POLY_EGAL, LIGNES_GRILLE, cadreCarte, projeterAnneau, segmentsLien, type CameraCarte, type TailleCarte } from "./projection-carte";

import { TEINTE_NUIT, OPACITE_DONNEE, bordGlobe, voileChoix } from "./matiere-globe";

const [a, b, c, d] = POLY_EGAL;
const projectionGLSL = `
vec2 planGeographique(vec2 ll) {
  float t = asin(${K_EGAL.toFixed(12)} * sin(ll.y));
  float t2 = t*t, t6 = t2*t2*t2;
  float y = t * (${a} + (${b})*t2 + t6*(${c}+${d}*t2));
  float deriv = ${a} + (3.*(${b}))*t2 + t6*(7.*${c}+9.*${d}*t2);
  return vec2(${LARGEUR_CARTE / 2}. + ${ECHELLE_EGAL.toFixed(12)} * ll.x * cos(t) / (${K_EGAL.toFixed(12)} * deriv),
              ${(HAUTEUR_CARTE / 2).toFixed(12)} - ${ECHELLE_EGAL.toFixed(12)} * y);
}
`;

const VS = `
${projectionGLSL}
uniform mat4 uPhoto;
uniform vec4 uCadre;
uniform float uOuverture, uDpi;
varying vec2 vMonde;
#ifdef LIENS
attribute float altitude;
#endif
#ifdef REPERES
attribute vec3 teinte;
attribute float taille;
varying vec3 vTeinte;
#endif

void main() {
  // A vertex remains attached to a geographic coordinate during the whole animation.
  // The cut is the same antimeridian as in the final world map.
  vec2 monde = uv;
  vMonde = monde;
  float lon = (monde.x - .5) * 6.28318530718;
  float lat = (monde.y - .5) * 3.14159265359;
  float r = 1.;
  #ifdef LIENS
    r += altitude;
  #endif
  #ifdef REPERES
    r = 1.075;
    vTeinte = teinte;
    gl_PointSize = taille * uDpi;
  #endif
  vec3 sph = vec3(cos(lon) * cos(lat), sin(lat), -sin(lon) * cos(lat)) * r;
  vec4 globe = uPhoto * vec4(sph, 1.);
  // The outer strips catch up after the front has started opening. Curvature
  // is carried by the vertices and depth, never by opacity or layer scaling.
  float bord = abs(uv.x * 2. - 1.);
  float t = clamp(uOuverture - .16 * bord * sin(3.14159265 * uOuverture), 0., 1.);
  vec2 carte = planGeographique(vec2(lon,lat));
  vec2 plan = vec2((carte.x-uCadre.z)*2./uCadre.x,(uCadre.w-carte.y)*2./uCadre.y);
  vec3 plat = vec3(plan, .20);
  #if defined(REPERES) || defined(LIENS)
    plat.z = .18;
  #endif
  vec3 ndc = mix(globe.xyz / max(.05, globe.w), plat, t);
  float perspect = mix(globe.w, 1., t);
  gl_Position = vec4(ndc * perspect, perspect);
}`;
const FS = `
${projectionGLSL}
uniform sampler2D uRelief, uPays, uPlan;
uniform float uOuverture;
uniform vec3 uNuit;
varying vec2 vMonde;
#ifdef REPERES
varying vec3 vTeinte;
#endif

void main() {
  #ifdef REPERES
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    gl_FragColor = vec4(mix(vTeinte, vec3(1.), smoothstep(.34,.48,d)), 1.);
  #elif defined(LIENS)
    gl_FragColor = vec4(.32,.16,.80,1.);
  #else
    vec2 uv = clamp(vMonde, 0., 1.);
    vec3 relief = texture2D(uRelief, uv).rgb * uNuit;
    vec4 pays = texture2D(uPays, uv);
    vec3 courant = mix(relief, pays.rgb, pays.a);
    // Le relief reste le même à chaque sommet. Seuls ses traits/voiles
    // deviennent ceux de la carte SVG à l'arrivée, composés comme en 2D.
    vec2 p = planGeographique((vMonde-.5)*vec2(6.28318530718,3.14159265359));
    vec2 uvPlan = vec2(p.x/${LARGEUR_CARTE}., 1.-p.y/${HAUTEUR_CARTE.toFixed(12)});
    vec4 calque = texture2D(uPlan, uvPlan);
    vec3 reliefSRGB = sRGBTransferOETF(vec4(relief,1.)).rgb;
    vec3 calqueSRGB = sRGBTransferOETF(vec4(calque.rgb,1.)).rgb;
    vec3 plat = sRGBTransferEOTF(vec4(mix(reliefSRGB,calqueSRGB,calque.a),1.)).rgb;
    gl_FragColor = vec4(mix(courant, plat, smoothstep(.50,1.,uOuverture)), 1.);
  #endif
  #include <colorspace_fragment>
}`;

function depliantSurface() {
  // A rectangular mesh includes both poles and an explicit antimeridian cut.
  // Its vertices are projected in the shader on both surfaces from their shared lon/lat.
  return new THREE.PlaneGeometry(1, 1, 144, 72);
}

function dessinerCalque(toile: HTMLCanvasElement, geo: GeoJSON.FeatureCollection, couleur: Coloration[], selection: string[], nuit: boolean) {
  const c = toile.getContext("2d");
  if (!c) return;
  const bord = bordGlobe(nuit), voile = voileChoix(nuit);
  const W = toile.width, H = toile.height;
  const parNom = new Map(couleur.map(x => [x.nom, x]));
  const contours = new Set(selection);
  c.clearRect(0, 0, W, H);
  c.strokeStyle = bord.couleur;
  c.globalAlpha = .12;
  c.lineWidth = 1;
  c.beginPath();
  for (const ligne of LIGNES_GRILLE) ligne.forEach(([x,y],i) =>
    i ? c.lineTo(x/LARGEUR_CARTE*W,y/HAUTEUR_CARTE*H) : c.moveTo(x/LARGEUR_CARTE*W,y/HAUTEUR_CARTE*H));
  c.stroke();
  c.globalAlpha = 1;
  for (const f of geo.features) {
    if (!f.geometry) continue;
    const g = f.geometry;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    if (!polys.length) continue;
    const nom = f.properties?.name;
    const col = parNom.get(nom);
    c.beginPath();
    for (const poly of polys) for (const ring of poly) {
      projeterAnneau(ring).forEach(([px, py], index) => {
        const x = px / LARGEUR_CARTE * W;
        const y = py / HAUTEUR_CARTE * H;
        if (!index) c.moveTo(x, y); else c.lineTo(x, y);
      });
      c.closePath();
    }
    if (col) {
      c.globalAlpha = col.opacite ?? OPACITE_DONNEE;
      c.fillStyle = col.couleur;
      c.fill("evenodd");
      c.globalAlpha = 1;
    } else if (!couleur.length && contours.has(nom)) {
      c.fillStyle = `rgba(${voile.rgb},${voile.opacite})`;
      c.fill("evenodd");
    }
    c.lineWidth = contours.has(nom) ? 2.1 : 0.8;
    c.strokeStyle = contours.has(nom) ? bord.selection : bord.couleur;
    c.globalAlpha = contours.has(nom) ? 1 : bord.opacite;
    c.stroke();
    c.globalAlpha = 1;
  }
}

export function creerMorphCarte(renderer: THREE.WebGLRenderer, source: { map: THREE.Texture; voile: THREE.Texture }) {
  const scene = new THREE.Scene();
  const vue = new THREE.Camera(); // The shader supplies clip coordinates for both endpoints.
  const toile = document.createElement("canvas");
  toile.width = 2048;
  toile.height = 1024;
  const texture = new THREE.CanvasTexture(toile);
  texture.colorSpace = THREE.SRGBColorSpace;
  const uniforms = {
    uPhoto: { value: new THREE.Matrix4() },
    uCadre: { value: new THREE.Vector4() },
    uOuverture: { value: 0 },
    uDpi: { value: renderer.getPixelRatio() },
    uNuit: { value: new THREE.Color() },
    uRelief: { value: source.map },
    uPays: { value: source.voile },
    uPlan: { value: texture },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
  const matPoints = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, defines: { REPERES: "" } });
  const plaque = new THREE.Mesh(depliantSurface(), mat);
  plaque.frustumCulled = false;
  scene.add(plaque);
  const matLiens = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, defines: { LIENS: "" } });
  const traits = new THREE.LineSegments(new THREE.BufferGeometry(), matLiens);
  traits.frustumCulled = false;
  traits.renderOrder = 1;
  scene.add(traits);
  const dots = new THREE.Points(new THREE.BufferGeometry(), matPoints);
  dots.frustumCulled = false;
  dots.renderOrder = 2;
  scene.add(dots);
  function preparer(d: { geo: GeoJSON.FeatureCollection; colorations: Coloration[]; contours: string[]; reperes: Repere[]; choisi?: string | null; arcsLL?: [number, number, number, number][]; nuit: boolean; map: THREE.Texture }) {
    uniforms.uRelief.value = d.map;
    uniforms.uNuit.value.set(d.nuit ? TEINTE_NUIT : "#ffffff");
    dessinerCalque(toile, d.geo, d.colorations, d.contours, d.nuit);
    texture.needsUpdate = true;
    const zero = new Float32Array(d.reperes.length * 3);
    const uv = new Float32Array(d.reperes.length * 2);
    const couleurs = new Float32Array(d.reperes.length * 3);
    const tailles = new Float32Array(d.reperes.length);
    const c = new THREE.Color();
    d.reperes.forEach((r, i) => {
      uv.set([(r.lon + 180) / 360, (r.lat + 90) / 180], i * 2);
      c.set(r.couleur ?? COUCHE[r.couche].couleur);
      couleurs.set(c.toArray(), i * 3);
      tailles[i] = r.id === d.choisi ? 15 : 8;
    });
    dots.geometry.dispose();
    dots.geometry = new THREE.BufferGeometry();
    dots.geometry.setAttribute("position", new THREE.BufferAttribute(zero, 3));
    dots.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    dots.geometry.setAttribute("teinte", new THREE.BufferAttribute(couleurs, 3));
    dots.geometry.setAttribute("taille", new THREE.BufferAttribute(tailles, 1));
    const ll: number[] = [];
    const hh: number[] = [];
    for (const [latA, lonA, latB, lonB] of d.arcsLL ?? []) {
      for (const troncon of segmentsLien(latA, lonA, latB, lonB)) {
        for (let i=1; i<troncon.length; ++i) {
          for (const [lon,lat,z] of [troncon[i-1],troncon[i]]) {
            ll.push((lon+180)/360,(lat+90)/180);
            hh.push(z);
          }
        }
      }
    }
    traits.geometry.dispose();
    traits.geometry = new THREE.BufferGeometry();
    traits.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(hh.length * 3), 3));
    traits.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(ll, 2));
    traits.geometry.setAttribute("altitude", new THREE.Float32BufferAttribute(hh, 1));
  }
  return {
    preparer,
    dessiner(p: number, photo: THREE.Matrix4, centre: CameraCarte, taille: TailleCarte, carte: THREE.Texture) {
      const cadre = cadreCarte(taille, centre.zoom);
      uniforms.uOuverture.value = p;
      uniforms.uPhoto.value.copy(photo);
      uniforms.uRelief.value = carte;
      uniforms.uCadre.value.set(cadre.w, cadre.h, centre.x, centre.y);
      renderer.render(scene, vue);
    },
    detruire() {
      texture.dispose();
      plaque.geometry.dispose();
      dots.geometry.dispose();
      traits.geometry.dispose();
      mat.dispose();
      matPoints.dispose();
      matLiens.dispose();
    },
  };
}
