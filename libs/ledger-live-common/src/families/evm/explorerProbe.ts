import type { EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountReadiness } from "@ledgerhq/types-live";
import { getCurrencyConfiguration } from "../../config";

export const EXPLORER_PROBE_TIMEOUT_MS = 5000;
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

function requestStatus(url: string): Promise<number> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`explorer probe timed out after ${EXPLORER_PROBE_TIMEOUT_MS} ms`));
      controller.abort();
    }, EXPLORER_PROBE_TIMEOUT_MS);
  });
  const request = fetch(url, { method: "GET", signal: controller.signal }).then(
    response => response.status,
  );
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

  const request = requestStatus(url)
    .then(readinessFromStatus)
    .finally(() => inFlight.delete(url));
  inFlight.set(url, request);
  return request;
}
