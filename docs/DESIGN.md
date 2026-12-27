# Design

Base : `design-system/trustdeal/MASTER.md`, généré avec UI/UX Pro Max (requête « banking finance secure trust »).

## Idée directrice : on sait toujours où est l'argent
- **Se voit** : une seule pièce d'or, sur un seul trajet à trois arrêts (acheteur, partenaire, vendeur), de l'accueil public jusqu'au litige.
- **S'entend** : la même question partout, « Où est l'argent ? », avec une réponse en une phrase.
- **Se sent** : la pièce ne bouge que si l'argent bouge. Un litige rougit son bord, il ne change pas sa couleur.
- **On refuse** : badges « 100 % sécurisé », logos de partenaires sans accord, vert sur un score faible.

## Ce qui est suivi
- Bleu marine et or, gris ardoise pour le texte secondaire, fonds `#F8FAFC` (clair) et `#050A18` (sombre).
- IBM Plex Sans partout, hébergée avec le site. Transitions de 200 à 250 ms.
- Effet de verre réservé au menu mobile. Pas de violet, pas d'emoji en guise d'icône.

## Ce qui est adapté au projet
- Les actions restent bleues et le vert indique l'argent protégé : ce sont les deux couleurs du logo.
- L'or est réservé à la pièce (logo, accueil, trajet de l'argent) et à ses effets, jamais à un bouton.
- Le TrustScore d'une autre personne s'affiche en couleur neutre : c'est un repère, pas une garantie.

## Logo
Deux moitiés en S, l'acheteur (bleu) et le vendeur (vert), s'enlacent en bouclier autour d'une pièce d'or.
Dessin : `src/components/shield-art.tsx`. Version fixe : `logo.tsx`. Version animée : `trust-shield.tsx`.

## Thèmes
Auto, Clair ou Sombre. Sans choix, le site suit le téléphone. Les couleurs sont des jetons dans `src/app/globals.css` ; aucune couleur brute dans les composants, sauf le dessin du logo.
Toute couleur ajoutée doit être vérifiée dans les deux thèmes : 4,5:1 pour le texte courant, 3:1 pour les grands titres.
