# Architecture

```
prisma/              schéma, migrations SQL, données fictives
src/lib/             règles pures : montants, statuts, validation, textes, formats
src/server/          sécurité, sessions, fichiers, notifications
src/server/payments/ contrat PaymentProvider + simulateur
src/server/services/ métier : auth, transactions, payments, disputes, admin
src/app/api/v1/      routes HTTP, fines : elles valident puis appellent un service
src/app/, components/ écrans
tests/               tests unitaires et d'intégration
```

Les écrans lisent les données par les services et écrivent toujours par l'API `/api/v1`. Une application mobile utilise la même API.

**Paiement direct.** `Transaction.payTiming` vaut `ON_DELIVERY` ou `BEFORE_SHIPPING` ; absent, l'argent passe par un prestataire. Les étapes autorisées sont dans `DIRECT` (`src/lib/status.ts`). La base refuse à une vente directe tout statut « gardé », « versé » ou « remboursé » et toute commission.

## Cycle d'une transaction

```
AWAITING_BUYER → AWAITING_PAYMENT → PAYMENT_PROCESSING → PAYMENT_CONFIRMED → SHIPMENT_AUTHORIZED
              → SHIPPED → RECEIVED → PAYOUT_CONFIRMED
SHIPMENT_AUTHORIZED ou SHIPPED → DISPUTED → REFUNDED | PAYOUT_CONFIRMED | reprise
AWAITING_BUYER ou AWAITING_PAYMENT → CANCELLED
```

`src/lib/status.ts` liste chaque passage et qui peut le faire. Seul `PROVIDER` peut confirmer un paiement, un versement ou un remboursement. `transition()` est l'unique fonction qui change un statut : elle vérifie la règle, puis met à jour la ligne seulement si le statut n'a pas bougé entre-temps.

## Garanties tenues par PostgreSQL

La migration `integrity` protège les données même en cas de bug applicatif : un seul encaissement vivant par transaction, versement **ou** remboursement mais jamais les deux, montants cohérents et figés, transaction close figée, journaux impossibles à modifier ou effacer.

## Commission

Taux en points de base (300 = 3 %), sur le prix du produit seulement, arrondi au franc le plus proche, en entiers. Pour 50 000 FCFA : commission de 1 500.

| Qui paie | L'acheteur paie | Le vendeur reçoit |
| --- | --- | --- |
| Acheteur | 51 500 | 50 000 |
| Vendeur | 50 000 | 48 500 |
| Moitié-moitié | 50 750 | 49 250 |

## Sécurité

| Risque | Protection |
| --- | --- |
| Mots de passe | Argon2id, sel unique. Les anciennes empreintes scrypt sont remplacées à la connexion |
| Essais répétés | 6 par compte et 200 par IP en 15 min. Seuil IP élevé car les opérateurs mobiles partagent les adresses |
| Sessions | jeton aléatoire, empreinte seule en base, cookie HttpOnly, SameSite, Secure en HTTPS, 14 jours |
| CSRF | SameSite=Lax et contrôle de l'origine |
| XSS | échappement React et politique de contenu avec nonce |
| Injection SQL | requêtes paramétrées |
| Fichiers | image décodée et réencodée, métadonnées GPS retirées, accès contrôlé à chaque lecture |
| Pièce d'identité | visible par le seul contrôleur, consultation tracée, image effacée après décision |
| Actions sensibles des administrateurs | mot de passe redemandé, valable 10 min, action journalisée et signalée |
| Rencontre | code HMAC calculé avec le secret du serveur, différent toutes les 30 s, réservé aux deux comptes de la vente, jamais enregistré |
| Alertes | échecs de connexion, vague d'inscriptions, erreurs, faux webhooks, montant différent, action sensible |
| Webhooks | signature, horodatage, unicité, puis vérification auprès du prestataire |

## API mobile

Envoyer `X-Client: mobile` à `POST /api/v1/auth/login` : la réponse contient `token`. L'envoyer ensuite dans `Authorization: Bearer …`.

| Méthode | Route | Rôle |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | compte |
| POST | `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`, `/auth/resend-verification` | email |
| POST | `/auth/otp/request`, `/auth/otp/verify` | connexion par téléphone |
| GET, PATCH, DELETE | `/me` | profil, réglages, suppression |
| POST | `/me/password`, `/me/phone/request`, `/me/phone/verify`, `/me/identity` | sécurité |
| GET | `/me/revenues` | revenus du vendeur |
| POST | `/files?purpose=PRODUCT_PHOTO` | corps = image brute, 6 Mo au plus |
| GET | `/files/:id` | image, droits vérifiés |
| GET, POST | `/transactions` | liste, création |
| POST | `/transactions/quote` | simulation des frais |
| GET | `/transactions/:id` | détail |
| POST, DELETE | `/transactions/:id/invitation` | nouveau lien, désactivation |
| POST | `/transactions/:id/pay` | en-tête `Idempotency-Key` obligatoire |
| POST | `/transactions/:id/ship`, `/receive`, `/cancel`, `/disputes`, `/review` | étapes |
| GET | `/transactions/:id/meet` | code de rencontre des deux parties, paiement gardé seulement |
| GET | `/invitations/:token` | fiche publique |
| POST | `/invitations/:token/accept` | acceptation |
| GET | `/payments/:id` | état vérifié auprès du prestataire |
| POST | `/webhooks/payments/:provider` | réservé au prestataire |
| POST | `/sandbox/payments/:id` | démo seulement |
| GET, POST | `/disputes`, `/disputes/:id`, `/disputes/:id/messages` | litiges |
| GET, POST | `/notifications`, `/notifications/read` | notifications |
| POST | `/reports` | signalement ou correction du TrustScore |
| | `/admin/*` | une permission par route |

Erreur : `{ "error": { "code", "message", "fields" } }`, dans la langue du client.
