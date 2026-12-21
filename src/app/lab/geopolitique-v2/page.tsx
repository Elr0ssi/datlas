import type { Metadata } from "next";
import Link from "next/link";
import { CarteOrganisations } from "@/components/lab-geopolitique/CarteOrganisations";
import { HAUTEUR, LARGEUR, formesDuMonde } from "@/components/lab-geopolitique/carte";
import { ORGANISATIONS } from "@/components/lab-geopolitique/organisations";
import s from "../atelier.module.css";
export const metadata: Metadata = { title:"Alliances · Atelier Datlas", robots:{index:false,follow:false} };
export default function Page() { return <main className={s.frame}>
  <header className={s.head}><Link href="/lab">← Atelier Datlas</Link><h1>Alliances et organisations</h1>
  <p>Choisissez une organisation pour voir ses membres et leur statut. L’appartenance à une union, à une alliance et à un forum n’implique pas les mêmes engagements.</p>
  <p className={s.caption}>Prototype de revue · état des listes au 15 décembre 2026. Les frontières sont indicatives.</p></header>
  <CarteOrganisations formes={formesDuMonde()} organisations={ORGANISATIONS} largeur={LARGEUR} hauteur={HAUTEUR} />
</main>; }
