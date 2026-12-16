"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PASSAGES, dernier, type Passage } from "./passages";
import { ROUTES, COMPARAISONS } from "./routes";
import { SOURCES, type SourceId } from "./sources";
import type { ResumePortWatch } from "./portwatch";
import { COULEURS, densifier, dessinerFlux, dessinerFond, dessinerRoute, interpoler, preparerFond, projeter, vueEcran, type Fond, type Vue } from "./globe";
import { Simulateur } from "./Simulateur";
import styles from "./lab.module.css";

type Filtre = "navires" | "petrole" | "gnl" | "conteneurs" | "vrac";
type Niveau = "monde" | "region" | "detail";

const FILTRES: { id: Filtre; libelle: string; unite: string; source: string; couleur: string }[] = [
  { id: "navires", libelle: "Tous navires", unite: "navires / jour (moyenne 2025)", source: "IMF PortWatch, comptages AIS", couleur: "#39FF88" },
  { id: "petrole", libelle: "Pétrole", unite: "millions de barils / jour (dernière période EIA)", source: "EIA, World Oil Transit Chokepoints", couleur: "#E3A008" },
  { id: "gnl", libelle: "GNL", unite: "milliards de pieds cubes / jour (dernière période EIA)", source: "EIA, World Oil Transit Chokepoints", couleur: "#00B8D9" },
  { id: "conteneurs", libelle: "Conteneurs", unite: "porte-conteneurs / jour (moyenne 2025)", source: "IMF PortWatch, comptages AIS", couleur: "#2BD677" },
  { id: "vrac", libelle: "Vrac sec", unite: "vraquiers / jour (moyenne 2025)", source: "IMF PortWatch, comptages AIS", couleur: "#9B9B9B" },
];

const MONDE: Vue = { lon: 40, lat: 18, zoom: 1 };
const nf = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });

function valeur(p: Passage, pw: ResumePortWatch | null | undefined, f: Filtre): number | null {
  switch (f) {
    case "navires": return pw?.total ?? null;
    case "conteneurs": return pw?.conteneurs ?? null;
    case "vrac": return pw?.vrac ?? null;
    case "petrole": return dernier(p.petrole)?.v ?? null;
    case "gnl": return dernier(p.gnl)?.v ?? null;
  }
}

export function PassagesLab({ portwatch, portwatchDate }: { portwatch: Record<string, ResumePortWatch | null>; portwatchDate: string }) {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marqueurs = useRef<Record<string, HTMLButtonElement | null>>({});
  const echelle = useRef<HTMLDivElement>(null);
  const vue = useRef<Vue>({ ...MONDE });
  const anim = useRef<{ de: Vue; vers: Vue; t0: number; duree: number; suite?: () => void } | null>(null);
  const fond = useRef<{ bas: Fond | null; haut: Fond | null; chargementHaut: boolean }>({ bas: null, haut: null, chargementHaut: false });
  const phase = useRef(0);
  const redessiner = useRef<() => void>(() => {});

  const [selection, setSelection] = useState<string | null>(null);
  const [niveau, setNiveau] = useState<Niveau>("monde");
  const [filtre, setFiltre] = useState<Filtre>("navires");
  const [comparaison, setComparaison] = useState<string | null>(null);
  const [mouvementReduit, setMouvementReduit] = useState(false);
  const [pause, setPause] = useState(false);
  const [canvasOk, setCanvasOk] = useState(true);
  const [annonce, setAnnonce] = useState("");

  const routesDessin = useMemo(() => ROUTES.map((r) => ({ ...r, pts: densifier(r.points) })), []);
  const filtreInfo = FILTRES.find((f) => f.id === filtre)!;
  const valeurs = useMemo(() => Object.fromEntries(PASSAGES.map((p) => [p.id, valeur(p, portwatch[p.id], filtre)])), [filtre, portwatch]);
  const max = Math.max(...Object.values(valeurs).map((v) => v ?? 0), 0.0001);
  const passage = selection ? PASSAGES.find((p) => p.id === selection) ?? null : null;
  const routesActives = useMemo(() => {
    const c = COMPARAISONS.find((x) => x.id === comparaison);
    if (c) return new Set(c.options.map((o) => o.route).filter(Boolean) as string[]);
    if (selection) return new Set(ROUTES.filter((r) => r.passages.includes(selection)).map((r) => r.id));
    return new Set<string>();
  }, [comparaison, selection]);

  // Préférence de mouvement réduit.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const maj = () => setMouvementReduit(mq.matches);
    maj();
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);

  // Fond de carte : 110m au départ (fichier existant du site), 50m à la demande pour la vue détaillée.
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/geo/ne_110m_admin_0_countries.geojson", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((geo) => { fond.current.bas = preparerFond(geo); redessiner.current(); })
      .catch(() => { /* Sans fond, le globe garde l'océan, les routes et les passages. */ });
    return () => ctrl.abort();
  }, []);

  const chargerHaut = useCallback(() => {
    if (fond.current.haut || fond.current.chargementHaut) return;
    fond.current.chargementHaut = true;
    fetch("/geo/ne_50m_countries.geojson")
      .then((r) => r.json())
      .then((geo) => { fond.current.haut = preparerFond(geo); redessiner.current(); })
      .catch(() => { fond.current.chargementHaut = false; });
  }, []);

  // Dessin.
  const dessiner = useCallback(() => {
    const c = canvas.current, s = scene.current;
    if (!c || !s) return;
    const ctx = c.getContext("2d");
    if (!ctx) { setCanvasOk(false); return; }
    const w = s.clientWidth, h = s.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const v = vueEcran(vue.current, w, h);
    if (vue.current.zoom > 3) chargerHaut();
    const f = vue.current.zoom > 3 && fond.current.haut ? fond.current.haut : fond.current.bas;
    dessinerFond(ctx, v, w, h, f);

    // Routes schématiques.
    ctx.lineCap = "round";
    for (const r of routesDessin) {
      const actif = routesActives.has(r.id);
      ctx.strokeStyle = actif ? COULEURS.routeActive : COULEURS.route;
      ctx.lineWidth = actif ? 2.2 : 1;
      ctx.setLineDash(actif ? [] : [3, 4]);
      dessinerRoute(ctx, v, r.pts);
    }
    ctx.setLineDash([]);

    // Flux : épaisseur proportionnelle à la valeur du filtre.
    for (const p of PASSAGES) {
      const val = valeurs[p.id];
      if (val === null || val === undefined || val <= 0) continue;
      const ep = Math.max(2, (22 * val) / max);
      const sensConnu = (filtre === "petrole" || filtre === "gnl") && p.sens === "aller";
      dessinerFlux(ctx, v, p.axe, p.coord, ep, !sensConnu, phase.current, filtreInfo.couleur);
    }

    // Marqueurs HTML (accessibles au clavier), placés sur la projection.
    for (const p of PASSAGES) {
      const el = marqueurs.current[p.id];
      if (!el) continue;
      const q = projeter(v, p.coord[0], p.coord[1]);
      const dedans = q.visible && q.x > -20 && q.x < w + 20 && q.y > -20 && q.y < h + 20;
      el.style.transform = `translate3d(${q.x}px, ${q.y}px, 0)`;
      el.style.visibility = dedans ? "visible" : "hidden";
    }

    // Échelle graphique (km) au centre de la vue.
    if (echelle.current) {
      const ratio = 2.2 / 7.6;
      const pxParKm = (v.r * Math.sqrt(1 - ratio ** 2)) / (1 - ratio) / 6371;
      const cibles = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
      const km = cibles.find((k) => k * pxParKm >= 60) ?? 2000;
      echelle.current.style.setProperty("--l", `${Math.round(km * pxParKm)}px`);
      echelle.current.dataset.km = `${nf(km, 0)} km`;
    }
  }, [chargerHaut, filtre, filtreInfo.couleur, max, routesActives, routesDessin, valeurs]);

  useEffect(() => { redessiner.current = dessiner; dessiner(); }, [dessiner]);

  // Boucle : uniquement pendant une transition de caméra ou l'animation des flux.
  useEffect(() => {
    let raf = 0, visible = true, dernierT = performance.now();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (scene.current) io.observe(scene.current);
    const boucle = (t: number) => {
      const dt = t - dernierT;
      dernierT = t;
      let changer = false;
      const a = anim.current;
      if (a) {
        const k = Math.min(1, (t - a.t0) / a.duree);
        vue.current = interpoler(a.de, a.vers, k);
        changer = true;
        if (k >= 1) { anim.current = null; a.suite?.(); }
      }
      if (!mouvementReduit && !pause && visible && !document.hidden) {
        phase.current = (phase.current + dt * 0.03) % 1000;
        changer = true;
      }
      if (changer) redessiner.current();
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    const redim = () => redessiner.current();
    window.addEventListener("resize", redim);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", redim); };
  }, [mouvementReduit, pause]);

  const allerA = useCallback((cible: Vue, duree = 1300, suite?: () => void) => {
    if (mouvementReduit) {
      vue.current = cible;
      anim.current = null;
      redessiner.current();
      suite?.();
      return;
    }
    anim.current = { de: { ...vue.current }, vers: cible, t0: performance.now(), duree, suite };
  }, [mouvementReduit]);

  const choisir = useCallback((id: string) => {
    const p = PASSAGES.find((x) => x.id === id)!;
    setSelection(id);
    setComparaison(null);
    setNiveau("region");
    setAnnonce(`${p.nom} : vue régionale, puis vue détaillée.`);
    allerA({ lon: p.coord[0], lat: p.coord[1], zoom: p.zoomRegion }, 1400, () => {
      window.setTimeout(() => {
        setNiveau("detail");
        allerA({ lon: p.coord[0], lat: p.coord[1], zoom: p.zoomDetail }, 1100);
      }, mouvementReduit ? 0 : 500);
    });
  }, [allerA, mouvementReduit]);

  const changerNiveau = (n: Niveau) => {
    setNiveau(n);
    if (n === "monde" || !passage) { allerA({ ...MONDE, lon: passage?.coord[0] ?? MONDE.lon }); return; }
    allerA({ lon: passage.coord[0], lat: passage.coord[1], zoom: n === "region" ? passage.zoomRegion : passage.zoomDetail });
  };

  const zoomer = (k: number) => {
    const z = Math.min(80, Math.max(0.8, vue.current.zoom * k));
    allerA({ ...vue.current, zoom: z }, 350);
  };

  // Rotation au glisser.
  const glisse = useRef<{ x: number; y: number; vue: Vue } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    glisse.current = { x: e.clientX, y: e.clientY, vue: { ...vue.current } };
    anim.current = null;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = glisse.current, s = scene.current;
    if (!g || !s) return;
    const r = Math.min(s.clientWidth, s.clientHeight) * 0.4 * g.vue.zoom * 1.35;
    vue.current = {
      ...g.vue,
      lon: g.vue.lon - ((e.clientX - g.x) / r) * 57.3,
      lat: Math.max(-80, Math.min(80, g.vue.lat + ((e.clientY - g.y) / r) * 57.3)),
    };
    redessiner.current();
  };
  const onPointerUp = () => { glisse.current = null; };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const pas = 8 / Math.sqrt(vue.current.zoom);
    const v = vue.current;
    const cibles: Record<string, Vue> = {
      ArrowLeft: { ...v, lon: v.lon - pas }, ArrowRight: { ...v, lon: v.lon + pas },
      ArrowUp: { ...v, lat: Math.min(80, v.lat + pas) }, ArrowDown: { ...v, lat: Math.max(-80, v.lat - pas) },
    };
    if (cibles[e.key]) { e.preventDefault(); allerA(cibles[e.key], 200); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomer(1.6); }
    else if (e.key === "-") { e.preventDefault(); zoomer(1 / 1.6); }
    else if (e.key === "Escape") { e.preventDefault(); setSelection(null); changerNiveau("monde"); setAnnonce("Vue mondiale."); }
  };

  const comparer = (id: string) => {
    const c = COMPARAISONS.find((x) => x.id === id)!;
    setComparaison(id);
    setSelection(c.passage);
    setNiveau("monde");
    const p = PASSAGES.find((x) => x.id === c.passage)!;
    allerA({ lon: p.coord[0], lat: Math.max(-10, Math.min(30, p.coord[1])), zoom: 0.95 });
  };

  return (
    <div className={styles.lab}>
      <fieldset className={styles.filtres}>
        <legend>Marchandise affichée</legend>
        {FILTRES.map((f) => (
          <label key={f.id} className={styles.puce} data-actif={filtre === f.id || undefined}>
            <input type="radio" name="filtre" value={f.id} checked={filtre === f.id} onChange={() => setFiltre(f.id)} />
            <span className={styles.pastille} style={{ background: f.couleur }} aria-hidden="true" />
            {f.libelle}
          </label>
        ))}
      </fieldset>

      <div className={styles.grille}>
        <div
          ref={scene}
          className={styles.scene}
          tabIndex={0}
          role="application"
          aria-roledescription="globe interactif"
          aria-label="Globe des passages maritimes. Flèches : tourner ; + et − : zoomer ; Échap : vue mondiale. Les mêmes données figurent dans le tableau sous le globe."
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {canvasOk ? (
            <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
          ) : (
            <p className={styles.repli}>Le dessin n&apos;est pas disponible dans ce navigateur. Les chiffres sont dans le tableau ci-dessous.</p>
          )}
          {PASSAGES.map((p) => {
            const v = valeurs[p.id];
            return (
              <button
                key={p.id}
                ref={(el) => { marqueurs.current[p.id] = el; }}
                type="button"
                className={styles.marqueur}
                data-actif={selection === p.id || undefined}
                onClick={() => choisir(p.id)}
                aria-pressed={selection === p.id}
                aria-label={`${p.nom} : ${v === null ? "donnée non disponible" : nf(v) + " " + filtreInfo.unite}`}
              >
                <span className={styles.point} aria-hidden="true" />
                <span className={styles.etiquette} aria-hidden="true">
                  {p.nom.replace(/^(Détroit|Canal|Cap) (de |d'|du )?/, "").replace(/^Détroits danois.*/, "Détroits danois")}
                  <b>{v === null ? "n.d." : nf(v)}</b>
                </span>
              </button>
            );
          })}
          <div className={styles.commandes}>
            <div className={styles.niveaux} role="group" aria-label="Niveau de vue">
              {(["monde", "region", "detail"] as Niveau[]).map((n) => (
                <button key={n} type="button" aria-pressed={niveau === n} disabled={n !== "monde" && !passage} onClick={() => changerNiveau(n)}>
                  {n === "monde" ? "Monde" : n === "region" ? "Région" : "Détail"}
                </button>
              ))}
            </div>
            <div className={styles.zoom} role="group" aria-label="Zoom">
              <button type="button" onClick={() => zoomer(1.6)} aria-label="Zoomer">+</button>
              <button type="button" onClick={() => zoomer(1 / 1.6)} aria-label="Dézoomer">−</button>
            </div>
            {!mouvementReduit && (
              <button type="button" className={styles.pause} onClick={() => setPause((x) => !x)} aria-pressed={pause}>
                {pause ? "Animer les flux" : "Mettre en pause"}
              </button>
            )}
          </div>
          <div ref={echelle} className={styles.echelle} aria-hidden="true" />
          <p className={styles.sr} aria-live="polite">{annonce}</p>
        </div>

        <div className={styles.legendeBloc}>
          <div className={styles.legende}>
            <p><span className={styles.trait} style={{ background: filtreInfo.couleur }} aria-hidden="true" /> Épaisseur proportionnelle à : <strong>{filtreInfo.unite}</strong> — {filtreInfo.source}.</p>
            <p>
              {filtre === "petrole" || filtre === "gnl"
                ? "Flèche simple : sens dominant d'après les origines et destinations EIA ; double flèche : sens non publié."
                : "Double flèche : PortWatch compte les transits sans en publier le sens."}{" "}
              Routes en pointillé : <strong>tracés schématiques</strong>, pas des trajectoires réelles.
            </p>
          </div>
        </div>

        <aside className={styles.panneau} aria-label="Statistiques du passage sélectionné">
          {passage ? <Fiche p={passage} pw={portwatch[passage.id]} portwatchDate={portwatchDate} /> : (
            <div className={styles.vide}>
              <h3>Choisissez un passage</h3>
              <p>Cliquez sur un point du globe, ou parcourez-les au clavier avec la touche Tab. La caméra passe de la vue mondiale à la vue régionale, puis détaillée.</p>
              <ul className={styles.liste}>
                {PASSAGES.map((p) => (
                  <li key={p.id}><button type="button" onClick={() => choisir(p.id)}>{p.nom}</button></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <section className={styles.bloc} aria-labelledby="comparer-t">
        <h2 id="comparer-t">Comparer des itinéraires</h2>
        <p className={styles.note}>Distances et durées publiées par les sources citées ; aucune distance n&apos;est recalculée ici.</p>
        <div className={styles.onglets} role="group" aria-label="Itinéraire">
          {COMPARAISONS.map((c) => (
            <button key={c.id} type="button" aria-pressed={comparaison === c.id} onClick={() => comparer(c.id)}>{c.titre}</button>
          ))}
        </div>
        {COMPARAISONS.filter((c) => c.id === (comparaison ?? COMPARAISONS[0].id)).map((c) => {
          const ref = c.options[0];
          return (
            <div key={c.id}>
              <table className={styles.table}>
                <caption>{c.titre} — {c.hypothese}</caption>
                <thead><tr><th scope="col">Itinéraire</th><th scope="col">Distance (milles nautiques)</th><th scope="col">Durée (jours)</th><th scope="col">Écart avec « {ref.libelle} »</th></tr></thead>
                <tbody>
                  {c.options.map((o) => (
                    <tr key={o.libelle}>
                      <th scope="row">{o.libelle}</th>
                      <td>{o.milles ? nf(o.milles, 0) : "n.d."}</td>
                      <td>{o.jours}</td>
                      <td>{o === ref ? "—" : `${o.milles && ref.milles ? "+" + nf(o.milles - ref.milles, 0) + " milles, " : ""}+${o.jours - ref.jours} jours`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={styles.note}>Source : <a href={SOURCES[c.source].url} target="_blank" rel="noopener">{SOURCES[c.source].organisme}</a>{SOURCES[c.source].acces === "recherche" ? " (chiffres relevés par recherche, page d'origine non consultée : à recouper)" : ""}.</p>
            </div>
          );
        })}
      </section>

      <Simulateur portwatch={portwatch} />
    </div>
  );
}

function Courbe({ serie }: { serie: { periode: string; v: number | null }[] }) {
  const pts = serie.filter((x) => x.v !== null) as { periode: string; v: number }[];
  if (pts.length < 2) return null;
  const W = 300, H = 70;
  const vmax = Math.max(...pts.map((p) => p.v)) || 1;
  const x = (i: number) => (i / (serie.length - 1)) * W;
  const y = (v: number) => H - (v / vmax) * (H - 6) - 2;
  const d = serie.map((p, i) => (p.v === null ? "" : `${i === 0 || serie[i - 1].v === null ? "M" : "L"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`)).join("");
  const debut = serie[0].periode, fin = serie[serie.length - 1].periode;
  const ans = serie.map((p, i) => ({ i, an: p.periode.slice(0, 4), m: p.periode.slice(5) })).filter((p) => p.m === "01");
  return (
    <figure className={styles.courbe}>
      <svg viewBox={`0 0 ${W} ${H + 14}`} role="img" aria-label={`Navires par jour, moyenne mensuelle, de ${debut} à ${fin}. Maximum : ${nf(vmax)}.`}>
        {ans.map((a) => (
          <g key={a.an}>
            <line x1={x(a.i)} x2={x(a.i)} y1={0} y2={H} stroke="#E8E8E8" />
            <text x={x(a.i) + 2} y={H + 11} fontSize="9" fill="#6B6B6B">{a.an.slice(2)}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke="#0A0A0A" strokeWidth="1.5" />
      </svg>
      <figcaption>Navires par jour, moyenne mensuelle {debut} – {fin} (dernier mois partiel). Max. {nf(vmax)}.</figcaption>
    </figure>
  );
}

function Lien({ id }: { id: SourceId }) {
  const s = SOURCES[id];
  return <a href={s.url} target="_blank" rel="noopener" title={s.titre}>{s.organisme.split(" (")[0].split(",")[0]}</a>;
}

function Fiche({ p, pw, portwatchDate }: { p: Passage; pw: ResumePortWatch | null | undefined; portwatchDate: string }) {
  const petrole = dernier(p.petrole), gnl = dernier(p.gnl);
  const sources = new Set<SourceId>([...p.geographie.map((g) => g.source), ...p.perturbations.map((e) => e.source)]);
  if (pw) sources.add("portwatch");
  if (petrole || gnl) sources.add("eia");
  return (
    <div className={styles.fiche}>
      <p className={styles.sur}>{p.type} · {p.riverains}</p>
      <h3>{p.nom}</h3>
      <p className={styles.relie}>{p.relie}</p>
      <dl className={styles.chiffres}>
        {pw && (
          <>
            <div><dt>Navires / jour ({pw.annee})</dt><dd>{pw.total === null ? "n.d." : nf(pw.total)}</dd><dd className={styles.src}>observation AIS · <Lien id="portwatch" /></dd></div>
            {pw.dernierMois && <div><dt>Dernier mois publié ({pw.dernierMois.periode}, {pw.dernierMois.jours} j)</dt><dd>{pw.dernierMois.parJour === null ? "n.d." : nf(pw.dernierMois.parJour)}</dd><dd className={styles.src}>jusqu&apos;au {pw.dernierMois.dernierJour} · <Lien id="portwatch" /></dd></div>}
            <div><dt>Navires / jour (2023)</dt><dd>{pw.parAn["2023"] === null ? "n.d." : nf(pw.parAn["2023"]!)}</dd><dd className={styles.src}>avant la crise de la mer Rouge</dd></div>
          </>
        )}
        {petrole && <div><dt>Pétrole ({petrole.periode})</dt><dd>{nf(petrole.v)} Mb/j</dd><dd className={styles.src}>{petrole.nature} · <Lien id="eia" /></dd></div>}
        {gnl && <div><dt>GNL ({gnl.periode})</dt><dd>{nf(gnl.v)} Gpi³/j</dd><dd className={styles.src}>{gnl.nature} · <Lien id="eia" /></dd></div>}
      </dl>
      {pw && (
        <p className={styles.types}>
          Par type ({pw.annee}, navires/jour) : pétroliers {pw.petroliers === null ? "n.d." : nf(pw.petroliers)} · porte-conteneurs {pw.conteneurs === null ? "n.d." : nf(pw.conteneurs)} · vraquiers {pw.vrac === null ? "n.d." : nf(pw.vrac)}
          {pw.capaciteKt !== null && <> · port en lourd estimé {nf(pw.capaciteKt, 0)} kt/jour</>}.
        </p>
      )}
      {pw && <Courbe serie={pw.serie} />}
      {!pw && <p className={styles.note}>Ce passage n&apos;est pas suivi par PortWatch : pas de comptage de navires.</p>}
      {p.eiaPerimetre && <p className={styles.note}>Périmètre EIA : {p.eiaPerimetre}</p>}
      {p.petrole && p.petrole.length > 1 && (
        <p className={styles.note}>Série pétrole (Mb/j) : {p.petrole.map((c) => `${c.periode} ${nf(c.v)}`).join(" ; ")}.</p>
      )}

      <h4>Géographie et gabarits</h4>
      <ul className={styles.faits}>
        {p.geographie.map((g) => <li key={g.libelle}><strong>{g.libelle}</strong> : {g.valeur}</li>)}
        {p.transit && <li><strong>{p.transit.libelle}</strong> : {p.transit.valeur} (<Lien id={p.transit.source} />)</li>}
      </ul>

      <h4>Péage</h4>
      <p>{p.peage.texte}</p>
      {p.peage.exemples && (
        <ul className={styles.faits}>
          {p.peage.exemples.map((x) => <li key={x.libelle}><strong>{x.libelle}</strong> : {x.valeur} <em>({x.nature})</em> — <Lien id={x.source} /></li>)}
        </ul>
      )}

      <h4>Cargaisons et dépendances</h4>
      <p>{p.cargaisons}</p>
      {p.dependants && <p>{p.dependants.libelle} : {p.dependants.valeur} (<Lien id={p.dependants.source} />)</p>}

      <h4>Alternatives</h4>
      <p>{p.alternatives}</p>

      {p.perturbations.length > 0 && (
        <>
          <h4>Perturbations</h4>
          <ul className={styles.faits}>
            {p.perturbations.map((e) => <li key={e.date + e.texte.slice(0, 12)}><strong>{e.date}</strong> : {e.texte} (<Lien id={e.source} />)</li>)}
          </ul>
        </>
      )}
      <p className={styles.note}>Sources : {[...sources].map((s, i) => <span key={s}>{i ? ", " : ""}<Lien id={s} /></span>)}. PortWatch récupéré le {portwatchDate}.</p>
    </div>
  );
}
