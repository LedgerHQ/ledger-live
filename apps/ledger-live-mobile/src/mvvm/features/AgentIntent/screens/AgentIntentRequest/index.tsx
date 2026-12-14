import React from "react";
import { IntentRequest } from "@features/flow-agent-intent-review";
import SafeAreaView from "~/components/SafeAreaView";
import { AgentIntentSignDrawer } from "../../components/AgentIntentSignDrawer";
import { useAgentIntentRequestScreenViewModel } from "./useAgentIntentRequestScreenViewModel";

export function AgentIntentRequestScreen() {
  const {
    request,
    signDrawer,
    onSignFinish,
    onSignInitializationFailed,
    onSignCancel,
    onSignDismissed,
  } = useAgentIntentRequestScreenViewModel();

  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      <IntentRequest {...request} />
      {signDrawer ? (
        <AgentIntentSignDrawer
          intentId={request.intentId}
          target={signDrawer.target}
          isOpen={signDrawer.isOpen}
          onFinish={onSignFinish}
          onInitializationFailed={onSignInitializationFailed}
          onCancel={onSignCancel}
          onDismissed={onSignDismissed}
        />
      ) : null}
    </SafeAreaView>
  );
}
