# Accueil public (`/`) : écarts au système

- **Mode** : *Persuade*. Un visiteur doit comprendre en 3 secondes que l'acheteur vérifie avant que le vendeur soit payé.
- **Point focal** : le sceau, avec le prix écrit dans la pièce. **Action unique** : « Créer ma vente », même libellé en haut et en bas. Le prix suit la personne jusqu'au formulaire (`td_draft`).
- **Composition** : la page est coupée en deux par la ligne du sceau. Ordinateur et téléphone couché (`wide`) : acheteur à gauche, vendeur à droite. Téléphone debout : une colonne.
- **Ordre** : promesse et calcul, échange au défilement, frais, rencontre, rôles, questions, action.
- **Preuves** : TrustDeal n'a pas encore de clients. Ne rien inventer ; la démonstration tient lieu de preuve. Ajouter de vrais avis quand il y en aura.
- **Une seule scène fixe** (`exchange.tsx`), avec `position: sticky` au lieu de `pin`. GSAP chargé à l'approche de la section. Chaque moitié est un calque : rien n'est redessiné pendant le défilement.
- **Sans script, animations réduites ou page ouverte au milieu** : la scène montre la fin de la vente, et chaque étape dit où est l'argent.
- **Premier écran** : le sceau prend la hauteur qui reste. Le bouton doit rester visible sans défiler à 360 x 640.
