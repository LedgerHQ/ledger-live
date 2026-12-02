import type { SuiCoinConfig } from "./config";
import { SuiInvalidConfigError } from "./errors";
import { MAX_PAGES } from "./network/graphql/constants";

export const DEFAULT_RETRIES = 3;
export const DEFAULT_RETRY_DELAY_MS = 200;
/** Per-attempt deadline. 30 s × 3 attempts ≈ 90 s worst case for the ~50 KB system-state payload. */
export const DEFAULT_TIMEOUT_MS = 30_000;
export const DEFAULT_MAX_TX_QUERY = 50;
export const DEFAULT_MAX_SYNC_TRANSACTIONS = 300;
export const DEFAULT_CACHE_TTL_MS = 60_000;
export const DEFAULT_CONCURRENCY = 4;
export const DEFAULT_BATCH_SIZE = 100;
export const DEFAULT_PRELOAD_MAX_AGE_MS = 30 * 60 * 1000;
export const DEFAULT_LEDGER_VALIDATOR =
  "0x3d9fb148e35ef4d74fcfc36995da14fc504b885d5f2bfeca37d6ea2cc044a32d";

/** The GraphQL server caps `last` at this many items. */
const MAX_TX_QUERY_LIMIT = 50;
/**
 * Transactions per list-operations page. Fixed at the server cap: the page resumes from a
 * checkpoint, so a smaller page skips the rest of a checkpoint that holds more of the address's
 * transactions than one page.
 */
export const LIST_OPERATIONS_PAGE_SIZE = MAX_TX_QUERY_LIMIT;
/** Most attempts of one request; it keeps the longest backoff sleep within the timer range. */
const MAX_RETRIES = 10;
/** Pages a history walk may use at most, half the fixed page guard so underfilled pages fit. */
const MAX_HISTORY_PAGES = Math.floor(MAX_PAGES / 2);
/** Longest delay or deadline accepted: `setTimeout` wraps a larger value to a 1 ms timer. */
const MAX_DELAY_MS = 600_000;

const SUI_ADDRESS = /^0x[0-9a-fA-F]{64}$/;

function invalid(field: string, expected: string, value: unknown): never {
  throw new SuiInvalidConfigError(
    `sui: coin config ${field} must be ${expected}, got ${JSON.stringify(value)}`,
  );
}

function positiveInt(field: string, value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 1) return value;
  return invalid(field, "a positive integer", value);
}

function delayMs(field: string, value: unknown, fallback: number): number {
  const ms = positiveInt(field, value, fallback);
  if (ms > MAX_DELAY_MS) return invalid(field, `at most ${MAX_DELAY_MS}`, value);
  return ms;
}

function retries(value: unknown): number {
  const attempts = positiveInt("node.retries", value, DEFAULT_RETRIES);
  if (attempts > MAX_RETRIES) return invalid("node.retries", `at most ${MAX_RETRIES}`, value);
  return attempts;
}

function url(field: string, value: unknown): string {
  if (typeof value === "string" && value !== "") return value;
  return invalid(field, "a non-empty string", value);
}

export const getGraphqlUrl = (config: SuiCoinConfig): string =>
  url("node.graphqlUrl", config.node?.graphqlUrl);

export const getGrpcUrl = (config: SuiCoinConfig): string =>
  url("node.grpcUrl", config.node?.grpcUrl);

export type FetchTuning = { retries: number; retryDelayMs: number; timeoutMs: number };

export const getFetchTuning = (config: SuiCoinConfig): FetchTuning => ({
  retries: retries(config.node?.retries),
  retryDelayMs: delayMs("node.retryDelayMs", config.node?.retryDelayMs, DEFAULT_RETRY_DELAY_MS),
  timeoutMs: delayMs("node.timeoutMs", config.node?.timeoutMs, DEFAULT_TIMEOUT_MS),
});

/** The version sent as `X-Ledger-Client-Version`, or `undefined` when the host gave none. */
export const getLedgerClientVersion = (config: SuiCoinConfig): string | undefined => {
  const version: unknown = config.ledgerClientVersion;
  if (version === undefined || version === "") return undefined;
  if (typeof version === "string") return version;
  return invalid("ledgerClientVersion", "a string", version);
};

export type HistoryTuning = { pageSize: number; limit: number };

/**
 * Page size and total of the account-sync history walk. The total is at least its default and
 * spans at most {@link MAX_HISTORY_PAGES} pages.
 */
export const getHistoryTuning = (config: SuiCoinConfig): HistoryTuning => {
  const pageSize = positiveInt("node.maxTxQuery", config.node?.maxTxQuery, DEFAULT_MAX_TX_QUERY);
  if (pageSize > MAX_TX_QUERY_LIMIT) {
    invalid("node.maxTxQuery", `at most ${MAX_TX_QUERY_LIMIT}`, pageSize);
  }
  const limit = positiveInt(
    "node.maxSyncTransactions",
    config.node?.maxSyncTransactions,
    DEFAULT_MAX_SYNC_TRANSACTIONS,
  );
  if (limit < DEFAULT_MAX_SYNC_TRANSACTIONS) {
    invalid("node.maxSyncTransactions", `at least ${DEFAULT_MAX_SYNC_TRANSACTIONS}`, limit);
  }
  if (Math.ceil(limit / pageSize) > MAX_HISTORY_PAGES) {
    invalid(
      "node.maxSyncTransactions",
      `at most ${MAX_HISTORY_PAGES} pages of node.maxTxQuery (${pageSize})`,
      limit,
    );
  }
  return { pageSize, limit };
};

export const getCacheTtlMs = (config: SuiCoinConfig): number =>
  positiveInt("node.cacheTtlMs", config.node?.cacheTtlMs, DEFAULT_CACHE_TTL_MS);

export const getConcurrency = (config: SuiCoinConfig): number =>
  positiveInt("node.concurrency", config.node?.concurrency, DEFAULT_CONCURRENCY);

export const getBatchSize = (config: SuiCoinConfig): number =>
  positiveInt("node.batchSize", config.node?.batchSize, DEFAULT_BATCH_SIZE);

export const getPreloadMaxAgeMs = (config: SuiCoinConfig): number =>
  positiveInt(
    "validators.preloadMaxAgeMs",
    config.validators?.preloadMaxAgeMs,
    DEFAULT_PRELOAD_MAX_AGE_MS,
  );

export const getLedgerValidator = (config: SuiCoinConfig): string => {
  const address: unknown = config.staking?.ledgerValidator;
  if (address === undefined) return DEFAULT_LEDGER_VALIDATOR;
  // The node reports lowercase addresses, which the staking screens compare against.
  if (typeof address === "string" && SUI_ADDRESS.test(address)) return address.toLowerCase();
  return invalid("staking.ledgerValidator", "a 32-byte hex address", address);
};
