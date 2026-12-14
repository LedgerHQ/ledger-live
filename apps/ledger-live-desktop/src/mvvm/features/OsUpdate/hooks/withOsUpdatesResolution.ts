import type {
  ManagerRequest,
  ManagerState,
  Result,
} from "@ledgerhq/live-common/hw/actions/manager";
import type { Action } from "@ledgerhq/live-common/hw/actions/types";
import { useFeature } from "@features/platform-feature-flags";
import { useResolveOsUpdates } from "@features/platform-device-os-update";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { deviceBackupStorage } from "../storage/deviceBackupStorage";
import { DESKTOP_DEVICES_ARE_WIRED } from "../ports/osUpdateDevice";

type ManagerAction = Action<ManagerRequest, ManagerState, Result>;

/**
 * Keeps the manager action in its loading state until the OS update path is resolved, so the
 * connect screen only emits its result once the `deviceOsUpdate` slice is up to date.
 * Does nothing when the `ldmkOsUpdates` feature flag is disabled.
 */
export function withOsUpdatesResolution(action: ManagerAction): ManagerAction {
  return {
    mapResult: action.mapResult,
    useHook: (device, request) => {
      const state = action.useHook(device, request);
      const dmk = useDeviceManagementKit();
      const enabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
      const { device: connectedDevice, deviceInfo } = state;

      const isResolvingOsUpdates = useResolveOsUpdates({
        enabled,
        ready: !state.isLoading && !state.error && !state.isLocked && !!deviceInfo,
        dmk,
        backupStorage: deviceBackupStorage,
        device: connectedDevice
          ? {
              modelId: ledgerToDmkDeviceIdMap[connectedDevice.modelId],
              wired: DESKTOP_DEVICES_ARE_WIRED,
            }
          : undefined,
        deviceInfo,
      });

      return isResolvingOsUpdates ? { ...state, isLoading: true } : state;
    },
  };
}
