import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, ExternalLink, MapPin } from "lucide-react";
import { countryFr } from "@/data/countryNamesFr";
import { RECITS, type Recit } from "@/data/conflits/recits";

export const COULEUR_JALON = "#ec9a52";
export const COULEUR_ASSOCIE = "#a493ed";

export function RaccourcisRecits({ actif, ouvrir, voir }: { actif?: string; ouvrir: (id: string) => void; voir: () => void }) {
  return <div className="cf-guides">
    <strong><BookOpen size={16} aria-hidden="true" /> Comprendre en trois étapes</strong>
    <div role="group" aria-label="Récits guidés" className="cf-guide-choix">
      {RECITS.map(r => <button key={r.id} type="button" aria-pressed={r.id === actif} onClick={() => ouvrir(r.id)}>{r.nom}</button>)}
      {actif && <button type="button" className="cf-guide-mobile" onClick={voir}><ArrowDown size={15} aria-hidden="true" /> Voir le récit</button>}
    </div>
  </div>;
}

export function RecitGuide({ recit, index, choisir, quitter }: { recit: Recit; index: number; choisir: (i: number) => void; quitter: () => void }) {
  const etape = recit.etapes[index];
  return <section className="cf-guide" aria-labelledby="cf-guide-titre">
    <button className="cf-retour" type="button" onClick={quitter}><ArrowLeft size={14} aria-hidden="true" /> Revenir à l’inventaire</button>
    <p className="cf-guide-label">Récit guidé · {recit.nom}</p>
    <h3 id="cf-guide-titre" className="ge-nom">{recit.question}</h3>
    <p className="cf-desc">{recit.essentiel}</p>
    <div className="cf-guide-frise" role="group" aria-label="Frise chronologique">
      {recit.etapes.map((e, i) => <button key={e.id} type="button" aria-label={`${e.date} : ${e.titre}`} aria-pressed={i === index} onClick={() => choisir(i)}>
        <small>{String(i + 1).padStart(2, "0")}</small>{e.date}
      </button>)}
    </div>
    <article aria-live="polite" className="cf-guide-jalon">
      <p className="cf-guide-label">{etape.type} · {etape.date}</p>
      <h4>{etape.titre}</h4>
      <p className="cf-desc">{etape.explication}</p>
      <p className="cf-guide-lieux"><MapPin size={14} aria-hidden="true" /> {[...etape.pays, ...(etape.accueil ?? [])].map(countryFr).join(" · ")}</p>
      {etape.lien && <p className="cf-guide-lien">{etape.lien} Les arcs ne représentent ni un itinéraire ni un volume.</p>}
      <div className="cf-source"><a href={etape.source.url} target="_blank" rel="noreferrer">{etape.source.nom} <ExternalLink size={13} aria-hidden="true" /></a></div>
    </article>
    <div className="cf-guide-nav">
      <button type="button" disabled={index === 0} onClick={() => choisir(index - 1)} aria-label="Étape précédente"><ArrowLeft size={15} aria-hidden="true" /> Précédente</button>
      <span>{index + 1} / {recit.etapes.length}</span>
      <button type="button" disabled={index === recit.etapes.length - 1} onClick={() => choisir(index + 1)} aria-label="Étape suivante">Suivante <ArrowRight size={15} aria-hidden="true" /></button>
    </div>
  </section>;
}
