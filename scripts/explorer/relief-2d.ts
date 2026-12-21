/** Génère la vue Equal Earth à partir du même relief 4K que le globe.
 * À la racine du dépôt : node --import tsx scripts/explorer/relief-2d.ts
 * L'attribution du relief reste celle documentée dans scripts/explorer/relief.js.
 */
import sharp from "sharp";
import { borne, inverser, LARGEUR_CARTE, HAUTEUR_CARTE } from "../../src/components/explorer/projection-carte";

async function produire() {
  const { data, info } = await sharp("public/explorer/relief-4k.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const largeur = 2048, hauteur = Math.round(largeur * HAUTEUR_CARTE / LARGEUR_CARTE);
  const projection = Buffer.alloc(largeur * hauteur * 3);
  for (let y = 0; y < hauteur; ++y) {
    const latitudeY = (y + .5) / hauteur * HAUTEUR_CARTE;
    // À latitude constante, la longitude est linéaire en x dans Equal Earth.
    const gauche = inverser(0, latitudeY);
    const droite = inverser(LARGEUR_CARTE, latitudeY);
    const v = borne((90 - gauche.lat) / 180 * info.height - .5, 0, info.height - 1);
    const y0 = Math.floor(v), y1 = Math.min(info.height - 1, y0 + 1), dy = v - y0;
    for (let x = 0; x < largeur; ++x) {
      const lon = gauche.lon + (droite.lon - gauche.lon) * (x + .5) / largeur;
      // Prolonge la couleur du méridien jusqu'au masque SVG, sans liseré artificiel.
      const u = borne((lon + 180) / 360 * info.width - .5, 0, info.width - 1);
      const x0 = Math.floor(u), x1 = Math.min(info.width - 1, x0 + 1), dx = u - x0;
      for (let c = 0; c < 3; ++c) {
        const a = data[(y0 * info.width + x0) * 3 + c] * (1 - dx) + data[(y0 * info.width + x1) * 3 + c] * dx;
        const b = data[(y1 * info.width + x0) * 3 + c] * (1 - dx) + data[(y1 * info.width + x1) * 3 + c] * dx;
        projection[(y * largeur + x) * 3 + c] = Math.round(a * (1 - dy) + b * dy);
      }
    }
  }
  await sharp(projection, { raw: { width: largeur, height: hauteur, channels: 3 } })
    .webp({ quality: 85, effort: 6 }).toFile("public/explorer/relief-2d.webp");
}
void produire().catch(error => { console.error(error); process.exitCode = 1; });
