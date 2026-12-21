import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import type * as GeoJSON from "geojson";
import { lirePays, paysEn } from "../../src/components/explorer/geo-pays";
import { CENTRE_CARTE, HAUTEUR_CARTE, LARGEUR_CARTE, cadreCarte, deltaHorizontal, latVersY, lonVersX, modulo, projeterAnneau, xVersLon, yVersLat, zoomCarte } from "../../src/components/explorer/projection-carte";

const geo = JSON.parse(readFileSync("public/geo/ne_50m_countries.simplified.geojson", "utf8")) as GeoJSON.FeatureCollection;
const pays = lirePays(geo);
const sousLaCarte = (lon: number, lat: number, tour = 0) =>
  paysEn(pays, yVersLat(latVersY(lat)), xVersLon(modulo(lonVersX(lon)+tour*LARGEUR_CARTE,LARGEUR_CARTE)));

assert.equal(sousLaCarte(2.35,48.86),"France");
assert.equal(sousLaCarte(-12,46),null);
assert.equal(sousLaCarte(28.3,-29.5),"Lesotho"); // Enclave : le trou de l’Afrique du Sud n’est pas cliquable.
assert.equal(sousLaCarte(26.87,-28.42),"South Africa");
assert.equal(sousLaCarte(2.35,48.86,-1),"France");
assert.equal(sousLaCarte(2.35,48.86,1),"France");
for (const lat of [-90,-85,-60,-30,0,45,75,90]) assert.ok(Math.abs(lat-yVersLat(latVersY(lat)))<1e-6);
assert.equal(latVersY(-90), HAUTEUR_CARTE);
assert.equal(latVersY(90), 0);
assert.ok(Math.abs(deltaHorizontal(lonVersX(-179),lonVersX(179))-4)<1e-9);
const aire = (r: number[][]) => {
  const boucle = projeterAnneau(r);
  return Math.abs(boucle.slice(1).reduce((a,p,i)=>a+boucle[i][0]*p[1]-p[0]*boucle[i][1],0))/2;
};
const geographie = (nom: string) => {
  const p = pays.find(p => p.nom===nom)!;
  return p.polys.reduce((total, polygone) => total + aire(polygone[0]) - polygone.slice(1).reduce((s,r)=>s+aire(r),0),0);
};
// Le Canada est désormais ~16 % plus grand que le Brésil, et non 2,4 fois.
assert.ok(Math.abs(geographie("Canada")/geographie("Brazil")-1.16)<.04);
const dimensions = {w:660,h:603};
const x=.69, y=.55;
const ancienne = cadreCarte(dimensions,CENTRE_CARTE.zoom);
const rapprochee = zoomCarte(CENTRE_CARTE,dimensions,.70,x,y);
const nouvelle = cadreCarte(dimensions,rapprochee.zoom);
assert.ok(Math.abs(deltaHorizontal(CENTRE_CARTE.x+(x-.5)*ancienne.w, rapprochee.x+(x-.5)*nouvelle.w))<1e-9);
assert.ok(Math.abs((CENTRE_CARTE.y+(y-.5)*ancienne.h)-(rapprochee.y+(y-.5)*nouvelle.h))<1e-9);
console.log("Polygones, enclave, océan, bouclage, superficies relatives et ancre molette validés.");
