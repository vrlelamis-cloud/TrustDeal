# Déploiement sur Cloudflare Workers

Le même code tourne sur Cloudflare et sur Render. Sur Cloudflare, trois choses changent automatiquement : le moteur Prisma est en WebAssembly, chaque requête ouvre sa propre connexion à la base, et les photos sont traitées par Cloudflare Images au lieu de `sharp`.

**Vérifié** : vente complète et litige joués dans un navigateur sur `workerd`, le moteur de Cloudflare, en local.
**Pas encore vérifié** : la mise en ligne sur un vrai compte.

## Quelle offre choisir

| | Gratuite | Payante (5 $ par mois au minimum) |
| --- | --- | --- |
| Calcul par requête | 10 ms | 30 s par défaut |
| Taille de l'application (la nôtre : environ 15 Mo) | 64 Mo | 64 Mo |

Vérifier un mot de passe de façon sûre a demandé environ 200 ms de calcul sur notre machine de test. Avec l'offre gratuite, la connexion et l'inscription risquent donc d'échouer (erreur 1102). Affaiblir le hachage pour tenir dans 10 ms mettrait les mots de passe en danger : ce n'est pas fait. **Prévoir l'offre payante**, ou passer directement à Render.

## Étapes

1. **Base PostgreSQL.** Cloudflare n'en fournit pas. Créer une base, par exemple chez Supabase ou Neon.
2. **Code.** Le placer dans un dépôt GitHub privé.
3. **Cloudflare > Workers & Pages > Create > importer le dépôt.** Nom du Worker : `trustdeal`.
   - Commande de compilation : `npm run cf:build:demo` (crée aussi les tables et les données fictives)
   - Commande de déploiement : `npm run cf:deploy`
4. **Variables de compilation** : `DATABASE_URL`, `APP_URL`, `APP_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `SEED_DEMO_PASSWORD`, `SEED_ADMIN_PASSWORD`.
5. **Variables du Worker** : `APP_URL` en texte (adresse exacte en `https://`, sans `/` final), puis en **secrets** `DATABASE_URL`, `APP_SECRET`, `PAYMENT_WEBHOOK_SECRET` et `CRON_SECRET`.
6. Relancer le déploiement et ouvrir `/api/v1/health` : la réponse doit être `{"status":"ok"}`.

`npm run secret` produit une valeur aléatoire pour les secrets.

## Hyperdrive

Cloudflare Hyperdrive garde des connexions ouvertes vers la base et accélère chaque page. Il est inclus dans l'offre gratuite. Le créer **avec le cache désactivé**, puis renseigner `hyperdrive` dans `wrangler.jsonc`. Il remplace alors `DATABASE_URL` pour le Worker, pas pour la compilation.

Avec Supabase, passer par Hyperdrive : la connexion directe depuis un Worker n'a pas été essayée.

## Tâche planifiée

Appeler `/api/v1/cron/maintenance` toutes les 10 minutes, comme dans `DEPLOIEMENT.md`.

## Passer ensuite à Render

Suivre `DEPLOIEMENT.md`, sans changer le code. Pour garder les données, donner à Render le même `DATABASE_URL`. Changer `APP_URL` : les anciens liens d'invitation contiennent l'ancienne adresse, il faudra les renvoyer.

## Sources

- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/images/pricing/
