import { useLayoutEffect, useState } from 'react';
import type { Actor, Flow } from '../types';

interface FlowPosition {
  left: number;
  top: number;
  dx: number;
  dy: number;
}

function actorCenter(actor: Actor, boardRect: DOMRect): { x: number; y: number } | null {
  const el = document.getElementById(`actor-${actor}`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - boardRect.left,
    y: rect.top + rect.height / 2 - boardRect.top,
  };
}

interface FlowLayerProps {
  flows: Flow[];
}

export default function FlowLayer({ flows }: FlowLayerProps) {
  const [positions, setPositions] = useState<Record<number, FlowPosition>>({});

  useLayoutEffect(() => {
    const board = document.getElementById('board');
    if (!board || flows.length === 0) return;
    const boardRect = board.getBoundingClientRect();
    const next: Record<number, FlowPosition> = {};
    flows.forEach((flow) => {
      const from = actorCenter(flow.from, boardRect);
      const to = actorCenter(flow.to, boardRect);
      if (!from || !to) return;
      next[flow.id] = {
        left: from.x,
        top: from.y,
        dx: to.x - from.x,
        dy: to.y - from.y,
      };
    });
    setPositions(next);
  }, [flows]);

  return (
    <div id="flow-layer">
      {flows.map((flow) => {
        const pos = positions[flow.id];
        if (!pos) return null;
        return (
          <div
            key={flow.id}
            className="flow"
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              ['--dx' as string]: `${pos.dx}px`,
              ['--dy' as string]: `${pos.dy}px`,
              animationDelay: `${flow.delayMs}ms`,
            }}
          >
            {flow.label}
          </div>
        );
      })}
    </div>
  );
}
