import type { Metadata } from "next";
import Link from "next/link";
import { socleEco } from "@/data/concept/conceptEconomie";
import { Rankings } from "./rankings";
import s from "../atelier.module.css";

export const metadata: Metadata = { title: "Classements économiques · Atelier Datlas", robots: { index: false, follow: false } };
export default function Page() {
  return <main className={s.frame}><header className={s.head}><Link href="/lab">← Atelier Datlas</Link><h1>Classements économiques</h1>
    <p>Un classement par indicateur et par année. Les valeurs sont reprises du site. Une valeur manquante reste absente du classement. Les chiffres de dette, de chômage et d’entreprises du socle historique ne constituent pas une nouvelle validation statistique.</p></header>
    <Rankings socle={socleEco()} /><Link href="/economie">Voir la rubrique Économie de référence</Link>
  </main>;
}
