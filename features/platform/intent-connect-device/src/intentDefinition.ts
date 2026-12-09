import { connectDeviceIntentJob } from "./job";
import type { ConnectDeviceIntentDefinition } from "./types";

export const connectDeviceIntentDefinition: ConnectDeviceIntentDefinition = {
  label: "Connect device",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: connectDeviceIntentJob,
};
