# TrustDeal, consignes pour l'assistant de code

- Répondre en français. Textes du site en français et en anglais, via `t(fr, en)`.
- Suivre `design-system/trustdeal/MASTER.md` et `docs/DESIGN.md`.
- Démo : ne jamais présenter un paiement, un email ou une vérification d'identité simulés comme réels.
- Droits et montants se vérifient sur le serveur. Une route sensible d'administration prend `confirm: true`.
- Aucun secret dans le code. Lancer `npm run hooks` une fois après le clonage.
- Avant de publier : `npm run typecheck`, `npm test`, `npm run secrets`, `npm audit`. Voir `docs/RETOUR-ARRIERE.md`.
- Ne pas affirmer qu'un test est passé sans l'avoir lancé.
