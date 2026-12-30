import React, { useEffect, useState } from "react";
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
} from "LLM/components/DeviceIntentExecutor";
import type { SourceFlow } from "@ledgerhq/live-dmk-shared";

const CONNECTION_PARAMS: DeviceConnectionParams = { acceptedDeviceModelIds: [] };

const noop = () => undefined;

type LedgerSyncDeviceIntentExecutorLWMProps<Input, Result> = Readonly<{
  intent: Intent<KeyRingJobState, Input, undefined, Result>;
  onUserCancel: () => void;
  onExecutorStateChanged?: (executorState: ExecutorState) => void;
  onIntentJobStateChanged?: (jobState: KeyRingJobState) => void;
  /** Defaults to `ledger_sync`. Debug tools pass `debug` so they do not leave read-only mode. */
  sourceFlow?: SourceFlow;
}>;

/**
 * Runs a Ledger Sync intent in the Ledger Sync device app. The executor opens
 * or installs the app before the job starts; mount one per run. A device
 * requirement the executor cannot express fails the intent as `device-unsupported`.
 */
export function LedgerSyncDeviceIntentExecutorLWM<Input, Result>({
  intent,
  onUserCancel,
  onExecutorStateChanged = noop,
  onIntentJobStateChanged,
  sourceFlow = "ledger_sync",
}: LedgerSyncDeviceIntentExecutorLWMProps<Input, Result>): React.ReactElement | null {
  const [initialization] = useState(getKeyRingDeviceInitialization);
  const [initializationInput, setInitializationInput] = useState<InitializationInput | null>(null);

  useEffect(() => {
    if (initialization.kind !== "os-feature") return;
    const failure = keyRingDeviceUnsupportedFailure(initialization);
    intent.onJobStateChanged?.(failure);
    onIntentJobStateChanged?.(failure);
  }, [initialization, intent, onIntentJobStateChanged]);

  useEffect(() => {
    if (initialization.kind !== "app") return;
    let cancelled = false;
    buildDeviceInitializationInput(initialization).then(input => {
      if (!cancelled) setInitializationInput(input);
    }, onUserCancel);
    return () => {
      cancelled = true;
    };
  }, [initialization, onUserCancel]);

  if (!initializationInput) return null;

  return (
    <DeviceIntentExecutor<KeyRingJobState, Input, undefined, Result>
      enabled
      sourceFlow={sourceFlow}
      deviceConnectionParams={CONNECTION_PARAMS}
      deviceInitializationInput={initializationInput}
      intent={intent}
      intentComponentExtraProps={undefined}
      onExecutorStateChanged={onExecutorStateChanged}
      onIntentJobStateChanged={onIntentJobStateChanged}
      cancelIntentRequestId={undefined}
      onUserCancel={onUserCancel}
    />
  );
}
