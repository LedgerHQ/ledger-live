import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import type { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { disconnectDmkSessions } from "../../ports/disconnectDmkSessions";
import { disconnectLateSessions } from "../../ports/disconnectLateSessions";
import { ensureDmkSession } from "../../ports/ensureDmkSession";
import { toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";

export type OsUpdateRecoveryMode = OsUpdateFlowMode.BOOTLOADER_REPAIR | OsUpdateFlowMode.OSU_RESUME;

export type OsUpdateRecoveryProps = Readonly<{
  device: Device;
  mode: OsUpdateRecoveryMode;
  /** Leaves the recovery once the flow stopped, for the caller to reconnect the device. */
  onDone: () => void;
  /** The recovery is gone, however it ended: the caller must not wait for it any longer. */
  onDismiss?: () => void;
}>;

export function useOsUpdateRecoveryViewModel({
  device,
  mode,
  onDone,
  onDismiss,
}: OsUpdateRecoveryProps) {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => () => onDismissRef.current?.(), []);

  const appPorts = useOsUpdatePortsAdapter();
  const osUpdateDevice = useMemo(() => toOsUpdateDevice(device), [device]);

  const appDmk = useDeviceManagementKit();
  const { dmk, setRecoveryEnded } = useMemo(() => disconnectLateSessions(appDmk), [appDmk]);
  const ports = useMemo(() => ({ ...appPorts, dmk }), [appPorts, dmk]);

  const [isSessionReady, setIsSessionReady] = useState(false);
  useEffect(() => {
    setRecoveryEnded(false);
    const setup = new AbortController();
    ensureDmkSession(dmk, setup.signal)
      .then(() => !setup.signal.aborted && setIsSessionReady(true))
      .catch(() => !setup.signal.aborted && onDone());
    return () => {
      setRecoveryEnded(true);
      setup.abort();
      void disconnectDmkSessions(dmk);
    };
  }, [dmk, setRecoveryEnded, onDone]);

  const leave = useCallback(() => disconnectDmkSessions(dmk).then(onDone), [dmk, onDone]);

  return { ports, device: osUpdateDevice, mode, isSessionReady, onDone: leave };
}

export type OsUpdateRecoveryViewProps = ReturnType<typeof useOsUpdateRecoveryViewModel>;
