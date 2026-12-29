import type {
  FundingEvent,
  PortfolioAction,
  PortfolioState,
} from './types';

export function initialPortfolio(): PortfolioState {
  const deal = {
    id: 'D-1',
    name: 'Programme RF — Airbus',
    type: 'receivable' as const,
    buyer: 'Airbus',
    suppliers: ['MécaPrécis', 'ChimiePlus'],
    currency: 'EUR' as const,
    programLimit: 10_000_000,
    startDate: '2026-01-01',
    termsDays: 90,
    baseRate: 3,
    status: 'active' as const,
  };
  const facility = {
    id: 'F-1',
    dealId: deal.id,
    name: 'Facilité escompte 2026',
    committedAmount: 10_000_000,
    currency: 'EUR' as const,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  };
  const drawdown = {
    id: 'E-1',
    facilityId: facility.id,
    type: 'drawdown' as const,
    amount: 4_000_000,
    date: '2026-01-15',
  };
  return {
    deals: [deal],
    facilities: [facility],
    fundingEvents: [drawdown],
    seq: 2,
  };
}

export function facilityDrawn(state: PortfolioState, facilityId: string): number {
  return state.fundingEvents
    .filter((event) => event.facilityId === facilityId)
    .reduce(
      (sum, event) => sum + (event.type === 'drawdown' ? event.amount : -event.amount),
      0
    );
}

export function facilityAvailable(state: PortfolioState, facilityId: string): number {
  const facility = state.facilities.find((f) => f.id === facilityId);
  if (!facility) return 0;
  return facility.committedAmount - facilityDrawn(state, facilityId);
}

function nextId(state: PortfolioState, prefix: string): string {
  return `${prefix}-${state.seq + 1}`;
}

export function portfolioReducer(
  state: PortfolioState,
  action: PortfolioAction
): PortfolioState {
  switch (action.type) {
    case 'CREATE_DEAL':
      return {
        ...state,
        deals: [
          ...state.deals,
          { ...action.deal, id: nextId(state, 'D'), status: 'active' },
        ],
        seq: state.seq + 1,
      };

    case 'CREATE_FACILITY':
      if (!state.deals.some((deal) => deal.id === action.facility.dealId)) {
        return state;
      }
      return {
        ...state,
        facilities: [...state.facilities, { ...action.facility, id: nextId(state, 'F') }],
        seq: state.seq + 1,
      };

    case 'ADD_FUNDING_EVENT': {
      const { event } = action;
      const facility = state.facilities.find((f) => f.id === event.facilityId);
      if (!facility) return state;
      const drawn = facilityDrawn(state, event.facilityId);
      if (event.type === 'drawdown' && event.amount > facility.committedAmount - drawn) {
        return state;
      }
      if (event.type === 'repayment' && event.amount > drawn) {
        return state;
      }
      const created: FundingEvent = { ...event, id: nextId(state, 'E') };
      return {
        ...state,
        fundingEvents: [...state.fundingEvents, created],
        seq: state.seq + 1,
      };
    }

    default:
      return state;
  }
}
