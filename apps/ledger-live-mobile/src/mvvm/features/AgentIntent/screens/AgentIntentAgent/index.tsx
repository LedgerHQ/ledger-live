import React from "react";
import { AgentDetail } from "@features/flow-agent-intent-agent-detail";
import { AGENT_INTENT_PAGE } from "@features/flow-agent-intent-review";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { AgentIntentRemoveAgentSheet } from "../../components/AgentIntentRemoveAgentSheet";
import type { RemoveAgentAccess } from "./useAgentIntentAgentRemoval";
import { useAgentIntentAgentScreenViewModel } from "./useAgentIntentAgentScreenViewModel";

export function AgentIntentAgentScreen({
  removeAgentAccess,
}: Readonly<{ removeAgentAccess?: RemoveAgentAccess }>) {
  const { detail, removalSheet } = useAgentIntentAgentScreenViewModel(removeAgentAccess);
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <TrackScreen category={AGENT_INTENT_PAGE.agentDetail} />
      <AgentDetail {...detail} />
      {removalSheet ? <AgentIntentRemoveAgentSheet sheet={removalSheet} /> : null}
    </SafeAreaView>
  );
}
