import React, { useEffect, useRef, useState } from "react";
import type {
  DeviceConnectionParams,
  ExecutorState,
  Intent,
} from "@features/platform-device-intent";
import {
  getKeyRingDeviceInitialization,
  keyRingDeviceUnsupportedFailure,
  type KeyRingJobState,
} from "@features/platform-key-ring";
import {
  buildDeviceInitializationInput,
  DeviceIntentExecutor,
  type InitializationInput,
} from "LLD/components/DeviceIntentExecutor";

const CONNECTION_PARAMS: DeviceConnectionParams = { acceptedDeviceModelIds: [] };

const noop = () => undefined;

type LedgerSyncDeviceIntentExecutorLWDProps<Input, Result> = Readonly<{
  intent: Intent<KeyRingJobState, Input, undefined, Result>;
  onUserCancel: () => void;
  expectedSessionId?: string | null;
  onExecutorStateChanged?: (executorState: ExecutorState) => void;
}>;

/**
 * Runs a Ledger Sync intent in the Ledger Sync device app. The executor opens
 * or installs the app before the job starts; mount one per run.
 */
export function LedgerSyncDeviceIntentExecutorLWD<Input, Result>({
  intent,
  onUserCancel,
  expectedSessionId,
  onExecutorStateChanged = noop,
}: LedgerSyncDeviceIntentExecutorLWDProps<Input, Result>): React.ReactElement | null {
  const [initializationInput, setInitializationInput] = useState<InitializationInput | null>(null);
  const intentRef = useRef(intent);
  intentRef.current = intent;

  useEffect(() => {
    let cancelled = false;
    const initialization = getKeyRingDeviceInitialization();
    if (initialization.kind === "os-feature") {
      intentRef.current.onJobStateChanged?.(keyRingDeviceUnsupportedFailure(initialization));
      return undefined;
    }
    buildDeviceInitializationInput(initialization).then(input => {
      if (!cancelled) setInitializationInput(input);
    }, onUserCancel);
    return () => {
      cancelled = true;
    };
  }, [onUserCancel]);

  if (!initializationInput) return null;

  return (
    <DeviceIntentExecutor<KeyRingJobState, Input, undefined, Result>
      enabled
      sourceFlow="ledger_sync"
      deviceConnectionParams={{ ...CONNECTION_PARAMS, expectedSessionId }}
      deviceInitializationInput={initializationInput}
      intent={intent}
      intentComponentExtraProps={undefined}
      onExecutorStateChanged={onExecutorStateChanged}
      cancelIntentRequestId={undefined}
      onUserCancel={onUserCancel}
    />
  );
}
