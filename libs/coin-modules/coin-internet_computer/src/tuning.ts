import type { IcpCurrencyConfig } from "./config";
import { IcpInvalidConfigError } from "./errors";

export const DEFAULT_MAX_TX_QUERY = 100;
export const DEFAULT_BROADCAST_RETRIES = 20;
export const DEFAULT_BROADCAST_RETRY_DELAY_MS = 1000;
/** The ledger refuses a transfer whose fee differs from its own transfer fee. */
export const DEFAULT_TRANSFER_FEE = 10_000;
/**
 * NetworkEconomics.neuron_minimum_stake_e8s, 1 ICP by default in the governance canister. The NNS
 * can change it by proposal, so this mirrors today's value rather than a protocol constant.
 */
export const DEFAULT_MIN_NEURON_STAKE = 100_000_000;

export type BroadcastPolling = { retries: number; retryDelayMs: number };

export type IcpParams = { transferFee: bigint; minNeuronStake: bigint };

/** Prints any value, including the ones `JSON.stringify` throws on (a bigint, a cycle). */
function show(value: unknown): string {
  try {
    return JSON.stringify(value, (_, item) => (typeof item === "bigint" ? `${item}n` : item));
  } catch {
    return String(value);
  }
}

function invalid(field: string, expected: string, value: unknown): never {
  throw new IcpInvalidConfigError(
    `internet_computer: coin config ${field} must be ${expected}, got ${show(value)}`,
  );
}

function positiveInt(field: string, value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 1) return value;
  return invalid(field, "a positive integer", value);
}

function nonNegativeInt(field: string, value: unknown, fallback: number, max?: number): number {
  if (value === undefined) return fallback;
  if (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    (max === undefined || value <= max)
  ) {
    return value;
  }
  return invalid(
    field,
    max === undefined ? "a non-negative integer" : `an integer from 0 to ${max}`,
    value,
  );
}

/** An optional group of fields: absent is empty, anything but an object is invalid. */
function section(name: string, value: unknown): Record<string, unknown> {
  if (value === undefined) return {};
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return invalid(name, "an object", value);
}

/** The longest delay `setTimeout` honours; a larger one fires after 1 ms. */
const MAX_TIMER_DELAY_MS = 2_147_483_647;

/** The gateway to reach. Trailing slashes are dropped: broadcasts append `/api/...` to it. */
export const getGatewayUrl = (config: IcpCurrencyConfig): string => {
  const url: unknown = config.gateway?.url;
  if (typeof url !== "string" || url === "") {
    return invalid("gateway.url", "a non-empty string", url);
  }
  let trimmed = url;
  while (trimmed.endsWith("/")) trimmed = trimmed.slice(0, -1);
  return trimmed === "" ? invalid("gateway.url", "a non-empty string", url) : trimmed;
};

/**
 * The history sync catches a transfer the index lists late when the newest page reaches back past
 * the stored ledger height. A page smaller than the default makes that less likely, so it is refused.
 */
export const getMaxTxQuery = (config: IcpCurrencyConfig): number => {
  const value = section("gateway", config.gateway).maxTxQuery;
  if (value === undefined) return DEFAULT_MAX_TX_QUERY;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= DEFAULT_MAX_TX_QUERY) {
    return value;
  }
  return invalid("gateway.maxTxQuery", `an integer of at least ${DEFAULT_MAX_TX_QUERY}`, value);
};

export const getBroadcastRetries = (config: IcpCurrencyConfig): number =>
  positiveInt(
    "broadcast.retries",
    section("broadcast", config.broadcast).retries,
    DEFAULT_BROADCAST_RETRIES,
  );

export const getBroadcastRetryDelayMs = (config: IcpCurrencyConfig): number =>
  nonNegativeInt(
    "broadcast.retryDelayMs",
    section("broadcast", config.broadcast).retryDelayMs,
    DEFAULT_BROADCAST_RETRY_DELAY_MS,
    MAX_TIMER_DELAY_MS,
  );

export const getBroadcastPolling = (config: IcpCurrencyConfig): BroadcastPolling => ({
  retries: getBroadcastRetries(config),
  retryDelayMs: getBroadcastRetryDelayMs(config),
});

/** The fee of a ledger transfer, in e8s. */
export const getTransferFee = (config: IcpCurrencyConfig): bigint =>
  BigInt(
    positiveInt("fees.transferFee", section("fees", config.fees).transferFee, DEFAULT_TRANSFER_FEE),
  );

/** The minimum stake of a neuron, in e8s. */
export const getMinNeuronStake = (config: IcpCurrencyConfig): bigint =>
  BigInt(
    positiveInt(
      "staking.minNeuronStake",
      section("staking", config.staking).minNeuronStake,
      DEFAULT_MIN_NEURON_STAKE,
    ),
  );

/**
 * The fee and the minimum stake, each read and validated when first accessed: a plain transfer
 * never reads the stake, so an invalid stake must not fail it.
 */
export const getParams = (config: IcpCurrencyConfig): IcpParams => ({
  get transferFee() {
    return getTransferFee(config);
  },
  get minNeuronStake() {
    return getMinNeuronStake(config);
  },
});
