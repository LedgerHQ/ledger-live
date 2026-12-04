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
    transport,
    hubUrl,
    setHubUrl,
    role,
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
        footer={
          <TransportPanel transport={transport} hubUrl={hubUrl} setHubUrl={setHubUrl} role={role} />
        }
      />
      <IntentWalletSyncExecutor
        run={intentWalletSyncRun}
        onUserCancel={onIntentWalletSyncRunCancelled}
      />
    </>
  );
}
