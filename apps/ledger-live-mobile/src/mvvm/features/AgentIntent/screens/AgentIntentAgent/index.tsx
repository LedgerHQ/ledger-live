import React from "react";
import { AgentDetail } from "@features/flow-agent-intent-agent-detail";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentAgentScreenViewModel } from "./useAgentIntentAgentScreenViewModel";

export function AgentIntentAgentScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AgentDetail {...useAgentIntentAgentScreenViewModel()} />
    </SafeAreaView>
  );
}
