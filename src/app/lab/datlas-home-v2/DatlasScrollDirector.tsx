"use client";

import { ArrowDown, ArrowUpRight, Globe2, Menu, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { chapters, cities, clamp, ease, indicators, links, motion, stopAt, straits, type Point } from "./config";
import { DatlasGlobeScene } from "./DatlasGlobeScene";
import styles from "./home.module.css";

function Logo() {
  return (
    <a className={styles.logo} href="/" aria-label="Datlas, accueil actuel">
      <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <g transform="rotate(29 18 18)">
          <circle cx="18" cy="18" r="16" />
          <ellipse cx="18" cy="18" rx="8" ry="16"/>
          <path d="M2 18h32M5 9q13 6 26 0M5 27q13-6 26 0M18 2v32"/>
        </g>
      </svg>DATLAS
    </a>
  );
}

function Navigation() {
  const panel = useRef<HTMLDialogElement>(null);
  const items = [
    ["Économie", links.economy], ["Conflits", links.conflicts],
    ["Comparer", links.compare], ["Articles", links.articles],
  ];
  return (
    <header className={styles.header}>
      <Logo />
      <nav aria-label="Rubriques">{items.map(([name, href]) => <a key={href} href={href}>{name}</a>)}</nav>
      <button onClick={() => panel.current?.showModal()} aria-haspopup="dialog">Menu <Menu size={19} /></button>
      <dialog ref={panel} aria-label="Menu" onClick={e => { if (e.target === panel.current) panel.current?.close(); }}>
        <nav onClick={() => panel.current?.close()}>
          <button aria-label="Fermer le menu"><X /></button>
          {[["Accueil actuel", "/"], ["Test · DATLAS V2", "#debut"], ...items, ["Démographie", "/demographie"],
            ["Ressources", "/ressources"], ["Forum", "/forum"], ["Mon compte", "/compte"]].map(([name, href]) =>
            <a key={href} href={href}>{name}<ArrowUpRight size={18}/></a>)}
        </nav>
      </dialog>
    </header>
  );
}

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
  const last = index === chapters.length - 1;
  const Heading = index ? "h2" : "h1";
  return (
    <article data-chapter={index} className={styles.chapter} inert={index !== 0}>
      {last ? <Logo /> : <div className={styles.label}>{item.label}</div>}
      <Heading>
        {item.title.map((line, i) => (
          <span key={line} style={{ "--line": i } as CSSProperties}>
            {i === item.title.length - 1 ? <em>{line}</em> : <strong>{line}</strong>}{" "}
          </span>
        ))}
      </Heading>
      <p>{item.text.replace(" :", "\u00a0:")}</p>
      {last && <b>Comprendre vite. Comprendre vraiment. Penser par soi-même.</b>}
      {item.action && (
        <div className={styles.actions}>
          <a href={item.action[1]}>{item.action[0]} <ArrowUpRight aria-label="↗" size={18}/></a>
          {last && <a href={links.articles}>Découvrir les articles <ArrowUpRight aria-label="↗" size={18}/></a>}
        </div>
      )}
      {index === 2 && <span className="sr-only">PIB, dette publique, inflation.</span>}
      {index === 3 && <span className="sr-only">Canal de Suez, mer Rouge et détroit de Bab el-Mandeb.</span>}
      {index === 4 && <span className="sr-only">Comparaison illustrative de la France et du Brésil.</span>}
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

export function DatlasScrollDirector() {
  const root = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const pause = useRef(false);

  useEffect(() => {
    const track = root.current!;
    const stage = track.firstElementChild as HTMLElement;
    const blocks = Array.from(stage.querySelectorAll<HTMLElement>("[data-chapter]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, elapsed = 0, dirty = true, visible = true;
    let active = -1, progress = -1;
    const pointer: Point = [0,0], target: Point = [0,0];
    const scene = DatlasGlobeScene(stage, wake);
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
      const p = clamp(-track.getBoundingClientRect().top / (track.offsetHeight - stage.clientHeight));
      const index = chapters.reduce((current, ch, i) => p >= ch.start ? i : current, 0);
      if (active !== index) {
        active = index;
        setChapter(index);
        blocks.forEach((b, i) => { b.inert = i !== index; });
      }
      const still = reduced.matches;
      const position = still ? stopAt(index) : p;
      if (position !== progress) {
        progress = position;
        blocks.forEach((block, i) => {
          const start = chapters[i].start;
          const end = chapters[i+1]?.start ?? 2;
          const enter = i ? ease((progress - start) / motion.transition + .24) : 1;
          const leave = ease((progress - end) / motion.transition + .76);
          const opacity = enter - leave;
          block.style.opacity = String(opacity);
          block.style.visibility = opacity > 0 ? "visible" : "hidden";
          block.style.setProperty("--shift", String(1 - enter - leave));
          if (i === 2 || i === 4) {
            stage.style.setProperty(i === 2 ? "--eco" : "--compare", String(opacity));
          }
        });
      }
      const moving = scene.animated() && !still && !pause.current;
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
      scene.draw(progress, index, drift, pointer, still);
      if (stage.dataset.spin !== String(scene.animated())) stage.dataset.spin = String(scene.animated());
      if (moving && (pan || progress < .155 || progress > .89)) frame = requestAnimationFrame(update);
    }
    const move = (e: PointerEvent) => {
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
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("click", wake);
      reduced.removeEventListener("change", wake);
    };
  }, []);

  return (
    <div ref={root} className={styles.track} style={{ "--screens": motion.scrollScreens } as CSSProperties}>
      <div className={styles.stage} data-paused={paused} data-rotating={chapter === 0 || chapter === chapters.length - 1}>
        <Navigation />
        <div data-field className={styles.field}>
          <div className={styles.aura} />
          <canvas aria-hidden />
          <canvas aria-hidden />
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
        <div className={styles.shade} />
        {chapters.map((item, index) => <Chapter index={index} key={item.name} />)}
        <div className={styles.controls}>
          <button className={styles.down} onClick={() => goTo(root.current!, chapter+1)} aria-label="Défiler pour explorer ↓">
            <span><ArrowDown size={18}/></span> <b>DÉFILER POUR EXPLORER</b>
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
            <Globe2 size={16}/><span data-coords />
            <button aria-label={paused ? "Reprendre la rotation" : "Suspendre la rotation"} onClick={() => {
              pause.current = !pause.current;
              setPaused(pause.current);
            }}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
