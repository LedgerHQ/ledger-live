import { useMemo } from "react";
import type { AgentIntentSwapCraftParameters } from "@domain/api-agent-intent";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { prepareSwap } from "@features/platform-agent-intent/swap";
import type { Account } from "@ledgerhq/types-live";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";

export type AgentIntentSwapPreparation = (
  signal: AbortSignal,
) => Promise<AgentIntentSwapCraftParameters>;

export function useAgentIntentSwapPreparation(
  operation: AgentIntentSwapOperation | undefined,
  account: Account,
): AgentIntentSwapPreparation | undefined {
  const ports = useAgentIntentSwapPorts(account);

  return useMemo(() => {
    if (!operation || !ports) return undefined;
    return async signal => (await prepareSwap(operation, ports, signal)).craftParameters;
  }, [operation, ports]);
}
