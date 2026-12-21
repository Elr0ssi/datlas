"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Les valeurs et la géométrie restent disponibles sans JavaScript. */
export function AnimerGraphique({ children }: { children: ReactNode }) {
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const noeud = cadre.current;
    if (!noeud || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vue = new IntersectionObserver(([entree]) => {
      if (!entree?.isIntersecting) return;
      noeud.dataset.entree = "oui";
      vue.disconnect();
    }, { threshold: .22 });
    vue.observe(noeud);
    return () => vue.disconnect();
  }, []);
  return <div ref={cadre} className="dch-plot">{children}</div>;
}
