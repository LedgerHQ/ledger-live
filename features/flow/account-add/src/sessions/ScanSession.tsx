import React from "react";
import type { AddAccountExecutor } from "../AddAccount.types";
import type { DeviceConnectionParams } from "@features/platform-device-intent";
import { useDeviceIntentSession } from "@features/platform-device-intent-session";
import { useAddAccountLabels } from "../copy/useAddAccountLabels";
import type { ScanIntent } from "./createScanIntent";
import type { ScanGate } from "./scanGate";

export function ScanSession<SetupInput, Flow extends string>({
  sourceFlow,
  buildSetupInput,
  intent,
  Executor,
  deviceConnectionParams,
  gate,
  onStop,
  onUserCancel,
  onSetupFailed,
}: {
  readonly sourceFlow: Flow;
  readonly buildSetupInput: () => Promise<SetupInput>;
  readonly intent: ScanIntent;
  readonly Executor: AddAccountExecutor<SetupInput, Flow>;
  readonly deviceConnectionParams?: DeviceConnectionParams;
  readonly gate?: ScanGate;
  readonly onStop: () => void;
  readonly onUserCancel: () => void;
  readonly onSetupFailed: () => void;
}) {
  const labels = useAddAccountLabels();
  const executorProps = useDeviceIntentSession({
    buildSetupInput,
    intent,
    intentComponentExtraProps: {
      title: labels.scanning,
      foundLabel: labels.found,
      stopLabel: labels.stop,
      onStop,
      gate,
      onGateCancel: onUserCancel,
    },
    deviceConnectionParams,
    outcomes: {
      fromResult: () => undefined,
      fromUserCancel: () => "cancelled" as const,
      setupFailed: "setup-failed" as const,
    },
    onExit: outcome => {
      if (outcome === "cancelled") onUserCancel();
      else onSetupFailed();
    },
  });
  if (!executorProps) return null;
  return <Executor sourceFlow={sourceFlow} {...executorProps} />;
}
