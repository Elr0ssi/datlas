"use client";

import { useSyncExternalStore } from "react";

const production = process.env.NEXT_PUBLIC_VERCEL_ENV === "production";
const instantServeur = () => production;
const instantClient = () => production || ["datlas.world", "www.datlas.world"].includes(window.location.hostname);
const abonnement = () => () => {};

/** Les previews et le développement gardent leurs rubriques de travail. */
export function useRubriquesEnPause() {
  return useSyncExternalStore(abonnement, instantClient, instantServeur);
}

const RUBRIQUES_EN_PAUSE = ["/conflits", "/forum", "/articles", "/lab/datlas-home-v2"];

export function rubriqueEnPause(href: string) {
  const cible = href.split(/[?#]/, 1)[0];
  return RUBRIQUES_EN_PAUSE.some((racine) => cible === racine || cible.startsWith(racine + "/"));
}

/** À utiliser sans href et sans gestionnaire de clic : pas de navigation, même au clavier. */
export const entreeEnPause = {
  "aria-disabled": true,
  "data-rubrique-pause": "",
  role: "link",
  title: "En préparation",
} as const;
