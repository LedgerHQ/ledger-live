import {
  createSolanaRpcFromTransport,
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
      return parseJsonWithBigInts(await response.text()) as TResponse;
    } catch (error) {
      throw toTransportError(error);
    }
  };
}

export function createKitRpc(params: KitRpcParams) {
  return createSolanaRpcFromTransport(createKyRpcTransport(params));
}
