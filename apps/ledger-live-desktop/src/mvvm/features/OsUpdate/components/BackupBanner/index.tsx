import React from "react";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { BackupBanner as BackupBannerBlock } from "@features/flow-device-os-update/web";
import { DESKTOP_DEVICES_ARE_WIRED } from "../../ports/osUpdateDevice";
import { deviceBackupStorage } from "../../storage/deviceBackupStorage";

type BackupBannerProps = Readonly<{
  device: Device;
  /** Opens the OS update flow in restore mode. */
  onRestore: () => void;
  /** The device is busy, e.g. installing apps. */
  disabled: boolean;
}>;

export function BackupBanner({ device, onRestore, disabled }: BackupBannerProps) {
  return (
    <BackupBannerBlock
      modelId={ledgerToDmkDeviceIdMap[device.modelId]}
      wired={DESKTOP_DEVICES_ARE_WIRED}
      analyticsModelId={device.modelId}
      backupStorage={deviceBackupStorage}
      onRestore={onRestore}
      disabled={disabled}
    />
  );
}
