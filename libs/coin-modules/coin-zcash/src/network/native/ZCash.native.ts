import { createZCashClientWith, type ZCashClientDeps } from "../createClient";
import { rehydrateSyncResult } from "../serialization/rehydrate";
import { createSyncTimeEstimator } from "../sync-estimator";
import type { ZCashClient, ZCashClientArgs } from "../types";
import {
  deriveShieldedAddress,
  findBlockHeightJob,
  getChainTipJob,
  startSyncJob,
  transactionDetailsJob,
  validateStartSyncArgs,
} from "./engine.native";

const reactNativeDeps: ZCashClientDeps = {
  getChainTipJob,
  findBlockHeightJob,
  startSyncJob,
  validateStartSyncArgs,
  rehydrateSyncResult,
  createSyncTimeEstimator,
  transactionDetailsJob,
  deriveShieldedAddress,
};

export function createZCashClient(args: ZCashClientArgs): ZCashClient {
  return createZCashClientWith(reactNativeDeps, args);
}
