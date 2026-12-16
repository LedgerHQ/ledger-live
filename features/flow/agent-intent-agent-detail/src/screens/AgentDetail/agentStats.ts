import type { AgentIntentStats } from "@domain/entity-agent-intent";

export function acceptedPercent({ approved, rejected }: AgentIntentStats): number | undefined {
  const decided = approved + rejected;
  if (decided === 0) return undefined;
  const percent = Math.round((approved / decided) * 100);
  if (rejected > 0 && percent === 100) return 99;
  if (approved > 0 && percent === 0) return 1;
  return percent;
}

export function hasHistory(
  { total, approved, rejected }: AgentIntentStats,
  pending: Readonly<{ loadedCount: number; hasMore: boolean }>,
): boolean {
  if (approved + rejected > 0) return true;
  return !pending.hasMore && total > pending.loadedCount;
}
