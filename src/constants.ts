import type { InvoiceStatus, Mode } from './types';

export interface Sample {
  amount: number;
  termsDays: number;
  supplierName: string;
}

export const FUNDING_RATE = 1.5;
export const PROGRAM_LIMIT = 2_000_000;
export const INITIAL_CASH = { supplier: 500_000, bank: 2_000_000, buyer: 2_000_000 };

export const RECEIVABLE_SAMPLES: Sample[] = [
  { amount: 300_000, termsDays: 90, supplierName: 'MécaPrécis' },
  { amount: 150_000, termsDays: 60, supplierName: 'TextiPro' },
  { amount: 500_000, termsDays: 120, supplierName: 'ChimiePlus' },
  { amount: 120_000, termsDays: 30, supplierName: 'LogiTrans' },
];

export const PAYABLE_SAMPLES: Sample[] = [
  { amount: 250_000, termsDays: 30, supplierName: 'MécaPrécis' },
  { amount: 800_000, termsDays: 45, supplierName: 'ChimiePlus' },
  { amount: 400_000, termsDays: 60, supplierName: 'LogiTrans' },
  { amount: 900_000, termsDays: 90, supplierName: 'TextiPro' },
];

export const RECEIVABLE_LABELS: Record<InvoiceStatus, string> = {
  emitted: '📄 Facture émise',
  confirmed: '✅ Facture confirmée',
  offered: '📝 Offre de financement',
  decision: '⚖️ Votre décision',
  financed: '💸 Payé au fournisseur',
  declined: '🚫 Financement refusé',
  paid: '🏁 Remboursé à l\'échéance',
  requested: '🤝 Demande de fonds',
  disbursed: '💸 Fonds versés à l\'acheteur',
  repaid: '🏁 Remboursé par l\'acheteur',
};

export const PAYABLE_LABELS: Record<InvoiceStatus, string> = {
  emitted: '📄 Facture émise',
  confirmed: '✅ Facture confirmée',
  offered: '📝 Offre de financement',
  decision: '⚖️ Votre décision',
  financed: '💸 Payé au fournisseur',
  declined: '🚫 Financement refusé',
  paid: '🏁 Remboursé à l\'échéance',
  requested: '🤝 Demande de fonds',
  disbursed: '💸 Fonds versés à l\'acheteur',
  repaid: '🏁 Remboursé par l\'acheteur',
};

export function statusLabel(mode: Mode, status: InvoiceStatus): string {
  return mode === 'payable' ? PAYABLE_LABELS[status] : RECEIVABLE_LABELS[status];
}

export function samplesFor(mode: Mode): Sample[] {
  return mode === 'payable' ? PAYABLE_SAMPLES : RECEIVABLE_SAMPLES;
}
