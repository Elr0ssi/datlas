"use client";

import { ArrowDown, ArrowUp, ArrowUpRight, Landmark, Globe2, Users, Boxes, ChartNoAxesCombined, GlobeLock, Ship, Newspaper, MessagesSquare } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTheme } from "@/components/concept/Theme";
import { webglDisponible } from "@/components/globe/webgl";
import { arrivee, chapters, cities, escales, clamp, ease, sections, motion, stopAt, straits, type Point, type Relief, type PaysCompare, type Comparaison } from "./config";
import { DatlasGlobeScene } from "./DatlasGlobeScene";
import { Exploration, type ExplorationProps } from "./Exploration";
import styles from "./home.module.css";
import { ComparateurPIB } from "./ComparateurPIB";

const GlobePoints = dynamic(() => import("@/components/globe/InteractiveGlobeIcons"), { ssr: false });
type Chiffre = { chiffre: string; label: string; source: string };
const anchors = [[-39, 38], [55, 24], [-12, -16]];

const pictos = [ChartNoAxesCombined, Globe2, GlobeLock, Users, Boxes, Ship, Newspaper, MessagesSquare];

function Chapter({ index, relief }: { index: number; relief: Relief[] }) {
  const item = chapters[index];
  if (item.step === "end") return (
    <nav data-chapter={index} className={styles.directory} aria-label="Rubriques Datlas" inert>
      {sections.map(([nom, href], i) => {
        const Icon = pictos[i];
        return <Link key={href} href={href} prefetch={false} style={{ "--i": i } as CSSProperties}>
          <Icon size={20}/>{nom}<ArrowUpRight size={15}/>
        </Link>;
      })}
    </nav>
  );
  const title = item.title;
  if (!title) return null;
  const Heading = index ? "h2" : "h1";
  const pays = relief.filter(p => item.step === (p.asie ? "economy" : "compare"));
  return (
    <article data-chapter={index} data-step={item.step} className={styles.chapter} inert={index !== 0}>
      <Heading className="ax-h1">
        {title.map((line, i) => (
          <span key={line} style={{ "--line": i } as CSSProperties}>
            <strong>{line}</strong>{" "}
          </span>
        ))}
      </Heading>
      {pays.length > 0 && <div className={styles.table}>
        {pays.map((p,i) => <Link key={p.nom} href={p.href} prefetch={false}
          style={{ "--row": i, "--part": p.valeur / Math.max(...pays.map(d => d.valeur)) } as CSSProperties}>
          <span>{p.fr}</span><b>{p.texte}</b><ArrowUpRight size={14} aria-hidden="true"/>
        </Link>)}
        <small>Banque mondiale · FMI · {Array.from(new Set(pays.map(d => d.annee))).join(" / ")}</small>
      </div>}
      {index === 0 && <nav className={styles.shortcuts} aria-label="Accès direct">
        {escales.map(({ id, nom }) => <a key={id} href={`#${id}`}>{nom}<ArrowDown size={14} /></a>)}
      </nav>}
      {item.action && (
        <div className={styles.actions}>
          <Link prefetch={false} className="ax-bouton ax-bouton-vif" href={item.action[1]}>{item.action[0]} <ArrowUpRight aria-hidden="true" size={18}/></Link>
        </div>
      )}
      {item.step === "sea" && <span className="sr-only">Canal de Suez, mer Rouge et détroit de Bab el-Mandeb.</span>}
    </article>
  );
}

function goTo(root: HTMLElement, index: number) {
  const top = window.scrollY + root.getBoundingClientRect().top;
  const distance = root.offsetHeight - root.firstElementChild!.clientHeight;
  window.scrollTo({
    top: top + distance * stopAt(index % chapters.length),
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

export function DatlasScrollDirector({ chiffres, relief, paysComparables, ...donnees }: { chiffres: Chiffre[]; relief: Relief[]; paysComparables: PaysCompare[] } & ExplorationProps) {
  const [theme] = useTheme();
  const sombre = theme === "nuit";
  const [gpu, setGpu] = useState(false);
  const vue = useRef({ lat: 0, lon: 0, etiquettes: 1 });
  const drag = useRef({ x: 0, y: 0, lon: 0, lat: 0 });
  const markers = useMemo(() => chiffres.map(({ chiffre, label, source }, i) => ({
    id: label, icon: Landmark, lat: anchors[i][1], lon: anchors[i][0],
    texte: { chiffre, label, source },
  })), [chiffres]);
  const root = useRef<HTMLDivElement>(null);
  const [repere, setRepere] = useState(0);
  const [chapter, setChapter] = useState(0);
  const selection = useRef<Comparaison>({ selection: paysComparables.slice(0, 2).map(p => p.nom), cible: null, version: 0 });
  const redraw = useRef<() => void>(() => {});
  function comparer(next: Pick<Comparaison, "selection" | "cible">) {
    selection.current = { ...next, version: selection.current.version + 1 };
    redraw.current();
  }

  useEffect(() => {
    const track = root.current!;
    const stage = track.firstElementChild as HTMLElement;
    const blocks = chapters.map((_, i) => stage.querySelector<HTMLElement>(`[data-chapter="${i}"]`)!);
    const figures = chapters.findIndex(c => c.step === "figures");
    const economy = chapters.findIndex(c => c.step === "economy");
    const comparison = chapters.findIndex(c => c.step === "compare");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, elapsed = 0, dirty = true, visible = true;
    let entered = 0, changed = 0, version = -1;
    let active = -1, progress = -1, precedent = -1;
    let settling = false;
    const pointer: Point = [0,0], target: Point = [0,0];
    const available = webglDisponible();
    setGpu(available);
    const scene = DatlasGlobeScene(stage, vue.current, available, wake, relief, paysComparables);
    redraw.current = wake;
    function wake() {
      dirty = true;
      if (!frame && visible) frame = requestAnimationFrame(update);
    }
    function update(time: number) {
      frame = 0;
      const dt = Math.min(80, time - last);
      if (!dirty && dt < 1000 / motion.fps - 1) {
        frame = requestAnimationFrame(update);
        return;
      }
      last = time;
      dirty = false;
      const destination = clamp(-track.getBoundingClientRect().top / (track.offsetHeight - stage.clientHeight));
      const still = reduced.matches;
      // Amortit les crans de molette, sans retarder les sauts par ancre ni bloquer le défilement natif.
      const distance = destination - progress;
      settling = !still && Math.abs(distance) > .00015 && Math.abs(distance) < .08;
      const p = settling ? progress + distance * (1 - Math.exp(-dt / 52)) : destination;
      const index = chapters.reduce((current, ch, i) => p >= ch.start ? i : current, 0);
      if (active !== index) {
        active = index;
        entered = time;
        stage.dataset.chapter = chapters[index].step;
        setChapter(index);
        blocks.forEach((b, i) => { b.inert = i !== index; });
      }
      const position = still ? stopAt(index) : p;
      if (position !== progress) {
        progress = position;
        blocks.forEach((block, i) => {
          const enter = arrivee(progress, i), leave = arrivee(progress, i + 1);
          const amount = enter - leave;
          if (!amount && block.style.visibility === "hidden") return;
          const shift = 1 - enter - leave;
          block.style.visibility = amount > 0 ? "visible" : "hidden";
          block.style.setProperty("--shift", String(shift));
          block.style.setProperty("--amount", String(amount));
          // Les objets restent en mouvement tandis que deux titres se relaient sans se recouvrir.
          const text = ease((amount - .48) / .48);
          block.style.setProperty("--text", String(text));
          block.style.opacity = String(chapters[i].title ? text : amount);
        });
        const tour = clamp((progress - chapters[figures].start) /
          (chapters[figures+1].start - chapters[figures].start));
        blocks[figures].style.setProperty("--tour", String(tour));
        const numero = still || tour < .36 ? 0 : tour < .65 ? 1 : 2;
        if (numero !== precedent) {
          precedent = numero;
          setRepere(numero);
        }
      }
      const moving = available && !still;
      const intro = moving && index === 0;
      // Mouvement d’ouverture bref, pas de lecture automatique en boucle.
      if (intro) elapsed = Math.min(3.2, elapsed + dt / 1000);
      const drift = 15 * ease(elapsed / 3.2);
      const reveal = still ? 1 : clamp((time - entered) / 1180);
      if (version !== selection.current.version) {
        changed = time;
        version = selection.current.version;
      }
      const focus = still ? 1 : clamp((time - changed) / 880);
      const deploiement = still ? 1 : clamp((time - Math.max(changed, entered)) / 1120);
      let pan = false;
      for (let i=0; i<2; i++) {
        const d = target[i] - pointer[i];
        if (moving && Math.abs(d) > .005) {
          pointer[i] += d * (1 - Math.exp(-dt / 180));
          pan = true;
        }
      }
      const scale = 1 - arrivee(progress, 1);
      const hand = drag.current;
      scene.draw(progress, drift, [pointer[0] + hand.lon * scale, pointer[1] + hand.lat * scale], still, index === economy ? reveal : 1, selection.current, focus, index === comparison ? deploiement : 1);
      if (stage.dataset.spin !== String(available)) stage.dataset.spin = String(available);
      if (settling || (moving && pan) || (intro && elapsed < 3.2) || (!still && ((index === economy && reveal < 1) || (index === comparison && deploiement < 1)))) {
        frame = requestAnimationFrame(update);
      }
    }
    const globe = stage.querySelector<HTMLElement>("[data-globe]")!;
    const start = (e: PointerEvent) => {
      if (!available || active !== 0 || reduced.matches) return;
      globe.setPointerCapture(e.pointerId);
      drag.current.x = e.clientX;
      drag.current.y = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (globe.hasPointerCapture(e.pointerId)) {
        const hand = drag.current;
        hand.lon = Math.max(-155, Math.min(155, hand.lon - (e.clientX - hand.x) * .35));
        hand.lat = Math.max(-55, Math.min(55, hand.lat + (e.clientY - hand.y) * .2));
        hand.x = e.clientX;
        hand.y = e.clientY;
        wake();
        return;
      }
      if (e.pointerType !== "mouse" || reduced.matches) return;
      target[0] = (e.clientX / window.innerWidth - .5) * motion.parallax;
      target[1] = (.5 - e.clientY / window.innerHeight) * motion.parallax;
      wake();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(stage);
    const resize = new ResizeObserver(wake);
    resize.observe(stage);
    window.addEventListener("scroll", wake, { passive: true });
    globe.addEventListener("pointerdown", start);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("click", wake);
    reduced.addEventListener("change", wake);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      scene.dispose();
      redraw.current = () => {};
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", wake);
      globe.removeEventListener("pointerdown", start);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("click", wake);
      reduced.removeEventListener("change", wake);
    };
  }, [theme, relief, paysComparables]);

  return (
    <div ref={root} className={styles.track} style={{ "--screens": motion.scrollScreens } as CSSProperties}>
      <div className={styles.stage} data-rotating={chapter === 0}>
        <div className={styles.halo} aria-hidden />
        <div data-field className={styles.field}>
          <div data-globe className={styles.globe}>
            {gpu && <GlobePoints
              vue={vue}
              markers={markers}
              accent="#8b5cff"
              sphereColor={sombre ? "#15102c" : "#f6f3ff"}
              carte={sombre ? undefined : {
                fond: "rgba(255,255,255,0.82)", bord: "rgba(91,45,224,0.16)",
                ombre: "0 12px 28px rgba(60,30,140,0.2)", chiffre: "#17112e", label: "rgba(23,17,46,0.62)",
              }}
              atmosphere={false}
              doux
            />}
          </div>
          <canvas data-overlay aria-hidden />
          <svg className={styles.orbit} viewBox="0 0 300 220" fill="none" aria-hidden>
            <path d="M75 91C-72 106 54 154 230 129C301 119 311 96 225 91" pathLength="1" stroke="currentColor" strokeWidth=".55"/>
            <circle cx="248" cy="126" r="3.1" fill="currentColor"/>
            <circle cx="248" cy="126" r="6" stroke="currentColor" opacity=".5" strokeWidth=".55"/>
          </svg>
          {!gpu && <div className={styles.fallback}>
            {chiffres.map(({ chiffre, label }) => <div key={label}><b>{chiffre}</b>{label}</div>)}
          </div>}
          {Object.keys(cities).map(city => (
            <button type="button" className={styles.pin} key={city} data-pin={city} aria-label={city} onClick={e => e.currentTarget.focus({ preventScroll: true })} hidden>
              <span>{city}</span>
            </button>
          ))}
          {Object.keys(straits).map(name => (
            <div className={styles.pin} key={name} data-pin={name} hidden><span>{name}</span></div>
          ))}
        </div>

        {chapters.map(({ step }, index) => (
          step === "figures" || step === "articles" || step === "ranking"
            ? <Exploration key={step} {...donnees} index={index} step={step} actif={repere} choisir={setRepere}/>
            : step === "compare"
              ? <ComparateurPIB key={step} index={index} pays={paysComparables} changer={comparer}/>
              : <Chapter index={index} relief={relief} key={step} />
        ))}
        <div className={styles.controls}>
          <button className={`ax-bouton ax-bouton-vif ${styles.down}`} onClick={() => goTo(root.current!, chapter+1)} aria-label={chapter === chapters.length - 1 ? "Revenir au globe" : "Défiler pour explorer ↓"}>
            {chapter === chapters.length - 1 ? <ArrowUp size={19}/> : <ArrowDown size={19}/>}
          </button>

        </div>
      </div>
      {escales.map(({ id, position }) =>
        <div key={id} id={id} className={styles.anchor} style={{ top: (position * motion.scrollScreens * 100) + "svh" }}/>)}
    </div>
  );
}
