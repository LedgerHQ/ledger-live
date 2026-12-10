import { trustchainSessionIntentJob } from "./job";
import type { TrustchainSessionIntentDefinition } from "./types";

export const trustchainSessionIntentDefinition: TrustchainSessionIntentDefinition = {
  label: "Trustchain session",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: true,
  job: trustchainSessionIntentJob,
};
