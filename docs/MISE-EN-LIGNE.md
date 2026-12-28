# Mettre en ligne la version officielle

Version « paiement direct » : l'acheteur paie le vendeur lui-même. TrustDeal n'encaisse, ne garde et ne rembourse rien. La démo reste à part, sur Vercel, avec sa propre base.

## Ce qu'il faut

1. Une adresse Gmail réservée à TrustDeal, avec la validation en deux étapes, puis un **mot de passe d'application** (Compte Google > Sécurité). Cette adresse est publique et devient le compte administrateur.
2. Un compte Netlify, relié à GitHub. L'offre gratuite accepte les projets commerciaux.

## Étapes

1. Netlify : **Add new project > Import from Git > TrustDeal**, branche `main`.
2. Ajouter trois variables avant de publier :
   - `GMAIL_USER` : l'adresse Gmail
   - `GMAIL_APP_PASSWORD` : le mot de passe d'application (cocher « secret »)
   - `PUBLISHER` : ton nom complet, ou celui de l'entreprise. Il s'affiche dans les conditions.
3. Créer la base : onglet **Database** du projet, puis relancer la publication si la première a échoué.
4. Sur le site, créer un compte **avec l'adresse Gmail de TrustDeal** et ouvrir le lien reçu. Ce compte devient administrateur, une seule fois. À faire avant de partager l'adresse du site.
5. Faire une vente d'essai avec un deuxième compte, puis la montrer à quelqu'un d'autre avant l'ouverture.

## Limites de l'offre gratuite (relevées le 28 décembre 2026)

- Netlify : 300 crédits par mois, 15 par publication. Sans crédit, le site peut s'arrêter jusqu'au mois suivant : publier rarement.
- Base Netlify : 5 Go, 48 unités de calcul par mois, sauvegarde d'un jour seulement.
- Gmail : nombre d'emails par jour limité par Google.

## Avant de faire payer

- Activité déclarée, puis avis d'un juriste sur `JURIDIQUE.md`.
- Commission : seulement avec un prestataire de paiement (`PAIEMENTS.md`). En paiement direct, la base refuse toute commission.
- Abonnement vendeur : à coder quand de vrais vendeurs en veulent un.
