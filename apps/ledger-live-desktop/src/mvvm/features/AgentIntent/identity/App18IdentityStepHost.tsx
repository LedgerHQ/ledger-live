import React, { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  sharedApp18IdentityRunner,
} from "@features/platform-agent-intent";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import { useStore } from "LLD/hooks/redux";
import { LedgerSyncDeviceIntentExecutorLWD } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWD";

export function App18IdentityStepHost() {
  const store = useStore();
  const runner = useMemo(() => sharedApp18IdentityRunner<AddMemberIntent>(store), [store]);
  const watch = useCallback((onChange: () => void) => runner.watch(onChange), [runner]);
  const state = useSyncExternalStore(watch, runner.getState);

  // A sheet closing after its step settled, or after a newer run replaced it, changes nothing.
  const deviceStep = state.status === "device-step" ? state.step : undefined;
  const cancelDeviceStep = useCallback(() => {
    if (deviceStep !== undefined) runner.cancelDeviceStep(deviceStep);
  }, [runner, deviceStep]);

  if (deviceStep === undefined) return null;
  return (
    <LedgerSyncDeviceIntentExecutorLWD
      key={deviceStep.uuid}
      intent={deviceStep}
      minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
      onUserCancel={cancelDeviceStep}
    />
  );
}
