import { getMainAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import type { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { CeloAccount, Transaction, TransactionStatus } from "../types";
import createTransaction from "./createTransaction";

type Bridge = AccountBridge<Transaction, CeloAccount, TransactionStatus>;

export const makeEstimateMaxSpendable =
  ({
    prepareTransaction,
    getTransactionStatus,
  }: Pick<Bridge, "prepareTransaction" | "getTransactionStatus">): Bridge["estimateMaxSpendable"] =>
  async ({ account, parentAccount, transaction }) => {
    const mainAccount = getMainAccount(account, parentAccount);

    const t = await prepareTransaction(mainAccount, {
      ...createTransaction(account),
      ...transaction,
      useAllAmount: true,
    });

    const { amount } = await getTransactionStatus(mainAccount, t);

    // getTransactionStatus already handles fee subtraction when useAllAmount is true
    // and returns the correct amount for both token and native CELO transfers
    return BigNumber.max(0, amount);
  };
