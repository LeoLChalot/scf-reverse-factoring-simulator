import { statusLabel } from './constants';
import type { GameState, Invoice, Mode } from './types';

export interface ExportRow {
  id: number;
  fournisseur: string;
  montant: number;
  echeanceJ: number;
  statut: string;
  revenuBanque: number;
  coutFinancement: number;
  pnlBanque: number;
}

export interface ExportSummary {
  programme: Mode;
  joursSimules: number;
  nbFactures: number;
  revenusTotaux: number;
  coutFinancementTotal: number;
  resultatNet: number;
}

export function exportRows(state: GameState): ExportRow[] {
  const doneStatus = state.mode === 'payable' ? 'repaid' : 'paid';
  return state.invoices.map((inv: Invoice) => ({
    id: inv.id,
    fournisseur: inv.supplierName,
    montant: inv.amount,
    echeanceJ: inv.termsDays,
    statut: statusLabel(state.mode, inv.status),
    revenuBanque: inv.revenue,
    coutFinancement: inv.fundingCost,
    pnlBanque: inv.status === doneStatus ? inv.pnl : 0,
  }));
}

export function exportSummary(state: GameState): ExportSummary {
  return {
    programme: state.mode,
    joursSimules: state.day,
    nbFactures: state.invoices.length,
    revenusTotaux: state.pnl.revenue,
    coutFinancementTotal: state.pnl.funding,
    resultatNet: state.pnl.revenue - state.pnl.funding,
  };
}

const CSV_HEADERS = [
  'id',
  'fournisseur',
  'montant',
  'echeance_jours',
  'statut',
  'revenu_banque',
  'cout_financement',
  'pnl_banque',
];

function csvNumber(n: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

export function toCsv(state: GameState): string {
  const lines = [CSV_HEADERS.join(';')];
  exportRows(state).forEach((row) => {
    lines.push(
      [
        row.id,
        row.fournisseur,
        csvNumber(row.montant),
        row.echeanceJ,
        row.statut,
        csvNumber(row.revenuBanque),
        csvNumber(row.coutFinancement),
        csvNumber(row.pnlBanque),
      ].join(';')
    );
  });
  const summary = exportSummary(state);
  lines.push('');
  lines.push('résumé');
  lines.push(
    [
      'programme',
      summary.programme,
      'jours_simulés',
      summary.joursSimules,
      'revenus_totaux',
      csvNumber(summary.revenusTotaux),
      'coût_financement_total',
      csvNumber(summary.coutFinancementTotal),
      'résultat_net',
      csvNumber(summary.resultatNet),
    ].join(';')
  );
  return lines.join('\n');
}

export function buildJson(state: GameState): string {
  return JSON.stringify(
    { summary: exportSummary(state), factures: exportRows(state) },
    null,
    2
  );
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportFilename(state: GameState, extension: string): string {
  return `scf-${state.mode}-${state.day}j.${extension}`;
}
