# Mesure d'audience, performance et référencement

## Ce qui est en place

| Outil | Où | Cookie | Consentement |
|---|---|---|---|
| Vercel Web Analytics | `src/components/mesure/Mesure.tsx` (posé dans `src/app/layout.tsx`) | Non | Non requis |
| Vercel Speed Insights | idem | Non | Non requis |
| Microsoft Clarity | idem, chargé seulement si `NEXT_PUBLIC_CLARITY_ID` est défini **et** que le visiteur accepte | Oui | Requis (bandeau) |

- Les adresses envoyées à Vercel perdent leurs paramètres, sauf `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`.
- Le choix du visiteur est gardé six mois (`datlas-consentement` dans le stockage local), puis redemandé. Le bouton « Gérer mes choix » de `/cookies` rouvre le bandeau.
- Clarity reçoit le signal `consentv2` (mesure accordée, publicité refusée) ; un refus appelle `clarity("consent", false)`, qui efface ses cookies.
- Les formulaires (compte, profil, contact, forum) et l'espace personnel portent `data-clarity-mask="true"`.
- Les pages `/cookies` et `/confidentialite` ne mentionnent Clarity que s'il est configuré.

## Variables d'environnement (Vercel › Settings › Environment Variables)

| Nom | Valeur | Effet |
|---|---|---|
| `NEXT_PUBLIC_CLARITY_ID` | l'identifiant du projet Clarity | Active le bandeau et Clarity après accord |
| `NEXT_PUBLIC_MESURE_EVENEMENTS_VERCEL` | `1` | Envoie les événements personnalisés à Vercel (offre Pro) |
| `GOOGLE_SITE_VERIFICATION` | le code de la balise Google | Ajoute la balise de vérification (inutile avec la vérification DNS) |
| `BING_SITE_VERIFICATION` | le code `msvalidate.01` | idem pour Bing |

Une variable `NEXT_PUBLIC_…` est lue à la construction : il faut redéployer après l'avoir changée.

## Les événements Datlas

Le catalogue est dans `src/lib/mesure/evenements.ts`. Un composant n'appelle qu'une fonction :

```ts
import { mesurer } from "@/lib/mesure/evenements";
mesurer({ nom: "pays_selectionne", carte: "economie", pays: "France" });
```

Déjà envoyés automatiquement (selon l'adresse) : `carte_ouverte`, `article_consulte`.
Prêts à brancher dans les composants : `pays_selectionne`, `conflit_selectionne`, `globe_interaction` (compté une fois par page et par geste), `filtre_utilise`, `langue_changee`, `contenu_partage`, `visualisation_consultee`, `compte_cree`, `reseau_social_clic`.

Destinations : Clarity (gratuit, si accepté) et Vercel (si `NEXT_PUBLIC_MESURE_EVENEMENTS_VERCEL=1`). Sans les deux, `mesurer()` ne fait rien.
Règle : jamais de donnée personnelle dans les propriétés (ni e-mail, ni pseudo, ni texte saisi, ni identifiant de compte).
