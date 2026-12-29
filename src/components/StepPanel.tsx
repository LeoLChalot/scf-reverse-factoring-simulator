import type { GameAction, GameState } from '../types';
import { stepContent } from '../game/stepContent';
import DecisionControls from './DecisionControls';

interface StepPanelProps {
  state: GameState;
  remaining: number;
  dispatch: (action: GameAction) => void;
}

export default function StepPanel({ state, remaining, dispatch }: StepPanelProps) {
  const content = stepContent(state);

  return (
    <aside id="panel">
      <div id="step-title">{content.title}</div>
      <div id="step-description" dangerouslySetInnerHTML={{ __html: content.description }} />
      <div id="step-actions">
        {content.showDecision && (
          <DecisionControls state={state} remaining={remaining} dispatch={dispatch} />
        )}
        {content.actions.map((stepAction) => (
          <button
            key={stepAction.label}
            type="button"
            className={stepAction.kind === 'secondary' ? 'decline' : undefined}
            onClick={() => dispatch(stepAction.action)}
          >
            {stepAction.label}
          </button>
        ))}
      </div>
      {content.tip && (
        <div id="tip" dangerouslySetInnerHTML={{ __html: content.tip }} />
      )}
    </aside>
  );
}
