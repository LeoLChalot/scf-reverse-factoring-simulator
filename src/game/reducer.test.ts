import { describe, expect, it } from 'vitest';
import { initialState, outstanding, reducer } from './reducer';
import type { GameAction, GameState } from '../types';

function dispatch(state: GameState, action: GameAction): GameState {
  return reducer(state, action);
}

function runReceivableInvoice(state: GameState, rate: number): GameState {
  let s = dispatch(state, { type: 'ADVANCE' }); // -> confirmation
  s = dispatch(s, { type: 'ADVANCE' }); // -> offer
  s = dispatch(s, { type: 'ADVANCE' }); // -> decision
  return dispatch(s, { type: 'DECIDE', rate }); // -> financed
}

function runPayableInvoice(state: GameState, rate: number): GameState {
  let s = dispatch(state, { type: 'ADVANCE' }); // -> request
  s = dispatch(s, { type: 'ADVANCE' }); // -> decision
  return dispatch(s, { type: 'DECIDE', rate }); // -> disbursed
}

describe('initialState', () => {
  it('démare en mode receivable avec la première facture en émission', () => {
    const state = initialState('receivable');
    expect(state.phase).toBe('emission');
    expect(state.current?.id).toBe(1);
    expect(state.current?.amount).toBe(300_000);
    expect(state.cash).toEqual({ supplier: 500_000, bank: 2_000_000, buyer: 2_000_000 });
    expect(state.invoices).toHaveLength(1);
    expect(state.lastFlows).toHaveLength(1);
    expect(state.lastFlows[0]).toMatchObject({ from: 'supplier', to: 'buyer' });
  });
});

describe('reducer — deal Receivable', () => {
  it('suit les étapes émission → confirmation → offre → décision', () => {
    let state = initialState('receivable');
    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('confirmation');
    expect(state.current?.status).toBe('confirmed');

    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('offer');
    expect(state.current?.status).toBe('offered');

    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('decision');
    expect(state.current?.status).toBe('decision');
  });

  it('finance la facture : escompte, trésorerie et P&L cohérents', () => {
    let state = initialState('receivable');
    state = runReceivableInvoice(state, 4);

    const amount = 300_000;
    const days = 90;
    const discount = (amount * 4 * days) / (100 * 360); // 3 000
    const cost = (amount * 1.5 * days) / (100 * 360); // 1 125

    expect(state.phase).toBe('financed');
    expect(state.current?.status).toBe('financed');
    expect(state.current?.revenue).toBeCloseTo(discount, 2);
    expect(state.current?.pnl).toBeCloseTo(discount - cost, 2);
    expect(state.cash.bank).toBeCloseTo(2_000_000 - (amount - discount), 2);
    expect(state.cash.supplier).toBeCloseTo(500_000 + (amount - discount), 2);
    expect(outstanding(state)).toBe(amount);
  });

  it('encaisse le nominal à l\'échéance puis passe à la facture suivante', () => {
    let state = initialState('receivable');
    state = runReceivableInvoice(state, 4);
    state = dispatch(state, { type: 'ADVANCE' });

    expect(state.phase).toBe('maturity');
    expect(state.current?.status).toBe('paid');
    expect(state.cash.buyer).toBe(2_000_000 - 300_000);
    expect(state.cash.bank).toBeCloseTo(2_000_000 - 300_000 + 3_000 + 300_000, 2);
    expect(state.pnl.revenue).toBeCloseTo(3_000, 2);
    expect(state.pnl.funding).toBeCloseTo(1_125, 2);
    expect(outstanding(state)).toBe(0);

    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('emission');
    expect(state.current?.id).toBe(2);
    expect(state.invoices).toHaveLength(2);
  });

  it('refuse le financement : la facture reste impayée jusqu\'à l\'échéance', () => {
    let state = initialState('receivable');
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'DECLINE' });

    expect(state.phase).toBe('declined');
    expect(state.current?.status).toBe('declined');
    const cash = { ...state.cash };

    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('emission');
    expect(state.cash).toEqual(cash); // aucun mouvement de trésorerie
  });

  it('termine la partie après le portefeuille complet avec le P&L cumulé', () => {
    let state = initialState('receivable');
    for (let i = 0; i < 4; i += 1) {
      state = runReceivableInvoice(state, 4);
      state = dispatch(state, { type: 'ADVANCE' }); // échéance
      state = dispatch(state, { type: 'ADVANCE' }); // facture suivante / fin
    }
    expect(state.phase).toBe('finished');
    expect(state.invoices).toHaveLength(4);
    // 3 000-1 125 + 1 000-375 + 6 666,67-2 500 + 400-150
    expect(state.pnl.revenue).toBeCloseTo(3_000 + 1_000 + 6_666.667 + 400, 1);
    expect(state.pnl.funding).toBeCloseTo(1_125 + 375 + 2_500 + 150, 1);
  });
});

describe('reducer — deal Payable', () => {
  it('suit les étapes émission → demande de fonds → décision', () => {
    let state = initialState('payable');
    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('request');
    expect(state.current?.status).toBe('requested');

    state = dispatch(state, { type: 'ADVANCE' });
    expect(state.phase).toBe('decision');
    expect(state.current?.status).toBe('decision');
  });

  it('prête à l\'acheteur, paie le fournisseur et anime le double flux', () => {
    let state = initialState('payable');
    state = runPayableInvoice(state, 3.5);

    const amount = 250_000;
    const interest = (amount * 3.5 * 30) / (100 * 360); // 729,17

    expect(state.phase).toBe('disbursed');
    expect(state.current?.status).toBe('disbursed');
    expect(state.current?.revenue).toBeCloseTo(interest, 2);
    expect(state.cash.bank).toBe(2_000_000 - amount);
    expect(state.cash.buyer).toBe(2_000_000);
    expect(state.cash.supplier).toBe(500_000 + amount);
    expect(state.lastFlows).toHaveLength(2);
    expect(state.lastFlows[0]).toMatchObject({ from: 'bank', to: 'buyer' });
    expect(state.lastFlows[1]).toMatchObject({ from: 'buyer', to: 'supplier', delayMs: 850 });
    expect(outstanding(state)).toBe(amount);
  });

  it('encaisse principal + intérêts au remboursement', () => {
    let state = initialState('payable');
    state = runPayableInvoice(state, 3.5);
    state = dispatch(state, { type: 'ADVANCE' });

    const interest = (250_000 * 3.5 * 30) / (100 * 360);
    expect(state.phase).toBe('repayment');
    expect(state.current?.status).toBe('repaid');
    expect(state.cash.buyer).toBeCloseTo(2_000_000 - 250_000 - interest, 2);
    expect(state.cash.bank).toBeCloseTo(2_000_000 - 250_000 + 250_000 + interest, 2);
    expect(state.pnl.revenue).toBeCloseTo(interest, 2);
  });

  it('refuse le prêt : l\'acheteur paie de sa trésorerie', () => {
    let state = initialState('payable');
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'DECLINE' });

    expect(state.phase).toBe('declined');
    expect(state.cash.buyer).toBe(2_000_000 - 250_000);
    expect(state.cash.supplier).toBe(500_000 + 250_000);
    expect(state.cash.bank).toBe(2_000_000);
  });
});

describe('reducer — garde-fous', () => {
  it('ignore la décision si la limite du programme est dépassée', () => {
    let state = initialState('payable');
    state = { ...state, programLimit: 100_000 };
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });

    const before = state;
    state = dispatch(state, { type: 'DECIDE', rate: 3.5 });
    expect(state).toBe(before);
    expect(state.phase).toBe('decision');
  });

  it('réinitialise complètement la partie au changement de programme', () => {
    let state = initialState('receivable');
    state = runReceivableInvoice(state, 4);
    state = dispatch(state, { type: 'ADVANCE' });

    const restarted = dispatch(state, { type: 'START_GAME', mode: 'payable' });
    expect(restarted.mode).toBe('payable');
    expect(restarted.phase).toBe('emission');
    expect(restarted.invoices).toHaveLength(1);
    expect(restarted.pnl).toEqual({ revenue: 0, funding: 0 });
    expect(restarted.cash).toEqual({ supplier: 500_000, bank: 2_000_000, buyer: 2_000_000 });
  });

  it('ignore ADVANCE hors phase attendue', () => {
    const state = initialState('receivable');
    const decided = dispatch(state, { type: 'DECIDE', rate: 4 });
    expect(decided).toBe(state);
  });
});
