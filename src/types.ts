export type Mode = 'receivable' | 'payable';

export type InvoiceStatus =
  | 'emitted'
  | 'confirmed'
  | 'offered'
  | 'decision'
  | 'financed'
  | 'declined'
  | 'paid'
  | 'requested'
  | 'disbursed'
  | 'repaid';

export interface Invoice {
  id: number;
  amount: number;
  termsDays: number;
  supplierName: string;
  status: InvoiceStatus;
  revenue: number;
  fundingCost: number;
  pnl: number;
}

export type Actor = 'supplier' | 'bank' | 'buyer';

export interface Flow {
  id: number;
  from: Actor;
  to: Actor;
  label: string;
  delayMs: number;
}

export type Phase =
  | 'emission'
  | 'confirmation'
  | 'offer'
  | 'request'
  | 'decision'
  | 'financed'
  | 'maturity'
  | 'disbursed'
  | 'repayment'
  | 'declined'
  | 'finished';

export interface Cash {
  supplier: number;
  bank: number;
  buyer: number;
}

export interface Pnl {
  revenue: number;
  funding: number;
}

export interface GameState {
  mode: Mode;
  day: number;
  cash: Cash;
  invoices: Invoice[];
  nextInvoiceId: number;
  programLimit: number;
  pnl: Pnl;
  phase: Phase;
  current: Invoice | null;
  lastFlows: Flow[];
  flowSeq: number;
}

export type GameAction =
  | { type: 'START_GAME'; mode: Mode }
  | { type: 'ADVANCE' }
  | { type: 'DECIDE'; rate: number }
  | { type: 'DECLINE' };
