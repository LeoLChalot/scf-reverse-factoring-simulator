import { statusLabel } from '../constants';
import type { GameState } from '../types';
import { fmt } from '../utils';

export default function Ledger({ state }: { state: GameState }) {
  const doneStatus = state.mode === 'payable' ? 'repaid' : 'paid';
  return (
    <section id="ledger">
      <h2>📄 Livre des factures</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Montant</th>
            <th>Échéance</th>
            <th>Statut</th>
            <th>P&amp;L banque</th>
          </tr>
        </thead>
        <tbody>
          {state.invoices.map((inv) => (
            <tr key={inv.id}>
              <td>{inv.id}</td>
              <td>{fmt(inv.amount)}</td>
              <td>J+{inv.termsDays}</td>
              <td className={`status-${inv.status}`}>
                {statusLabel(state.mode, inv.status)}
              </td>
              <td>{inv.status === doneStatus ? fmt(inv.pnl) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
