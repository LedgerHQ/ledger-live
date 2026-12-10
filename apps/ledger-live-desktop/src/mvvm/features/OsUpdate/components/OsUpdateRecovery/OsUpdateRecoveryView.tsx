import React from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { OsUpdateFlow } from "@features/flow-device-os-update/web";
import type { OsUpdateRecoveryViewProps } from "./useOsUpdateRecoveryViewModel";

export function OsUpdateRecoveryView({
  ports,
  device,
  mode,
  isSessionReady,
  onDone,
}: Readonly<OsUpdateRecoveryViewProps>) {
  if (!isSessionReady) return null;

  return (
    <OsUpdatePortsProvider ports={ports}>
      <OsUpdateFlow device={device} mode={mode} onClose={onDone} onReconnect={onDone} />
    </OsUpdatePortsProvider>
  );
}
