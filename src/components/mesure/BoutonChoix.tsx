"use client";

import { rouvrirChoix } from "@/lib/mesure/consentement";

/** Rouvre le bandeau de choix : retirer son accord est aussi simple que le donner. */
export function BoutonChoix() {
  return (
    <button type="button" className="dm-gerer" onClick={rouvrirChoix}>
      Gérer mes choix
    </button>
  );
}
