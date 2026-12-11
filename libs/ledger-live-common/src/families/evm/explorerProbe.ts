import type { EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountReadiness } from "@ledgerhq/types-live";
import { getCurrencyConfiguration } from "../../config";
import {
  EXPLORER_PROBE_TIMEOUT_MS,
  getExplorerStatusTransport,
} from "../../network/explorerStatusTransport";

export {
  EXPLORER_PROBE_TIMEOUT_MS,
  setExplorerStatusTransport,
} from "../../network/explorerStatusTransport";

const PROBE_PATH = "/api/v2/config/backend-version";
const HTTP_FORBIDDEN = 403;

export function getExplorerProbeUrl(currencyId: string): string {
  const explorer = getCurrencyConfiguration<EvmConfigInfo>(currencyId).explorer;
  const uri = explorer && "uri" in explorer ? explorer.uri : undefined;
  if (!uri?.startsWith("https://")) {
    throw new Error(`no https explorer uri configured for ${currencyId}`);
  }
  let end = uri.length;
  while (end > 0 && uri[end - 1] === "/") end--;
  let origin = uri.slice(0, end);
  if (origin.endsWith("/api")) origin = origin.slice(0, -"/api".length);
  return `${origin}${PROBE_PATH}`;
}

function raceWithTimeout<T>(request: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`explorer probe timed out after ${EXPLORER_PROBE_TIMEOUT_MS} ms`)),
      EXPLORER_PROBE_TIMEOUT_MS,
    );
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}

function readinessFromStatus(status: number): AccountReadiness {
  if (status === HTTP_FORBIDDEN) return { ready: false, reason: "geoRestricted" };
  if (status >= 200 && status < 300) return { ready: true };
  throw new Error(`explorer probe answered an unexpected status ${status}`);
}

const inFlight = new Map<string, Promise<AccountReadiness>>();

export function probeExplorerReadiness(currency: CryptoCurrency): Promise<AccountReadiness> {
  let url: string;
  try {
    url = getExplorerProbeUrl(currency.id);
  } catch (error) {
    return Promise.reject(error);
  }

  const pending = inFlight.get(url);
  if (pending) return pending;

  const request = raceWithTimeout(Promise.resolve().then(() => getExplorerStatusTransport()(url)))
    .then(readinessFromStatus)
    .finally(() => inFlight.delete(url));
  inFlight.set(url, request);
  return request;
}
