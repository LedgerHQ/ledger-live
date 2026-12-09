import React from "react";
import { AgentEnrollment } from "@features/flow-agent-intent-agents";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentEnrollmentScreenViewModel } from "./useAgentIntentEnrollmentScreenViewModel";

export function AgentIntentEnrollmentScreen() {
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AgentEnrollment {...useAgentIntentEnrollmentScreenViewModel()} />
    </SafeAreaView>
  );
}
