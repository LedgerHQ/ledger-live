import type { AgentIntentStats } from "@domain/entity-agent-intent";

export const LOW_ACCEPTANCE_PERCENT = 50;

export function acceptedPercent({ total, approved }: AgentIntentStats): number {
  return total === 0 ? 0 : Math.round((approved / total) * 100);
}

export function hasLowAcceptance(stats: AgentIntentStats): boolean {
  return stats.total > 0 && acceptedPercent(stats) < LOW_ACCEPTANCE_PERCENT;
}
