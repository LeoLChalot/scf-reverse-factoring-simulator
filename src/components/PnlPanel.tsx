import type { GameState } from '../types';
import { fmt } from '../utils';

export default function PnlPanel({ state }: { state: GameState }) {
  const total = state.pnl.revenue - state.pnl.funding;
  const revenueLabel = state.mode === 'payable' ? 'Intérêts encaissés' : 'Escompte encaissé';
  return (
    <section id="pnl">
      <h2>📈 P&amp;L de la banque</h2>
      <div id="pnl-details">
        {revenueLabel} : {fmt(state.pnl.revenue)} — Coût de financement estimé : {fmt(state.pnl.funding)}
      </div>
      <div id="pnl-total" className={total >= 0 ? 'positive' : 'negative'}>
        Résultat net : {fmt(total)}
      </div>
    </section>
  );
}
