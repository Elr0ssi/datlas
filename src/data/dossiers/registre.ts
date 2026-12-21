import type { LangueDossier } from "./types";
import { ukraine } from "./ukraine";
import { wwii } from "./wwii";

export const DOSSIERS_CONFLITS = [
  { id: "ukraine", versions: ukraine, periode: "2014 →", pays: [{ slug: "ukraine", fr: "Ukraine" }, { slug: "russie", fr: "Russie" }] },
  { id: "wwii", versions: wwii, periode: "1939 — 1945", pays: [] },
] as const;

export type EntreeDossier = (typeof DOSSIERS_CONFLITS)[number];

export function adresseDossier(article: EntreeDossier, langue: LangueDossier) {
  return `${langue === "en" ? "/en" : ""}/articles/${article.versions[langue].slug}`;
}

export const lireDossier = (slug: string, langue: LangueDossier) =>
  DOSSIERS_CONFLITS.find((x) => x.versions[langue].slug === slug);
