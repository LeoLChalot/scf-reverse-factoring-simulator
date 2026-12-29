import type { Mode } from '../types';

export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF';

export interface Deal {
  id: string;
  name: string;
  type: Mode;
  buyer: string;
  suppliers: string[];
  currency: Currency;
  programLimit: number;
  startDate: string;
  termsDays: number;
  baseRate: number;
  status: 'active' | 'closed';
}

export interface Facility {
  id: string;
  dealId: string;
  name: string;
  committedAmount: number;
  currency: Currency;
  startDate: string;
  endDate: string;
}

export type FundingEventType = 'drawdown' | 'repayment';

export interface FundingEvent {
  id: string;
  facilityId: string;
  type: FundingEventType;
  amount: number;
  date: string;
}

export interface PortfolioState {
  deals: Deal[];
  facilities: Facility[];
  fundingEvents: FundingEvent[];
  seq: number;
}

export type PortfolioAction =
  | { type: 'CREATE_DEAL'; deal: Omit<Deal, 'id' | 'status'> }
  | { type: 'CREATE_FACILITY'; facility: Omit<Facility, 'id'> }
  | { type: 'ADD_FUNDING_EVENT'; event: Omit<FundingEvent, 'id'> };
