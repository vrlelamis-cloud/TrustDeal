# TrustDeal

*L'acheteur vérifie. Le vendeur est payé.*

Application web qui sécurise les ventes entre particuliers au Cameroun (FCFA, français et anglais). L'acheteur paie, un partenaire de paiement garde l'argent, le vendeur est payé quand la réception est confirmée.

> **Version de démonstration.** Le partenaire de paiement, les emails et les SMS sont simulés. Aucun argent réel ne circule. Ne l'utilise pas pour de vraies ventes avant d'avoir lu [docs/JURIDIQUE.md](docs/JURIDIQUE.md).

**Deux versions, un seul code.** `PAYMENT_PROVIDER=sandbox` : démo, tout est simulé. `PAYMENT_PROVIDER=direct` : version officielle, l'acheteur paie le vendeur lui-même (voir `docs/MISE-EN-LIGNE.md`).

## Installer

Il faut Node.js 22 ou plus et une base PostgreSQL 14 ou plus.

```bash
npm ci
cp .env.example .env
npm run secret          # à lancer deux fois : APP_SECRET puis PAYMENT_WEBHOOK_SECRET dans .env
# renseigner aussi DATABASE_URL dans .env
npm run db:generate     # client Prisma
npm run db:migrate      # crée les tables
npm run db:seed         # comptes et ventes fictifs ; affiche les mots de passe
npm run dev             # http://localhost:3000
```

Mise en ligne : [Vercel](docs/VERCEL.md), [Cloudflare](docs/CLOUDFLARE.md) ou [Render et autres](docs/DEPLOIEMENT.md).

## Essayer en 3 minutes

1. Connecte-toi en vendeur (`vendeur@demo.trustdeal.test`), crée une transaction, copie le lien.
2. Dans une fenêtre privée, ouvre le lien et connecte-toi en acheteur (`acheteur@demo.trustdeal.test`).
3. Accepte, paie, choisis « Simuler un paiement réussi ».
4. Côté vendeur : déclare l'expédition. Côté acheteur : confirme la réception, ou ouvre un litige.
5. Avec une « Remise en main propre » : ouvre la rencontre sur deux téléphones et compare le code.
6. En administrateur (`admin@demo.trustdeal.test`) : tranche le litige.

Avec un compte neuf, le lien de confirmation se lit dans **Profil > Mes emails et SMS de démo**.

## Tester

```bash
createdb trustdeal_test     # la base est VIDÉE à chaque lancement ; son nom doit contenir « test »
TEST_DATABASE_URL=postgresql://… npm test
npm run typecheck
npm run secrets             # cherche un secret dans le code et l'historique
npm run hooks               # une fois : bloque un secret avant chaque enregistrement
```

Les tests appellent les vraies routes de l'API sur une vraie base PostgreSQL : inscription, connexion, création, invitation (expirée, révoquée, prise par deux acheteurs à la fois), commission, paiement simulé, doubles paiements, webhooks dupliqués ou falsifiés, montants invalides, transitions interdites, livraison, rencontre, litiges, droits d'accès. S'y ajoutent le sceau, les montants en toutes lettres et le contraste des couleurs.

## Ce qui est réel, simulé ou absent

| Fonction | État |
| --- | --- |
| Comptes, sessions, rôles, transactions, liens, livraison, litiges, avis, TrustScore, notifications dans l'application, administration, journaux | **Fonctionne** |
| Rencontre (code commun sur deux téléphones) | **Fonctionne**. Prouve que les deux comptes de la vente sont là, pas l'identité des personnes |
| Paiement MTN / Orange, versement, remboursement | **Simulé**, aucun accord avec ces opérateurs |
| Emails | **Simulés** par défaut. L'envoi SMTP est écrit mais n'a pas été essayé avec un vrai serveur |
| SMS et connexion par téléphone | **Simulés**, aucun fournisseur branché |
| Contrôle d'identité | **Manuel** par un administrateur. Ce n'est pas une vérification officielle |
| Suivi du colis | **Déclaré** par le vendeur, sans lien avec le transporteur |
| Application Flutter ou React Native | **À faire**. L'API accepte déjà un jeton Bearer |

## Limites connues

- **L'acheteur qui ne répond plus** : pas de versement automatique après un délai. Le vendeur doit ouvrir un litige. Le délai est une décision contractuelle à prendre.
- **Remboursement partiel** : non prévu. Une décision rembourse tout ou verse tout.
- **Compte de versement du vendeur** : à enregistrer chez le futur prestataire, l'application ne le demande pas encore.
- **Photos dans PostgreSQL** : pratique pour une démo. Prévoir un stockage objet privé au-delà de quelques milliers de ventes (`src/server/files.ts`).
- **Double authentification des administrateurs** : absente. À ajouter avant tout lancement réel.
- **CAPTCHA** : absent, il faut un compte chez un fournisseur.
- **Sauvegarde automatique de la base** : à activer chez l'hébergeur avant tout lancement réel.
- **Audit de sécurité externe** : non réalisé.

## Documentation

- [Architecture et API](docs/ARCHITECTURE.md)
- [Design : le sceau, les couleurs, les règles](docs/DESIGN.md)
- [Brancher un vrai prestataire de paiement](docs/PAIEMENTS.md)
- [Déploiement sur Vercel](docs/VERCEL.md)
- [Déploiement sur Cloudflare](docs/CLOUDFLARE.md)
- [Déploiement sur Render ou ailleurs](docs/DEPLOIEMENT.md)
- [Rapport de sécurité](docs/SECURITE.md)
- [Revenir en arrière après une panne](docs/RETOUR-ARRIERE.md)
- [Points juridiques à valider](docs/JURIDIQUE.md)
