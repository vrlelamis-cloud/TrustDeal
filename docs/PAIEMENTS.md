# Brancher un vrai prestataire

TrustDeal n'a **aucun** accord avec MTN, Orange ou un agrégateur. Il faut d'abord un contrat avec un prestataire habilité qui accepte de garder les fonds jusqu'à la réception, puis de verser ou de rembourser.

1. Créer `src/server/payments/<nom>.ts` qui respecte l'interface `PaymentProvider` (`provider.ts`).
2. L'enregistrer dans `src/server/payments/index.ts`.
3. Ajouter ses clés dans `src/lib/env.ts`, jamais dans le code ni avec le préfixe `NEXT_PUBLIC_`.
4. Déclarer chez lui l'adresse `https://ton-domaine/api/v1/webhooks/payments/<nom>`.
5. Mettre `PAYMENT_PROVIDER=<nom>`. L'application exige alors aussi de vrais emails et ferme les routes de démo.
6. Rejouer les tests dans l'environnement de test **du prestataire**, dont les coupures réseau.

Points à obtenir par écrit : clé d'idempotence, consultation de l'état d'une opération, signature des webhooks, durée maximale de garde des fonds, remboursement après plusieurs jours, enregistrement des vendeurs bénéficiaires, frais et plafonds.

`getOperation()` doit interroger le prestataire et renvoyer le montant réellement payé : si ce montant diffère, TrustDeal refuse la confirmation et l'inscrit au journal.

Ajouter les conditions de garde et de versement au contrat utilisateur avant la mise en service.
