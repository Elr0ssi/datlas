import { track } from "@vercel/analytics";

/* ═══════════════════════════════════════════════════════════════════════════
   LES ÉVÉNEMENTS DATLAS

   Un seul point d'entrée, `mesurer()`, et un catalogue typé : un composant
   n'envoie jamais un nom ou une propriété qui n'est pas déclaré ici.

   Deux destinations, chacune derrière un interrupteur :
     - Vercel Web Analytics (événements personnalisés, offre Pro) : seulement
       si NEXT_PUBLIC_MESURE_EVENEMENTS_VERCEL vaut « 1 » ;
     - Microsoft Clarity (événements gratuits) : seulement si Clarity est
       configuré ET que le visiteur l'a accepté.
   Sans l'un ni l'autre, `mesurer()` ne fait rien.

   Règle : aucune donnée personnelle. Les propriétés sont des identifiants
   publics (une rubrique, un nom de pays, un filtre), jamais un e-mail, un
   pseudo, un texte saisi ni un identifiant de compte.
   ═══════════════════════════════════════════════════════════════════════════ */

export type Carte = "economie" | "demographie" | "conflits" | "ressources";

export type Evenement =
  | { nom: "article_consulte"; rubrique: string; article: string }
  | { nom: "carte_ouverte"; carte: Carte }
  | { nom: "pays_selectionne"; carte: Carte | "comparateur"; pays: string }
  | { nom: "conflit_selectionne"; conflit: string }
  | { nom: "globe_interaction"; carte: Carte; geste: "rotation" | "zoom" | "clic" }
  | { nom: "filtre_utilise"; carte: Carte; filtre: string; valeur?: string }
  | { nom: "langue_changee"; langue: string }
  | { nom: "contenu_partage"; moyen: "copie_lien" | "partage_natif" | "reseau"; page: string }
  | { nom: "visualisation_consultee"; visualisation: string; page: string }
  | { nom: "compte_cree"; methode: "email" | "google" }
  | { nom: "reseau_social_clic"; reseau: string };

type Proprietes = Record<string, string | number | boolean | undefined>;

const VERCEL_ACTIF = process.env.NEXT_PUBLIC_MESURE_EVENEMENTS_VERCEL === "1";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
    /** Posé à vrai quand Clarity est chargé avec le consentement du visiteur. */
    datlasClarity?: boolean;
  }
}

/* Les interactions répétitives (tourner un globe) ne comptent qu'une fois par page. */
const dejaVus = new Set<string>();
let pageVue = "";

export function mesurer(e: Evenement) {
  if (typeof window === "undefined") return;
  const { nom, ...props } = e as { nom: string } & Proprietes;

  if (nom === "globe_interaction") {
    if (pageVue !== location.pathname) {
      dejaVus.clear();
      pageVue = location.pathname;
    }
    const cle = `${props.carte}:${props.geste}`;
    if (dejaVus.has(cle)) return;
    dejaVus.add(cle);
  }

  if (process.env.NODE_ENV === "development") console.debug("[mesure]", nom, props);

  if (VERCEL_ACTIF) {
    try {
      track(nom, props);
    } catch {
      /* La mesure ne doit jamais casser une page. */
    }
  }

  if (window.datlasClarity && typeof window.clarity === "function") {
    try {
      window.clarity("event", nom);
      /* Une étiquette par propriété utile, pour filtrer les sessions dans Clarity. */
      for (const [k, v] of Object.entries(props)) if (v !== undefined) window.clarity("set", `${nom}_${k}`, String(v).slice(0, 80));
    } catch {
      /* idem */
    }
  }
}
