import * as THREE from "three";
import type { View } from "./DatlasGlobeScene";

// Projection orthographique partagée avec les repères HTML. Les textures
// contiennent des couleurs d'affichage, y compris les lumières nocturnes.
export function createEarth(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, map: HTMLImageElement, mask: HTMLImageElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  camera.position.z = 3;
  const textures = [map, mask].map(image => {
    const texture = new THREE.Texture(image);
    texture.wrapS = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  });
  const uniforms = {
    atlas: { value: textures[0] }, zones: { value: textures[1] },
    highlights: { value: new THREE.Vector2() }, contrast: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 coord;
      varying vec3 direction;
      void main() {
        coord = uv;
        direction = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec3 direction;
      uniform sampler2D atlas, zones;
      uniform vec2 highlights;
      uniform float contrast;
      void main() {
        vec3 n = normalize(direction);
        float edge = 1. - max(0., n.z);
        float sun = smoothstep(-.76, .9, dot(n, vec3(-.69,.75,.19)));
        vec3 earth = texture2D(atlas, coord).rgb;
        float lights = smoothstep(.1,.66,earth.r);
        vec3 color = earth * mix(.2,1.52,sun);
        color += lights * vec3(1.,.94,.76) * (.93 - .58*sun);
        color += dot(texture2D(zones, coord).rg, highlights) * vec3(.12,.44,.29);
        vec2 degrees = coord * vec2(24.,12.);
        vec2 grid = abs(fract(degrees + .5)-.5) / max(fwidth(degrees),vec2(.0001));
        color += vec3(.16,.29,.26) * (1.-smoothstep(.0,.85,min(grid.x,grid.y))) * .36;
        color *= 1. + contrast * .32;
        color += vec3(.12,.54,.39) * pow(edge, 2.8) * (sun+.12);
        color += vec3(.57,1.,.79) * pow(edge, 13.) * (sun+.18);
        gl_FragColor = vec4(color,1.);
      }`,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 104), material);
  scene.add(sphere);
  return {
    draw(v: View) {
      if (canvas.width !== Math.round(v.w * v.dpr) || canvas.height !== Math.round(v.h * v.dpr)) {
        renderer.setSize(Math.round(v.w * v.dpr), Math.round(v.h * v.dpr), false);
      }
      camera.zoom = v.r;
      camera.left = -v.w / 2;
      camera.right = v.w / 2;
      camera.top = v.h / 2;
      camera.bottom = -v.h / 2;
      camera.position.x = (v.w / 2 - v.cx) / v.r;
      camera.position.y = (v.cy - v.h / 2) / v.r;
      camera.updateProjectionMatrix();
      sphere.rotation.set(v.lat, -Math.PI / 2 - v.lon, 0, "XYZ");
      uniforms.highlights.value.set(v.economy, v.compare);
      uniforms.contrast.value = v.sea;
      renderer.render(scene, camera);
    },
    dispose() {
      sphere.geometry.dispose();
      material.dispose();
      textures.forEach(texture => texture.dispose());
      renderer.dispose();
    },
  };
}
