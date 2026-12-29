import type { Currency } from './types';

export const CURRENCIES: Currency[] = ['EUR', 'USD', 'GBP', 'CHF'];

export const BUYERS: string[] = [
  'Airbus',
  'Renault',
  'TotalEnergies',
  'Danone',
  'Veolia',
];

export const SUPPLIERS: string[] = [
  'MécaPrécis',
  'TextiPro',
  'ChimiePlus',
  'LogiTrans',
  'SteelWorks',
  'PackAll',
];

export const TERM_OPTIONS: number[] = [30, 45, 60, 90, 120];

export const RATE_OPTIONS: number[] = [2, 2.5, 3, 3.5, 4, 4.5, 5];

export const FACILITY_TYPES = [
  { value: 'revolving', label: 'Revolving (renouvelable)' },
  { value: 'term', label: 'Terme (tirage unique)' },
] as const;

export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
