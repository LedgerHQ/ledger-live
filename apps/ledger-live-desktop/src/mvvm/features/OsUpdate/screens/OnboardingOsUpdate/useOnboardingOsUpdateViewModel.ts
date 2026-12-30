import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { selectHasOsUpdates, type DeviceBackup } from "@domain/entity-device-os-update";
import type { OsUpdateOnboarding } from "@features/flow-device-os-update";
import type { DeviceBackupStorage } from "@features/platform-device-os-update";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useStore } from "LLD/hooks/redux";
import { toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";

function createSessionBackupStorage(): DeviceBackupStorage {
  let backup: DeviceBackup | undefined;
  return {
    getBackup: () => Promise.resolve(backup),
    saveBackup: (_, value) => {
      backup = value;
      return Promise.resolve();
    },
    removeBackup: () => {
      backup = undefined;
      return Promise.resolve();
    },
  };
}

export type OnboardingOsUpdateProps = Readonly<{
  device: Device;
  onboarding?: OsUpdateOnboarding;
  onStart?: () => void;
  /** Leaves the flow. `completed` tells whether the OS update went through. */
  onLeave: (completed: boolean) => void;
  /** The flow is gone, however it ended: the caller must not wait for it any longer. */
  onDismiss?: () => void;
}>;

export function useOnboardingOsUpdateViewModel({
  device,
  onboarding,
  onStart,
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
  const osUpdateDevice = useMemo(() => toOsUpdateDevice(device), [device]);
  const [sessionStorage] = useState(createSessionBackupStorage);
  const updatePorts = useMemo(
    () =>
      onboarding?.phase === "beforeSetup" ? { ...ports, backupStorage: sessionStorage } : ports,
    [onboarding?.phase, ports, sessionStorage],
  );

  const [hadOsUpdates] = useState(() => !onboarding && selectHasOsUpdates(store.getState()));
  const completed = useRef(false);
  const onCompleted = useCallback(() => {
    completed.current = true;
  }, []);

  const onClose = useCallback(() => onLeave(false), [onLeave]);
  const onReconnect = useCallback(() => {
    onLeave(onboarding ? completed.current : hadOsUpdates && !selectHasOsUpdates(store.getState()));
  }, [onboarding, onLeave, store, hadOsUpdates]);

  return {
    ports: updatePorts,
    device: osUpdateDevice,
    onboarding,
    onStart,
    onCompleted,
    onClose,
    onReconnect,
  };
}
