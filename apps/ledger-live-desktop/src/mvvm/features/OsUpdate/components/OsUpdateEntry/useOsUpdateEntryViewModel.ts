import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import manager from "@ledgerhq/live-common/manager/index";
import type { DeviceInfo } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OsUpdateFlowMode, type OsUpdateDevice } from "@features/flow-device-os-update";
import { selectHasOsUpdates } from "@domain/entity-device-os-update";
import { useSelector } from "LLD/hooks/redux";
import { toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useStartOsUpdateRecovery } from "../OsUpdateRecovery";
import { OPEN_OS_UPDATE_PARAM } from "../../utils/myLedgerOsUpdateUrl";

export type OsUpdateEntryProps = Readonly<{
  device: Device;
  deviceInfo: DeviceInfo;
  /** The device is busy, e.g. installing apps: the update cannot start. */
  disabled: boolean;
  /** The My Ledger url asks to open the update, as the banner of the top bar does. */
  openOnMount: boolean;
  setPreventResetOnDeviceChange: (value: boolean) => void;
  /** Tells My Ledger the update flow is open: it must not reset when the device reboots. */
  setIsOsUpdateFlowOpen: (value: boolean) => void;
  onReset: (apps: string[]) => void;
}>;

export function useOsUpdateEntryViewModel({
  device,
  deviceInfo,
  openOnMount,
  setPreventResetOnDeviceChange,
  setIsOsUpdateFlowOpen,
  onReset,
}: OsUpdateEntryProps) {
  const hasOsUpdates = useSelector(selectHasOsUpdates);
  const [, setSearchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [flowMode, setFlowMode] = useState<OsUpdateFlowMode | undefined>(undefined);
  const openedOnMountRef = useRef(false);

  const openFlow = useCallback(
    (mode?: OsUpdateFlowMode) => {
      // The device reboots during the update: My Ledger must not reset on its disconnection.
      setPreventResetOnDeviceChange(true);
      setIsOsUpdateFlowOpen(true);
      setFlowMode(mode);
      setIsOpen(true);
    },
    [setPreventResetOnDeviceChange, setIsOsUpdateFlowOpen],
  );
  const onOpen = useCallback(() => openFlow(), [openFlow]);
  const onRestoreBackup = useCallback(() => openFlow(OsUpdateFlowMode.RESTORE_BACKUP), [openFlow]);

  const onClose = useCallback(() => {
    setPreventResetOnDeviceChange(false);
    setIsOsUpdateFlowOpen(false);
    setIsOpen(false);
  }, [setPreventResetOnDeviceChange, setIsOsUpdateFlowOpen]);

  const onReconnect = useCallback(
    (_device: OsUpdateDevice | undefined) => {
      onClose();
      onReset([]);
    },
    [onClose, onReset],
  );

  useEffect(() => {
    if (!openOnMount || !hasOsUpdates || openedOnMountRef.current) return;
    openedOnMountRef.current = true;
    onOpen();
    setSearchParams(
      params => {
        params.delete(OPEN_OS_UPDATE_PARAM);
        return params;
      },
      { replace: true },
    );
  }, [openOnMount, hasOsUpdates, onOpen, setSearchParams]);

  const startOsUpdateRecovery = useStartOsUpdateRecovery();
  const isOsuMode = deviceInfo.isOSU;
  useEffect(() => {
    if (isOsuMode) startOsUpdateRecovery({ device, mode: OsUpdateFlowMode.OSU_RESUME });
  }, [isOsuMode, startOsUpdateRecovery, device]);

  const isDeviceTooOld = manager.firmwareUnsupported(device.modelId, deviceInfo);

  const requiresAppsRemoval = manager.firmwareUpdateRequiresUserToUninstallApps(
    device.modelId,
    deviceInfo,
  );

  return {
    isDeviceTooOld,
    requiresAppsRemoval,
    isOpen,
    flowMode,
    osUpdateDevice: toOsUpdateDevice(device),
    onOpen,
    onRestoreBackup,
    onClose,
    onReconnect,
  };
}
