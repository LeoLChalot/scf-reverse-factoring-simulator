import { describe, expect, it } from 'vitest';
import {
  facilityAvailable,
  facilityDrawn,
  initialPortfolio,
  portfolioReducer,
} from './reducer';
import type { PortfolioState } from './types';

function dispatch(state: PortfolioState, action: Parameters<typeof portfolioReducer>[1]) {
  return portfolioReducer(state, action);
}

describe('initialPortfolio', () => {
  it('contient un deal receivable d\'exemple avec une facilité tirée', () => {
    const state = initialPortfolio();
    expect(state.deals).toHaveLength(1);
    expect(state.deals[0].buyer).toBe('Airbus');
    expect(state.facilities).toHaveLength(1);
    expect(facilityDrawn(state, 'F-1')).toBe(4_000_000);
    expect(facilityAvailable(state, 'F-1')).toBe(6_000_000);
  });
});

describe('CREATE_DEAL', () => {
  it('crée un deal payable avec un identifiant et le statut actif', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'CREATE_DEAL',
      deal: {
        name: 'Programme Payable — Renault',
        type: 'payable',
        buyer: 'Renault',
        suppliers: ['TextiPro'],
        currency: 'EUR',
        programLimit: 5_000_000,
        startDate: '2026-02-01',
        termsDays: 60,
        baseRate: 3.5,
      },
    });
    expect(next.deals).toHaveLength(2);
    const created = next.deals[1];
    expect(created.id).toBe('D-3');
    expect(created.status).toBe('active');
    expect(next.seq).toBe(state.seq + 1);
  });
});

describe('CREATE_FACILITY', () => {
  it('rattache une facilité à un deal existant', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'CREATE_FACILITY',
      facility: {
        dealId: 'D-1',
        name: 'Facilité complémentaire',
        committedAmount: 1_000_000,
        currency: 'EUR',
        startDate: '2026-03-01',
        endDate: '2026-09-30',
      },
    });
    expect(next.facilities).toHaveLength(2);
    expect(next.facilities[1].id).toBe('F-3');
  });

  it('ignore une facilité rattachée à un deal inconnu', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'CREATE_FACILITY',
      facility: {
        dealId: 'D-999',
        name: 'Facilité fantôme',
        committedAmount: 1_000_000,
        currency: 'EUR',
        startDate: '2026-03-01',
        endDate: '2026-09-30',
      },
    });
    expect(next).toBe(state);
  });
});

describe('ADD_FUNDING_EVENT', () => {
  it('enregistre un tirage dans la limite de la facilité', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'ADD_FUNDING_EVENT',
      event: { facilityId: 'F-1', type: 'drawdown', amount: 2_000_000, date: '2026-02-01' },
    });
    expect(next.fundingEvents).toHaveLength(2);
    expect(facilityDrawn(next, 'F-1')).toBe(6_000_000);
    expect(facilityAvailable(next, 'F-1')).toBe(4_000_000);
  });

  it('enregistre un remboursement et réduit l\'encours', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'ADD_FUNDING_EVENT',
      event: { facilityId: 'F-1', type: 'repayment', amount: 1_500_000, date: '2026-02-15' },
    });
    expect(facilityDrawn(next, 'F-1')).toBe(2_500_000);
  });

  it('refuse un tirage au-delà du montant engagé', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'ADD_FUNDING_EVENT',
      event: { facilityId: 'F-1', type: 'drawdown', amount: 7_000_000, date: '2026-02-01' },
    });
    expect(next).toBe(state);
  });

  it('refuse un remboursement supérieur à l\'encours tiré', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'ADD_FUNDING_EVENT',
      event: { facilityId: 'F-1', type: 'repayment', amount: 5_000_000, date: '2026-02-15' },
    });
    expect(next).toBe(state);
  });

  it('ignore un événement sur une facilité inconnue', () => {
    const state = initialPortfolio();
    const next = dispatch(state, {
      type: 'ADD_FUNDING_EVENT',
      event: { facilityId: 'F-999', type: 'drawdown', amount: 1, date: '2026-02-01' },
    });
    expect(next).toBe(state);
  });
});
