import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import type { AccountBridge } from "@ledgerhq/types-live";
import { resolveContext, type SuiContext } from "../config";
import { broadcast as logicBroadcast } from "../logic";
import { SuiSignedOperation, Transaction } from "../types";

/** Builds the bridge's `broadcast`: it submits the signed transaction and patches the operation with its hash. */
export const makeBroadcast =
  (context: SuiContext): AccountBridge<Transaction>["broadcast"] =>
  async ({ account, signedOperation }) => {
    const {
      operation,
      signature,
      rawData: { unsigned, serializedSignature },
    } = signedOperation as unknown as SuiSignedOperation;
    // The raw signing path puts the serialized signed transaction in `signature` for the caller and
    // keeps the bare signature the node expects in `rawData`.
    const resolvedContext = await resolveContext(context, account.currency.id);
    const hash = await logicBroadcast(resolvedContext, {
      transactionBlock: unsigned,
      signature: serializedSignature ?? signature,
    });
    return patchOperationWithHash(operation, hash);
  };
