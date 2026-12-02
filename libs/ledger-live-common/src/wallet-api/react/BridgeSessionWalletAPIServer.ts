import { WalletAPIServer } from "@ledgerhq/wallet-api-server";
import type { ServerConfig } from "@ledgerhq/wallet-api-server";
import type { RpcRequest } from "@ledgerhq/wallet-api-core";
import type { BridgeSession } from "../bridgeSession";
import type { WalletAPICustomHandlers } from "../types";

/** A server per bridge session: closing the session rejects its pending requests. */
export class BridgeSessionWalletAPIServer extends WalletAPIServer {
  constructor(
    private readonly session: BridgeSession,
    config: ServerConfig,
    customHandlers: WalletAPICustomHandlers,
  ) {
    super(session, config, undefined, customHandlers);
  }

  protected onRequest(request: RpcRequest): Promise<unknown> {
    return this.session.cancelOnClose(super.onRequest(request));
  }
}
