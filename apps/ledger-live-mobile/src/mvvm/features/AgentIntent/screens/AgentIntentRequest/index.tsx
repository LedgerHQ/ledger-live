import React from "react";
import { IntentRequest } from "@features/flow-agent-intent-review";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentRequestScreenViewModel } from "./useAgentIntentRequestScreenViewModel";

export function AgentIntentRequestScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <IntentRequest {...useAgentIntentRequestScreenViewModel()} />
    </SafeAreaView>
  );
}
