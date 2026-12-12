import type { Metadata, Viewport } from "next";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { assets, sections } from "./config";
import { DatlasScrollDirector } from "./DatlasScrollDirector";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "Test V2 · Le monde en perspective",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#071109" };

export default function DatlasHomeV2() {
  return (
    <main className={styles.home} id="debut">
      <link rel="preload" href={assets + "terre-mobile.webp"} as="image" media="(max-width: 819px)" />
      <link rel="preload" href={assets + "terre.webp"} as="image" media="(min-width: 820px)" />
      <DatlasScrollDirector />
      <section id="explorer" className={styles.explore} aria-labelledby="titre-exploration">
        <h2 id="titre-exploration">À vous <em>d'explorer.</em></h2>
        <p>Choisissez un sujet. Découvrez les mécanismes. Approfondissez votre compréhension.</p>
        <nav aria-label="Explorer les rubriques">
          {sections.map(([title, text, href], i) => (
            <a key={href} href={href}>
              <small>0{i + 1}</small><strong>{title}</strong>
              <span>{text}{i === 2 && <small>Balance commerciale par pays</small>}</span>
              <ArrowUpRight aria-hidden />
            </a>
          ))}
        </nav>
        <footer>
          <a href="/">DATLAS</a>
          <small>Frontières · Natural Earth &nbsp; / &nbsp; Lumières nocturnes · <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">NASA Earth Observatory, Black Marble 2016</a></small>
          <a href="#debut" aria-label="Retour au début"><ArrowUp /></a>
        </footer>
      </section>
    </main>
  );
}
