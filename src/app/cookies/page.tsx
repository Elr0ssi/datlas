import type { Metadata } from "next";
import Link from "next/link";
import { PageDoc } from "@/components/legal/PageDoc";
import { CLARITY_ACTIF, MAJ_LEGAL, STOCKAGE_NAVIGATEUR } from "@/data/legal";
import { BoutonChoix } from "@/components/mesure/BoutonChoix";
import "@/components/mesure/mesure.css";

export const metadata: Metadata = {
  title: { absolute: "Cookies et stockage local | Datlas" },
  description: "Aucun traceur publicitaire, une mesure d'audience sans cookie : la liste complète de ce que Datlas range dans votre navigateur, et comment gérer vos choix.",
  alternates: { canonical: "/cookies" },
};

export default function Page() {
  return (
    <PageDoc
      chemin="/cookies"
      titre="Cookies et stockage local"
      chapo={
        CLARITY_ACTIF
          ? "Pas de publicité, pas de bouton de réseau social qui vous piste. Datlas compte ses visites sans cookie ; une mesure plus détaillée (Microsoft Clarity) ne fonctionne qu'avec votre accord, que vous pouvez retirer à tout moment."
          : "Pas de publicité, pas de bouton de réseau social qui vous piste, et une mesure d'audience sans cookie : c'est pourquoi le site ne vous présente aucun bandeau de consentement."
      }
      maj={MAJ_LEGAL}
      sections={[
        {
          id: "principe",
          titre: CLARITY_ACTIF ? "Ce qui demande votre accord, et ce qui ne le demande pas" : "Pourquoi aucun bandeau de consentement",
          blocs: [
            "L'article 82 de la loi Informatique et Libertés et les lignes directrices de la CNIL n'exigent un consentement que pour les traceurs déposés ou lus dans votre navigateur qui ne sont pas strictement nécessaires au service demandé : publicité, mesure d'audience non exemptée, partage sur les réseaux sociaux.",
            "Les éléments ci-dessous servent à faire fonctionner ce que vous demandez (rester connecté, garder votre carnet) ou à retenir vos propres réglages d'affichage. Ils ne sont lus par aucun tiers.",
            ...(CLARITY_ACTIF
              ? [
                  "Seuls les cookies de Microsoft Clarity, qui mesurent en détail l'usage des pages (cartes de chaleur, défilement, enregistrements anonymisés), dépendent de votre accord. Tant que vous n'avez pas accepté, le script Clarity n'est pas chargé du tout.",
                  { noeud: <BoutonChoix /> },
                ]
              : []),
          ],
        },
        {
          id: "audience",
          titre: "La mesure d'audience sans cookie",
          blocs: [
            "Datlas compte ses visites avec Vercel Web Analytics et mesure la vitesse de ses pages avec Vercel Speed Insights. Ces deux outils ne déposent aucun cookie et ne lisent rien dans votre navigateur : ils comptent des pages vues, des sites d'origine, des pays, des types d'appareil et des temps de chargement, de façon agrégée.",
            "Les adresses des pages leur sont transmises sans leurs paramètres, à l'exception des paramètres de campagne (utm_…) : aucun texte saisi, aucun jeton de connexion ne leur parvient.",
          ],
        },
        {
          id: "liste",
          titre: "La liste complète",
          blocs: [
            { tableau: { entetes: ["Nom", "Type", "À quoi il sert", "Durée", "Nature"], lignes: STOCKAGE_NAVIGATEUR.map((s) => [s.nom, s.type, s.finalite, s.duree, s.necessaire]) } },
            "Le stockage local reste sur votre appareil : il n'est pas envoyé à nos serveurs à chaque page, contrairement à un cookie. Seul le carnet est copié dans votre compte, et seulement si vous êtes connecté.",
          ],
        },
        {
          id: "tiers",
          titre: "Aucun contenu tiers qui vous piste sans votre accord",
          blocs: [
            `Les polices de caractères sont servies par Datlas lui-même, les drapeaux sont dessinés par votre appareil et les fonds de carte sont des fichiers du site : en lisant une page, votre navigateur ne contacte aucun service de publicité ni de réseau social. La mesure d'audience passe par le domaine de Datlas lui-même${CLARITY_ACTIF ? " ; Microsoft Clarity n'est contacté qu'après votre accord" : ""}.`,
          ],
        },
        {
          id: "gerer",
          titre: "Gérer ou supprimer ces éléments",
          blocs: [
            { liste: [
              "Se déconnecter supprime le cookie de session.",
              "Les réglages de votre navigateur permettent d'effacer les cookies et les « données de site » de Datlas (Chrome : Paramètres › Confidentialité et sécurité › Cookies ; Safari : Réglages › Safari › Avancé › Données de sites web ; Firefox : Paramètres › Vie privée et sécurité).",
              "Effacer les données du site supprime aussi le carnet gardé sans compte : pensez à vous connecter avant, pour le retrouver dans votre espace.",
            ] },
            { noeud: <p>Pour le traitement de vos données de compte, voir la <Link href="/confidentialite">politique de confidentialité</Link>.</p> },
          ],
        },
      ]}
    />
  );
}
