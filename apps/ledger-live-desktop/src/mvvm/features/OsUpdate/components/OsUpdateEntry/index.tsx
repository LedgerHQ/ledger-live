import React from "react";
import { DeviceTooOldBanner, OsUpdateFlow } from "@features/flow-device-os-update/web";
import { WithOsUpdatePorts } from "../../ports/WithOsUpdatePorts";
import { OsUpdateBanner } from "../OsUpdateBanner";
import { BackupBanner } from "../BackupBanner";
import { useOsUpdateEntryViewModel, type OsUpdateEntryProps } from "./useOsUpdateEntryViewModel";

/** The OS update entry of My Ledger: its banners, and the update dialog the banner opens. */
export function OsUpdateEntry(props: OsUpdateEntryProps) {
  const {
    isDeviceTooOld,
    requiresAppsRemoval,
    isOpen,
    flowMode,
    osUpdateDevice,
    onOpen,
    onRestoreBackup,
    onClose,
    onReconnect,
  } = useOsUpdateEntryViewModel(props);

  return (
    <WithOsUpdatePorts>
      <div className="flex flex-col gap-16 empty:hidden">
        {isDeviceTooOld ? (
          <DeviceTooOldBanner />
        ) : (
          <OsUpdateBanner
            placement="myLedger"
            disabled={props.disabled}
            requiresAppsRemoval={requiresAppsRemoval}
            onUpdate={onOpen}
          />
        )}
        <BackupBanner device={props.device} onRestore={onRestoreBackup} disabled={props.disabled} />
      </div>
      {isOpen ? (
        <OsUpdateFlow
          device={osUpdateDevice}
          mode={flowMode}
          onClose={onClose}
          onReconnect={onReconnect}
        />
      ) : null}
    </WithOsUpdatePorts>
  );
}
