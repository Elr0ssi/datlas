"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, type KeyboardEvent, useEffect, useRef, useState } from "react";

type Props = {
  id: string;
  langue: "fr" | "en";
  titre: string;
  cartes: { id: string; tag: string; titre: string; contenu: ReactNode }[];
  classe?: string;
  verticale?: boolean;
};

const labels = {
  fr: { previous: "Fiche précédente", next: "Fiche suivante", position: "Fiche", of: "sur", hint: "Balayez ou utilisez les flèches", list: "Voir toutes les fiches", carousel: "Lire en carrousel" },
  en: { previous: "Previous card", next: "Next card", position: "Card", of: "of", hint: "Swipe or use the arrows", list: "Read all cards", carousel: "Use carousel" },
};

export function CarrouselDossier({ id, langue, titre, cartes, classe = "", verticale = false }: Props) {
  const champ = useRef<HTMLOListElement>(null);
  const [indice, setIndice] = useState(0);
  const [lecture, setLecture] = useState(verticale);
  const t = labels[langue];

  useEffect(() => {
    const liste = champ.current;
    if (!liste || !lecture) return;
    if (!("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(
      (items) => {
        const item = items.find((el) => el.isIntersecting);
        if (item) setIndice(Number((item.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-30% 0px -43% 0px" },
    );
    for (const e of Array.from(liste.children)) obs.observe(e);
    return () => obs.disconnect();
  }, [lecture]);

  const lire = (n: number) => {
    const liste = champ.current;
    const cible = liste?.children[Math.max(0, Math.min(n, cartes.length - 1))] as HTMLElement | undefined;
    if (!liste || !cible || lecture) return;
    const limite = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    liste.scrollTo({ left: cible.offsetLeft, behavior: limite ? "instant" : "smooth" });
  };

  const maj = () => {
    if (lecture || !champ.current) return;
    const liste = champ.current;
    const candidats = Array.from(liste.children) as HTMLElement[];
    if (candidats.length === 0) return;
    const proche = candidats.reduce((a, b) => Math.abs(a.offsetLeft - liste.scrollLeft) < Math.abs(b.offsetLeft - liste.scrollLeft) ? a : b);
    setIndice(Number(proche.dataset.index));
  };

  const clavier = (e: KeyboardEvent<HTMLOListElement>) => {
    if (lecture || e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const choix: Record<string, number> = { ArrowRight: indice + 1, ArrowLeft: indice - 1, Home: 0, End: cartes.length - 1 };
    if (e.key in choix) { e.preventDefault(); lire(choix[e.key]); }
  };

  return <div className={`dconf-carousel ${classe}${lecture ? " dconf-carousel--lecture" : ""}`}>
    <div className="dconf-carousel-bar" hidden={cartes.length <= 1}>
      <div>
        <span className="dconf-carousel-counter" aria-live="polite" aria-atomic="true">{t.position} {indice + 1} {t.of} {cartes.length}</span>
        {!lecture && <span className="dconf-carousel-hint">{t.hint}</span>}
      </div>
      <div className="dconf-carousel-actions">
        <button className="dconf-carousel-mode" type="button" aria-controls={id} aria-expanded={lecture} onClick={() => {
          if (lecture && champ.current) champ.current.scrollLeft = 0;
          setIndice(0);
          setLecture(!lecture);
        }}>{lecture ? t.carousel : t.list}</button>
        {!lecture && <>
          <button type="button" aria-controls={id} aria-label={t.previous} disabled={indice === 0} onClick={() => lire(indice - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" aria-controls={id} aria-label={t.next} disabled={indice === cartes.length - 1} onClick={() => lire(indice + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
        </>}
      </div>
    </div>
    <ol id={id} ref={champ} className={`dconf-track${lecture ? " dconf-track--vertical" : ""}`} tabIndex={lecture ? undefined : 0} aria-label={titre} onScroll={maj} onKeyDown={clavier}>
      {cartes.map((c, i) => <li key={c.id} id={c.id} data-index={i} className="dconf-slide" data-current={i === indice || undefined}>
        <p className="dconf-slide-tag"><span>{String(i + 1).padStart(2, "0")}</span>{c.tag}</p>
        <h3>{c.titre}</h3>
        <div className="dconf-slide-contenu">{c.contenu}</div>
      </li>)}
    </ol>
    {!lecture && cartes.length > 1 && <div className="dconf-carousel-index" aria-label={titre}>
      {cartes.map((c, i) => <button key={c.id} type="button" aria-current={i === indice ? "step" : undefined} aria-controls={id}
        title={c.titre} aria-label={`${i + 1}. ${c.tag}: ${c.titre}`} onClick={() => lire(i)}>{String(i + 1).padStart(2, "0")}</button>)}
    </div>}
  </div>;
}
