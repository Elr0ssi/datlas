export type LangueDossier = "fr" | "en";
export type SourcesDossier = { id: string; label: string; url: string; detail: string };
type References = { refs: string[] };

export interface VersionDossier {
  slug: string;
  title: string;
  description: string;
  kicker: string;
  summary: string;
  stats: ({ value: string; label: string; detail: string } & References)[];
  timeline: ({ date: string; title: string; text: string } & References)[];
  groups: { title: string; actors: ({ name: string; flag?: string; role: string } & References)[] }[];
  reading: ({ note: string; title: string; explanation: string; check: string } & References)[];
  sections: ({ title: string; paragraphs: string[] } & References)[];
  comparison: {
    title: string;
    intro: string;
    columns: [string, string, string];
    rows: ({ label: string; a: string; b: string } & References)[];
    note: string;
  };
  faq: ({ question: string; answer: string } & References)[];
  sources: SourcesDossier[];
}

export type Dossier = Record<LangueDossier, VersionDossier>;
