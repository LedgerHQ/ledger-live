import React from "react";
import { Agents } from "@features/flow-agent-intent-agents";
import { AGENT_INTENT_PAGE } from "@features/flow-agent-intent-review";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentAgentsScreenViewModel } from "./useAgentIntentAgentsScreenViewModel";

export function AgentIntentAgentsScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <TrackScreen category={AGENT_INTENT_PAGE.home} />
      <Agents {...useAgentIntentAgentsScreenViewModel()} />
    </SafeAreaView>
  );
}
