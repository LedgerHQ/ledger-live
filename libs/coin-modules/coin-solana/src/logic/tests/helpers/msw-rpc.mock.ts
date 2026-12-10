import type {
  BlockhashWithExpiryBlockHeight,
  Connection,
  PublicKey,
  TransactionSignature,
} from "@solana/web3.js";
import { http, HttpResponse } from "msw";
import { type SetupServer, setupServer } from "msw/node";
import { getChainAPI, type ChainAPI } from "../../../network";
import { clearSharedTokenAccounts } from "../../../network/chain/sharedTokenAccounts";

export const TEST_ENDPOINT = "https://test-solana-rpc.example.com";

/**
 * Maps Solana JSON-RPC method names to the {@link Connection} method whose return
 * type matches the raw RPC `result` shape.
 *
 * When `Connection` unwraps the `{ context, value }` envelope (e.g. `getBalance`),
 * the `*AndContext` variant is used instead (e.g. `getBalanceAndContext`).
 * When the RPC name differs from the Connection name (e.g. `getTransaction` vs
 * `getParsedTransaction`), the mapping makes the correspondence explicit.
 *
 * All handlers must return fully-typed data matching the Connection return type
 * (the SDK validates responses at runtime via Superstruct).
 */
type RpcToConnection = {
  getSignaturesForAddress: "getSignaturesForAddress";
  getTransaction: "getParsedTransaction";
  getBalance: "getBalanceAndContext";
  getLatestBlockhash: "getLatestBlockhashAndContext";
  isBlockhashValid: "isBlockhashValid";
  getFeeForMessage: "getFeeForMessage";
  getTokenAccountsByOwner: "getParsedTokenAccountsByOwner";
  simulateTransaction: "simulateTransaction";
  getBlockTime: "getBlockTime";
  getBlockHeight: "getBlockHeight";
  sendTransaction: "sendTransaction";
  getMinimumBalanceForRentExemption: "getMinimumBalanceForRentExemption";
  getRecentPrioritizationFees: "getRecentPrioritizationFees";
  getSlot: "getSlot";
};

type RawJson<T> = T extends bigint
  ? number
  : T extends PublicKey
    ? PublicKey
    : T extends string
      ? string
      : T extends readonly (infer U)[]
        ? RawJson<U>[]
        : T extends object
          ? { -readonly [K in keyof T]: RawJson<T[K]> }
          : T;

type ConnectionResult<M extends keyof Connection> = Connection[M] extends (
  ...args: never[]
) => Promise<infer R>
  ? RawJson<R>
  : never;

type RpcMethodHandlers = Partial<
  {
    [K in keyof RpcToConnection]: (
      params: unknown[],
    ) => ConnectionResult<RpcToConnection[K]> | null;
  } & {
    // Raw RPC encoding (string[] for base64 / parsed object) doesn't map
    // cleanly to Connection's typed return values, so we use loose types.
    getAccountInfo: (params: unknown[]) => { context: { slot: number }; value: unknown };
    getProgramAccounts: (params: unknown[]) => unknown[];
    getEpochInfo: (params: unknown[]) => unknown;
  }
>;

type RpcRequest = { method: string; params: unknown[]; id: string | number | null };

function invokeHandler(
  handler: ((params: unknown[]) => unknown) | undefined,
  method: string,
  params: unknown[],
  id: string | number | null,
) {
  if (!handler) {
    return {
      jsonrpc: "2.0" as const,
      error: { code: -32601, message: `Method not found: ${method}` },
      id,
    };
  }
  try {
    return { jsonrpc: "2.0" as const, result: handler(params), id };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return {
      jsonrpc: "2.0" as const,
      error: { code: -32603, message },
      id,
    };
  }
}

export function rpcHandler(methodHandlers: RpcMethodHandlers) {
  // Every case reads the same owners on the same endpoint: new fixtures must not be answered with
  // token accounts a previous case shared.
  clearSharedTokenAccounts();
  const handlers = { ...methodHandlers } as Record<string, (params: unknown[]) => unknown>;
  // Stake discovery asks for the paginated getProgramAccountsV2 (see
  // network/chain/rpc/program-accounts.ts); serve the declared V1 result as a single page.
  const programAccounts = handlers.getProgramAccounts;
  if (programAccounts) {
    handlers.getProgramAccountsV2 = params => ({ accounts: programAccounts(params) });
  }
  return http.post(TEST_ENDPOINT, async ({ request }: { request: Request }) => {
    const body = (await request.json()) as RpcRequest | RpcRequest[];

    if (Array.isArray(body)) {
      return HttpResponse.json(
        body.map(req => invokeHandler(handlers[req.method], req.method, req.params, req.id)),
      );
    }

    return HttpResponse.json(
      invokeHandler(handlers[body.method], body.method, body.params, body.id),
    );
  });
}

export const server = setupServer() as unknown as SetupServer;

async function fetchRpc(method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(TEST_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const json = (await response.json()) as
    | { result: unknown; error?: undefined }
    | { result?: undefined; error: { code: number; message: string } };
  if ("error" in json && json.error) {
    throw new Error(json.error.message);
  }
  return json.result;
}

export function createTestChainApi(): ChainAPI {
  const realApi = getChainAPI({ endpoint: TEST_ENDPOINT });
  return {
    ...realApi,
    sendRawTransaction: async (
      buffer: Buffer,
      recentBlockhash?: BlockhashWithExpiryBlockHeight,
    ) => {
      const txBase64 = buffer.toString("base64");
      const signature = (await fetchRpc("sendTransaction", [txBase64])) as string;

      if (!recentBlockhash) {
        const res = (await fetchRpc("getLatestBlockhash", ["confirmed"])) as {
          value: BlockhashWithExpiryBlockHeight;
        };
        recentBlockhash = res.value;
      }

      const blockHeight = (await fetchRpc("getBlockHeight", [])) as number;
      if (blockHeight > recentBlockhash.lastValidBlockHeight) {
        throw new Error(
          `TransactionExpiredBlockheightExceededError: block height exceeded – ` +
            `current: ${blockHeight}, lastValid: ${recentBlockhash.lastValidBlockHeight}`,
        );
      }

      return signature as unknown as TransactionSignature;
    },
  };
}
