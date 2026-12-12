"use client";

import { ArrowDown, ArrowUpRight, Landmark, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MarqueDatlas } from "@/components/concept/pieces";
import { useTheme } from "@/components/concept/Theme";
import { webglDisponible } from "@/components/globe/webgl";
import { arrivee, chapters, cities, escales, clamp, ease, indicators, links, motion, stopAt, straits, type Point } from "./config";
import { DatlasGlobeScene } from "./DatlasGlobeScene";
import { Exploration, type ExplorationProps } from "./Exploration";
import styles from "./home.module.css";

const GlobePoints = dynamic(() => import("@/components/globe/InteractiveGlobeIcons"), { ssr: false });
type Chiffre = { chiffre: string; label: string; source: string };
const anchors = [[-39, 38], [55, 24], [-12, -16]];

function Curve() {
  return (
    <svg viewBox="0 0 150 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path pathLength="1" d="M0 37L15 31 26 34 48 19 64 24 74 17 90 23 115 7 125 13 150 2" />
    </svg>
  );
}

function DataOverlay() {
  return (
    <>
      <div className={styles.indicators} aria-hidden>
        {indicators.map((name, i) => <span key={name}>{name}{i === 0 && <Curve />}</span>)}
      </div>
      <div className={styles.comparison} aria-hidden>
        <small>Exemple illustratif</small>
        <b>France &nbsp; / &nbsp; Brésil</b>
        <Curve />
        <i /><i /><i />
      </div>
    </>
  );
}

function Chapter({ index }: { index: number }) {
  const item = chapters[index];
  if (!item.title || !item.text) return null;
  const title = item.title;
  const last = index === chapters.length - 1;
  const Heading = index ? "h2" : "h1";
  return (
    <article data-chapter={index} className={styles.chapter} inert={index !== 0}>
      {last ? <Link className={styles.logo} href="/"><MarqueDatlas />Datlas</Link> :
        <div className="ax-etiq">{item.label}</div>}
      <Heading className="ax-h1">
        {title.map((line, i) => (
          <span key={line} style={{ "--line": i } as CSSProperties}>
            {i === title.length - 1 ? <em className="ax-h1-v">{line}</em> : <strong>{line}</strong>}{" "}
          </span>
        ))}
      </Heading>
      <p className="ax-ouv-s">{item.text.replace(" :", "\u00a0:")}</p>
      {index === 0 && <nav className={styles.shortcuts} aria-label="Accès direct">
        {escales.map(({ id, nom }) => <a key={id} href={`#${id}`}>{nom}<ArrowDown size={14} /></a>)}
      </nav>}
      {last && <b>Comprendre vite. Comprendre vraiment. Penser par soi-même.</b>}
      {item.action && (
        <div className={styles.actions}>
          <Link prefetch={false} className="ax-bouton ax-bouton-vif" href={item.action[1]}>{item.action[0]} <ArrowUpRight aria-label="↗" size={18}/></Link>
          {last && <Link prefetch={false} className="ax-bouton" href={links.articles}>Découvrir les articles <ArrowUpRight aria-label="↗" size={18}/></Link>}
        </div>
      )}
      {item.step === "economy" && <span className="sr-only">PIB, dette publique, inflation.</span>}
      {item.step === "sea" && <span className="sr-only">Canal de Suez, mer Rouge et détroit de Bab el-Mandeb.</span>}
      {item.step === "compare" && <span className="sr-only">Comparaison illustrative de la France et du Brésil.</span>}
    </article>
  );
}

function goTo(root: HTMLElement, index: number) {
  const top = window.scrollY + root.getBoundingClientRect().top;
  const distance = root.offsetHeight - root.firstElementChild!.clientHeight;
  window.scrollTo({
    top: top + (index === chapters.length ? root.offsetHeight : distance * stopAt(index)),
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

export function DatlasScrollDirector({ chiffres, ...donnees }: { chiffres: Chiffre[] } & ExplorationProps) {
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
  const [paused, setPaused] = useState(false);
  const pause = useRef(false);

  useEffect(() => {
    const track = root.current!;
    const stage = track.firstElementChild as HTMLElement;
    const blocks = chapters.map((_, i) => stage.querySelector<HTMLElement>(`[data-chapter="${i}"]`)!);
    const figures = chapters.findIndex(c => c.step === "figures");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, elapsed = 0, dirty = true, visible = true;
    let active = -1, progress = -1, precedent = -1;
    let settling = false;
    const pointer: Point = [0,0], target: Point = [0,0];
    const available = webglDisponible();
    setGpu(available);
    const scene = DatlasGlobeScene(stage, vue.current, available, wake);
    function wake() {
      dirty = true;
      if (!frame && visible) frame = requestAnimationFrame(update);
    }
    function update(time: number) {
      frame = 0;
      const dt = Math.min(80, time - last);
      if (!dirty && !settling && dt < 1000 / motion.fps - 1) {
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
      const moving = available && !still && !pause.current;
      if (moving) elapsed += dt / 1000;
      const drift = 26 * Math.sin(elapsed * motion.degreesPerSecond / 26);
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
      scene.draw(progress, drift, [pointer[0] + hand.lon * scale, pointer[1] + hand.lat * scale], still);
      if (stage.dataset.spin !== String(available)) stage.dataset.spin = String(available);
      if (settling || (moving && (pan || index === 0 || index === chapters.length - 1))) {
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
      if (e.pointerType !== "mouse" || reduced.matches || pause.current) return;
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
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", wake);
      globe.removeEventListener("pointerdown", start);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("click", wake);
      reduced.removeEventListener("change", wake);
    };
  }, [theme]);

  return (
    <div ref={root} className={styles.track} style={{ "--screens": motion.scrollScreens } as CSSProperties}>
      <div className={styles.stage} data-paused={paused} data-rotating={chapter === 0 || chapter === chapters.length - 1}>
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
          {Object.keys(cities).map(city => (
            <button type="button" className={styles.pin} key={city} data-pin={city} aria-label={city} onClick={e => e.currentTarget.focus({ preventScroll: true })} hidden>
              <span>{city}</span>
            </button>
          ))}
          {Object.keys(straits).map(name => (
            <div className={styles.pin} key={name} data-pin={name} hidden><span>{name}</span></div>
          ))}
          <DataOverlay />
        </div>

        {chapters.map(({ step }, index) => (
          step === "figures" || step === "articles" || step === "ranking"
            ? <Exploration key={step} {...donnees} index={index} step={step} actif={repere} choisir={setRepere}/>
            : <Chapter index={index} key={step} />
        ))}
        <div className={styles.controls}>
          <button className={`ax-bouton ax-bouton-vif ${styles.down}`} onClick={() => goTo(root.current!, chapter+1)} aria-label="Défiler pour explorer ↓">
            <b>DÉFILER POUR EXPLORER</b> <ArrowDown size={17}/>
          </button>
          <nav aria-label="Chapitres">
            <span>0{chapter + 1}</span>
            {chapters.map(({name}, i) => (
              <button key={name} onClick={() => goTo(root.current!, i)} aria-label={name}
                title={name} aria-current={chapter === i ? "step" : undefined} />
            ))}
            <span>0{chapters.length}</span>
          </nav>
          <div className={styles.rotation}>
            <Link href="/" prefetch={false}>Accueil actuel</Link>
            <button aria-label={paused ? "Reprendre la rotation" : "Suspendre la rotation"} onClick={() => {
              pause.current = !pause.current;
              setPaused(pause.current);
            }}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>
          </div>
        </div>
      </div>
      {escales.map(({ id, position }) =>
        <div key={id} id={id} className={styles.anchor} style={{ top: (position * motion.scrollScreens * 100) + "svh" }}/>)}
    </div>
  );
}
