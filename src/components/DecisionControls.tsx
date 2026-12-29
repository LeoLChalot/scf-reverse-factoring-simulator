import { useState } from 'react';
import { FUNDING_RATE } from '../constants';
import type { GameAction, GameState } from '../types';
import { fmt, fmtRate } from '../utils';

interface DecisionControlsProps {
  state: GameState;
  remaining: number;
  dispatch: (action: GameAction) => void;
}

export default function DecisionControls({ state, remaining, dispatch }: DecisionControlsProps) {
  const payable = state.mode === 'payable';
  const [rate, setRate] = useState(payable ? 3.5 : 3);

  const inv = state.current;
  if (!inv) return null;

  const days = inv.termsDays;
  const revenue = (inv.amount * rate * days) / (100 * 360);
  const cost = (inv.amount * FUNDING_RATE * days) / (100 * 360);
  const spread = revenue - cost;
  const overLimit = inv.amount > remaining;

  return (
    <div className="decision-controls">
      <label>
        {payable ? 'Taux d\'intérêt annuel : ' : 'Taux d\'escompte annuel : '}
        <span>{fmtRate(rate)}</span>
      </label>
      <input
        type="range"
        min={payable ? 1.5 : 1}
        max={8}
        step={0.25}
        value={rate}
        onChange={(event) => setRate(Number(event.target.value))}
      />
      <p>
        {payable ? (
          <>
            Intérêts sur {days} jours : <strong>{fmt(revenue)}</strong>
            (l'acheteur remboursera {fmt(inv.amount + revenue)}).<br />
          </>
        ) : (
          <>
            Escompte retenu sur {days} jours : <strong>{fmt(revenue)}</strong>
            (le fournisseur reçoit {fmt(inv.amount - revenue)}).<br />
          </>
        )}
        Votre coût de financement estimé ({fmtRate(FUNDING_RATE)}) : {fmt(cost)} —
        Spread attendu : <strong>{fmt(spread)}</strong>.
      </p>
      <p>
        Capacité restante du programme : <strong>{fmt(remaining)}</strong>.
      </p>
      {overLimit && (
        <p className="warning">
          ⚠️ Limite du programme dépassée : le montant dépasse la capacité restante.
          Vous ne pouvez pas financer cette facture.
        </p>
      )}
      <button
        type="button"
        disabled={overLimit}
        onClick={() => dispatch({ type: 'DECIDE', rate })}
      >
        {payable ? 'Prêter les fonds à l\'acheteur' : 'Financer la facture'}
      </button>
    </div>
  );
}
