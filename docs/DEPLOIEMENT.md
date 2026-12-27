# Déploiement

## Démo sur Render, depuis un téléphone

1. Mettre le projet dans un dépôt GitHub privé.
2. Sur Render : **New > Blueprint**, choisir le dépôt. `render.yaml` crée la base, le site et les secrets.
3. Attendre la fin du déploiement, puis ouvrir l'adresse du service.
4. Lire `SEED_DEMO_PASSWORD` et `SEED_ADMIN_PASSWORD` dans l'onglet **Environment**.

Offre gratuite de Render, vérifiée en décembre 2026 : le site s'endort après 15 minutes sans visite (environ une minute pour se réveiller) et la base gratuite **expire après 30 jours**. Suffisant pour une présentation, pas pour garder des données. Voir https://render.com/docs/free.

Ce fichier n'a pas encore été exécuté sur Render.

## Autre hébergeur

Il faut Node.js 22, PostgreSQL et HTTPS.

```bash
npm ci --include=dev && npm run build
npm run db:migrate
npm start
```

Variables : voir `.env.example`. `APP_URL` doit être l'adresse exacte en `https://`. Derrière un proxy, mettre `TRUST_PROXY=true`.

`npm run db:migrate` applique les migrations sans le moteur binaire de Prisma. `npm run db:migrate:prisma` fait la même chose avec l'outil officiel, la table de suivi étant au même format.

## Tâche planifiée

À appeler toutes les 5 à 10 minutes : elle rattrape les webhooks perdus, relance les versements en attente et supprime les données périmées.

```bash
curl -X POST https://ton-domaine/api/v1/cron/maintenance -H "x-cron-secret: $CRON_SECRET"
```

## Avant un lancement réel

- [ ] Points de `JURIDIQUE.md` validés
- [ ] Prestataire habilité branché, plus de simulateur
- [ ] Administrateur créé avec `npm run admin:create -- email Prénom Nom`, sans `db:seed`
- [ ] Email (SMTP) et SMS réels essayés
- [ ] Sauvegardes automatiques activées et restauration essayée
- [ ] Double authentification des administrateurs
- [ ] Alerte sur `/api/v1/health` et sur `payment.amount_mismatch` dans les journaux
- [ ] Test d'intrusion par un tiers
