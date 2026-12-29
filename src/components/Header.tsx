import type { GameAction, Mode } from '../types';

interface HeaderProps {
  mode: Mode;
  dispatch: (action: GameAction) => void;
}

function ProgramSwitch({ mode, dispatch }: HeaderProps) {
  return (
    <div id="program-switch">
      <button
        type="button"
        className={`switch-btn${mode === 'receivable' ? ' active' : ''}`}
        onClick={() => dispatch({ type: 'START_GAME', mode: 'receivable' })}
      >
        📥 Deal Receivable
        <br />
        <small>Les fournisseurs demandent un paiement anticipé</small>
      </button>
      <button
        type="button"
        className={`switch-btn${mode === 'payable' ? ' active' : ''}`}
        onClick={() => dispatch({ type: 'START_GAME', mode: 'payable' })}
      >
        📤 Deal Payable
        <br />
        <small>L'acheteur demande des fonds pour payer ses fournisseurs</small>
      </button>
    </div>
  );
}

export default function Header({ mode, dispatch }: HeaderProps) {
  return (
    <header>
      <h1>🏦 SCF Reverse Factoring Simulator</h1>
      <p className="subtitle">
        Vous êtes <strong>la banque</strong>. Faites circuler l'argent, sécurisez le risque, gagnez le spread.
      </p>
      <ProgramSwitch mode={mode} dispatch={dispatch} />
    </header>
  );
}
