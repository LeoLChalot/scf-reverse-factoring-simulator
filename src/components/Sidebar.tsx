import type { ReactNode } from 'react';
import { NAV_ITEMS, VIEW_TITLES } from '../navigation';
import type { View } from '../navigation';

interface SidebarProps {
  view: View;
  open: boolean;
  onNavigate: (view: View) => void;
  onClose: () => void;
}

export default function Sidebar({ view, open, onNavigate, onClose }: SidebarProps) {
  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <nav className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-header">
          <h1>🏦 SCF Simulator</h1>
        </div>
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`nav-item${view === item.id ? ' active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <span className="nav-label">{item.label}</span>
                <small>{item.hint}</small>
              </button>
            </li>
          ))}
        </ul>
        <div className="sidebar-footer">
          <small>Simulation pédagogique — montants et mécanismes simplifiés.</small>
        </div>
      </nav>
    </>
  );
}

export function ViewHeader({ view }: { view: View }): ReactNode {
  return <h2 className="view-title">{VIEW_TITLES[view]}</h2>;
}
