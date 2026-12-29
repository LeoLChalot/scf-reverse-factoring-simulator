import type { GameState } from '../types';
import {
  buildJson,
  downloadFile,
  exportFilename,
  toCsv,
} from '../export';

interface ExportPanelProps {
  state: GameState;
}

export default function ExportPanel({ state }: ExportPanelProps) {
  const disabled = state.invoices.length === 0;

  return (
    <section id="export">
      <h2>⬇️ Export des flux</h2>
      <p className="export-hint">
        Téléchargez le portefeuille traité (factures, statuts, P&amp;L par opération et résumé du programme).
      </p>
      <div className="export-actions">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            downloadFile(exportFilename(state, 'csv'), toCsv(state), 'text/csv;charset=utf-8')
          }
        >
          ⬇️ CSV
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            downloadFile(exportFilename(state, 'json'), buildJson(state), 'application/json')
          }
        >
          ⬇️ JSON
        </button>
      </div>
    </section>
  );
}
