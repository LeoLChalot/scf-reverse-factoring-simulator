import { useMemo, useState } from 'react';
import { facilityAvailable, facilityDrawn } from '../portfolio/reducer';
import type {
  Currency,
  Facility,
  FundingEventType,
  PortfolioState,
} from '../portfolio/types';
import { fmt } from '../utils';
import { Field, SelectField } from '../components/Fields';

interface MiddleOfficeViewProps {
  portfolio: PortfolioState;
  onCreateFacility: (facility: Omit<Facility, 'id'>) => void;
  onAddFundingEvent: (event: {
    facilityId: string;
    type: FundingEventType;
    amount: number;
    date: string;
  }) => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function fmtAmount(amount: number, currency: Currency): string {
  return `${fmt(amount)} ${currency}`;
}

interface FacilityFormState {
  dealId: string;
  name: string;
  committedAmount: string;
  startDate: string;
  endDate: string;
}

function CreateFacilityForm({
  deals,
  onCreate,
}: {
  deals: PortfolioState['deals'];
  onCreate: MiddleOfficeViewProps['onCreateFacility'];
}) {
  const [form, setForm] = useState<FacilityFormState>({
    dealId: deals[0]?.id ?? '',
    name: '',
    committedAmount: '5000000',
    startDate: todayIso(),
    endDate: '2026-12-31',
  });
  const [error, setError] = useState<string | null>(null);

  const deal = deals.find((d) => d.id === form.dealId);
  if (!deal) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const committed = Number(form.committedAmount);
    if (!form.name.trim()) {
      setError('Le nom de la facilité est obligatoire.');
      return;
    }
    if (!Number.isFinite(committed) || committed <= 0) {
      setError('Le montant engagé doit être positif.');
      return;
    }
    if (committed > deal.programLimit) {
      setError(`Le montant engagé dépasse la limite du deal (${fmt(deal.programLimit)} ${deal.currency}).`);
      return;
    }
    setError(null);
    onCreate({
      dealId: deal.id,
      name: form.name.trim(),
      committedAmount: committed,
      currency: deal.currency,
      startDate: form.startDate,
      endDate: form.endDate,
    });
    setForm((current) => ({ ...current, name: '' }));
  };

  return (
    <form className="card-form" onSubmit={submit}>
      <h3>➕ Créer une facilité</h3>
      <div className="form-row">
        <SelectField
          label="Deal rattaché"
          value={form.dealId}
          options={deals.map((d) => ({ value: d.id, label: `${d.name} (${d.type})` }))}
          onChange={(dealId) => setForm((c) => ({ ...c, dealId }))}
        />
        <Field label="Nom de la facilité">
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
            placeholder="Facilité escompte 2026"
          />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Montant engagé">
          <input
            type="number"
            min={100_000}
            step={100_000}
            value={form.committedAmount}
            onChange={(e) => setForm((c) => ({ ...c, committedAmount: e.target.value }))}
          />
        </Field>
        <Field label="Début">
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm((c) => ({ ...c, startDate: e.target.value }))}
          />
        </Field>
        <Field label="Fin">
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => setForm((c) => ({ ...c, endDate: e.target.value }))}
          />
        </Field>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button type="submit">Créer la facilité</button>
    </form>
  );
}

interface FundingEventFormState {
  facilityId: string;
  type: FundingEventType;
  amount: string;
  date: string;
}

function FundingEventForm({
  facilities,
  portfolio,
  onAdd,
}: {
  facilities: Facility[];
  portfolio: PortfolioState;
  onAdd: MiddleOfficeViewProps['onAddFundingEvent'];
}) {
  const [form, setForm] = useState<FundingEventFormState>({
    facilityId: facilities[0]?.id ?? '',
    type: 'drawdown',
    amount: '1000000',
    date: todayIso(),
  });
  const [error, setError] = useState<string | null>(null);

  if (facilities.length === 0) {
    return <p className="empty-hint">Créez d'abord une facilité pour simuler des tirages.</p>;
  }
  const facility = facilities.find((f) => f.id === form.facilityId) ?? facilities[0];
  const available = facilityAvailable(portfolio, facility.id);
  const drawn = facilityDrawn(portfolio, facility.id);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Le montant doit être positif.');
      return;
    }
    if (form.type === 'drawdown' && amount > available) {
      setError(`Tirage refusé : seulement ${fmt(available)} ${facility.currency} disponible sur cette facilité.`);
      return;
    }
    if (form.type === 'repayment' && amount > drawn) {
      setError(`Remboursement refusé : encours tiré de seulement ${fmt(drawn)} ${facility.currency}.`);
      return;
    }
    setError(null);
    onAdd({
      facilityId: facility.id,
      type: form.type,
      amount,
      date: form.date,
    });
  };

  return (
    <form className="card-form" onSubmit={submit}>
      <h3>💸 Nouveau funding event</h3>
      <div className="form-row">
        <SelectField
          label="Facilité"
          value={form.facilityId}
          options={facilities.map((f) => ({ value: f.id, label: f.name }))}
          onChange={(facilityId) => setForm((c) => ({ ...c, facilityId }))}
        />
        <SelectField
          label="Type d'événement"
          value={form.type}
          options={[
            { value: 'drawdown', label: 'Tirage (drawdown)' },
            { value: 'repayment', label: 'Remboursement' },
          ]}
          onChange={(value) => setForm((c) => ({ ...c, type: value as FundingEventType }))}
        />
      </div>
      <div className="form-row">
        <Field label="Montant">
          <input
            type="number"
            min={10_000}
            step={10_000}
            value={form.amount}
            onChange={(e) => setForm((c) => ({ ...c, amount: e.target.value }))}
          />
        </Field>
        <Field label="Date">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((c) => ({ ...c, date: e.target.value }))}
          />
        </Field>
      </div>
      <p className="form-hint">
        Encours tiré : {fmtAmount(drawn, facility.currency)} — Disponible :{' '}
        {fmtAmount(available, facility.currency)}.
      </p>
      {error && <p className="form-error">{error}</p>}
      <button type="submit">Enregistrer l'événement</button>
    </form>
  );
}

export default function MiddleOfficeView({
  portfolio,
  onCreateFacility,
  onAddFundingEvent,
}: MiddleOfficeViewProps) {
  const stats = useMemo(() => {
    const committed = portfolio.facilities.reduce((sum, f) => sum + f.committedAmount, 0);
    const drawn = portfolio.facilities.reduce(
      (sum, f) => sum + facilityDrawn(portfolio, f.id),
      0
    );
    return { committed, drawn, utilization: committed > 0 ? drawn / committed : 0 };
  }, [portfolio]);

  return (
    <main className="view-container">
      <div className="stats-row">
        <div className="stat-card">
          <small>Engagé total</small>
          <strong>{fmt(stats.committed)}</strong>
        </div>
        <div className="stat-card">
          <small>Tiré total</small>
          <strong>{fmt(stats.drawn)}</strong>
        </div>
        <div className="stat-card">
          <small>Utilisation</small>
          <strong>{Math.round(stats.utilization * 100)} %</strong>
        </div>
      </div>

      <section className="deals-section">
        <h3>📋 Deals actifs</h3>
        {portfolio.deals.map((deal) => {
          const dealFacilities = portfolio.facilities.filter((f) => f.dealId === deal.id);
          return (
            <div className="deal-card" key={deal.id}>
              <div className="deal-header">
                <strong>{deal.name}</strong>
                <span className={`deal-type ${deal.type}`}>
                  {deal.type === 'payable' ? '📤 Payable' : '📥 Receivable'}
                </span>
              </div>
              <div className="deal-meta">
                Buyer : <strong>{deal.buyer}</strong> — Devise : <strong>{deal.currency}</strong> —
                Limite : <strong>{fmt(deal.programLimit)}</strong> — {deal.termsDays} jours —{' '}
                {deal.baseRate.toLocaleString('fr-FR')} %
              </div>
              <div className="deal-suppliers">
                Fournisseurs éligibles : {deal.suppliers.join(', ')}
              </div>
              {dealFacilities.length === 0 && (
                <p className="empty-hint">Aucune facilité rattachée à ce deal.</p>
              )}
              {dealFacilities.map((facility) => {
                const drawn = facilityDrawn(portfolio, facility.id);
                const available = facilityAvailable(portfolio, facility.id);
                const utilization =
                  facility.committedAmount > 0 ? drawn / facility.committedAmount : 0;
                const events = portfolio.fundingEvents.filter(
                  (e) => e.facilityId === facility.id
                );
                return (
                  <div className="facility-card" key={facility.id}>
                    <div className="facility-header">
                      <strong>{facility.name}</strong>
                      <span>
                        {fmt(drawn)} / {fmt(facility.committedAmount)} {facility.currency}
                      </span>
                    </div>
                    <div className="utilization-bar">
                      <div
                        className="utilization-fill"
                        style={{ width: `${Math.min(100, utilization * 100)}%` }}
                      />
                    </div>
                    <small>
                      Utilisation : {Math.round(utilization * 100)} % — Disponible :{' '}
                      {fmt(available)} {facility.currency}
                    </small>
                    {events.length > 0 && (
                      <ul className="event-list">
                        {events.map((e) => (
                          <li key={e.id}>
                            {e.type === 'drawdown' ? '⬇️ Tirage' : '⬆️ Remboursement'} de{' '}
                            {fmt(e.amount)} {facility.currency} le {e.date}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </section>

      <section className="forms-section">
        <CreateFacilityForm deals={portfolio.deals} onCreate={onCreateFacility} />
        <FundingEventForm
          facilities={portfolio.facilities}
          portfolio={portfolio}
          onAdd={onAddFundingEvent}
        />
      </section>
    </main>
  );
}
