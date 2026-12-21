import { ChevronDown, Flag, Globe2, HeartHandshake, Landmark, Scale, UsersRound } from "lucide-react";
import type { LangueDossier, VersionDossier } from "@/data/dossiers/types";
import "./fiches-acteurs.css";

type Props = {
  groups: VersionDossier["groups"];
  langue: LangueDossier;
  historique?: boolean;
  notes: (refs: string[]) => React.ReactNode;
};

type Roles = [nom: string, name: string, role: string, label: string];

const actuels: Roles[] = [
  ["Ukraine", "Ukraine", "Défense du territoire", "Defends its territory"],
  ["Russie", "Russia", "État envahisseur", "Invading state"],
  ["Groupes séparatistes prorusses du Donbass", "Pro-Russian separatist groups in the Donbas", "Acteurs armés du Donbass", "Armed groups in Donbas"],
  ["Union européenne", "European Union", "Sanctions et aide", "Sanctions and aid"],
  ["États-Unis", "United States", "Aide et sécurité", "Aid and security"],
  ["France", "France", "Diplomatie et soutien", "Diplomacy and support"],
  ["Allemagne", "Germany", "Diplomatie et accueil", "Diplomacy and hosting"],
  ["Pologne", "Poland", "Pays d’accueil", "Host country"],
  ["OTAN", "NATO", "Coordination du soutien", "Coordinates support"],
  ["Biélorussie", "Belarus", "Soutien territorial", "Territorial support"],
  ["Corée du Nord", "North Korea", "Soutien militaire", "Military support"],
  ["Iran", "Iran", "Soutien matériel", "Material support"],
  ["Turquie", "Türkiye", "Médiation céréalière", "Grain deal mediation"],
  ["Nations unies", "United Nations", "Diplomatie et aide", "Diplomacy and aid"],
  ["Comité international de la Croix-Rouge", "International Committee of the Red Cross", "Secours et recherche", "Relief and tracing"],
  ["Cour pénale internationale", "International Criminal Court", "Justice pénale", "Criminal justice"],
];

const anciens: Roles[] = [
  ["Royaume-Uni", "United Kingdom", "Coordination alliée", "Allied coordination"],
  ["Pologne", "Poland", "Gouvernement en exil", "Government in exile"],
  ["France libre et Résistance", "Free France and the Resistance", "Résistance et libération", "Resistance and liberation"],
  ["Union soviétique", "Soviet Union", "Rejoint les Alliés en 1941", "Joins the Allies in 1941"],
  ["États-Unis", "United States", "Du soutien à l’engagement", "From support to direct involvement"],
  ["Chine (République de Chine, à l’époque)", "China (then the Republic of China)", "En guerre contre le Japon dès 1937", "At war with Japan from 1937"],
  ["Canada", "Canada", "Mobilisation alliée", "Allied mobilisation"],
  ["Inde britannique", "British India", "Mobilisation sous domination coloniale", "Mobilisation under colonial rule"],
  ["Brésil", "Brazil", "Rejoint les Alliés en 1942", "Joins the Allies in 1942"],
  ["Allemagne nazie", "Nazi Germany", "Membre fondateur de l’Axe", "Founding Axis power"],
  ["Japon impérial", "Imperial Japan", "Membre fondateur de l’Axe", "Founding Axis power"],
  ["Italie fasciste", "Fascist Italy", "Dans l’Axe jusqu’à l’armistice de 1943", "In the Axis until the 1943 armistice"],
  ["Hongrie", "Hungary", "Rejoint le pacte en 1940", "Joins the pact in 1940"],
  ["Roumanie", "Romania", "Change de camp en 1944", "Changes sides in 1944"],
  ["Bulgarie", "Bulgaria", "Rupture avec l’Allemagne en 1944", "Breaks with Germany in 1944"],
  ["État slovaque", "Slovak State", "Rejoint le pacte en 1940", "Joins the pact in 1940"],
  ["État indépendant de Croatie", "Independent State of Croatia", "Régime allié de l’Axe", "Axis-aligned regime"],
  ["Régime de Vichy", "Vichy regime", "Collaboration avec l’occupant", "Collaboration with the occupier"],
  ["Finlande", "Finland", "Cobelligérance sans adhésion au pacte", "Co-belligerent outside the pact"],
];

const images = new Set("ua ru eu us fr de pl by kp ir tr un gb ca br jp hu ro bg fi".split(" "));
const drapeauxInadaptes = new Set(["Allemagne nazie", "Nazi Germany", "Italie fasciste", "Fascist Italy", "Régime de Vichy", "Vichy regime"]);
const pictos = new Map([
  ["OTAN", Landmark], ["NATO", Landmark],
  ["Comité international de la Croix-Rouge", HeartHandshake], ["International Committee of the Red Cross", HeartHandshake],
  ["Cour pénale internationale", Scale], ["International Criminal Court", Scale],
  ["Groupes séparatistes prorusses du Donbass", UsersRound], ["Pro-Russian separatist groups in the Donbas", UsersRound],
  ["France libre et Résistance", UsersRound], ["Free France and the Resistance", UsersRound],
]);

function codeDrapeau(emoji?: string) {
  const lettres = Array.from(emoji ?? "").map((c) => (c.codePointAt(0) ?? 0) - 0x1f1e6);
  if (lettres.length !== 2 || !lettres.every((n) => n >= 0 && n < 26)) return undefined;
  const code = String.fromCharCode(...lettres.map((n) => 97 + n));
  return images.has(code) ? code : undefined;
}

export function FichesActeurs({ groups, langue, historique = false, notes }: Props) {
  const en = langue === "en";
  const role = new Map((historique ? anciens : actuels).map(([nom, name, fr, eng]) => en ? [name, eng] : [nom, fr]));
  return <div className="acteurs-fiches">
    {groups.map((g) => <div className="acteurs-fiches-groupe" key={g.title}>
      <h3 className="acteurs-fiches-titre"><span>{g.title}</span><small>{g.actors.length}</small></h3>
      <ul className="acteurs-fiches-grille">
        {g.actors.map((a) => {
          const code = historique && drapeauxInadaptes.has(a.name) ? undefined : codeDrapeau(a.flag);
          const Picto = pictos.get(a.name) ?? (historique ? Flag : Globe2);
          const accroche = role.get(a.name);
          return <li key={a.name}>
            <details className="acteurs-fiche">
              <summary>
                {code
                  // Small, local SVGs retain their original artwork and do not need raster optimisation.
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img className="acteurs-fiche-drapeau" src={`/dossiers/drapeaux/${code}.svg`} alt="" loading="lazy" decoding="async" width={52} height={39} />
                  : <span className="acteurs-fiche-picto" aria-hidden="true"><Picto size={22} strokeWidth={1.7} /></span>}
                <span className="acteurs-fiche-identite">
                  <strong>{a.name}</strong>
                  {accroche && <span>{accroche}</span>}
                </span>
                <span className="acteurs-fiche-bouton" aria-hidden="true"><ChevronDown size={16} strokeWidth={2} /></span>
              </summary>
              <p>{a.role}{notes(a.refs)}</p>
            </details>
          </li>;
        })}
      </ul>
    </div>)}
  </div>;
}
