import type { EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountReadiness } from "@ledgerhq/types-live";
import { getCurrencyConfiguration } from "../../config";

export const EXPLORER_PROBE_TIMEOUT_MS = 5000;
const PROBE_PATH = "/api/v2/config/backend-version";
const HTTP_URI = /^https?:\/\//;

export function getExplorerProbeUrl(currencyId: string): string {
  const explorer = getCurrencyConfiguration<EvmConfigInfo>(currencyId).explorer;
  const uri = explorer && "uri" in explorer ? explorer.uri : undefined;
  if (!uri || !HTTP_URI.test(uri)) {
    throw new Error(`no http explorer uri configured for ${currencyId}`);
  }
  let end = uri.length;
  while (end > 0 && uri[end - 1] === "/") end--;
  let origin = uri.slice(0, end);
  if (origin.endsWith("/api")) origin = origin.slice(0, -"/api".length);
  return `${origin}${PROBE_PATH}`;
}

function getRpcCheck(currencyId: string): { uri: string; chainId: number } {
  const { node, chainId } = getCurrencyConfiguration<EvmConfigInfo>(currencyId);
  if (node?.type !== "external" || !HTTP_URI.test(node.uri)) {
    throw new Error(`no external rpc uri configured for ${currencyId}`);
  }
  return { uri: node.uri, chainId };
}

function withTimeout<T>(target: string, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${target} timed out after ${EXPLORER_PROBE_TIMEOUT_MS} ms`));
      controller.abort();
    }, EXPLORER_PROBE_TIMEOUT_MS);
  });
  return Promise.race([run(controller.signal), timeout]).finally(() => clearTimeout(timer));
}

async function explorerAnswers(url: string): Promise<boolean> {
  try {
    const expected = new URL(url).href;
    const response = await withTimeout("explorer probe", signal =>
      fetch(url, { method: "GET", signal }),
    );
    const redirected = response.redirected || (response.url !== "" && response.url !== expected);
    return response.ok && !redirected;
  } catch {
    return false;
  }
}

function chainIdOf(body: unknown): number | undefined {
  if (typeof body !== "object" || body === null || !("result" in body)) return undefined;
  return typeof body.result === "string" ? Number.parseInt(body.result, 16) : undefined;
}

async function assertRpcAnswers({ uri, chainId }: { uri: string; chainId: number }) {
  const answered = await withTimeout("rpc check", async signal => {
    const response = await fetch(uri, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal,
    });
    if (!response.ok) throw new Error(`rpc check answered an unexpected status ${response.status}`);
    return chainIdOf(await response.json());
  });
  if (answered !== chainId) {
    throw new Error(`rpc check answered chain ${answered}, expected ${chainId}`);
  }
}

async function checkReadiness(currencyId: string, url: string): Promise<AccountReadiness> {
  if (await explorerAnswers(url)) return { ready: true };
  await assertRpcAnswers(getRpcCheck(currencyId));
  return { ready: false, reason: "geoRestricted" };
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

  const request = checkReadiness(currency.id, url).finally(() => inFlight.delete(url));
  inFlight.set(url, request);
  return request;
}
