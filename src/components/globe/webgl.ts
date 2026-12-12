let disponible: boolean | undefined;

/** À appeler sur le client avant de charger une scène Three.js. */
export function webglDisponible() {
  if (disponible === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    disponible = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return disponible;
}
