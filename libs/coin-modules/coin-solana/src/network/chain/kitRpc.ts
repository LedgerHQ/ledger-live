import {
  createSolanaRpcFromTransport,
  createSolanaRpcSubscriptions,
  SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR,
  SolanaError,
  type RpcTransport,
} from "@solana/kit";
import { parseJsonWithBigInts, stringifyJsonWithBigInts } from "@solana/rpc-spec-types";
import type { HTTPError, KyInstance } from "ky";

type RpcRequestLogger = (
  url: string,
  options: { method: string; headers: Record<string, string>; body: string },
) => void;

type KitRpcParams = {
  endpoint: string;
  httpClient: KyInstance;
  logger?: RpcRequestLogger | undefined;
};

const REQUEST_HEADERS = {
  accept: "application/json",
  "content-type": "application/json; charset=utf-8",
};

function isHttpError(error: unknown): error is HTTPError {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "HTTPError" &&
    "response" in error
  );
}

function toTransportError(error: unknown): unknown {
  if (!isHttpError(error)) {
    return error;
  }
  return new SolanaError(SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR, {
    headers: error.response.headers,
    message: error.response.statusText,
    statusCode: error.response.status,
  });
}

const PREFLIGHT_FAILURE_CODE = -32002;

type RpcErrorBody = { code?: unknown; message?: unknown; data?: Record<string, unknown> | null };

// Kit builds the preflight failure from `data` alone and drops the message of the node, which is
// the only place telling why the node refused the transaction.
function withPreflightServerMessage(response: unknown): unknown {
  if (typeof response !== "object" || response === null || !("error" in response)) {
    return response;
  }
  const error = response.error as RpcErrorBody | null;
  if (Number(error?.code) !== PREFLIGHT_FAILURE_CODE || typeof error?.message !== "string") {
    return response;
  }
  return {
    ...response,
    error: { ...error, data: { ...error.data, __serverMessage: error.message } },
  };
}

function createKyRpcTransport({ endpoint, httpClient, logger }: KitRpcParams): RpcTransport {
  return async function sendRpcRequest<TResponse>({
    payload,
    signal,
  }: {
    payload: unknown;
    signal?: AbortSignal | undefined;
  }): Promise<TResponse> {
    const body = stringifyJsonWithBigInts(payload);
    logger?.(endpoint, { method: "POST", headers: REQUEST_HEADERS, body });
    try {
      const response = await httpClient.post(endpoint, {
        body,
        headers: REQUEST_HEADERS,
        ...(signal ? { signal } : {}),
      });
      return withPreflightServerMessage(parseJsonWithBigInts(await response.text())) as TResponse;
    } catch (error) {
      throw toTransportError(error);
    }
  };
}

export function createKitRpc(params: KitRpcParams) {
  return createSolanaRpcFromTransport(createKyRpcTransport(params));
}

export type KitRpc = ReturnType<typeof createKitRpc>;

function toWebsocketUrl(endpoint: string): string {
  const url = new URL(endpoint);
  const explicitPort = url.port === "" ? null : Number(url.port);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  if (explicitPort !== null) {
    url.port = String(explicitPort + 1);
  }
  return url.toString();
}

export function createKitRpcSubscriptions(endpoint: string) {
  return createSolanaRpcSubscriptions(toWebsocketUrl(endpoint));
}

export type KitRpcSubscriptions = ReturnType<typeof createKitRpcSubscriptions>;
