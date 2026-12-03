import type { AgentIntentStats } from "@domain/entity-agent-intent";

export const LOW_ACCEPTANCE_PERCENT = 50;

export function acceptedPercent({ total, approved }: AgentIntentStats): number {
  return total === 0 ? 0 : Math.round((approved / total) * 100);
}

export function hasLowAcceptance({ total, approved }: AgentIntentStats): boolean {
  return total > 0 && approved * 100 < LOW_ACCEPTANCE_PERCENT * total;
}
