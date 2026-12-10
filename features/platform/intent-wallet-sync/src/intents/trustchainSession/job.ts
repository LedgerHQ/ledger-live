import type { Job } from "@features/platform-device-intent";
import { createLedgerSyncJob } from "../../internals/createLedgerSyncJob";
import type { TrustchainSessionIntentInput, TrustchainSessionJobState } from "./types";

export const trustchainSessionIntentJob: Job<
  TrustchainSessionJobState,
  TrustchainSessionIntentInput,
  undefined
> = createLedgerSyncJob<TrustchainSessionIntentInput, undefined>(
  async ({ sdk, deviceId, input, callbacks, connection }) => {
    await input.run({ sdk, deviceId, callbacks, connection });
    return undefined;
  },
);
