import React from "react";
import { DevTools } from "@devtools/shell";
import { AccountRedactionProvider } from "@devtools/bindings";
import { TransportPanel } from "@devtools/transport-panel";
import { IntentWalletSyncExecutor } from "../../IntentWalletSync/IntentWalletSyncExecutor";
import { AccountDiscoveryExecutor } from "../../AccountDiscovery/AccountDiscoveryExecutor";
import { useDevToolsScreenViewModel } from "./useDevToolsScreenViewModel";
import { accountRedaction } from "./accountRedaction";
import { cn } from "LLD/utils/cn";

type Props = Readonly<{
  onClose?: () => void;
  isInOwnWindow?: boolean;
}>;

export default function DevToolsScreen(props: Props) {
  return (
    <AccountRedactionProvider value={accountRedaction}>
      <DevToolsScreenContent {...props} />
    </AccountRedactionProvider>
  );
}

function DevToolsScreenContent({ onClose: onCloseOverride, isInOwnWindow = false }: Props) {
  const {
    config,
    initialToolId,
    onClose,
    transport,
    hubUrl,
    setHubUrl,
    role,
    intentWalletSyncRun,
    onIntentWalletSyncRunCancelled,
    accountDiscoveryRun,
    onAccountDiscoveryRunCancelled,
    onAccountDiscoveryRunFailed,
  } = useDevToolsScreenViewModel({ onCloseOverride, isInOwnWindow });

  return (
    <div
      style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      className={cn("overflow-hidden rounded-md", !isInOwnWindow && !onCloseOverride && "pb-32")}
    >
      <DevTools
        key={initialToolId}
        config={config}
        initialToolId={initialToolId}
        onClose={onClose}
        hidesHeader={isInOwnWindow}
        footer={
          <TransportPanel transport={transport} hubUrl={hubUrl} setHubUrl={setHubUrl} role={role} />
        }
      />
      <IntentWalletSyncExecutor
        run={intentWalletSyncRun}
        onUserCancel={onIntentWalletSyncRunCancelled}
      />
      <AccountDiscoveryExecutor
        run={accountDiscoveryRun}
        onUserCancel={onAccountDiscoveryRunCancelled}
        onError={onAccountDiscoveryRunFailed}
      />
    </div>
  );
}
