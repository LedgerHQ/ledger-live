import React from "react";
import { DevTools } from "@devtools/shell";
import { TransportPanel } from "@devtools/transport-panel";
import { IntentWalletSyncExecutor } from "../../IntentWalletSync/IntentWalletSyncExecutor";
import { useDevToolsScreenViewModel } from "./useDevToolsScreenViewModel";

export default function DevToolsScreen() {
  const {
    config,
    initialToolId,
    screenOptions,
    relayPanel,
    intentWalletSyncRun,
    onIntentWalletSyncRunCancelled,
  } = useDevToolsScreenViewModel();

  return (
    <>
      <DevTools
        key={initialToolId}
        config={config}
        initialToolId={initialToolId}
        screenOptions={screenOptions}
        footer={relayPanel && <TransportPanel {...relayPanel} />}
      />
      <IntentWalletSyncExecutor
        run={intentWalletSyncRun}
        onUserCancel={onIntentWalletSyncRunCancelled}
      />
    </>
  );
}
