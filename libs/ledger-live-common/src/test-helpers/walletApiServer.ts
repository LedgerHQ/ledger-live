import { WalletAPIServer } from "@ledgerhq/wallet-api-server";
import { Logger, RpcErrorCode, type Transport } from "@ledgerhq/wallet-api-core";
import type { WalletAPICustomHandlers } from "../wallet-api/types";

export const METHOD_NOT_FOUND = RpcErrorCode.METHOD_NOT_FOUND;

const dropped = () => undefined;

const quietLogger = Object.assign(new Logger(), {
  log: dropped,
  warn: dropped,
  debug: dropped,
  error: dropped,
});

export type RpcResponse = {
  id: string;
  result?: unknown;
  error?: { code: number; message: string; data?: { code?: string; data?: unknown } };
};

export function connectLiveApp(customHandlers: WalletAPICustomHandlers, permissions: string[]) {
  let onAnswer: ((answer: RpcResponse) => void) | undefined;
  const transport: Transport = {
    onMessage: undefined,
    send: message => {
      onAnswer?.(JSON.parse(message));
    },
  };
  const server = new WalletAPIServer(
    transport,
    { userId: "user", tracking: false, wallet: { name: "test", version: "1" }, appId: "live-app" },
    quietLogger,
    customHandlers,
  );
  server.setPermissions({ methodIds: permissions });

  return {
    async call(method: string, params?: unknown): Promise<RpcResponse> {
      const answered = new Promise<RpcResponse>(resolve => {
        onAnswer = resolve;
      });
      transport.onMessage?.(JSON.stringify({ jsonrpc: "2.0", id: "1", method, params }));
      return answered;
    },
  };
}
