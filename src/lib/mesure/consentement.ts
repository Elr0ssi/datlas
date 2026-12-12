/* ═══════════════════════════════════════════════════════════════════════════
   LE CONSENTEMENT À LA MESURE D'AUDIENCE DÉTAILLÉE

   Une seule finalité soumise à consentement : Microsoft Clarity (cartes de
   chaleur, enregistrements de sessions anonymisés), qui dépose des cookies.
   Vercel Web Analytics et Speed Insights n'en déposent aucun et ne lisent
   rien dans le navigateur : ils fonctionnent sans consentement.

   Le choix (accepter ou refuser) est gardé six mois dans le stockage local,
   puis redemandé, comme le recommande la CNIL. Le retirer est aussi simple
   que le donner : un bouton sur la page /cookies rouvre le bandeau.
   ═══════════════════════════════════════════════════════════════════════════ */

export const CLE_CONSENTEMENT = "datlas-consentement";
const SIX_MOIS = 1000 * 60 * 60 * 24 * 182;
const EVENEMENT = "datlas:consentement";
const ROUVRIR = "datlas:choix-cookies";

export type Choix = "accepte" | "refuse";

export function lireChoix(): Choix | null {
  try {
    const brut = localStorage.getItem(CLE_CONSENTEMENT);
    if (!brut) return null;
    const v = JSON.parse(brut) as { choix?: Choix; le?: number };
    if ((v.choix !== "accepte" && v.choix !== "refuse") || typeof v.le !== "number") return null;
    if (Date.now() - v.le > SIX_MOIS) return null;
    return v.choix;
  } catch {
    return null;
  }
}

export function enregistrerChoix(choix: Choix) {
  try {
    localStorage.setItem(CLE_CONSENTEMENT, JSON.stringify({ choix, le: Date.now() }));
  } catch {
    /* Stockage fermé : le choix vaut pour la page en cours. */
  }
  window.dispatchEvent(new CustomEvent<Choix>(EVENEMENT, { detail: choix }));
}

export function surChoix(f: (c: Choix) => void) {
  const h = (e: Event) => f((e as CustomEvent<Choix>).detail);
  window.addEventListener(EVENEMENT, h);
  return () => window.removeEventListener(EVENEMENT, h);
}

/** Rouvre le bandeau (bouton « Gérer mes choix » de la page Cookies). */
export function rouvrirChoix() {
  window.dispatchEvent(new Event(ROUVRIR));
}
export function surRouverture(f: () => void) {
  window.addEventListener(ROUVRIR, f);
  return () => window.removeEventListener(ROUVRIR, f);
}

/** L'identifiant du projet Clarity, s'il est configuré (variable publique, lue à la construction). */
export const CLARITY_ID = (() => {
  const v = (process.env.NEXT_PUBLIC_CLARITY_ID ?? "").trim();
  /* Un identifiant Clarity n'a que des lettres et des chiffres : tout autre caractère est refusé avant d'entrer dans une adresse de script. */
  return /^[a-z0-9]{4,32}$/i.test(v) ? v : null;
})();
