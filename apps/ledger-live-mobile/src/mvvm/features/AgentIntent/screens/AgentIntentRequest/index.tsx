import React from "react";
import { IntentRequest } from "@features/flow-agent-intent-review";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { AgentIntentSignDrawer } from "../../components/AgentIntentSignDrawer";
import { AgentIntentSwapApprovalSheet } from "../../components/AgentIntentSwapApprovalSheet";
import { useAgentIntentRequestScreenViewModel } from "./useAgentIntentRequestScreenViewModel";

export function AgentIntentRequestScreen() {
  const {
    request,
    tracking,
    signDrawer,
    approvalSheet,
    onSignOpened,
    onSignJobStateChanged,
    onSignFinish,
    onSignInitializationFailed,
    onSignCancel,
    onSignDismissed,
  } = useAgentIntentRequestScreenViewModel();

  return (
    <SafeAreaView isFlex edges={["bottom"]}>
      {tracking ? <TrackScreen category={tracking.page} {...tracking.properties} /> : null}
      <IntentRequest {...request} />
      <AgentIntentSwapApprovalSheet sheet={approvalSheet} />
      {signDrawer ? (
        <AgentIntentSignDrawer
          intentId={request.intentId}
          target={signDrawer.target}
          swap={signDrawer.swap}
          isOpen={signDrawer.isOpen}
          onOpened={onSignOpened}
          onJobStateChanged={onSignJobStateChanged}
          onFinish={onSignFinish}
          onInitializationFailed={onSignInitializationFailed}
          onCancel={onSignCancel}
          onDismissed={onSignDismissed}
        />
      ) : null}
    </SafeAreaView>
  );
}
