import { SelectionApprentissage } from "@/components/apprentissage/SelectionApprentissage";
import { Progression } from "@/components/navigation/Progression";
import { Mesure } from "@/components/mesure/Mesure";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { jsonLdString } from "@/lib/schema";
import "./globals.css";
import "./mobile.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-inter",
});

import { DESCRIPTION_SITE, TITRE_ACCUEIL, ID_ORGANISATION, ID_SITE, SITE_URL as siteUrl } from "@/lib/site";

/* L'écran entier : le fond de la page passe sous l'encoche et l'heure, comme sur une app. */
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fdfdfe",
};

export const metadata: Metadata = {
  title: {
    default: TITRE_ACCUEIL,
    template: "%s | Datlas",
  },
  description: DESCRIPTION_SITE,
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    siteName: "Datlas",
    locale: "fr_FR",
    url: siteUrl,
    title: TITRE_ACCUEIL,
    description: DESCRIPTION_SITE,
  },
  twitter: { card: "summary_large_image", title: TITRE_ACCUEIL, description: DESCRIPTION_SITE },
  /* La vérification de propriété des outils pour webmasters, si elle passe par une balise (la vérification DNS du domaine n'en a pas besoin).
     Les valeurs viennent des variables d'environnement : aucun identifiant n'est écrit dans le code. */
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": ID_SITE,
    name: "Datlas",
    description: DESCRIPTION_SITE,
    url: siteUrl,
    inLanguage: "fr",
    copyrightHolder: { "@id": ID_ORGANISATION },
    publisher: { "@id": ID_ORGANISATION },
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ID_ORGANISATION,
    name: "Datlas",
    url: siteUrl,
    description: DESCRIPTION_SITE,
    logo: { "@type": "ImageObject", url: `${siteUrl}/icon-512.png`, width: 512, height: 512 },
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: `${siteUrl}/contact`, availableLanguage: ["French", "English"] },
    publishingPrinciples: `${siteUrl}/methodologie`,
    correctionsPolicy: `${siteUrl}/methodologie#corrections`,
    ethicsPolicy: `${siteUrl}/methodologie#independance`,
    ownershipFundingInfo: `${siteUrl}/mentions-legales`,
    actionableFeedbackPolicy: `${siteUrl}/contact`,
    knowsAbout: ["Économie mondiale", "Produit intérieur brut", "Dette publique", "Démographie", "Population mondiale", "Conflits armés", "Géopolitique", "Production agricole mondiale"],
  };

  return (
    <html lang="fr" suppressHydrationWarning className={inter.variable} data-concept="clair" data-scroll-behavior="smooth">
      <head>
        <meta name="theme-color" content="#fdfdfe" />
        {/* Le thème des pages Datlas, posé avant le premier rendu. Le défaut
            est le clair ; seul un choix explicite de la nuit le remplace. Sans
            ce passage, une page choisie en nuit apparaîtrait claire le temps
            d'une image, puis basculerait. Il ne fait rien d'autre que relire
            un choix déjà pris, et se tait si le stockage est fermé. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              /* Les anciennes clés (du temps où le site s'appelait autrement) passent une fois sous leur nom Datlas, sans perdre les réglages. */
              'try{var m={"visualize-theme-v2":"datlas-theme","visualize-monnaie":"datlas-monnaie","visualize-tableau-v4":"datlas-tableau","visualize-globe-perso-v3":"datlas-globe-perso","visualize-compare-v2":"datlas-comparateur"};for(var k in m){var v=localStorage.getItem(k);if(v!==null){if(localStorage.getItem(m[k])===null)localStorage.setItem(m[k],v);localStorage.removeItem(k)}}localStorage.removeItem("ted-dashboard-v1");if(localStorage.getItem("datlas-theme")==="nuit")delete document.documentElement.dataset.concept}catch(e){}',
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(organizationSchema) }}
        />
      </head>
      <body style={{ fontFamily: "var(--font-inter), 'Inter', system-ui, sans-serif" }}>
        <Progression />
        {children}
        <SelectionApprentissage />
        <Mesure />
      </body>
    </html>
  );
}
