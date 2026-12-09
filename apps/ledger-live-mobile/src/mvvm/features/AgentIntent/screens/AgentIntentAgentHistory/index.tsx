import React from "react";
import { AgentHistory } from "@features/flow-agent-intent-agent-detail";
import { AGENT_INTENT_PAGE } from "@features/flow-agent-intent-review";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentAgentHistoryScreenViewModel } from "./useAgentIntentAgentHistoryScreenViewModel";

export function AgentIntentAgentHistoryScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <TrackScreen category={AGENT_INTENT_PAGE.agentHistory} />
      <AgentHistory {...useAgentIntentAgentHistoryScreenViewModel()} />
    </SafeAreaView>
  );
}
