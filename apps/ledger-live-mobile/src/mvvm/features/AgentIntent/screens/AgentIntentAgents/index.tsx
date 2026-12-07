import React from "react";
import { Agents } from "@features/flow-agent-intent-agents";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { AGENT_INTENT_PAGE } from "../../analytics/agentIntentAnalytics";
import { useAgentIntentAgentsScreenViewModel } from "./useAgentIntentAgentsScreenViewModel";

export function AgentIntentAgentsScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <TrackScreen category={AGENT_INTENT_PAGE.home} />
      <Agents {...useAgentIntentAgentsScreenViewModel()} />
    </SafeAreaView>
  );
}
