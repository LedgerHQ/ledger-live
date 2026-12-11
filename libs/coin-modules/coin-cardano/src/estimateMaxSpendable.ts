import { getMainAccount } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountBridge } from "@ledgerhq/types-live";
import {
  address as TyphonAddress,
  types as TyphonTypes,
  Transaction as TyphonTransaction,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { buildTransaction } from "./buildTransaction";
import { createTransaction } from "./createTransaction";
import type { CardanoContext } from "./config";
import { isUtxoModelCurrent } from "./logic";
import { buildPrepareTransaction } from "./prepareTransaction";
import type { CardanoAccount, Transaction } from "./types";

/** Builds the bridge `estimateMaxSpendable`, resolving the coin config from `context` per call. */
export const buildEstimateMaxSpendable = (
  context: CardanoContext,
): AccountBridge<Transaction, CardanoAccount>["estimateMaxSpendable"] => {
  const prepareTransaction = buildPrepareTransaction(context);
  return async ({ account, parentAccount, transaction }) => {
    const mainAccount = getMainAccount(account, parentAccount);

    const hasNoSpendableUtxos =
      !isUtxoModelCurrent(mainAccount.cardanoResources) ||
      mainAccount.cardanoResources.utxos.length === 0;
    if (hasNoSpendableUtxos) {
      return new BigNumber(0);
    }

    if (account.type === "TokenAccount") {
      return account.balance;
    }

    const dummyRecipient =
      "addr1qyqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv2t5am";
    let t: Transaction = {
      ...createTransaction(account),
      ...transaction,
      recipient: dummyRecipient,
      // amount field will not be used to build a transaction when useAllAmount is true
      amount: new BigNumber(0),
      useAllAmount: true,
    };
    let typhonTransaction: TyphonTransaction;
    try {
      t = await prepareTransaction(account, t);
      typhonTransaction = await buildTransaction(mainAccount, t);
    } catch (error) {
      context.logger("cardano-error", "Failed to estimate max spendable: " + String(error));
      return new BigNumber(0);
    }
    const transactionAmount = typhonTransaction
      .getOutputs()
      .filter(
        o =>
          !(o.address instanceof TyphonAddress.BaseAddress) ||
          !(o.address.paymentCredential.type === TyphonTypes.HashType.ADDRESS) ||
          o.address.paymentCredential.bipPath === undefined,
      )
      .reduce((total, o) => total.plus(o.amount), new BigNumber(0));

    return transactionAmount;
  };
};
