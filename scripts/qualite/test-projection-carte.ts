import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import type * as GeoJSON from "geojson";
import { lirePays, paysEn } from "../../src/components/explorer/geo-pays";
import { CENTRE_CARTE, HAUTEUR_CARTE, LARGEUR_CARTE, cadreCarte, encadrerCarte, inverser, projeter, projeterAnneau, segmentsLien, zoomCarte } from "../../src/components/explorer/projection-carte";

const geo = JSON.parse(readFileSync("public/geo/ne_50m_countries.simplified.geojson", "utf8")) as GeoJSON.FeatureCollection;
const pays = lirePays(geo);
const sousLaCarte = (lon: number, lat: number) => {
  const g = inverser(...projeter(lon,lat));
  return paysEn(pays, g.lat, g.lon);
};

assert.equal(sousLaCarte(2.35,48.86),"France");
assert.equal(sousLaCarte(-12,46),null);
assert.equal(sousLaCarte(28.3,-29.5),"Lesotho");
assert.equal(sousLaCarte(26.87,-28.42),"South Africa");
assert.equal(sousLaCarte(139.69,35.69),"Japan");
assert.equal(sousLaCarte(3.05,29),"Algeria");
assert.equal(sousLaCarte(151.2,-33.8),"Australia");
for (const lat of [-90,-85,-60,-30,0,45,75,90]) {
  for (const lon of [-180,-120,0,75,180]) {
    const inverse = inverser(...projeter(lon,lat));
    assert.ok(Math.abs(lat-inverse.lat)<1e-5);
    assert.ok(Math.abs(lon-inverse.lon)<1e-7);
  }
}
assert.ok(Math.abs(inverser(0,0).lon)>180);
const [gauche,droite] = segmentsLien(40,170,50,-165);
assert.equal(gauche.at(-1)?.[0],180);
assert.equal(droite[0][0],-180);
assert.equal(gauche.at(-1)?.[1],droite[0][1]);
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
for (const dimensions of [{w:660,h:603},{w:390,h:480},{w:1600,h:400}]) {
  const cadre = cadreCarte(dimensions,1);
  assert.ok(cadre.w >= LARGEUR_CARTE && cadre.h >= HAUTEUR_CARTE);
  assert.deepEqual(encadrerCarte({x:0,y:0,zoom:1},dimensions),CENTRE_CARTE);
  assert.deepEqual(zoomCarte(CENTRE_CARTE,dimensions,1.3),CENTRE_CARTE);
}
const dimensions = {w:660,h:603};
const camera = { ...CENTRE_CARTE, zoom: 2 };
const x=.62, y=.55;
const ancienne = cadreCarte(dimensions,camera.zoom);
const rapprochee = zoomCarte(camera,dimensions,.70,x,y);
const nouvelle = cadreCarte(dimensions,rapprochee.zoom);
assert.ok(Math.abs((camera.x+(x-.5)*ancienne.w)-(rapprochee.x+(x-.5)*nouvelle.w))<1e-9);
assert.ok(Math.abs((camera.y+(y-.5)*ancienne.h)-(rapprochee.y+(y-.5)*nouvelle.h))<1e-9);
console.log("Polygones, enclaves, océan, continents visibles, antimeridien, aires égales et ancre molette validés.");
