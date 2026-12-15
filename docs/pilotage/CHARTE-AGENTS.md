# Charte commune des agents DATLAS

Lue par chaque agent avant toute intervention. Rédigée par l'agent principal (direction technique).

## Règles absolues
1. Rien n'est supprimé, remplacé ou dégradé : ni onglet, ni fonctionnalité, ni visualisation, ni donnée, ni fichier.
2. Modification additive et non destructive → autorisée dans l'existant, **uniquement dans les fichiers de son périmètre**.
3. Refonte, remplacement, changement de technologie ou d'UX → **nouvelle route expérimentale** sous `/lab/<nom>` (bandeau « Expérimental », `robots: { index: false, follow: false }`, aucun import modifiant le comportement des pages existantes).
4. Ne jamais inventer une donnée. Une absence reste une absence (pas de zéro). Distinguer observation / estimation / projection / revendication.
5. Toute donnée porte sa source exacte (organisme, jeu, code de série, URL, date de récupération).
6. Les remplacements de données existantes sont préparés dans `docs/pilotage/staging/` et jamais appliqués dans `data/` sans validation du fondateur.
7. Aucun secret, aucune clé, aucune dépense, aucun déploiement, aucune modification de Supabase ou Vercel en production.
8. **Aucun `git commit` / `git push` dans l'arbre principal** : l'agent principal consolide. (Les agents en worktree isolé committent sur leur propre branche.)
9. Seul l'agent n°9 (contrôle qualité) lance `npm run build` dans l'arbre principal. Les autres se limitent à `npx tsc --noEmit` ou travaillent dans leur worktree.
10. Distinguer dans les rapports les **faits vérifiés** (avec fichier:ligne ou URL) des **hypothèses**.

## Réseau disponible
API Banque mondiale, FMI (imf.org, portwatch), OCDE (sdmx.oecd.org), Eurostat (ec.europa.eu), OMS (ghoapi), OIT (rplumber.ilo.org), ONU population/stats, UN Comtrade, UCDP, FAO, Our World in Data, Wikipedia. WebSearch / web-fetch pour le reste.

## Format de restitution (fichier `docs/pilotage/agents/NN-nom.md`)
1. Synthèse (10 lignes max)
2. Travaux réellement effectués
3. Constats vérifiés (avec preuves)
4. Recommandations : constat · problème/opportunité · recommandation · justification · sources · fichiers · dépendances · valeur · complexité · coûts · risques · critères de validation · **P0/P1/P2/P3**
5. Fichiers analysés / fichiers créés / fichiers modifiés
6. Tests réalisés et résultats
7. Besoins envers les autres agents
8. Décisions nécessitant le fondateur
