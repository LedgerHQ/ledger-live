import BigNumber from "bignumber.js";
import type { PolkadotCoinConfig } from "./config";

export const POLKADOT_NULL_ADDRESS = "111111111111111111111111111111111HC1";

export const EXISTENTIAL_DEPOSIT = new BigNumber(10_000_000_000);
export const MAX_UNLOCKINGS = 32;

export const DEFAULT_ELECTION_STATUS_THRESHOLD = 25;
export const DEFAULT_MAX_TX_QUERY = 200;
export const DEFAULT_FEES_SAFETY_BUFFER = 1_000_000_000;

export const getFeesSafetyBuffer = (config: PolkadotCoinConfig): BigNumber => {
  // Arbitrary buffer for paying fees of next transactions
  return new BigNumber(config.fees?.safetyBuffer ?? DEFAULT_FEES_SAFETY_BUFFER);
};
export const DEFAULT_MINIMUM_BOND_CACHE_TTL_MS = 3_600_000;
export const DEFAULT_STAKING_PROGRESS_CACHE_TTL_MS = 60_000;
export const DEFAULT_VALIDATORS_CACHE_TTL_MS = 300_000;
export const DEFAULT_REGISTRY_CACHE_TTL_MS = 3_600_000;
export const DEFAULT_TRANSACTION_PARAMS_CACHE_TTL_MS = 300_000;
export const DEFAULT_FEE_ESTIMATE_CACHE_TTL_MS = 300_000;
export const DEFAULT_CONTROLLER_CACHE_TTL_MS = 300_000;
export const DEFAULT_ELECTION_STATUS_CACHE_TTL_MS = 60_000;
export const DEFAULT_VALIDATORS_ADDRESSES_CACHE_TTL_MS = 300_000;
export const DEFAULT_NEW_ACCOUNT_CACHE_TTL_MS = 60_000;
export const DEFAULT_CHAIN_CONSTANTS_CACHE_TTL_MS = 3_600_000;
export const DEFAULT_TRANSACTION_MATERIAL_CACHE_TTL_MS = 3_600_000;
