import type { AgentIntentId, AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentIntentSource } from "@features/flow-agent-intent-entry-points";
import { ScreenName } from "~/const";

export type AgentIntentNavigatorParamList = {
  [ScreenName.AgentIntent]: { source?: AgentIntentSource };
  [ScreenName.AgentIntentAgent]: { agentPubkey: AgentPubkey; name?: string };
  [ScreenName.AgentIntentAgentHistory]: { agentPubkey: AgentPubkey };
  [ScreenName.AgentIntentRequest]: { intentId: AgentIntentId };
  [ScreenName.AgentIntentAddAgent]: undefined;
  [ScreenName.AgentIntentEnrollment]: Readonly<Record<string, string>> | undefined;
};
