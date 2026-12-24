/**
 * Why a coin-module call failed before the chain could answer: the request got no response, timed
 * out, or the server refused it. Chain-level failures are not transport failures and are left to
 * the emitter's own classification.
 */
export const TRANSPORT_FAILURES = [
  "no_response",
  "timeout",
  "rate_limited",
  "server_error",
  "client_error",
  "invalid_response",
] as const;

export type TransportFailure = (typeof TRANSPORT_FAILURES)[number];

const EXPLORER_ERRORS_WITH_UNUSABLE_BODY = new Set([
  "InvalidExplorerResponse",
  "EtherscanAPIError",
]);

const RATE_LIMITED_MESSAGE = /too many requests/i;
const TIMEOUT_MESSAGE = /\btimeout\b.*\bexceeded\b/i;
/**
 * The whole message of a request that got no answer, as axios ("Network Error") and `fetch` word it:
 * "Failed to fetch" (Chromium), "Load failed" (Safari), "fetch failed" (Node), "Network request
 * failed" (React Native). A module may prefix it with its own context and a colon. Matching it
 * anywhere would also catch module messages such as "Failed to fetch balance … Status: 503".
 */
const NO_RESPONSE_MESSAGE =
  /(?:^|:\s*)(?:network error|failed to fetch|load failed|fetch failed|network request failed)$/i;
const SYMBOLIC_ERROR_CODE = /^[A-Z][A-Z0-9_]{1,47}$/;

type HttpErrorShape = {
  status?: unknown;
  code?: unknown;
  response?: { status?: unknown };
};

export type TransportErrorDetails = {
  httpStatus?: number;
  errorCode?: string;
};

function httpStatusOf(error: HttpErrorShape): number | undefined {
  const status = error.status ?? error.response?.status;
  return typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599
    ? status
    : undefined;
}

function errorCodeOf(error: HttpErrorShape): string | undefined {
  const { code } = error;
  if (typeof code === "number" && Number.isInteger(code)) return String(code);
  if (typeof code === "string" && SYMBOLIC_ERROR_CODE.test(code)) return code;
  return undefined;
}

export function extractTransportErrorDetails(error: Error): TransportErrorDetails {
  try {
    const shape = error as HttpErrorShape;
    const httpStatus = httpStatusOf(shape);
    const errorCode = errorCodeOf(shape);
    return {
      ...(httpStatus !== undefined ? { httpStatus } : {}),
      ...(errorCode !== undefined ? { errorCode } : {}),
    };
  } catch {
    return {};
  }
}

/**
 * Reads the shapes the coin modules' HTTP clients throw: axios's `AxiosError` (`code`, `status`),
 * `@ledgerhq/live-network`'s `LedgerAPI4xx`, `LedgerAPI5xx` and `NetworkDown` (`status`), and the
 * browser's `TypeError: Failed to fetch`.
 */
export function classifyTransportFailure(error: Error): TransportFailure | undefined {
  const { name, message } = error;
  const { code } = error as HttpErrorShape;
  const status = httpStatusOf(error as HttpErrorShape);

  if (status === 429 || RATE_LIMITED_MESSAGE.test(message)) return "rate_limited";
  if ((status !== undefined && status >= 500) || name === "LedgerAPI5xx") return "server_error";
  if ((status !== undefined && status >= 400) || name === "LedgerAPI4xx") return "client_error";
  if (code === "ECONNABORTED" || code === "ETIMEDOUT" || TIMEOUT_MESSAGE.test(message))
    return "timeout";
  if (code === "ERR_NETWORK" || name === "NetworkDown" || NO_RESPONSE_MESSAGE.test(message))
    return "no_response";
  if (EXPLORER_ERRORS_WITH_UNUSABLE_BODY.has(name)) return "invalid_response";
  return undefined;
}
