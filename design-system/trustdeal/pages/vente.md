# Pages d'une vente (`/transactions/[id]`) : écarts au système

- **Mode** : *Operate*. Dans l'ordre : où en est la vente (sceau), quoi faire maintenant (bloc teinté), puis les détails en rubriques.
- **Couleur de la personne** : `.as-buyer` ou `.as-seller` sur toute la page, et « Toi » écrit sous « Acheteur » ou « Vendeur ».
- **Une seule action pleine** par écran, celle de la prochaine étape. Sur un téléphone de 360 × 700, elle est visible sans défiler : le sceau se réduit avec la hauteur de l'écran, et une phrase tient sur une ligne.
- **Réception** : l'action est définitive. Le geste (`join-halves.tsx`) coche la case ; la case ferme le sceau ; le bouton « Confirmer la réception » reste obligatoire. Tout se fait aussi au clavier.
- **Paiement** : le montant est répété en toutes lettres, comme sur un chèque.

# Rencontre (`/transactions/[id]/rencontre`)

- **Quand** : paiement gardé et produit pas encore reçu. Lien montré pour une remise en main propre.
- **Écran entier, sans menu** : le demi-sceau doit toucher le bord du téléphone. L'acheteur se place à gauche, le vendeur à droite.
- **Le code d'abord** : quatre grands chiffres. Les anneaux tournent à l'heure du serveur ; avec les animations réduites, le code suffit.
- **Dire la limite** : le code prouve que les deux comptes sont là, pas l'identité des personnes.
- **Code différent** : dire d'arrêter l'échange, rappeler que l'argent est gardé, proposer de prévenir l'équipe.
