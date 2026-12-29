import type { Invoice } from '../types';
import ActorCard from './ActorCard';
import FlowLayer from './FlowLayer';
import { fmt } from '../utils';

export interface BoardData {
  cash: { supplier: number; bank: number; buyer: number };
  programLimit: number;
  outstanding: number;
  supplierHoldings: Invoice[];
  bankHoldings: Invoice[];
  buyerHoldings: Invoice[];
}

interface BoardProps {
  data: BoardData;
  flows: Parameters<typeof FlowLayer>[0]['flows'];
}

export default function Board({ data, flows }: BoardProps) {
  const usage = Math.round((data.outstanding / data.programLimit) * 100);
  return (
    <section id="board">
      <ActorCard
        id="supplier"
        title="🏭 Fournisseur"
        cash={data.cash.supplier}
        holdings={data.supplierHoldings}
      />
      <ActorCard
        id="bank"
        title={
          <>
            🏦 Banque <span className="you">(vous)</span>
          </>
        }
        cash={data.cash.bank}
        holdings={data.bankHoldings}
        footer={
          <div className="limit">
            Limite du programme : {fmt(data.programLimit)} — Utilisé : {fmt(data.outstanding)} ({usage} %)
          </div>
        }
      />
      <ActorCard
        id="buyer"
        title="🏢 Acheteur"
        cash={data.cash.buyer}
        holdings={data.buyerHoldings}
      />
      <FlowLayer flows={flows} />
    </section>
  );
}
