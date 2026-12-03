import type { DeviceConnectionParams } from "@features/platform-device-intent";
import { agentIntentSignIntentJob } from "./job";
import type { AgentIntentSignIntentDefinition } from "./types";

export const AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS: DeviceConnectionParams = {
  acceptedDeviceModelIds: [],
};

export const agentIntentSignIntentDefinition: AgentIntentSignIntentDefinition = {
  label: "Sign Agent Intent transaction",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: agentIntentSignIntentJob,
};
