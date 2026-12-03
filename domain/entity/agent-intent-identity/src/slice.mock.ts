import { mockAgentIntentIdentityRecord } from "./schema.mock";
import { agentIntentIdentityInitialState } from "./slice";
import type { AgentIntentIdentityState } from "./types";

export function mockAgentIntentIdentityState(
  overrides: Partial<AgentIntentIdentityState> = {},
): AgentIntentIdentityState {
  return {
    ...agentIntentIdentityInitialState,
    isHydrated: true,
    records: { production: mockAgentIntentIdentityRecord() },
    ...overrides,
  };
}
