/**
 * In-process ZCash native engine client.
 *
 * Drives the napi-rs Rust engine (`@ledgerhq/zcash-utils`) **directly** from
 * the current Node-compatible process -- no IPC, no UtilityProcess. Intended
 * for plain Node runtimes: coin-tester, integration tests, or any context where
 * `require()` of a native `.node` addon is allowed. Ledger Live Mobile does not
 * load this file: its `react-native` export condition resolves
 * `./network/ZCash` to {@link ./native/ZCash.native}.
 *
 * For the Electron renderer, use {@link ./ZCashIPC.createZCashIPCClient}
 * instead. It exposes the exact same {@link ZCashClient} surface but delegates
 * to a UtilityProcess over IPC.
 *
 * Usage (production — deps wired automatically):
 *
 *   const client = createZCashClient({ grpcUrl, network });
 *
 * Usage (tests — inject fake deps):
 *
 *   const client = createZCashClientWith(fakeDeps, { grpcUrl });
 */

import type { ZCashClient, ZCashClientArgs } from "./types";
import {
  getChainTipJob,
  findBlockHeightJob,
  startSyncJob,
  validateStartSyncArgs,
  buildTransactionJob,
  buildIronwoodTransactionJob,
  finalizeTransactionJob,
  broadcastTransactionJob,
  transactionDetailsJob,
  deriveShieldedAddress,
} from "./engine";
import { createZCashClientWith, type ZCashClientDeps } from "./createClient";
import { rehydrateSyncResult } from "./serialization/rehydrate";
import { createSyncTimeEstimator } from "./sync-estimator";

export { createZCashClientWith, type ZCashClientDeps };

// ── Default deps ────────────────────────────────────────────────────────

const defaultDeps: ZCashClientDeps = {
  getChainTipJob,
  findBlockHeightJob,
  startSyncJob,
  validateStartSyncArgs,
  rehydrateSyncResult,
  createSyncTimeEstimator,
  buildTransactionJob,
  buildIronwoodTransactionJob,
  finalizeTransactionJob,
  broadcastTransactionJob,
  transactionDetailsJob,
  deriveShieldedAddress,
};

// ── Convenience factory (production — deps pre-wired) ───────────────────

export function createZCashClient(args: ZCashClientArgs): ZCashClient {
  return createZCashClientWith(defaultDeps, args);
}
