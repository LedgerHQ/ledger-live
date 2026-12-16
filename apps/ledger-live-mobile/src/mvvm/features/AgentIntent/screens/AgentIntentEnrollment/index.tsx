import React from "react";
import { AgentEnrollment } from "@features/flow-agent-intent-agents";
import { ContactsLedgerSyncActivationDrawer } from "LLM/features/Contacts/components/ContactsLedgerSyncActivationDrawer";
import SafeAreaView from "~/components/SafeAreaView";
import { useAgentIntentEnrollmentScreenViewModel } from "./useAgentIntentEnrollmentScreenViewModel";

export function AgentIntentEnrollmentScreen() {
  const { enrollment, deviceStep, ledgerSyncActivationDrawer } =
    useAgentIntentEnrollmentScreenViewModel();
  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <AgentEnrollment {...enrollment} />
      {deviceStep}
      <ContactsLedgerSyncActivationDrawer {...ledgerSyncActivationDrawer} />
    </SafeAreaView>
  );
}
