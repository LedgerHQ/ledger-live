import type { ReactNode } from "react";
import type { AddAccountExecutor } from "../AddAccount.types";
import type { DeviceConnectionParams } from "@features/platform-device-intent";
import { useDeviceIntentSession } from "@features/platform-device-intent-session";
import type { CompleteIntent } from "./createCompleteIntent";

export function CompleteSession<SetupInput>({
  sourceFlow,
  buildSetupInput,
  intent,
  Executor,
  deviceConnectionParams,
  lock,
  onUserCancel,
  onSetupFailed,
}: {
  readonly sourceFlow: string;
  readonly buildSetupInput: () => Promise<SetupInput>;
  readonly intent: CompleteIntent;
  readonly Executor: AddAccountExecutor<SetupInput>;
  readonly deviceConnectionParams?: DeviceConnectionParams;
  readonly lock: ReactNode;
  readonly onUserCancel: () => void;
  readonly onSetupFailed: () => void;
}) {
  const executorProps = useDeviceIntentSession({
    buildSetupInput,
    intent,
    intentComponentExtraProps: { lock },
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
  return Executor({ sourceFlow, ...executorProps });
}
