import {
  FUNDING_RATE,
  INITIAL_CASH,
  PROGRAM_LIMIT,
  samplesFor,
} from '../constants';
import type {
  Flow,
  GameAction,
  GameState,
  Invoice,
  Mode,
  Phase,
} from '../types';

export function createInvoice(id: number, mode: Mode): Invoice | null {
  const pool = samplesFor(mode);
  if (id > pool.length) return null;
  const sample = pool[id - 1];
  return {
    id,
    amount: sample.amount,
    termsDays: sample.termsDays,
    supplierName: sample.supplierName,
    status: 'emitted',
    revenue: 0,
    fundingCost: 0,
    pnl: 0,
  };
}

export function outstanding(state: GameState): number {
  const statuses = state.mode === 'payable' ? ['disbursed'] : ['financed'];
  return state.invoices
    .filter((inv) => statuses.includes(inv.status))
    .reduce((sum, inv) => sum + inv.amount, 0);
}

export function remainingCapacity(state: GameState): number {
  return state.programLimit - outstanding(state);
}

export function initialState(mode: Mode): GameState {
  const invoice = createInvoice(1, mode);
  return {
    mode,
    day: 0,
    cash: { ...INITIAL_CASH },
    invoices: invoice ? [invoice] : [],
    nextInvoiceId: 2,
    programLimit: PROGRAM_LIMIT,
    pnl: { revenue: 0, funding: 0 },
    phase: 'emission',
    current: invoice,
    lastFlows: invoice
      ? [{ id: 1, from: 'supplier', to: 'buyer', label: `📄 Facture ${fmtEuro(invoice.amount)}`, delayMs: 0 }]
      : [],
    flowSeq: 1,
  };
}

function fmtEuro(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR')} €`;
}

function patchCurrent(state: GameState, patch: Partial<Invoice>): GameState {
  if (!state.current) return state;
  return {
    ...state,
    current: { ...state.current, ...patch },
    invoices: state.invoices.map((inv) =>
      inv.id === state.current?.id ? { ...inv, ...patch } : inv
    ),
  };
}

function withFlows(state: GameState, flows: Omit<Flow, 'id'>[]): GameState {
  const flowSeq = state.flowSeq + 1;
  return {
    ...state,
    flowSeq,
    lastFlows: flows.map((flow, index) => ({ ...flow, id: flowSeq * 10 + index })),
  };
}

function startNextInvoice(state: GameState): GameState {
  const invoice = createInvoice(state.nextInvoiceId, state.mode);
  if (!invoice) {
    return {
      ...state,
      phase: 'finished',
      current: null,
      lastFlows: [],
      flowSeq: state.flowSeq,
    };
  }
  const next: GameState = {
    ...state,
    invoices: [...state.invoices, invoice],
    nextInvoiceId: state.nextInvoiceId + 1,
    current: invoice,
    phase: 'emission',
  };
  return withFlows(next, [
    { from: 'supplier', to: 'buyer', label: `📄 Facture ${fmtEuro(invoice.amount)}`, delayMs: 0 },
  ]);
}

function advance(state: GameState): GameState {
  const inv = state.current;
  if (!inv) return state;

  switch (state.phase) {
    case 'emission':
      if (state.mode === 'payable') {
        return { ...patchCurrent(state, { status: 'requested' }), phase: 'request' };
      }
      return { ...patchCurrent(state, { status: 'confirmed' }), phase: 'confirmation' };

    case 'confirmation':
      return { ...patchCurrent(state, { status: 'offered' }), phase: 'offer' };

    case 'offer':
      return { ...patchCurrent(state, { status: 'decision' }), phase: 'decision' };

    case 'request':
      return { ...patchCurrent(state, { status: 'decision' }), phase: 'decision' };

    case 'financed': {
      const paid = {
        ...state,
        cash: {
          ...state.cash,
          buyer: state.cash.buyer - inv.amount,
          bank: state.cash.bank + inv.amount,
        },
        pnl: {
          revenue: state.pnl.revenue + inv.revenue,
          funding: state.pnl.funding + inv.fundingCost,
        },
        day: state.day + inv.termsDays,
        phase: 'maturity' as Phase,
      };
      return withFlows(patchCurrent(paid, { status: 'paid' }), [
        { from: 'buyer', to: 'bank', label: `🏁 ${fmtEuro(inv.amount)}`, delayMs: 0 },
      ]);
    }

    case 'maturity':
    case 'declined':
      return startNextInvoice(state);

    case 'disbursed': {
      const repayment = inv.amount + inv.revenue;
      const repaid = {
        ...state,
        cash: {
          ...state.cash,
          buyer: state.cash.buyer - repayment,
          bank: state.cash.bank + repayment,
        },
        pnl: {
          revenue: state.pnl.revenue + inv.revenue,
          funding: state.pnl.funding + inv.fundingCost,
        },
        day: state.day + inv.termsDays,
        phase: 'repayment' as Phase,
      };
      return withFlows(patchCurrent(repaid, { status: 'repaid' }), [
        { from: 'buyer', to: 'bank', label: `🏁 ${fmtEuro(repayment)}`, delayMs: 0 },
      ]);
    }

    case 'repayment':
      return startNextInvoice(state);

    default:
      return state;
  }
}

function decide(state: GameState, rate: number): GameState {
  const inv = state.current;
  if (!inv || state.phase !== 'decision' || inv.amount > remainingCapacity(state)) {
    return state;
  }

  if (state.mode === 'payable') {
    const interest = (inv.amount * rate * inv.termsDays) / (100 * 360);
    const fundingCost = (inv.amount * FUNDING_RATE * inv.termsDays) / (100 * 360);
    const disbursed = {
      ...state,
      cash: {
        ...state.cash,
        bank: state.cash.bank - inv.amount,
        buyer: state.cash.buyer + inv.amount - inv.amount,
        supplier: state.cash.supplier + inv.amount,
      },
      phase: 'disbursed' as Phase,
    };
    const updated = patchCurrent(disbursed, {
      status: 'disbursed',
      revenue: interest,
      fundingCost,
      pnl: interest - fundingCost,
    });
    return withFlows(updated, [
      { from: 'bank', to: 'buyer', label: `💸 Prêt ${fmtEuro(inv.amount)}`, delayMs: 0 },
      { from: 'buyer', to: 'supplier', label: `💸 Paiement ${fmtEuro(inv.amount)}`, delayMs: 850 },
    ]);
  }

  const discount = (inv.amount * rate * inv.termsDays) / (100 * 360);
  const fundingCost = (inv.amount * FUNDING_RATE * inv.termsDays) / (100 * 360);
  const financed = {
    ...state,
    cash: {
      ...state.cash,
      bank: state.cash.bank - (inv.amount - discount),
      supplier: state.cash.supplier + (inv.amount - discount),
    },
    phase: 'financed' as Phase,
  };
  const updated = patchCurrent(financed, {
    status: 'financed',
    revenue: discount,
    fundingCost,
    pnl: discount - fundingCost,
  });
  return withFlows(updated, [
    { from: 'bank', to: 'supplier', label: `💸 ${fmtEuro(inv.amount - discount)}`, delayMs: 0 },
  ]);
}

function decline(state: GameState): GameState {
  const inv = state.current;
  if (!inv || state.phase !== 'decision') return state;

  if (state.mode === 'payable') {
    const declined = {
      ...state,
      cash: {
        ...state.cash,
        buyer: state.cash.buyer - inv.amount,
        supplier: state.cash.supplier + inv.amount,
      },
    };
    return { ...patchCurrent(declined, { status: 'declined' }), phase: 'declined' };
  }
  return { ...patchCurrent(state, { status: 'declined' }), phase: 'declined' };
}

export function reducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_GAME':
      return initialState(action.mode);
    case 'ADVANCE':
      return advance(state);
    case 'DECIDE':
      return decide(state, action.rate);
    case 'DECLINE':
      return decline(state);
    default:
      return state;
  }
}
