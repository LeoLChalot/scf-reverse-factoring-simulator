import { useMemo, useReducer } from 'react';
import { initialState, outstanding, reducer } from './game/reducer';
import type { GameState, Invoice, Mode } from './types';
import Header from './components/Header';
import Board, { type BoardData } from './components/Board';
import StepPanel from './components/StepPanel';
import Ledger from './components/Ledger';
import PnlPanel from './components/PnlPanel';
import ExportPanel from './components/ExportPanel';

const RECEIVABLE_HOLDINGS = ['confirmed', 'offered', 'decision', 'financed'];
const PAYABLE_HOLDINGS = ['disbursed'];
const SUPPLIER_RECEIVABLE = ['emitted', 'confirmed', 'offered', 'decision', 'declined'];
const SUPPLIER_PAYABLE = ['emitted', 'requested', 'decision'];

function holdingsOf(state: GameState, statuses: string[]): Invoice[] {
  return state.invoices.filter((inv) => statuses.includes(inv.status));
}

function boardData(state: GameState): BoardData {
  const supplierStatuses = state.mode === 'payable' ? SUPPLIER_PAYABLE : SUPPLIER_RECEIVABLE;
  const buyerStatuses = state.mode === 'payable' ? PAYABLE_HOLDINGS : RECEIVABLE_HOLDINGS;
  const bankStatuses = state.mode === 'payable' ? PAYABLE_HOLDINGS : ['financed'];
  return {
    cash: state.cash,
    programLimit: state.programLimit,
    outstanding: outstanding(state),
    supplierHoldings: holdingsOf(state, supplierStatuses),
    bankHoldings: holdingsOf(state, bankStatuses),
    buyerHoldings: holdingsOf(state, buyerStatuses),
  };
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, 'receivable' as Mode, initialState);
  const data = useMemo(() => boardData(state), [state]);
  const remaining = state.programLimit - data.outstanding;

  return (
    <>
      <Header mode={state.mode} dispatch={dispatch} />
      <main>
        <Board data={data} flows={state.lastFlows} />
        <StepPanel state={state} remaining={remaining} dispatch={dispatch} />
        <Ledger state={state} />
        <PnlPanel state={state} />
        <ExportPanel state={state} />
      </main>
      <footer>
        <p>
          Simulation pédagogique — les montants, taux et mécanismes sont simplifiés
          et ne représentent pas une offre de Natixis.
        </p>
      </footer>
    </>
  );
}
