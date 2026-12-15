"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Globe2, MapPin, Search } from "lucide-react";
import { EnTete, Pied } from "@/components/concept/pieces";
import { countryFr } from "@/data/countryNamesFr";
import { CATEGORIES, REGIONS, norm, type Conflit } from "@/data/conflits";
import { RECITS } from "@/data/conflits/recits";
import { Carte, MONDE, PROJ } from "./carte";
import "@/components/concept/concept.css";
import s from "./atlas.module.css";

type Fiche = Pick<Conflit, "id" | "nom" | "region" | "categorie" | "pays" | "paysRattaches" | "zonesNonPositionnees">;
const COLORS: Record<Conflit["categorie"],string> = { "Conflit armé":"#ca684e", "Violences armées":"#c89a59", "Tension géopolitique":"#558f81" };
const lire = {
  "VIZ-C-001": {
    periode: "2014—2022", rubrique: "FRONTIÈRES & DROITS", titre: "Ukraine, au-delà de la frontière",
    enjeux: [{ titre:"Ce que change la frontière", texte:"La Pologne et la Roumanie sont membres de l’UE, à la différence de la Moldavie. Franchir une frontière ne donne donc pas accès au même régime de protection partout." },{ titre:"Protection temporaire, pas asile", texte:"Dans l’UE, le mécanisme de mars 2022 ouvre des droits de séjour, de travail, de soins et de scolarisation aux personnes éligibles, sans examen individuel préalable d’une demande d’asile." }],
    url:"https://www.consilium.europa.eu/fr/press/press-releases/2022/03/04/ukraine-council-introduces-temporary-protection-for-persons-fleeing-the-war/", source:"Conseil de l’Union européenne",
  },
  "VIZ-C-020": {
    periode: "2023—2024", rubrique: "EXIL & PAYS VOISINS", titre: "Soudan, une crise sans frontières",
    enjeux: [{ titre:"Se déplacer sans quitter son pays", texte:"Une personne qui fuit mais reste au Soudan est déplacée à l’intérieur du pays. La carte ne représente que certains liens transfrontaliers : elle ne mesure donc pas l’ensemble des déplacements." },{ titre:"Accueillir ou revenir", texte:"Les arrivées au Tchad, en Égypte ou au Soudan du Sud recouvrent des situations différentes. Le HCR distingue notamment les réfugiés soudanais et les personnes qui reviennent dans leur propre pays." }],
    url:"https://dataviz.unhcr.org/products/gotm/2024-04/sudan-one-year-spiralling-conflict.html", source:"HCR · Bilan après un an",
  },
  "colombie-accord": {
    periode: "2016—2017", rubrique: "DIPLOMATIE & PAIX", titre: "Colombie, après la signature",
    enjeux: [{ titre:"Négocier ailleurs, agir sur place", texte:"La Havane a accueilli les négociations. L’accord final révisé a été signé à Bogotá ; sa mise en œuvre se joue ensuite dans les territoires colombiens." },{ titre:"Vérifier des engagements concrets", texte:"La mission de l’ONU suit des engagements précis : réintégration des anciens membres des FARC-EP et garanties de sécurité. Un accord entre des parties ne met pas fin à toutes les violences." }],
    url:"https://colombia.unmissions.org/en/node/16863", source:"Mission de vérification de l’ONU",
  },
} as const;
const CADRES = {
  "Europe": [416,24,225,164],
  "Moyen-Orient et Afrique du Nord":[434,99,235,166],
  "Afrique subsaharienne":[422,130,243,220],
  "Asie et Pacifique":[620,47,308,251],
  "Amériques":[103,16,298,362],
} satisfies Record<Conflit["region"],[number,number,number,number]>;
const assocPays = (f:Fiche) => f.pays.length ? f.pays : f.paysRattaches;
const articles = (f:Fiche) => [...assocPays(f).map(countryFr),...f.zonesNonPositionnees].join(" · ");

export function Atlas({fiches,date}:{fiches:Fiche[];date:string}) {
  const [recitId,setRecit] = useState<string|null>(null);
  const [index,setIndex] = useState(0);
  const [zone,setZone] = useState<"Monde"|Conflit["region"]>("Monde");
  const [categorie,setCategorie] = useState<Conflit["categorie"]|"Toutes">("Toutes");
  const [q,setQ] = useState("");
  const [pays,setPays] = useState<string|null>(null);
  const [repere,setRepere] = useState<string|null>(null);
  const [taille,setTaille] = useState(9);
  const [urlPrete,preparerUrl] = useState(false);
  const carte = useRef<HTMLElement>(null);
  const indexRef = useRef<HTMLElement>(null);
  const recit = RECITS.find(r => r.id===recitId);
  const etape = recit?.etapes[index];
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const r = RECITS.find(r=>r.id===p.get("recit"));
    if(r){setRecit(r.id);setIndex(Math.max(0,r.etapes.findIndex(j=>j.id===p.get("etape"))));}
    else if(p.get("pays") && fiches.some(f=>assocPays(f).includes(p.get("pays")!))) setPays(p.get("pays"));
    preparerUrl(true);
  },[fiches]);
  useEffect(() => {
    if(!urlPrete)return;
    const url = new URL(location.href);
    ["recit","etape","pays"].forEach(x=>url.searchParams.delete(x));
    if(recit&&etape){url.searchParams.set("recit",recit.id);url.searchParams.set("etape",etape.id);}
    else if(pays) url.searchParams.set("pays",pays);
    if(url.href!==location.href) history.replaceState(history.state,"",url);
  },[urlPrete,recit,etape,pays]);
  const filtrables=useMemo(()=>fiches.filter(f=>(zone==="Monde"||f.region===zone)&&(categorie==="Toutes"||f.categorie===categorie)&&(!q.trim()||norm(`${f.nom} ${f.region} ${articles(f)}`).includes(norm(q)))),[fiches,zone,categorie,q]);
  const compte = pays ? filtrables.filter(f=>assocPays(f).includes(pays)) : filtrables;
  const couleurs=useMemo(()=>{
    const x:Record<string,string>={};
    for (const cat of CATEGORIES) for (const f of filtrables.filter(f=>f.categorie===cat.id)) for (const p of f.pays) if(!x[p])x[p]=COLORS[f.categorie];
    return x;
  },[filtrables]);
  const cadre = recit ? (() : [number,number,number,number] => {
    const [x,y]=PROJ(recit.vue.lon,recit.vue.lat);
    return [x-122,y-64,244,128];
  })() : zone==="Monde" ? MONDE : CADRES[zone];
  const dossier = recit ? lire[recit.id as keyof typeof lire] : undefined;
  const ouvrir = (id:string) => {
    setRecit(id);setIndex(0);setRepere(null);
    carte.current?.scrollIntoView({block:"start"});
  };
  const choisirPays = (n:string) => {
    if (recit) {setRepere(n);return;}
    setPays(n);setTaille(9);indexRef.current?.scrollIntoView({block:"start"});
  };
  return <div className={`cg ${s.page}`}>
    <EnTete actif="Conflits 2" />
    <main className={s.wrap}>
      <section className={s.hero}>
        <div><p className={s.kicker}><Globe2 size={15} aria-hidden="true" /> DATLAS / GÉOPOLITIQUE</p>
        <h1>L’Atlas<br className={s.saut}/> des conflits<span>.</span></h1>
        <p className={s.intro}>Une carte pour se situer. Des récits pour comprendre.</p>
        <div className={s.heroActions}><a href="#carte-des-conflits">Explorer la carte <ArrowDown size={16} aria-hidden="true" /></a><a href="#dossiers">Lire les dossiers <ArrowRight size={16} aria-hidden="true" /></a></div></div>
        <aside className={s.heroNote}><span className={s.label}>LIRE LE MONDE</span><p>Un territoire, des acteurs, un moment. On sépare les trois pour voir ce qui change, et pour qui.</p><span>{fiches.length} fiches dans l’inventaire <i /> {RECITS.length} dossiers approfondis</span></aside>
      </section>
      <section id="carte-des-conflits" ref={carte} className={s.mapSection} aria-labelledby="titre-carte">
        <header className={s.sectionHead}><div><p className={s.kicker}>01 / SE SITUER</p><h2 id="titre-carte">{recit ? dossier?.titre : "Les conflits sur la carte"}</h2></div>
          {recit ? <button className={s.softButton} onClick={()=>{setRecit(null);setRepere(null);}}><ArrowLeft size={15} aria-hidden="true"/> Retour à la carte mondiale</button> : <p>Les couleurs classent les fiches par type. Elles ne mesurent pas la gravité et ne tracent pas les zones de combat.</p>}
        </header>
        <div className={s.mapShell}>
          <div className={s.mapTop}>
            {recit ? <div className={s.pastilles} role="group" aria-label="Régler la chronologie">{recit.etapes.map((e,i)=><button type="button" key={e.id} aria-pressed={i===index} onClick={()=>{setIndex(i);setRepere(null);}}><small>0{i+1}</small> {e.date}</button>)}</div> :
            <div className={s.pastilles} role="group" aria-label="Région">{REGIONS.map(r=><button key={r.id} type="button" aria-pressed={zone===r.id} onClick={()=>{setZone(r.id);setPays(null);setTaille(9);}}>{r.court}</button>)}</div>}
          </div>
          <Carte guide={!!recit} cadre={cadre} couleurs={couleurs} principal={etape?.pays??[]} associes={etape?.accueil??[]} arcs={etape?.arcs??[]} choisi={pays??repere} onChoix={choisirPays}/>
          <div className={s.legende}>
            {etape ? <><span><i style={{background:"#c9523a"}}/> Pays concerné</span>{!!etape.accueil?.length&&<span><i style={{background:"#448b80"}}/> Pays associé</span>}{!!etape.arcs?.length&&<span><i className={s.pointilles}/> Relation schématique</span>}</> : CATEGORIES.map(c=><span key={c.id}><i style={{background:COLORS[c.id]}}/>{c.court}</span>)}
            {repere&&<span className={s.repere}>Repère : {countryFr(repere)}</span>}
          </div>
        </div>
        {recit&&etape&&dossier&&<div className={s.jalon}>
          <div><p className={s.kicker}>{etape.type} / {etape.date}</p><h3>{etape.titre}</h3><p>{etape.explication}</p>
          {etape.lien&&<p className={s.note}>{etape.lien} Les pointillés ne représentent ni un trajet réel ni un volume.</p>}
          <a href={etape.source.url} target="_blank" rel="noreferrer">{etape.source.nom} <ArrowUpRight size={14} aria-hidden="true"/></a></div>
          <aside><p className={s.label}>POUR ALLER PLUS LOIN</p>{dossier.enjeux.map(e=><div key={e.titre}><h4>{e.titre}</h4><p>{e.texte}</p></div>)}<a href={dossier.url} target="_blank" rel="noreferrer">{dossier.source} <ArrowUpRight size={14} aria-hidden="true"/></a></aside>
        </div>}
      </section>

      <section id="dossiers" aria-labelledby="titre-dossiers" className={s.dossiers}>
        <header className={s.sectionHead}><div><p className={s.kicker}>02 / COMPRENDRE</p><h2 id="titre-dossiers">Trois récits, trois enjeux</h2></div><p>Chaque dossier relie une chronologie courte, des pays et des conséquences. Chaque jalon renvoie à sa source.</p></header>
        <div className={s.cartes}>{RECITS.map((r,i)=>{
          const d=lire[r.id as keyof typeof lire];
          return <article className={s.carteDossier} key={r.id} data-accent={i}>
            <div className={s.carteMeta}><span>0{i+1}</span><span>{d.periode}</span></div>
            <p className={s.kicker}>{d.rubrique}</p><h3>{d.titre}</h3><p>{r.question}</p>
            <button type="button" onClick={()=>ouvrir(r.id)}>Explorer le dossier {r.nom} <ArrowUpRight size={16} aria-hidden="true"/></button>
          </article>;
        })}</div>
      </section>

      <section className={s.index} ref={indexRef} id="index" aria-labelledby="titre-index">
        <header className={s.sectionHead}><div><p className={s.kicker}>03 / APPROFONDIR</p><h2 id="titre-index">Index des foyers</h2></div><p>Inventaire éditorial non exhaustif du {new Date(date+"T12:00:00Z").toLocaleDateString("fr-FR",{dateStyle:"long",timeZone:"UTC"})}. Ce n’est ni un décompte de guerres ni un suivi en temps réel.</p></header>
        <div className={s.filtres}>
          <label><Search size={18} aria-hidden="true"/><input type="search" aria-label="Rechercher un pays ou un conflit" placeholder="Rechercher un pays ou un conflit" value={q} onChange={e=>{setQ(e.target.value);setTaille(9);setPays(null);}} /></label>
          <select aria-label="Type de fiche" value={categorie} onChange={e=>{setCategorie(e.target.value as typeof categorie);setTaille(9);}}>
            <option value="Toutes">Tous les types</option>{CATEGORIES.map(c=><option value={c.id} key={c.id}>{c.pluriel}</option>)}
          </select>
          {pays&&<button className={s.softButton} onClick={()=>{setPays(null);setTaille(9);}}><MapPin size={14} aria-hidden="true"/>{countryFr(pays)} · Effacer</button>}
        </div>
        <p className={s.compte} aria-live="polite">{compte.length ? `${compte.length} fiche${compte.length===1?"":"s"}` : "Aucune fiche correspondante dans cet inventaire."}</p>
        <div className={s.liste}>{compte.slice(0,taille).map(f=><article key={f.id}>
          <p><i style={{background:COLORS[f.categorie]}} />{f.categorie}</p><h3>{f.nom}</h3><small>{articles(f)||f.region}</small>
          {RECITS.some(r=>r.id===f.id) ? <button type="button" onClick={()=>ouvrir(f.id)}><BookOpen size={14} aria-hidden="true"/> Lire le récit</button> :
          <Link href={`/conflits?conflit=${encodeURIComponent(f.id)}#globe`}>Fiche de l’inventaire original <ArrowUpRight size={14} aria-hidden="true"/></Link>}
        </article>)}</div>
        {compte.length>taille&&<button className={s.softButton} onClick={()=>setTaille(n=>n+9)}>Afficher d’autres fiches <ArrowDown size={15} aria-hidden="true"/></button>}
      </section>
      <section className={s.sources}><h2>Comment lire cet atlas</h2><p>La carte représente les pays cités, pas les zones de contrôle. Quand une fiche porte sur une mer ou une région que le fond ne permet pas de positionner, elle reste consultable dans l’index. Les limites de Natural Earth ne prennent pas position sur les frontières contestées. Les récits historiques n’indiquent pas la situation actuelle.</p><Link href="/conflits">Retrouver la version originale <ArrowUpRight size={15} aria-hidden="true"/></Link></section>
    </main>
    <Pied />
  </div>;
}
