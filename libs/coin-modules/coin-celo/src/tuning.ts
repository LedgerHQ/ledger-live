import BigNumber from "bignumber.js";
import type { CeloCoinConfig } from "./config";
import { CeloInvalidConfigError } from "./errors";

export const DEFAULT_ENABLE_TOKENS = true;
export const DEFAULT_GAS_LIMIT_MULTIPLIER = 4;
export const DEFAULT_STAKING_FALLBACK_GAS_LIMIT = 1_000_000;
export const DEFAULT_FEES_SAFETY_BUFFER = "5000000000000000";
export const DEFAULT_REGISTRY_CACHE_TTL_MS = 60 * 60 * 1000;
export const DEFAULT_VOTE_SIGNER_CACHE_TTL_MS = 60 * 60 * 1000;

/** The "Ledger by Figment" validator group, deprecated: the validator list leaves it out. */
export const DEPRECATED_LEDGER_BY_FIGMENT_GROUP = "0x0861a61Bf679A30680510EcC238ee43B82C5e843";
export const DEFAULT_LEDGER_VALIDATOR = DEPRECATED_LEDGER_BY_FIGMENT_GROUP;

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

function invalid(field: string, expected: string, value: unknown): never {
  throw new CeloInvalidConfigError(
    `celo: coin config ${field} must be ${expected}, got ${JSON.stringify(value)}`,
  );
}

function positiveInt(field: string, value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 1) return value;
  return invalid(field, "a positive integer", value);
}

export const getNodeUri = (config: CeloCoinConfig): string => {
  const uri: unknown = config.node?.uri;
  if (typeof uri === "string" && uri !== "") return uri;
  return invalid("node.uri", "a non-empty string", uri);
};

export const getIndexerUrl = (config: CeloCoinConfig): string => {
  const url: unknown = config.indexer?.url;
  if (typeof url === "string" && url !== "") return url;
  return invalid("indexer.url", "a non-empty string", url);
};

export const isTokensEnabled = (config: CeloCoinConfig): boolean => {
  const enabled: unknown = config.enableTokens;
  if (enabled === undefined) return DEFAULT_ENABLE_TOKENS;
  if (typeof enabled === "boolean") return enabled;
  return invalid("enableTokens", "a boolean", enabled);
};

export const getGasLimitMultiplier = (config: CeloCoinConfig): number =>
  positiveInt(
    "fees.gasLimitMultiplier",
    config.fees?.gasLimitMultiplier,
    DEFAULT_GAS_LIMIT_MULTIPLIER,
  );

export const getStakingFallbackGasLimit = (config: CeloCoinConfig): bigint =>
  BigInt(
    positiveInt(
      "fees.stakingFallbackGasLimit",
      config.fees?.stakingFallbackGasLimit,
      DEFAULT_STAKING_FALLBACK_GAS_LIMIT,
    ),
  );

export const getFeesSafetyBuffer = (config: CeloCoinConfig): BigNumber => {
  const buffer: unknown = config.fees?.safetyBuffer;
  if (buffer === undefined) return new BigNumber(DEFAULT_FEES_SAFETY_BUFFER);
  if (typeof buffer === "string" && /^\d+$/.test(buffer)) return new BigNumber(buffer);
  return invalid("fees.safetyBuffer", "a non-negative integer string", buffer);
};

export const getRegistryCacheTtlMs = (config: CeloCoinConfig): number =>
  positiveInt(
    "node.registryCacheTtlMs",
    config.node?.registryCacheTtlMs,
    DEFAULT_REGISTRY_CACHE_TTL_MS,
  );

export const getVoteSignerCacheTtlMs = (config: CeloCoinConfig): number =>
  positiveInt(
    "node.voteSignerCacheTtlMs",
    config.node?.voteSignerCacheTtlMs,
    DEFAULT_VOTE_SIGNER_CACHE_TTL_MS,
  );

export const getLedgerValidator = (config: CeloCoinConfig): string => {
  const address: unknown = config.staking?.ledgerValidator;
  if (address === undefined) return DEFAULT_LEDGER_VALIDATOR;
  if (typeof address === "string" && ADDRESS.test(address)) return address;
  return invalid("staking.ledgerValidator", "an address", address);
};
