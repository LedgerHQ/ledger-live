import React from "react";
import { AgentDetail } from "@features/flow-agent-intent-agent-detail";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { AGENT_INTENT_PAGE } from "../../analytics/agentIntentAnalytics";
import { useAgentIntentAgentScreenViewModel } from "./useAgentIntentAgentScreenViewModel";

export function AgentIntentAgentScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <TrackScreen category={AGENT_INTENT_PAGE.agentDetail} />
      <AgentDetail {...useAgentIntentAgentScreenViewModel()} />
    </SafeAreaView>
  );
}
