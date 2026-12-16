import React from "react";
import type { KeyRingIntentWalletSyncRun } from "@devtools/bindings";
import { LedgerSyncDeviceIntentExecutorLWD } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWD";

type IntentWalletSyncExecutorProps = Readonly<{
  run: KeyRingIntentWalletSyncRun | null;
  onUserCancel: () => void;
}>;

/** Mounts a fresh executor for each devtool run, and none while idle. */
export function IntentWalletSyncExecutor({ run, onUserCancel }: IntentWalletSyncExecutorProps) {
  switch (run?.operation) {
    case "add-member":
      return (
        <LedgerSyncDeviceIntentExecutorLWD
          key={run.intent.uuid}
          intent={run.intent}
          onUserCancel={onUserCancel}
        />
      );
    case "remove-member":
      return (
        <LedgerSyncDeviceIntentExecutorLWD
          key={run.intent.uuid}
          intent={run.intent}
          onUserCancel={onUserCancel}
        />
      );
    default:
      return null;
  }
}
