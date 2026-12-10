import { useCallback } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";
import { useStartOsUpdateRecovery } from "../OsUpdateRecovery/OsUpdateRecoveryContext";

export function useBootloaderRecoveryEntryViewModel(device: Device) {
  const ports = useOsUpdatePortsAdapter();
  const startRecovery = useStartOsUpdateRecovery();
  const { modelId, wired } = toOsUpdateDevice(device);
  const onContinue = useCallback(
    () => startRecovery({ device, mode: OsUpdateFlowMode.BOOTLOADER_REPAIR }),
    [startRecovery, device],
  );

  return { analyticsModelId: ports.getDeviceModel(modelId).analyticsModelId, wired, onContinue };
}
