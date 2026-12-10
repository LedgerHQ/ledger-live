import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { selectHasOsUpdates } from "@domain/entity-device-os-update";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { OsUpdateDevice } from "@features/flow-device-os-update";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useStore } from "LLD/hooks/redux";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";

export type OnboardingOsUpdateProps = Readonly<{
  device: Device;
  /** Leaves the flow. `completed` tells whether the OS update went through. */
  onLeave: (completed: boolean) => void;
  /** The flow is gone, however it ended: the caller must not wait for it any longer. */
  onDismiss?: () => void;
}>;

export function useOnboardingOsUpdateViewModel({
  device,
  onLeave,
  onDismiss,
}: OnboardingOsUpdateProps) {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => () => onDismissRef.current?.(), []);

  const store = useStore();
  const ports = useOsUpdatePortsAdapter();
  const osUpdateDevice = useMemo<OsUpdateDevice>(
    () => ({
      id: device.deviceId,
      name: device.deviceName ?? null,
      modelId: ledgerToDmkDeviceIdMap[device.modelId],
      wired: true,
    }),
    [device],
  );

  const [hadOsUpdates] = useState(() => selectHasOsUpdates(store.getState()));

  const onClose = useCallback(() => onLeave(false), [onLeave]);
  // The flow clears the resolved OS updates once the update completed.
  const onReconnect = useCallback(() => {
    onLeave(hadOsUpdates && !selectHasOsUpdates(store.getState()));
  }, [onLeave, store, hadOsUpdates]);

  return { ports, device: osUpdateDevice, onClose, onReconnect };
}
