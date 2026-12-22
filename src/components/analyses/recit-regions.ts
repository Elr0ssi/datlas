import type { Point } from "@/app/lab/datlas-home-v2/config";

export const SOURCE_ROUTES="https://unctad.org/system/files/official-document/rmt2024ch1_en.pdf#page=15";
export const SOURCE_PASSAGES="https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints";
export type Liaison={nom:string; chemin:Point[]};
export type RepereMaritime={nom:string;coord:Point;detail:string};
export type VueMaritime={titre:string;lon:number;lat:number;intro:string;routes:Liaison[];points:RepereMaritime[]};
const PORTS:Record<string,string>={
 "New York":"États-Unis · façade atlantique",
 "Rotterdam":"Pays-Bas · mer du Nord",
 "Santos":"Brésil · façade atlantique",
 "Lagos":"Nigeria · golfe de Guinée",
 "Le Havre":"France · Manche",
 "Dakar":"Sénégal · Atlantique",
 "Tanger Med":"Maroc · détroit de Gibraltar",
 "Port-Saïd":"Égypte · entrée nord de Suez",
 "Marseille":"France · Méditerranée",
 "Pirée":"Grèce · mer Égée",
 "Jebel Ali":"Émirats arabes unis · golfe Persique",
 "Mumbai":"Inde · mer d’Arabie",
 "Mombasa":"Kenya · océan Indien",
 "Colombo":"Sri Lanka · océan Indien",
 "Singapour":"Singapour · détroit de Singapour",
 "Shanghai":"Chine · delta du Yangtsé",
 "Yokohama":"Japon · baie de Tokyo",
 "Sydney":"Australie · mer de Tasman",
 "Los Angeles":"États-Unis · Pacifique",
 "Busan":"Corée du Sud · détroit de Corée",
 "Vancouver":"Canada · façade pacifique",
 "Balboa":"Panama · entrée pacifique du canal",
 "Colón":"Panama · entrée atlantique du canal",
 "New Orleans":"États-Unis · Mississippi",
 "Callao":"Pérou · littoral pacifique",
};
const rep=(nom:string,coord:Point,detail=PORTS[nom]??"Port repère"):RepereMaritime=>({nom,coord,detail});
const route=(nom:string,...chemin:Point[]):Liaison=>({nom,chemin});
export const ROUTES:VueMaritime[]=[
 {titre:"Routes atlantiques.",lon:-34,lat:18,intro:"Des façades européennes aux Amériques, les liaisons transatlantiques relient des grands ports de commerce.",routes:[
  route("New York ↔ Rotterdam",[-74,40.5],[-57,42],[-38,46],[-15,47],[-6,48],[-4.8,49],[-1.3,50.2],[1.5,51],[3.6,51.95]),
  route("Santos ↔ Lagos",[-46.3,-24],[-45.8,-25],[-39.8,-23],[-33,-16],[-16,-3],[3.4,6.35]),
  route("Le Havre ↔ Dakar",[0.1,49.5],[-1.6,49.8],[-5.5,49],[-11.5,46],[-13,37],[-20,27],[-19.5,23],[-18.4,15],[-17.42,14.7])],points:[rep("New York",[-74,40.5]),rep("Rotterdam",[4,51.9]),rep("Santos",[-46.3,-24]),rep("Lagos",[3.4,6.4]),rep("Le Havre",[.1,49.5]),rep("Dakar",[-17.4,14.7])]},
 {titre:"Routes méditerranéennes.",lon:15,lat:28,intro:"Gibraltar et Suez ouvrent la Méditerranée vers les grandes routes océaniques.",routes:[
  route("Tanger Med ↔ Port-Saïd",[-5.5,35.9],[-4.9,36],[0,37.4],[4,38],[8,38.5],[10.8,37.7],[13.5,36.3],[16,35.8],[25,33.5],[30.5,32.2],[32.3,31.3]),
  route("Marseille ↔ Pirée",[5.3,43.3],[5,42.4],[6,41.5],[7.6,39.3],[8.2,38.1],[12.5,37],[16,36.5],[20.4,35.6],[23,36],[24,37.2],[23.6,37.9])],points:[rep("Tanger Med",[-5.5,35.9]),rep("Port-Saïd",[32.3,31.25]),rep("Marseille",[5.3,43.3]),rep("Pirée",[23.6,37.9])]},
 {titre:"Routes de l’océan Indien.",lon:65,lat:4,intro:"Entre les côtes d’Afrique, le Golfe et l’Asie, l’océan Indien relie plusieurs grands bassins économiques.",routes:[
  route("Jebel Ali ↔ Mumbai",[55,25],[54.5,25.9],[55.1,26.2],[55.7,26.35],[56.4,26.55],[57,26.2],[57.3,25.35],[60,23],[66,20],[72.8,18.9]),
  route("Mombasa ↔ Colombo",[39.7,-4],[51,-4],[65,0],[79.8,6.9]),
  route("Colombo ↔ Singapour",[79.8,6.9],[79.5,6.4],[80.5,5.1],[85,4.8],[93.5,5.5],[95.2,6.3],[96,6.8],[98.6,5.5],[100.1,4.1],[101.4,2.4],[102.7,1.4],[103.5,1.15],[103.8,1.23])],points:[rep("Jebel Ali",[55,25]),rep("Mumbai",[72.8,18.9]),rep("Mombasa",[39.7,-4]),rep("Colombo",[79.8,6.9]),rep("Singapour",[103.8,1.3])]},
 {titre:"Routes d’Asie-Pacifique.",lon:122,lat:12,intro:"Les grands ports d’Asie de l’Est sont reliés aux marchés d’Asie du Sud-Est et d’Océanie.",routes:[
 route("Singapour ↔ Shanghai",[103.8,1.23],[104.2,1.2],[104.7,2],[106.8,6],[111,12],[115,17],[119,21.5],[119.5,23.5],[121.3,25.4],[123.1,28.5],[122.5,30.6],[121.5,31.2]),
 route("Shanghai ↔ Yokohama",[121.5,31.2],[122.5,31.2],[126,31],[130,30.5],[135.9,32.8],[140,34.4],[139.75,35.0],[139.7,35.4]),
 route("Yokohama ↔ Sydney",[139.7,35.4],[139.75,35.03],[139.8,34.8],[144,27],[151,10],[158,1],[164,-7],[161,-16],[158,-23],[155,-30],[152,-33.5],[151.25,-33.8])],points:[rep("Singapour",[103.8,1.3]),rep("Shanghai",[121.5,31.2]),rep("Yokohama",[139.7,35.4]),rep("Sydney",[151.2,-33.8])]},
 {titre:"Routes transpacifiques.",lon:179,lat:20,intro:"Les liaisons transpacifiques traversent le plus vaste des océans, entre les ports d’Asie et d’Amérique.",routes:[
 route("Yokohama ↔ Los Angeles",[139.7,35.4],[139.75,35.03],[140,34.6],[155,39],[175,43],[-165,42],[-144,39],[-121,33],[-118.25,33.7]),
 route("Busan ↔ Vancouver",[129.1,35.1],[128.6,33.5],[128.5,31.5],[132,30.6],[138,32.8],[143,35],[165,45],[-177,49],[-151,49],[-127,47.5],[-124.7,48.25],[-123.3,48.35],[-123,49.3])],points:[rep("Yokohama",[139.7,35.4]),rep("Los Angeles",[-118.25,33.7]),rep("Busan",[129.1,35.1]),rep("Vancouver",[-123,49.3])]},
 {titre:"Routes des Amériques.",lon:-95,lat:8,intro:"La façade pacifique, l’Atlantique et les Caraïbes se rejoignent autour du canal de Panama.",routes:[
 route("Los Angeles ↔ Balboa",[-118.25,33.7],[-120,33],[-118,25],[-113,22],[-109,18],[-101,13],[-90,8],[-82,6],[-80,6.4],[-79.5,8],[-79.6,8.9]),
 route("Colón ↔ New Orleans",[-79.9,9.3],[-81,15],[-86,22],[-90,28],[-89.25,29],[-89.3,29.4],[-89.65,29.65],[-89.8,29.9]),
 route("Balboa ↔ Callao",[-79.6,8.9],[-79.5,7.7],[-80.8,6],[-83,3],[-83,-5],[-81,-9],[-78.7,-12],[-77.2,-12])],points:[rep("Los Angeles",[-118.25,33.7]),rep("Balboa",[-79.6,8.9]),rep("Colón",[-79.9,9.3]),rep("Callao",[-77.2,-12]),rep("New Orleans",[-89.8,29.9])]}
];
export const PASSAGES:VueMaritime[]=[
 {titre:"Le passage de Suez.",lon:30,lat:28,intro:"De la mer Rouge à la Méditerranée puis à la mer Noire : une succession de passages resserrés.",routes:[
 route("Canal de Suez",[29,33],[31,32.4],[32.32,31.26],[32.31,30.87],[32.29,30.58],[32.33,30.41],[32.57,29.92]),
 route("Bab el-Mandeb",[32.57,29.92],[32.66,29.45],[33,28.95],[33.2,28.5],[33.7,27.9],[34.1,27.6],[34.6,26.9],[36.2,23.8],[37.7,21.4],[39.5,18.5],[41.4,15.2],[43.3,12.65]),
 route("Dardanelles",[25.5,38.8],[26.15,39.85],[26.18,40.05],[26.4,40.2]),route("Bosphore",[26.4,40.2],[26.65,40.35],[26.75,40.43],[27.5,40.55],[28.85,40.9],[29.0,41.0],[29.08,41.1])],
 points:[rep("Suez",[32.57,29.92],"Méditerranée – mer Rouge"),rep("Bosphore",[29.08,41.1],"Mer Noire – mer de Marmara"),rep("Dardanelles",[26.4,40.2],"Mer de Marmara – mer Égée"),rep("Bab el-Mandeb",[43.3,12.65],"Mer Rouge – golfe d’Aden")]},
 {titre:"Détroit d’Ormuz.",lon:66,lat:18,intro:"Ormuz ouvre le golfe Persique sur l’océan Indien ; les routes vers Malacca passent au large du Sri Lanka.",routes:[route("Ormuz",[51,26.5],[54.8,25.9],[55.1,26.2],[55.7,26.35],[56.4,26.5]),route("Ormuz ↔ Malacca",[56.4,26.5],[57,26.2],[57.3,25.35],[61,22],[66,16],[72,9],[77.4,6.5],[79.1,4.8],[81,4.8],[85,4.8],[93.5,5.5],[95.2,6.3],[96,6.8],[98.6,5.5],[100.1,4.1],[101,3])],points:[rep("Ormuz",[56.4,26.5],"Golfe Persique – golfe d’Oman"),rep("Malacca",[101,3],"Océan Indien – mers d’Asie")]},
 {titre:"Détroit de Malacca.",lon:112,lat:5,intro:"Entre l’océan Indien et les mers d’Asie orientale, trois détroits indonésiens ouvrent des passages.",routes:[route("Malacca",[94,6.8],[96,6.8],[98.6,5.5],[100.1,4.1],[101,3]),route("Sunda",[101,-9],[105.8,-6]),route("Lombok",[115,-13],[115.7,-8.5])],points:[rep("Malacca",[101,3],"Océan Indien – mers d’Asie"),rep("Sunda",[105.8,-6],"Entre Sumatra et Java"),rep("Lombok",[115.7,-8.5],"Entre Bali et Lombok")]},
 {titre:"Passages du Pacifique.",lon:165,lat:-19,intro:"Les détroits de Torres et de Cook ponctuent les routes maritimes d’Océanie.",routes:[route("Torres",[137,-9],[142.2,-10.5]),route("Cook",[173.2,-40.2],[173.8,-40.55],[174.1,-40.9],[174.45,-41.15],[174.5,-41.3])],points:[rep("Torres",[142.2,-10.5],"Australie – Nouvelle-Guinée"),rep("Cook",[174.5,-41.3],"Entre les deux grandes îles de Nouvelle-Zélande")]},
 {titre:"Canal de Panama.",lon:-91,lat:8,intro:"Le canal de Panama relie les bassins Atlantique et Pacifique.",routes:[route("Panama",[-84,5],[-80,6.4],[-79.5,8],[-79.6,8.9],[-79.61,8.99],[-79.67,9.1],[-79.79,9.17],[-79.91,9.31])],points:[rep("Panama",[-79.91,9.31],"Pacifique – mer des Caraïbes")]},
 {titre:"Cap Horn et Magellan.",lon:-52,lat:-45,intro:"Au sud des Amériques, le détroit de Magellan et le passage de Drake relient les deux océans.",routes:[route("Magellan",[-67.8,-52.3],[-68.8,-52.45],[-69.5,-52.6],[-70.1,-52.8],[-70.5,-53.05],[-70.75,-53.2]),route("Drake",[-75,-57],[-66,-58])],points:[rep("Magellan",[-70.75,-53.2],"Entre continent et Terre de Feu"),rep("Passage de Drake",[-66,-58],"Entre Amérique du Sud et Antarctique")]},
 {titre:"Gibraltar et le cap de Bonne-Espérance.",lon:-6,lat:2,intro:"Gibraltar ouvre la Méditerranée sur l’Atlantique ; au sud, le cap africain constitue une route océanique alternative.",routes:[route("Détroits danois",[7,58],[9,58],[11,58],[11.3,57.2],[11.8,56.6],[11.2,56.0],[11.0,55.8],[10.95,55.55]),route("Gibraltar",[-12,35.8],[-5.6,35.92]),route("Cap de Bonne-Espérance",[7,-30],[15,-35],[18.5,-34.65])],points:[rep("Détroits danois",[10.95,55.55],"Mer Baltique – mer du Nord"),rep("Gibraltar",[-5.6,35.92],"Atlantique – Méditerranée"),rep("Cap de Bonne-Espérance",[18.5,-34.65],"Contournement de l’Afrique, pas un détroit")]}
];
export const VUES_PIB=[
 {titre:"Asie orientale",lon:108,lat:24},
 {titre:"Asie du Sud-Est et Océanie",lon:151,lat:-9},
 {titre:"Amérique du Nord et Caraïbes",lon:-108,lat:34},
 {titre:"Amérique du Sud",lon:-56,lat:-19},
 {titre:"Europe",lon:4,lat:43},
 {titre:"Afrique et Moyen-Orient",lon:42,lat:2},
 {titre:"Asie du Sud et centrale",lon:76,lat:20},
];
export function ecartLongitude(a:number,b:number){return ((a-b+540)%360+360)%360-180;}
export function indexVue(vues:{lon:number;lat:number}[],lon:number,lat:number){
 // La longitude dirige la rotation; la latitude permet de sélectionner un secteur au glisser.
 return vues.reduce((best,p,i)=>Math.abs(ecartLongitude(lon,p.lon))+.13*Math.abs(lat-p.lat)<Math.abs(ecartLongitude(lon,vues[best].lon))+.13*Math.abs(lat-vues[best].lat)?i:best,0);
}

// Sous-régions explicites : les continents suivent la classification M49 du site.
// Les sous-régions asiatiques sont des regroupements géographiques pédagogiques, pas des blocs politiques.
const EST=new Set(["China","Japan","North Korea","South Korea","Mongolia","Taiwan","Hong Kong","Macao"]);
const SUD_EST=new Set(["Indonesia","Malaysia","Philippines","Singapore","Thailand","Myanmar","Vietnam","Viet Nam","Laos","Cambodia","Brunei","Timor-Leste","East Timor"]);
const SUD_CENTRE=new Set(["Afghanistan","Bangladesh","Bhutan","India","Maldives","Nepal","Pakistan","Sri Lanka","Kazakhstan","Kyrgyzstan","Tajikistan","Turkmenistan","Uzbekistan"]);
const SUD_AMERIQUE=new Set(["Argentina","Bolivia","Brazil","Chile","Colombia","Ecuador","Guyana","Paraguay","Peru","Suriname","Uruguay","Venezuela","Falkland Is.","Falkland Islands","French Guiana"]);
export function zonePIB(nom:string,continent?:string){
 if(continent==="Europe")return 4;
 if(continent==="Afrique")return 5;
 if(continent==="Amériques")return SUD_AMERIQUE.has(nom)?3:2;
 if(continent==="Océanie")return 1;
 if(continent==="Asie"){
   if(EST.has(nom))return 0;
   if(SUD_EST.has(nom))return 1;
   if(SUD_CENTRE.has(nom))return 6;
   return 5;
 }
 return undefined;
}
