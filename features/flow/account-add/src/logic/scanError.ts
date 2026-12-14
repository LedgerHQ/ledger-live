export type ScanErrorKind =
  | "region-restricted"
  | "server"
  | "network"
  | "unsupported-derivation"
  | "unsupported-currency"
  | "unknown";

const SERVER_NAMES = new Set(["LedgerAPI5xx"]);
const SERVER_CODES = new Set(["SERVER_ERROR"]);
const NETWORK_NAMES = new Set(["NetworkDown"]);
const NETWORK_CODES = new Set(["NETWORK_ERROR", "TIMEOUT"]);
const SERVER_RESPONSE = /server response 5\d\d/i;
const HTML_BODY = "<!DOCTYPE";

export function errorName(error: unknown): string | undefined {
  return readString(error, "name");
}

export function scanErrorKind(error: unknown): ScanErrorKind {
  const name = errorName(error);
  const code = readString(error, "code");
  const message = readString(error, "message") ?? "";

  if (name === "CurrencyRegionRestrictedError") return "region-restricted";
  if (name === "UnsupportedDerivation") return "unsupported-derivation";
  if (name === "UnknownDiscoveryCurrencyError") return "unsupported-currency";
  if (isIn(SERVER_NAMES, name) || isIn(SERVER_CODES, code)) return "server";
  if (SERVER_RESPONSE.test(message) || message.includes(HTML_BODY)) return "server";
  if (isIn(NETWORK_NAMES, name) || isIn(NETWORK_CODES, code)) return "network";
  return "unknown";
}

function isIn(set: ReadonlySet<string>, value: string | undefined): boolean {
  return value !== undefined && set.has(value);
}

function readString(error: unknown, field: "name" | "code" | "message"): string | undefined {
  if (typeof error !== "object" || error === null || !(field in error)) return undefined;
  const value: unknown = Reflect.get(error, field);
  return typeof value === "string" ? value : undefined;
}
