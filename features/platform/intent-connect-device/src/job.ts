import type { Job } from "@features/platform-device-intent";
import { of, tap } from "rxjs";
import type { ConnectDeviceIntentJobState, ConnectDeviceIntentResult } from "./types";

export const connectDeviceIntentJob: Job<
  ConnectDeviceIntentJobState,
  undefined,
  ConnectDeviceIntentResult
> = ({ deviceConnectionResult, deviceExtractedContext, onResult }) => {
  const result: ConnectDeviceIntentResult = {
    device: {
      deviceId: deviceConnectionResult.compatDeviceId,
      deviceName: deviceConnectionResult.compatDeviceName,
      modelId: deviceConnectionResult.connectedDevice.modelId,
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
