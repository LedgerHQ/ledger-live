import React, { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  sharedApp18IdentityRunner,
} from "@features/platform-agent-intent";
import { useAndroidBack } from "@features/platform-agent-intent/native";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import { useSelector, useStore } from "~/context/hooks";
import { isModalLockedSelector } from "~/reducers/appstate";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";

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
  const isLocked = useSelector(isModalLockedSelector);
  const onBack = useCallback(() => {
    if (!isLocked) cancelDeviceStep();
  }, [isLocked, cancelDeviceStep]);
  useAndroidBack(deviceStep !== undefined, onBack);

  if (deviceStep === undefined) return null;
  return (
    <LedgerSyncDeviceIntentExecutorLWM
      key={deviceStep.uuid}
      intent={deviceStep}
      minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
      onUserCancel={cancelDeviceStep}
    />
  );
}
