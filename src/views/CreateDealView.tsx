import { useState } from 'react';
import {
  BUYERS,
  CURRENCIES,
  RATE_OPTIONS,
  SUPPLIERS,
  TERM_OPTIONS,
} from '../portfolio/data';
import type { Currency, Deal, PortfolioState } from '../portfolio/types';
import type { Mode } from '../types';
import { CheckboxGroup, Field, SelectField } from '../components/Fields';

interface CreateDealViewProps {
  portfolio: PortfolioState;
  onCreateDeal: (deal: Omit<Deal, 'id' | 'status'>) => void;
  onCreated: () => void;
}

export default function CreateDealView({ portfolio, onCreateDeal, onCreated }: CreateDealViewProps) {
  const [type, setType] = useState<Mode>('receivable');
  const [name, setName] = useState('');
  const [buyer, setBuyer] = useState(BUYERS[0]);
  const [suppliers, setSuppliers] = useState<string[]>([]);
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [programLimit, setProgramLimit] = useState('5000000');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [termsDays, setTermsDays] = useState('90');
  const [baseRate, setBaseRate] = useState('3');
  const [error, setError] = useState<string | null>(null);

  const toggleSupplier = (value: string) => {
    setSuppliers((current) =>
      current.includes(value)
        ? current.filter((s) => s !== value)
        : [...current, value]
    );
  };

  const payable = type === 'payable';

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const limit = Number(programLimit);
    if (!name.trim()) {
      setError('Le nom du deal est obligatoire.');
      return;
    }
    if (!Number.isFinite(limit) || limit <= 0) {
      setError('La limite de programme doit être un montant positif.');
      return;
    }
    if (suppliers.length === 0) {
      setError('Sélectionnez au moins un fournisseur.');
      return;
    }
    if (portfolio.deals.some((deal) => deal.name === name.trim())) {
      setError('Un deal porte déjà ce nom.');
      return;
    }
    setError(null);
    onCreateDeal({
      name: name.trim(),
      type,
      buyer,
      suppliers,
      currency,
      programLimit: limit,
      startDate,
      termsDays: Number(termsDays),
      baseRate: Number(baseRate),
    });
    onCreated();
  };

  return (
    <main className="view-container">
      <p className="view-intro">
        Paramétrez un programme de financement. Dans un deal{' '}
        <strong>Receivable</strong>, ce sont les fournisseurs (Sellers) qui demandent un
        paiement anticipé sur leurs factures validées avec l'acheteur (Buyer). Dans un deal{' '}
        <strong>Payable</strong>, c'est l'acheteur qui emprunte pour payer ses fournisseurs.
      </p>

      <form className="deal-form" onSubmit={submit}>
        <div className="form-row">
          <div className="type-toggle" role="radiogroup" aria-label="Type de deal">
            <button
              type="button"
              className={`switch-btn${!payable ? ' active' : ''}`}
              onClick={() => setType('receivable')}
            >
              📥 Receivable
            </button>
            <button
              type="button"
              className={`switch-btn${payable ? ' active' : ''}`}
              onClick={() => setType('payable')}
            >
              📤 Payable
            </button>
          </div>
        </div>

        <div className="form-row">
          <Field label="Nom du deal">
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={payable ? 'Programme Payable — Airbus' : 'Programme RF — Airbus'}
            />
          </Field>
          <SelectField
            label="Acheteur (Buyer)"
            value={buyer}
            options={BUYERS.map((b) => ({ value: b, label: b }))}
            onChange={setBuyer}
          />
          <SelectField
            label="Devise"
            value={currency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            onChange={(value) => setCurrency(value as Currency)}
          />
        </div>

        <div className="form-row">
          <Field label="Limite du programme">
            <input
              type="number"
              min={100_000}
              step={100_000}
              value={programLimit}
              onChange={(event) => setProgramLimit(event.target.value)}
            />
          </Field>
          <SelectField
            label={payable ? 'Durée des prêts (jours)' : 'DPO de l\'acheteur (jours)'}
            value={termsDays}
            options={TERM_OPTIONS.map((d) => ({ value: d, label: `${d} jours` }))}
            onChange={setTermsDays}
          />
          <SelectField
            label={payable ? 'Taux d\'intérêt de référence' : 'Taux d\'escompte de référence'}
            value={baseRate}
            options={RATE_OPTIONS.map((r) => ({ value: r, label: `${r.toLocaleString('fr-FR')} %` }))}
            onChange={setBaseRate}
          />
        </div>

        <div className="form-row">
          <Field label="Date de démarrage">
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </Field>
        </div>

        <CheckboxGroup
          label="Fournisseurs (Sellers) éligibles"
          options={SUPPLIERS}
          selected={suppliers}
          onToggle={toggleSupplier}
        />

        {payable && (
          <p className="form-hint">
            💡 Deal Payable : l'acheteur empruntera sur la facilité pour payer les fournisseurs
            sélectionnés comptant, et remboursera principal + intérêts à échéance.
          </p>
        )}
        {!payable && (
          <p className="form-hint">
            💡 Deal Receivable : les fournisseurs sélectionnés pourront céder leurs factures
            confirmées en échange d'un paiement anticipé escompté.
          </p>
        )}

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="submit-btn">
          Créer le deal
        </button>
      </form>
    </main>
  );
}
