# Revenir en arrière

1. **Vercel > trustdeal > Deployments** : ouvrir la dernière version saine, puis **Instant Rollback**. La version en panne reste disponible.
2. Vérifier `/api/v1/health`, `/api/v1/version`, puis une connexion.
3. Si des données sont abîmées, restaurer la sauvegarde de la base. Ne jamais relancer `db:seed` sur une base réelle.
4. Prévenir les utilisateurs si une vente a pu être touchée.

**Limite.** Les versions antérieures à `20261227120000_security_pass` ne savent pas lire les mots de passe Argon2id. Si on y revient, les comptes créés ou reconnectés depuis devront réinitialiser leur mot de passe.

Avant chaque mise en ligne : `npm test`, `npm run secrets`, `npm audit`, et une sauvegarde de la base (`pg_dump`, fichier gardé hors du dépôt). Une migration ajoute, elle ne supprime jamais dans la même version.
