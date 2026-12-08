import type { Job } from "@features/platform-device-intent";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { of, tap } from "rxjs";
import type { ConnectDeviceIntentJobState } from "./types";

export const connectDeviceIntentJob: Job<ConnectDeviceIntentJobState, undefined, AppResult> = ({
  deviceConnectionResult,
  deviceExtractedContext,
  onResult,
}) => {
  const result: AppResult = {
    device: {
      deviceId: deviceConnectionResult.compatDeviceId,
      deviceName: deviceConnectionResult.compatDeviceName,
      modelId: dmkToLedgerDeviceIdMap[deviceConnectionResult.connectedDevice.modelId],
      wired: deviceConnectionResult.compatDeviceWired,
    },
    appAndVersion: {
      name: deviceExtractedContext.currentAppName,
      version: deviceExtractedContext.currentAppVersion,
      flags: 0,
    },
  };

  return of<ConnectDeviceIntentJobState>({ type: "connected", result }).pipe(
    tap(() => onResult(result)),
  );
};
