# SCF Reverse Factoring Simulator

Application web ludique pour comprendre les flux financiers des programmes de
Supply Chain Financing, vue côté banque. Deux programmes sont simulés :

- **Deal Receivable** : les fournisseurs (Sellers) demandent à être payés en
  avance lors de la validation de leurs factures avec l'acheteur (reverse
  factoring : confirmation acheteur, escompte, remboursement à l'échéance).
- **Deal Payable** : l'acheteur (Buyer) demande des fonds à la banque pour payer
  ses fournisseurs comptant (prêt, double flux, remboursement principal +
  intérêts à l'échéance).

## Stack

- [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vitejs.dev)

## Fonctionnalités

- **Simulateur** : les deux programmes pas-à-pas (Receivable et Payable), P&L, limite du programme, export CSV/JSON, responsive mobile/tablette/desktop.
- **Créer un deal** : formulaire adapté au type de deal (Receivable/Payable) avec listes déroulantes pour la devise, l'acheteur (Buyer), les fournisseurs (Sellers), le délai et le taux de référence.
- **Middle Office** : création de facilités (Facilities) rattachées aux deals et simulation de tirages/remboursements (Funding Events) avec contrôle des montants engagés et taux d'utilisation.

## Architecture

- **Stack** : [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org) + [Vite](https://vitejs.dev)
- State de jeu géré par un reducer typé (`src/game/reducer.ts`), portefeuille de deals/facilités/tirages par un second reducer (`src/portfolio/reducer.ts`), interface décomposée en vues (`src/views/`) et composants (`src/components/`), navigation par sidebar (desktop/tablette) ou menu coulissant (mobile).
- Tests unitaires [Vitest](https://vitest.dev) : moteur de jeu (`src/game/reducer.test.ts`), export (`src/export.test.ts`), portefeuille Middle Office (`src/portfolio/reducer.test.ts`).

## Démarrage

```bash
npm install
npm run dev      # serveur de développement
npm run build    # type-check (tsc) + build de production (dist/)
npm run preview  # prévisualisation du build
npm test         # tests unitaires (Vitest)
```

## Déploiement

Le projet est déployé sur [Vercel](https://vercel.com) : le build Vite est
détecté automatiquement (`npm run build`, sortie `dist/`).
