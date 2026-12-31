import type { DeviceBackup } from "@domain/entity-device-os-update";
import type { DeviceBackupStorage } from "@features/platform-device-os-update";

export function createRunBackupStorage(): DeviceBackupStorage {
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
