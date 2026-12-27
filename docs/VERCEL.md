# Déploiement sur Vercel avec Supabase

L'offre gratuite de Vercel est réservée à un usage personnel et non commercial : elle convient à la démonstration, pas à un vrai lancement.

1. Créer un projet Supabase et un projet Vercel (région `cdg1`, Paris, déjà réglée dans `vercel.json`).
2. Dans Supabase, **Organization > Integrations > Vercel** : relier le projet Supabase au projet Vercel. Les adresses de la base arrivent toutes seules dans Vercel ; personne ne recopie de mot de passe.
3. Déployer. `npm run vercel-build` crée les tables, puis les données fictives, puis compile.
4. Lire les mots de passe de démo dans **Vercel > Deployments > Build Logs** du premier déploiement réussi. Ils n'y apparaissent qu'une fois. Pour les choisir soi-même, renseigner `SEED_DEMO_PASSWORD` et `SEED_ADMIN_PASSWORD` avant ce déploiement.

En démo, `APP_SECRET` et `PAYMENT_WEBHOOK_SECRET` sont dérivés du mot de passe de la base s'ils sont absents. En réel, ils doivent être fournis : l'application refuse de démarrer sinon.

La migration `lock_public_api` ferme les tables à l'API publique de Supabase. TrustDeal n'utilise ni cette API ni les clés Supabase.

La connexion à Supabase est chiffrée, mais le certificat de Supabase n'est pas vérifié : avant un lancement réel, ajouter son certificat racine.

Tâche planifiée : appeler `/api/v1/cron/maintenance` depuis un service externe, avec `CRON_SECRET` (voir `DEPLOIEMENT.md`).
