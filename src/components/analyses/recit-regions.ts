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
  route("New York ↔ Rotterdam",[-74,40.5],[-57,42],[-38,46],[-15,47],[-4,49],[4,51.9]),
  route("Santos ↔ Lagos",[-46.3,-24],[-35,-16],[-16,-3],[3.4,6.4]),
  route("Le Havre ↔ Dakar",[.1,49.5],[-7,44],[-11,35],[-20,24],[-17.4,14.7])],points:[rep("New York",[-74,40.5]),rep("Rotterdam",[4,51.9]),rep("Santos",[-46.3,-24]),rep("Lagos",[3.4,6.4]),rep("Le Havre",[.1,49.5]),rep("Dakar",[-17.4,14.7])]},
 {titre:"Routes méditerranéennes.",lon:15,lat:28,intro:"Gibraltar et Suez ouvrent la Méditerranée vers les grandes routes océaniques.",routes:[
  route("Tanger Med ↔ Port-Saïd",[-5.5,35.9],[1,36.4],[10,37],[17,35.5],[25,34],[32.3,31.25]),
  route("Marseille ↔ Pirée",[5.3,43.3],[6,42],[11,39],[16,38],[21,36],[23.6,37.9])],points:[rep("Tanger Med",[-5.5,35.9]),rep("Port-Saïd",[32.3,31.25]),rep("Marseille",[5.3,43.3]),rep("Pirée",[23.6,37.9])]},
 {titre:"Routes de l’océan Indien.",lon:65,lat:4,intro:"Entre les côtes d’Afrique, le Golfe et l’Asie, l’océan Indien relie plusieurs grands bassins économiques.",routes:[
  route("Jebel Ali ↔ Mumbai",[55,25],[57,26.5],[60,23],[66,20],[72.8,18.9]),
  route("Mombasa ↔ Colombo",[39.7,-4],[51,-4],[65,0],[79.8,6.9]),
  route("Colombo ↔ Singapour",[79.8,6.9],[85,3],[95,6],[99,4],[103.8,1.3])],points:[rep("Jebel Ali",[55,25]),rep("Mumbai",[72.8,18.9]),rep("Mombasa",[39.7,-4]),rep("Colombo",[79.8,6.9]),rep("Singapour",[103.8,1.3])]},
 {titre:"Routes d’Asie-Pacifique.",lon:122,lat:12,intro:"Les grands ports d’Asie de l’Est sont reliés aux marchés d’Asie du Sud-Est et d’Océanie.",routes:[
 route("Singapour ↔ Shanghai",[103.8,1.3],[110,7],[115,15],[120,21],[123,27],[121.5,31.2]),
 route("Shanghai ↔ Yokohama",[121.5,31.2],[125,31],[132,31],[139.7,35.4]),
 route("Yokohama ↔ Sydney",[139.7,35.4],[145,24],[150,10],[155,-9],[153,-25],[151.2,-33.8])],points:[rep("Singapour",[103.8,1.3]),rep("Shanghai",[121.5,31.2]),rep("Yokohama",[139.7,35.4]),rep("Sydney",[151.2,-33.8])]},
 {titre:"Routes transpacifiques.",lon:179,lat:20,intro:"Les liaisons transpacifiques traversent le plus vaste des océans, entre les ports d’Asie et d’Amérique.",routes:[
 route("Yokohama ↔ Los Angeles",[139.7,35.4],[155,39],[175,43],[-165,42],[-144,39],[-118.25,33.7]),
 route("Busan ↔ Vancouver",[129.1,35.1],[143,38],[165,45],[-177,49],[-151,49],[-125,49],[-123,49.3])],points:[rep("Yokohama",[139.7,35.4]),rep("Los Angeles",[-118.25,33.7]),rep("Busan",[129.1,35.1]),rep("Vancouver",[-123,49.3])]},
 {titre:"Routes des Amériques.",lon:-95,lat:8,intro:"La façade pacifique, l’Atlantique et les Caraïbes se rejoignent autour du canal de Panama.",routes:[
 route("Los Angeles ↔ Balboa",[-118.25,33.7],[-110,24],[-101,15],[-89,7],[-80,7.5],[-79.6,8.9]),
 route("Colón ↔ New Orleans",[-79.9,9.3],[-81,15],[-86,22],[-90,28],[-89.8,29.9]),
 route("Balboa ↔ Callao",[-79.6,8.9],[-82,3],[-81,-5],[-77.2,-12])],points:[rep("Los Angeles",[-118.25,33.7]),rep("Balboa",[-79.6,8.9]),rep("Colón",[-79.9,9.3]),rep("Callao",[-77.2,-12]),rep("New Orleans",[-89.8,29.9])]}
];
export const PASSAGES:VueMaritime[]=[
 {titre:"Le passage de Suez.",lon:30,lat:28,intro:"De la mer Rouge à la Méditerranée puis à la mer Noire : une succession de passages resserrés.",routes:[
 route("Canal de Suez",[29,33],[32.3,31.25],[32.55,29.95],[35,24],[38.5,20],[43.3,12.7],[49,12]),
 route("Bosphore et Dardanelles",[26,39],[26.5,40.2],[27.5,40.7],[29,41],[30,43])],
 points:[rep("Suez",[32.4,30.6],"Méditerranée – mer Rouge"),rep("Bosphore",[29.08,41.1],"Mer Noire – mer de Marmara"),rep("Dardanelles",[26.4,40.2],"Mer de Marmara – mer Égée"),rep("Bab el-Mandeb",[43.3,12.65],"Mer Rouge – golfe d’Aden")]},
 {titre:"Détroit d’Ormuz.",lon:66,lat:18,intro:"Ormuz ouvre le golfe Persique sur le golfe d’Oman puis sur l’océan Indien.",routes:[route("Ormuz",[51,26.5],[55.2,26],[56.5,26],[58,25],[63,20])],points:[rep("Ormuz",[56.4,26.5],"Golfe Persique – golfe d’Oman")]},
 {titre:"Détroit de Malacca.",lon:112,lat:5,intro:"Entre l’océan Indien et les mers d’Asie orientale, trois détroits indonésiens ouvrent des passages.",routes:[route("Malacca",[94,6],[99.8,4],[103.8,1.3],[108,4],[114,12]),route("Sunda",[101,-9],[105.8,-6],[109,-4]),route("Lombok",[115,-13],[115.7,-8.5],[117,-5])],points:[rep("Malacca",[101,3],"Océan Indien – mers d’Asie"),rep("Sunda",[105.8,-6],"Entre Sumatra et Java"),rep("Lombok",[115.7,-8.5],"Entre Bali et Lombok")]},
 {titre:"Passages du Pacifique.",lon:165,lat:-19,intro:"Les détroits de Torres et de Cook ponctuent les routes maritimes d’Océanie.",routes:[route("Torres",[137,-9],[142.2,-10],[146,-10.5]),route("Cook",[169,-40],[174.5,-41.3],[178,-42])],points:[rep("Torres",[142.2,-10.5],"Australie – Nouvelle-Guinée"),rep("Cook",[174.5,-41.3],"Entre les deux grandes îles de Nouvelle-Zélande")]},
 {titre:"Canal de Panama.",lon:-91,lat:8,intro:"Le canal de Panama relie les bassins Atlantique et Pacifique.",routes:[route("Panama",[-86,5],[-80,7.6],[-79.6,8.9],[-79.9,9.3],[-79,15])],points:[rep("Panama",[-79.7,9.1],"Pacifique – mer des Caraïbes")]},
 {titre:"Cap Horn et Magellan.",lon:-52,lat:-45,intro:"Au sud des Amériques, le détroit de Magellan et le passage de Drake relient les deux océans.",routes:[route("Magellan",[-77,-55],[-74,-53],[-70.5,-53],[-68,-52],[-64,-51]),route("Drake",[-75,-57],[-67,-58],[-58,-57])],points:[rep("Magellan",[-71.3,-53.2],"Entre continent et Terre de Feu"),rep("Passage de Drake",[-66,-58],"Entre Amérique du Sud et Antarctique")]},
 {titre:"Gibraltar et le cap de Bonne-Espérance.",lon:-6,lat:2,intro:"Gibraltar ouvre la Méditerranée sur l’Atlantique ; au sud, le cap africain constitue une route océanique alternative.",routes:[route("Détroits danois",[7,58],[11.3,57.5],[12.5,56],[12.6,55.6],[14,55]),route("Gibraltar",[-12,35],[-5.6,36],[0,36]),route("Cap de Bonne-Espérance",[7,-30],[15,-35],[22,-36],[31,-33])],points:[rep("Détroits danois",[12,55.7],"Mer Baltique – mer du Nord"),rep("Gibraltar",[-5.6,36],"Atlantique – Méditerranée"),rep("Cap de Bonne-Espérance",[18.5,-34.4],"Contournement de l’Afrique, pas un détroit")]}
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
