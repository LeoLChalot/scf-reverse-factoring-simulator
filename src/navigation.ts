export type View = 'simulator' | 'create-deal' | 'middle-office';

export const NAV_ITEMS: { id: View; label: string; hint: string }[] = [
  { id: 'simulator', label: '🎮 Simulateur', hint: 'Flux pas-à-pas Receivable / Payable' },
  { id: 'create-deal', label: '📝 Créer un deal', hint: 'Formulaire de paramétrage' },
  { id: 'middle-office', label: '🏛️ Middle Office', hint: 'Facilités et tirages' },
];

export const VIEW_TITLES: Record<View, string> = {
  simulator: 'Simulateur de flux SCF',
  'create-deal': 'Créer un deal',
  'middle-office': 'Middle Office — Facilités & Tirages',
};
