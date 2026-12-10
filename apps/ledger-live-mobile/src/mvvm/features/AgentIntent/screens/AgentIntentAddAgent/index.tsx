import React from "react";
import { AddAgent } from "@features/flow-agent-intent-agents";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentAddAgentScreenViewModel } from "./useAgentIntentAddAgentScreenViewModel";

export function AgentIntentAddAgentScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AddAgent {...useAgentIntentAddAgentScreenViewModel()} />
    </SafeAreaView>
  );
}
