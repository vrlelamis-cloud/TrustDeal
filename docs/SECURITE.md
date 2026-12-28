# Rapport de sécurité, 27 décembre 2026

Contrôle fait avec les listes de « Build with AI » (modules 14, 20, 23 et 24), sur une copie locale du site et avec des comptes fictifs. Ce n'est pas un audit externe.

## Trouvé, corrigé et retesté

| Manque | Correction | Preuve |
| --- | --- | --- |
| Mots de passe en scrypt | Argon2id, anciennes empreintes remplacées à la connexion | test |
| Lien de réinitialisation valable 30 min, message unique | 15 min, « expiré » et « déjà servi » distincts | test |
| Aucune alerte | 6 alertes : journal, notification et tableau de bord. Email si `ALERT_EMAIL` est défini | 4 alertes testées : connexions, erreurs, faux webhooks, action sensible |
| Action sensible d'administrateur en un clic | mot de passe redemandé, valable 10 min | test et navigateur |
| Inscriptions peu limitées | 10 par heure et par adresse | test |
| Requête lente sans limite | abandon après 8 s | test |
| `/admin` répondait 404 à un utilisateur | page 403 | navigateur |
| Rien n'empêchait d'enregistrer un secret | contrôle avant enregistrement et dans la CI, historique compris | fausse clé refusée |

## Déjà en place, vérifié

Accès aux seules ventes de l'utilisateur, UUID, contrôle de l'origine, politique de contenu, cookies protégés, requêtes paramétrées, texte affiché sans exécution, fichiers sensibles introuvables, webhooks signés et uniques, montant revérifié, RLS sur toutes les tables, aucun secret dans l'historique Git, aucune vulnérabilité connue dans `npm audit`.

## Ajouté le 28 décembre 2026

- **Rencontre** : code à 4 chiffres pour une remise en main propre. Un tiers reçoit 404, une vente sans paiement gardé reçoit 409 (testés). Limite : il prouve l'accès aux comptes, pas l'identité. Quelqu'un qui a volé un téléphone déverrouillé passerait ce contrôle.
- **Aperçu WhatsApp** : l'image contient le produit et le prix, déjà visibles par toute personne qui a le lien. Aucun nom.

## Encore ouvert

- **CAPTCHA** : absent. Il faut un compte chez un fournisseur.
- **Double authentification des administrateurs** : absente.
- **Sauvegarde automatique de la base** : non configurée. La restauration n'a pas été essayée.
- **Email d'alerte** : écrit, jamais essayé avec un vrai serveur d'envoi.
- **Alertes « 100 inscriptions » et « montant différent »** : l'alerte elle-même n'a pas de test. Le refus d'un montant différent en a un.
- **Certificat de Supabase** : connexion chiffrée, certificat non vérifié.
- **Strix et audit externe** : non réalisés. Des attaques écrites pour TrustDeal les remplacent en partie.

## Écarts choisis

- 10 inscriptions par heure au lieu de 3 : les opérateurs mobiles partagent les adresses entre abonnés.
- Requêtes coupées à 8 s au lieu de 2 s, à cause des démarrages lents de l'hébergement gratuit.
- La vente d'un autre répond 404 au lieu de 403 : on ne révèle pas qu'elle existe.
- Pas de point sur les clés d'IA : TrustDeal n'utilise aucune IA.
