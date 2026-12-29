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
- State de jeu géré par un reducer typé (`src/game/reducer.ts`), interface
  décomposée en composants (`src/components/`)
- Tests unitaires [Vitest](https://vitest.dev) sur le moteur de jeu et l'export
  (`src/game/reducer.test.ts`, `src/export.test.ts`)
- Export du portefeuille traité en CSV et JSON (boutons dans l'interface)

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
