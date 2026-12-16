import React from "react";
import { AgentEnrollment } from "@features/flow-agent-intent-agents";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentEnrollmentScreenViewModel } from "./useAgentIntentEnrollmentScreenViewModel";

export function AgentIntentEnrollmentScreen() {
  const { enrollment, deviceStep } = useAgentIntentEnrollmentScreenViewModel();
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AgentEnrollment {...enrollment} />
      {deviceStep}
    </SafeAreaView>
  );
}
