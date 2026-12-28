# Design

Base : `design-system/trustdeal/MASTER.md`, commencé avec UI/UX Pro Max. Les pages qui s'en écartent ont leur fiche dans `design-system/trustdeal/pages/`.

## Idée directrice : une vente, deux moitiés

Autrefois, deux personnes qui passaient un accord coupaient un sceau en deux et gardaient chacune leur moitié. TrustDeal reprend cette idée.

- **Le sceau** : chaque vente a le sien, calculé à partir de sa référence (`src/lib/seal.ts`). Même référence, même dessin. Rien n'est enregistré.
- **Deux moitiés** : l'acheteur à gauche, en bleu ; le vendeur à droite, en vert. Elles se rapprochent à chaque étape et se touchent à la réception.
- **Quatre anneaux** : accord, paiement, expédition, réception. Ils s'allument du centre vers le bord.
- **Une pièce d'or** : l'argent. Trois arrêts : acheteur, partenaire (au centre), vendeur. Elle ne bouge que si l'argent bouge.
- **Fin de vente** : un trait d'or referme la coupe. **Litige** : le bord devient rouge. **Annulée** : tout devient gris.

`SEAL` donne l'état de chaque statut, et un test vérifie qu'aucun statut ne manque.

## On sait toujours où est l'argent

- La même question partout, « Où est l'argent ? », avec une réponse en une phrase (`deal-header.tsx`).
- Le sceau est un dessin : il est masqué aux lecteurs d'écran, et le texte à côté dit la même chose.
- L'or est réservé à la pièce et au trait de fin de vente, jamais à un bouton.
- Le TrustScore s'affiche à l'encre : c'est un repère, pas une garantie.

## Où vit le sceau

| Écran | Rôle |
|---|---|
| Accueil public | Le prix s'écrit dans la pièce et regrave le sceau. Au défilement, l'argent et le colis se croisent entre les moitiés |
| Listes | Petit format : on reconnaît la vente et son étape |
| Détail, paiement, litige | L'état exact de la vente |
| Lien d'invitation, aperçu WhatsApp | La moitié de l'acheteur est en pointillé : elle reste à prendre |
| Réception | On rapproche les deux moitiés du doigt, ou on coche la case |
| Rencontre | Chaque téléphone montre une moitié, et un code commun |
| Connexion, erreurs, écrans vides | Moitiés éteintes, écartées ou en pointillé |

## On refuse

Badges « 100 % sécurisé », logos de partenaires sans accord, avis ou chiffres inventés, vert sur un score faible, dégradés, lueurs, cartes dans des cartes, violet, emoji en guise d'icône.

## Logo

Deux moitiés en S autour d'une pièce d'or. En petit : à plat (`logo.tsx`), pour rester net. En relief : l'icône de l'application (`public/icon.svg`).

## Thèmes

Auto, Clair ou Sombre. Sans choix, le site suit le téléphone. Les couleurs sont des jetons écrits une seule fois par thème dans `src/app/globals.css` ; aucune couleur brute dans les composants, sauf l'image d'aperçu (`src/server/preview.tsx`), dessinée hors du navigateur.
