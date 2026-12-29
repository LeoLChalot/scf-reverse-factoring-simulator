import { describe, expect, it } from 'vitest';
import { initialState, reducer } from './game/reducer';
import {
  buildJson,
  exportFilename,
  exportRows,
  exportSummary,
  toCsv,
} from './export';
import type { GameAction, GameState } from './types';

function dispatch(state: GameState, action: GameAction): GameState {
  return reducer(state, action);
}

function receivablePortfolio(): GameState {
  let state = initialState('receivable');
  for (let i = 0; i < 2; i += 1) {
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'DECIDE', rate: 4 });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
  }
  return state;
}

describe('exportRows / exportSummary', () => {
  it('exporte chaque facture avec son P&L réalisé', () => {
    const state = receivablePortfolio();
    const rows = exportRows(state);
    expect(rows).toHaveLength(3); // 2 factures soldées + la 3e en cours d'émission
    expect(rows[0]).toMatchObject({
      id: 1,
      fournisseur: 'MécaPrécis',
      montant: 300_000,
      echeanceJ: 90,
      revenuBanque: 3_000,
      pnlBanque: 1_875,
    });
    expect(rows[1].pnlBanque).toBeCloseTo(625, 2);
    expect(rows[2].pnlBanque).toBe(0);
  });

  it('ne comptabilise le P&L que des factures soldées', () => {
    let state = initialState('receivable');
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'ADVANCE' });
    state = dispatch(state, { type: 'DECIDE', rate: 4 });

    const rows = exportRows(state);
    expect(rows[0].revenuBanque).toBeCloseTo(3_000, 2);
    expect(rows[0].pnlBanque).toBe(0);
  });

  it('résume le programme', () => {
    const summary = exportSummary(receivablePortfolio());
    expect(summary.programme).toBe('receivable');
    expect(summary.nbFactures).toBe(3);
    expect(summary.joursSimules).toBe(150);
    expect(summary.revenusTotaux).toBeCloseTo(4_000, 2);
    expect(summary.resultatNet).toBeCloseTo(2_500, 2);
  });
});

describe('toCsv', () => {
  it('produit un CSV avec en-tête, lignes et résumé', () => {
    const csv = toCsv(receivablePortfolio());
    const lines = csv.split('\n');
    expect(lines[0]).toBe('id;fournisseur;montant;echeance_jours;statut;revenu_banque;cout_financement;pnl_banque');
    expect(lines[1]).toContain('MécaPrécis');
    expect(csv).toContain('résultat_net');
    expect(csv).toContain('programme;receivable');
  });
});

describe('buildJson', () => {
  it('produit un JSON parsable avec summary et factures', () => {
    const parsed = JSON.parse(buildJson(receivablePortfolio())) as {
      summary: { resultatNet: number };
      factures: { id: number }[];
    };
    expect(parsed.summary.resultatNet).toBeCloseTo(2_500, 2);
    expect(parsed.factures).toHaveLength(3);
    expect(parsed.factures[0].id).toBe(1);
  });
});

describe('exportFilename', () => {
  it('inclut le mode et le jour courant', () => {
    const state = receivablePortfolio();
    expect(exportFilename(state, 'csv')).toBe('scf-receivable-150j.csv');
    expect(exportFilename(state, 'json')).toBe('scf-receivable-150j.json');
  });
});
