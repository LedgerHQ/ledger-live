// Copied from agent-intent-frontend `features/agents/avatar/agentMarkMotion.ts`.
const APPEAR_DELAY_MS: Readonly<Record<string, number>> = {
  "24,40": 0,
  "8,24": 70,
  "24,8": 70,
  "16,32": 140,
  "32,32": 140,
  "40,24": 140,
  "8,40": 330,
  "40,40": 400,
  "8,8": 470,
  "16,16": 540,
  "32,16": 610,
  "24,24": 610,
  "40,8": 680,
};

const GRID = 8;

export function circleAppearDelayMs(x: number, y: number): number {
  const key = `${Math.round(x / GRID) * GRID},${Math.round(y / GRID) * GRID}`;
  return APPEAR_DELAY_MS[key] ?? 0;
}

export const DOT_APPEAR_MS = 620;
export const MARK_TURN_MS = 1300;
