import type { TonCoinConfig } from "./config";
import { TOKEN_TRANSFER_FORWARD_AMOUNT } from "./constants";
import { TonInvalidConfigError } from "./errors";

export const DEFAULT_MAX_TX_QUERY = 256;
export const DEFAULT_JETTON_TRANSFER_MAX_FEE = 100_000_000;
export const DEFAULT_MINIMUM_REQUIRED_BALANCE = 20_000_000;

// The indexer times out on jetton pages of under 10 rows (kept with a margin), and caps a page at
// 1000.
const MIN_TX_QUERY = 20;
const MAX_TX_QUERY = 1000;

// Cleartext only for a local indexer, such as the coin tester's.
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Prints any value, including the ones `JSON.stringify` and `String` throw on. */
function show(value: unknown): string {
  try {
    return JSON.stringify(value, (_, item) => (typeof item === "bigint" ? `${item}n` : item));
  } catch {
    try {
      return String(value);
    } catch {
      return "an unprintable value";
    }
  }
}

function invalid(field: string, expected: string, value: unknown): never {
  throw new TonInvalidConfigError(
    `ton: coin config ${field} must be ${expected}, got ${show(value)}`,
  );
}

function safeInt(
  field: string,
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  // A remote JSON value can only unset a field with null.
  if (value === undefined || value === null) return fallback;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max) {
    return value;
  }
  return invalid(field, `an integer from ${min} to ${max}`, value);
}

/** The indexer base URL, normalized so that a path can be appended to it. */
export const getNodeUrl = (config: TonCoinConfig): string => {
  const raw: unknown = config.node?.url;
  const expected =
    "an https (or loopback http) URL without credentials, query, fragment or surrounding spaces";
  if (typeof raw !== "string" || raw !== raw.trim() || /[?#]/.test(raw)) {
    return invalid("node.url", expected, raw);
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return invalid("node.url", expected, raw);
  }
  const isLoopbackHttp = parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname);
  if (parsed.protocol !== "https:" && !isLoopbackHttp) {
    return invalid("node.url", expected, raw);
  }
  // Not echoed: the error is logged, and the URL would carry the secret.
  if (parsed.username || parsed.password) {
    return invalid("node.url", expected, "a URL with credentials");
  }
  let href = parsed.href;
  while (href.endsWith("/")) href = href.slice(0, -1);
  return href;
};

export const getMaxTxQuery = (config: TonCoinConfig): number =>
  safeInt(
    "node.maxTxQuery",
    config.node?.maxTxQuery,
    DEFAULT_MAX_TX_QUERY,
    MIN_TX_QUERY,
    MAX_TX_QUERY,
  );

/**
 * Only checked to exceed the forward amount it carries; the config owner keeps it above the
 * on-chain cost of a jetton transfer.
 */
export const getJettonTransferMaxFee = (config: TonCoinConfig): bigint =>
  BigInt(
    safeInt(
      "fees.jettonTransferMaxFee",
      config.fees?.jettonTransferMaxFee,
      DEFAULT_JETTON_TRANSFER_MAX_FEE,
      TOKEN_TRANSFER_FORWARD_AMOUNT + 1,
      Number.MAX_SAFE_INTEGER,
    ),
  );

export const getMinimumRequiredBalance = (config: TonCoinConfig): bigint =>
  BigInt(
    safeInt(
      "fees.minimumRequiredBalance",
      config.fees?.minimumRequiredBalance,
      DEFAULT_MINIMUM_REQUIRED_BALANCE,
      0,
      Number.MAX_SAFE_INTEGER,
    ),
  );
