import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import { AccountBridge } from "@ledgerhq/types-live";
import type { CeloContext } from "../config";
import { getCeloClient } from "../network/client";
import { Transaction } from "../types";

export const makeBroadcast =
  (context: CeloContext): AccountBridge<Transaction>["broadcast"] =>
  async ({ account, signedOperation: { operation, signature } }) => {
    const client = getCeloClient(await context.config(account.currency.id));
    const hash = await client.sendRawTransaction({
      serializedTransaction: signature as `0x${string}`,
    });
    return patchOperationWithHash(operation, hash);
  };
