import React, { useState } from "react";
import type { ExecutorState, Intent } from "@features/platform-device-intent";
import type { KeyRingJobState } from "@features/platform-key-ring";
import { LedgerSyncDeviceIntentExecutorLWD } from "./LedgerSyncDeviceIntentExecutorLWD";

type LedgerSyncIntentRunProps<Input, Result> = Readonly<{
  /** Builds the intent of the run, once, when the run mounts. */
  createRunIntent: () => Intent<KeyRingJobState, Input, undefined, Result>;
  onUserCancel: () => void;
  expectedSessionId?: string | null;
  onExecutorStateChanged?: (executorState: ExecutorState) => void;
}>;

/** One run of a Ledger Sync intent on DIE: mount a new one to start a new run. */
export function LedgerSyncIntentRun<Input, Result>({
  createRunIntent,
  onUserCancel,
  expectedSessionId,
  onExecutorStateChanged,
}: LedgerSyncIntentRunProps<Input, Result>) {
  const [intent] = useState(createRunIntent);
  return (
    <LedgerSyncDeviceIntentExecutorLWD
      intent={intent}
      onUserCancel={onUserCancel}
      expectedSessionId={expectedSessionId}
      onExecutorStateChanged={onExecutorStateChanged}
    />
  );
}
