# SCF Reverse Factoring Simulator

Application web ludique pour comprendre les flux financiers d'un programme de
Supply Chain Financing (Reverse Factoring) vu côté banque.

## Principe

Vous incarnez la banque. À chaque tour, une facture fournisseur traverse les
étapes du reverse factoring : émission, confirmation acheteur, décision de
financement (escompte), paiement anticipé, remboursement à l'échéance.
Vous visualisez les flux d'argent, le P&L de la banque et les limites du
programme.

## Utilisation

Ouvrez simplement `index.html` dans un navigateur, ou servez le dossier
statiquement (ex. GitHub Pages). Aucune dépendance, aucun build.

## Contenu

- `index.html` : plateau de jeu et interface
- `style.css` : mise en forme
- `app.js` : moteur de simulation et logique des étapes
