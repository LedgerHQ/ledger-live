import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import type { AccountBridge } from "@ledgerhq/types-live";
import { broadcastTx } from "./bridge/bridgeHelpers/api";
import type { TonContext } from "./config";
import { Transaction } from "./types";

export const makeBroadcast =
  (context: TonContext): AccountBridge<Transaction>["broadcast"] =>
  async ({ account, signedOperation: { signature, operation } }) => {
    const hash = await broadcastTx(await context.config(account.currency.id), signature);
    return patchOperationWithHash(operation, hash);
  };
