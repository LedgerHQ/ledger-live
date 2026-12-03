import React from "react";
import { Agents } from "@features/flow-agent-intent-agents";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentAgentsScreenViewModel } from "./useAgentIntentAgentsScreenViewModel";

export function AgentIntentAgentsScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <Agents {...useAgentIntentAgentsScreenViewModel()} />
    </SafeAreaView>
  );
}
