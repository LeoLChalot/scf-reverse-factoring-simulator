import { useReducer, useState } from 'react';
import { initialPortfolio, portfolioReducer } from './portfolio/reducer';
import type { Deal, Facility, FundingEventType } from './portfolio/types';
import { VIEW_TITLES } from './navigation';
import type { View } from './navigation';
import Sidebar from './components/Sidebar';
import SimulatorView from './views/SimulatorView';
import CreateDealView from './views/CreateDealView';
import MiddleOfficeView from './views/MiddleOfficeView';

export default function App() {
  const [view, setView] = useState<View>('simulator');
  const [menuOpen, setMenuOpen] = useState(false);
  const [portfolio, dispatch] = useReducer(portfolioReducer, initialPortfolio());

  const navigate = (next: View) => {
    setView(next);
    setMenuOpen(false);
  };

  const handleCreateDeal = (deal: Omit<Deal, 'id' | 'status'>) => {
    dispatch({ type: 'CREATE_DEAL', deal });
  };
  const handleCreateFacility = (facility: Omit<Facility, 'id'>) => {
    dispatch({ type: 'CREATE_FACILITY', facility });
  };
  const handleAddFundingEvent = (event: {
    facilityId: string;
    type: FundingEventType;
    amount: number;
    date: string;
  }) => {
    dispatch({ type: 'ADD_FUNDING_EVENT', event });
  };

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        open={menuOpen}
        onNavigate={navigate}
        onClose={() => setMenuOpen(false)}
      />
      <div className="app-content">
        <div className="app-topbar">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Ouvrir le menu"
            onClick={() => setMenuOpen(true)}
          >
            ☰
          </button>
          <h2 className="view-title">{VIEW_TITLES[view]}</h2>
        </div>
        {view === 'simulator' && <SimulatorView />}
        {view === 'create-deal' && (
          <CreateDealView
            portfolio={portfolio}
            onCreateDeal={handleCreateDeal}
            onCreated={() => navigate('middle-office')}
          />
        )}
        {view === 'middle-office' && (
          <MiddleOfficeView
            portfolio={portfolio}
            onCreateFacility={handleCreateFacility}
            onAddFundingEvent={handleAddFundingEvent}
          />
        )}
        <footer>
          <p>
            Simulation pédagogique — les montants, taux et mécanismes sont simplifiés
            et ne représentent pas une offre de Natixis.
          </p>
        </footer>
      </div>
    </div>
  );
}
