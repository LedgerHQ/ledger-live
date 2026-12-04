/**
 * What the scenarios that run on coin-sandbox share: Atlas, which the sandbox starts as the explorer and the gas
 * tracker of the chain, and the in-memory token store.
 */
import { spawnSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import {
  getCryptoAssetsStore,
  setCryptoAssetsStore,
} from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";

type AtlasAnswer = { height?: number; medium?: string };

const TIMEOUT_MS = 60_000;

/** The Atlas of a chain: `uri` is the indexer endpoint of the sandbox instance, `explorerId` the coin of Atlas. */
export function atlasOf(uri: string, explorerId: string) {
  /**
   * What Atlas answers, or nothing yet: its container is healthy before its indexer has stored a block, and the API
   * then answers `Internal server error` (not JSON). The sandbox waits for it too, so this is a second guard.
   * The request and the read of its body stop at `deadline`: a stalled Atlas must not outlast the wait that asked.
   */
  const get = async (path: string, deadline: number): Promise<AtlasAnswer | undefined> => {
    const signal = AbortSignal.timeout(Math.max(deadline - Date.now(), 1));
    try {
      const response = await fetch(`${uri}/blockchain/v4/${explorerId}${path}`, { signal });
      if (!response.ok) return undefined;
      // Not JSON is "nothing yet", but an abort is not: it rethrows to the catch below
      return await response.json().catch(error => {
        if (signal.aborted) throw error;
        return undefined;
      });
    } catch (error) {
      if (signal.aborted)
        throw new Error(`Atlas did not answer ${path} before the deadline`, { cause: error });
      throw error;
    }
  };

  return {
    /**
     * Waits until Atlas has indexed `block`. The node seals a block every second and Atlas follows a moment later,
     * so a sync that came first would read an account that has not moved yet.
     */
    waitForBlock: async (block: number): Promise<void> => {
      const deadline = Date.now() + TIMEOUT_MS;
      for (;;) {
        const current = await get("/block/current", deadline);
        if (current?.height !== undefined && current.height >= block) return;
        if (Date.now() > deadline) throw new Error(`Atlas did not reach block ${block} in 60 s`);
        await sleep(250);
      }
    },

    /**
     * Waits until Atlas's gas tracker has seen a transaction. It follows the indexed blocks a few seconds late and
     * says a priority fee of 0 until then, which `validateIntent` refuses (`PriorityFeeTooLow`): a transaction
     * prepared in that gap fails, whatever the chain. Once it has seen one, it keeps a non-zero fee.
     */
    waitForGasTracker: async (): Promise<void> => {
      const deadline = Date.now() + TIMEOUT_MS;
      for (;;) {
        const barometer = await get("/gastracker/barometer?display=eip1559", deadline);
        if (barometer?.medium !== undefined && BigInt(barometer.medium) > 0n) return;
        if (Date.now() > deadline) throw new Error("Atlas's gas tracker still says 0 after 60 s");
        await sleep(250);
      }
    },
  };
}

/**
 * The Blockscout of a chain, which the sandbox starts as its explorer: `uri` is the indexer endpoint of the instance.
 * Live reads it as an explorer (`/api`), and its internal transactions block by block.
 */
export function blockscoutOf(uri: string, nodeUri?: string) {
  const get = async (path: string, deadline: number): Promise<unknown> => {
    const signal = AbortSignal.timeout(Math.max(deadline - Date.now(), 1));
    try {
      const response = await fetch(`${uri}${path}`, { signal });
      if (!response.ok) return undefined;
      return await response.json().catch(error => {
        if (signal.aborted) throw error;
        return undefined;
      });
    } catch (error) {
      if (signal.aborted)
        throw new Error(`Blockscout did not answer ${path} before the deadline`, { cause: error });
      throw error;
    }
  };

  return {
    /**
     * Waits until Blockscout has indexed `block` and processed its internal transactions: it answers a block it has
     * not traced yet with `meta.status` 2 (1 once it has), and a sync that read it then would miss them.
     */
    waitForBlock: async (block: number): Promise<void> => {
      const deadline = Date.now() + TIMEOUT_MS;
      let lastLogAt = 0;
      try {
        while (Date.now() < deadline) {
          const blocks = (await get("/api/v2/blocks", deadline)) as
            | { items?: { height: number }[] }
            | undefined;
          if (Date.now() - lastLogAt > 10_000) {
            lastLogAt = Date.now();
            console.log(
              `[blockscout-debug] waiting for block ${block}, latest indexed: ${blocks?.items?.[0]?.height ?? "no answer"}`,
            );
          }
          if ((blocks?.items?.[0]?.height ?? -1) >= block) {
            const internal = (await get(
              `/api/v2/blocks/${block}/internal-transactions`,
              deadline,
            )) as { meta?: { status?: number } } | undefined;
            if (internal?.meta?.status === 1) return;
          }
          await sleep(500);
        }
        throw new Error(`Blockscout did not index block ${block} in 60 s`);
      } catch (error) {
        const paths = [
          "/api/v2/blocks",
          "/api/v2/main-page/indexing-status",
          "/api/v2/stats",
          `/api/v2/blocks/${block}/internal-transactions`,
        ];
        for (const path of paths) {
          const body = await get(path, Date.now() + 5_000).catch(
            (reason: unknown) => `failed: ${String(reason)}`,
          );
          console.log(`[blockscout-debug] ${path} -> ${JSON.stringify(body)}`);
        }
        if (nodeUri !== undefined) {
          const trace = await fetch(nodeUri, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "debug_traceBlockByNumber",
              params: [`0x${block.toString(16)}`, { tracer: "callTracer" }],
            }),
            signal: AbortSignal.timeout(10_000),
          })
            .then(response => response.text())
            .catch(
              (reason: unknown) =>
                `failed: ${String(reason)} cause: ${String((reason as { cause?: unknown }).cause)}`,
            );
          console.log(`[blockscout-debug] debug_traceBlockByNumber ${block} -> ${trace}`);
          const height = await fetch(nodeUri, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
            signal: AbortSignal.timeout(10_000),
          })
            .then(response => response.text())
            .catch(
              (reason: unknown) =>
                `failed: ${String(reason)} cause: ${String((reason as { cause?: unknown }).cause)}`,
            );
          console.log(`[blockscout-debug] eth_blockNumber -> ${height}`);
        }
        const docker = (...args: string[]) =>
          spawnSync("docker", args, { encoding: "utf8", timeout: 30_000 });
        console.log(`[blockscout-debug] docker ps -a\n${docker("ps", "-a").stdout}`);
        console.log(`[blockscout-debug] docker stats\n${docker("stats", "--no-stream").stdout}`);
        const names = docker("ps", "-a", "--format", "{{.Names}}")
          .stdout.split("\n")
          .filter(Boolean);
        for (const name of names) {
          const logs = docker("logs", "--tail", "400", name);
          console.log(`[blockscout-debug] docker logs ${name}\n${logs.stdout}${logs.stderr}`);
        }
        throw error;
      }
    },
  };
}

/**
 * Swaps the token store for an in-memory one that knows `tokens`, the mainnet tokens the sandbox preloads at their
 * address: no CAL to ask. Returns what puts the store of the other scenarios of the run back.
 */
export function swapTokens(currencyId: string, tokens: TokenCurrency[]): () => void {
  const previous = getCryptoAssetsStore();
  setCryptoAssetsStore({
    findTokenById: async id => tokens.find(token => token.id === id),
    findTokenByAddressInCurrency: async (address, id) =>
      id === currencyId
        ? tokens.find(token => token.contractAddress.toLowerCase() === address.toLowerCase())
        : undefined,
    getTokensSyncHash: async () => "",
  });
  return () => setCryptoAssetsStore(previous);
}
