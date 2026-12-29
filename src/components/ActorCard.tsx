import type { ReactNode } from 'react';
import type { Invoice } from '../types';
import { fmt } from '../utils';

interface ActorCardProps {
  id: string;
  title: ReactNode;
  cash: number;
  holdings: Invoice[];
  footer?: ReactNode;
}

export default function ActorCard({ id, title, cash, holdings, footer }: ActorCardProps) {
  return (
    <div className="actor" id={`actor-${id}`}>
      <h2>{title}</h2>
      <div className="cash">
        Trésorerie : <span>{fmt(cash)}</span>
      </div>
      <ul className="holdings">
        {holdings.map((inv) => (
          <li key={inv.id}>
            Facture #{inv.id} — {fmt(inv.amount)} (échéance J+{inv.termsDays})
          </li>
        ))}
      </ul>
      {footer}
    </div>
  );
}
