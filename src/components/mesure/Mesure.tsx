"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { CLARITY_ID, enregistrerChoix, lireChoix, surChoix, surRouverture, type Choix } from "@/lib/mesure/consentement";
import { mesurer, type Carte } from "@/lib/mesure/evenements";
import "./mesure.css";

/* ═══════════════════════════════════════════════════════════════════════════
   LA MESURE D'AUDIENCE ET DE PERFORMANCE, POUR TOUT LE SITE

   Posée une fois dans le layout racine :
     - Vercel Web Analytics : pages vues, visiteurs, sources, pays, appareils.
       Sans cookie ; les adresses partent sans leurs paramètres (sauf utm_*),
       pour qu'aucun jeton ni texte saisi ne quitte le navigateur.
     - Vercel Speed Insights : LCP, INP, CLS, FCP, TTFB, mesurés chez les
       vrais visiteurs, avec la même règle sur les adresses.
     - Microsoft Clarity : seulement si un identifiant est configuré, et
       seulement après l'accord du visiteur. Rien n'est chargé avant.
     - Les événements de navigation Datlas (article lu, carte ouverte).
   Les scripts sont chargés après l'affichage, sans bloquer la page.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Garde le chemin et les seuls paramètres de campagne. */
function nettoyer(url: string): string {
  try {
    const u = new URL(url);
    const garde = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      if (/^utm_(source|medium|campaign|term|content)$/.test(k)) garde.set(k, v);
    });
    const q = garde.toString();
    return `${u.origin}${u.pathname}${q ? `?${q}` : ""}`;
  } catch {
    return url;
  }
}

const CARTES: Record<string, Carte> = { "/economie": "economie", "/demographie": "demographie", "/conflits": "conflits", "/ressources": "ressources" };

/** Ce que l'adresse dit de la page : une carte, un article, ou rien. */
function lireRoute(chemin: string) {
  if (CARTES[chemin]) return mesurer({ nom: "carte_ouverte", carte: CARTES[chemin] });
  let m = chemin.match(/^\/articles\/([^/]+)$/);
  if (m) return mesurer({ nom: "article_consulte", rubrique: "articles", article: m[1] });
  m = chemin.match(/^\/pays\/([^/]+)\/dette-publique$/);
  if (m) return mesurer({ nom: "article_consulte", rubrique: "dette-publique", article: m[1] });
  m = chemin.match(/^\/dette-publique\/(?:analyses\/)?([^/]+)$/);
  if (m) return mesurer({ nom: "article_consulte", rubrique: "dette-publique", article: m[1] });
  m = chemin.match(/^\/ressources\/([^/]+)$/);
  if (m) return mesurer({ nom: "article_consulte", rubrique: "ressources", article: m[1] });
}

/* ── Microsoft Clarity ──────────────────────────────────────────────────── */

function chargerClarity(id: string) {
  if (window.datlasClarity) return;
  /* Le chargeur officiel de Clarity : une file d'attente, puis le script, en asynchrone. */
  const w = window as unknown as { clarity?: { (...a: unknown[]): void; q?: unknown[][] } };
  if (!w.clarity) {
    const f = ((...a: unknown[]) => {
      (f.q = f.q || []).push(a);
    }) as { (...a: unknown[]): void; q?: unknown[][] };
    w.clarity = f;
  }
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${id}`;
  document.head.appendChild(s);
  /* Le consentement est transmis explicitement : mesure acceptée, publicité refusée. */
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  window.datlasClarity = true;
}

function couperClarity() {
  if (!window.datlasClarity) return;
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  /* Efface les cookies Clarity et arrête la collecte. */
  window.clarity?.("consent", false);
  window.datlasClarity = false;
}

function Bandeau({ onChoix }: { onChoix: (c: Choix) => void }) {
  return (
    <div className="dm-bandeau" role="dialog" aria-modal="false" aria-labelledby="dm-t" aria-describedby="dm-d">
      <p id="dm-t" className="dm-t">Aider Datlas à s&apos;améliorer</p>
      <p id="dm-d" className="dm-d">
        Nous mesurons l&apos;audience sans cookie. Avec votre accord, Microsoft Clarity enregistre aussi, de façon anonymisée, la façon dont les pages sont utilisées (clics,
        défilement) pour améliorer les cartes et les articles. Les champs de saisie sont masqués. <a href="/cookies">En savoir plus</a>
      </p>
      <div className="dm-b">
        <button type="button" onClick={() => onChoix("refuse")}>
          Refuser
        </button>
        <button type="button" onClick={() => onChoix("accepte")}>
          Accepter
        </button>
      </div>
    </div>
  );
}

export function Mesure() {
  const chemin = usePathname();
  const [bandeau, setBandeau] = useState(false);

  /* Un événement par page de carte ou d'article ; la page vue elle-même est comptée par Vercel. */
  useEffect(() => {
    if (chemin) lireRoute(chemin);
    if (window.datlasClarity) window.clarity?.("set", "rubrique", chemin?.split("/")[1] || "accueil");
  }, [chemin]);

  useEffect(() => {
    if (!CLARITY_ID) return;
    const id = CLARITY_ID;
    const applique = (c: Choix | null) => {
      if (c === "accepte") chargerClarity(id);
      else couperClarity();
    };
    const c = lireChoix();
    applique(c);
    /* Le bandeau attend que la page soit posée : il ne dispute pas le premier affichage. */
    const t = c === null ? window.setTimeout(() => setBandeau(true), 1200) : 0;
    const off1 = surChoix((x) => {
      applique(x);
      setBandeau(false);
    });
    const off2 = surRouverture(() => setBandeau(true));
    return () => {
      window.clearTimeout(t);
      off1();
      off2();
    };
  }, []);

  return (
    <>
      <Analytics beforeSend={(e) => ({ ...e, url: nettoyer(e.url) })} />
      <SpeedInsights beforeSend={(e) => ({ ...e, url: nettoyer(e.url) })} />
      {bandeau && CLARITY_ID ? <Bandeau onChoix={enregistrerChoix} /> : null}
    </>
  );
}
