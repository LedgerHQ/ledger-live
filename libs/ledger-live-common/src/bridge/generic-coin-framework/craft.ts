import type { FeeEstimation } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { Account, SignedOperation } from "@ledgerhq/types-live";
import { toCraftedRaw } from "./account-module/crafted";
import { toAccountIntent } from "./account-module/intent";
import { accountModuleOf, inputPathsOf, type BoundAccountModule } from "./account-module/send";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import type { GenericTransaction } from "./types";
import { nextSequenceWithPending, transactionToIntent } from "./utils";

export type Crafted = {
  unsigned: string;
  sequence: bigint | undefined;
  /** Derivation path of each input to sign, in order, for an account of several addresses. */
  inputPaths?: string[];
  /** `signed` is what the device signed, which can differ from `unsigned`. */
  combine: (
    signed: string,
    signature: string,
  ) => Promise<Pick<SignedOperation, "signature" | "rawData">>;
};

export type Craft = (
  transaction: GenericTransaction,
  publicKey: string,
  customFees: FeeEstimation,
) => Promise<Crafted>;

function craftWithAccountModule(
  account: Account,
  bridgeApi: BridgeApi,
  { module, context, data }: BoundAccountModule,
): Craft {
  return async (transaction, publicKey, customFees) => {
    const intent = {
      ...toAccountIntent(
        account,
        transaction,
        bridgeApi.computeIntentType,
        bridgeApi.buildIntentData,
      ),
      senderPublicKey: publicKey,
      // The module would compute a send-max again, which could differ from the reviewed amount.
      useAllAmount: false,
    };
    const crafted = await module.craftTransaction(context, data, intent, { customFees });
    const sequence = crafted.operation.details?.sequence;
    return {
      unsigned: crafted.transaction,
      sequence: typeof sequence === "string" ? BigInt(sequence) : undefined,
      inputPaths: await inputPathsOf({ module, context, data }, crafted.operation),
      combine: async (transaction, signature) => {
        const signed = { ...crafted, transaction };
        return {
          signature: await module.combine(context, data, signed, [signature], {
            pubkey: publicKey,
          }),
          rawData: { accountModule: toCraftedRaw(signed) },
        };
      },
    };
  };
}

/** Crafts with the account module for a listed currency, else with the coin module. */
export async function craftOf(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<Craft> {
  const accountModule = await accountModuleOf(account, kind, bridgeApi);
  if (accountModule) return craftWithAccountModule(account, bridgeApi, accountModule);

  const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
  const context = buildContext(account.currency.id);
  return async (transaction, publicKey, customFees) => {
    const intent = transactionToIntent(
      account,
      { ...transaction },
      bridgeApi.computeIntentType,
      intent => coinModuleApi.craftTransactionData(context, intent),
      bridgeApi.buildIntentData,
    );
    intent.senderPublicKey = publicKey;

    if (typeof intent.sequence !== "bigint" || intent.sequence < 0n) {
      // The network sequence source lags behind a just-broadcast tx, so combine it with
      // locally-tracked pending operations to avoid reusing a nonce on rapid consecutive sends.
      const networkSequence = await coinModuleApi.getNextSequence(context, intent.sender);
      intent.sequence = nextSequenceWithPending(account.pendingOperations ?? [], networkSequence);
    }

    const { transaction: unsigned } = await coinModuleApi.craftTransaction(context, intent, {
      customFees,
    });
    return {
      unsigned,
      sequence: intent.sequence,
      combine: async (signed, signature) => ({
        signature: await coinModuleApi.combine(context, signed, [signature], {
          pubkey: publicKey,
        }),
      }),
    };
  };
}
