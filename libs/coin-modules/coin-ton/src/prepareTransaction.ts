import { updateTransaction } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { AccountBridge } from "@ledgerhq/types-live";
import { fetchAccountInfo } from "./bridge/bridgeHelpers/api";
import type { TonContext } from "./config";
import type { TonAccount, Transaction } from "./types";
import { buildTonTransaction, findSubAccountById, getTonEstimatedFees } from "./utils";

export const makePrepareTransaction =
  (context: TonContext): AccountBridge<Transaction, TonAccount>["prepareTransaction"] =>
  async (account: TonAccount, transaction: Transaction): Promise<Transaction> => {
    const config = await context.config(account.currency.id);
    const accountInfo = await fetchAccountInfo(config, account.freshAddress);
    const subAccount = findSubAccountById(account, transaction.subAccountId ?? "");

    const simpleTx = buildTonTransaction(config, transaction, accountInfo.seqno, account);

    const fees = await getTonEstimatedFees(
      config,
      account,
      accountInfo.status === "uninit",
      simpleTx,
    );

    let amount;
    if (transaction.useAllAmount) {
      amount = subAccount ? subAccount.spendableBalance : account.spendableBalance.minus(fees);
    } else {
      amount = transaction.amount;
    }

    return updateTransaction(transaction, { fees, amount });
  };
