import type { SuiClientTypes } from "@mysten/sui/client";
import type { SuiCoinConfig } from "../config";
import { getFetchTuning, getLedgerClientVersion, type FetchTuning } from "../tuning";

export function inferNetworkFromUrl(url: string): SuiClientTypes.Network {
  if (url.includes("testnet")) return "testnet";
  if (url.includes("devnet")) return "devnet";
  if (url.includes("127.0.0.1") || url.includes("localhost")) return "localnet";
  return "mainnet";
}

export type FetcherOptions = FetchTuning & {
  /** Sent as `X-Ledger-Client-Version`; the header is left out when unset. */
  clientVersion?: string;
};

const optionalVersion = (clientVersion: string | undefined): { clientVersion?: string } =>
  clientVersion === undefined ? {} : { clientVersion };

/**
 * Retry-aware fetch shared by the gRPC-web and GraphQL transports. Each attempt
 * gets its own AbortController as a per-request timeout safety net so a stuck
 * request can't hang forever; the timer is cleared per-attempt so timers don't
 * pile up across retries.
 */
export const createFetcher = (options: FetcherOptions): typeof fetch => {
  const { retries, retryDelayMs, timeoutMs, clientVersion } = options;

  const fetchWithRetry = (
    url: RequestInfo | URL,
    init: RequestInit | undefined,
    remaining: number,
  ): Promise<Response> => {
    // `new Headers(...)` rather than a spread: `HeadersInit` may be a `Headers` instance (the
    // gRPC-web transport passes one), which spreads to `{}` and would silently drop
    // content-type and x-grpc-web, leaving the server to reject the request.
    const headers = new Headers(init?.headers);
    if (clientVersion) headers.set("X-Ledger-Client-Version", clientVersion);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const opts: RequestInit = { ...init, headers, signal: controller.signal };

    const attempt = fetch(url, opts).finally(() => clearTimeout(timer));

    // `<=` keeps a direct caller passing 0 or less to one attempt instead of an endless retry.
    if (remaining <= 1) return attempt;

    return attempt.catch(async () => {
      const attemptNum = retries - remaining + 1;
      await new Promise(resolve => setTimeout(resolve, retryDelayMs * attemptNum));
      return fetchWithRetry(url, init, remaining - 1);
    });
  };

  return (url, init) => fetchWithRetry(url, init, retries);
};

/** A {@link createFetcher} tuned by the coin config. */
export const createConfigFetcher = (config: SuiCoinConfig): typeof fetch =>
  createFetcher({
    ...getFetchTuning(config),
    ...optionalVersion(getLedgerClientVersion(config)),
  });
