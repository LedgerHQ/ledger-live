import { updateTransaction } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";

import { AccountBridge } from "@ledgerhq/types-live";
import { types as TyphonTypes, address as TyphonAddress } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { fetchNetworkInfo } from "./api/getNetworkInfo";
import { buildTransaction } from "./buildTransaction";
import { CardanoAccount, Transaction } from "./types";
import type { CardanoContext } from "./config";

/** Builds the bridge `prepareTransaction`, resolving the coin config from `context` per call. */
export const buildPrepareTransaction =
  (context: CardanoContext): AccountBridge<Transaction, CardanoAccount>["prepareTransaction"] =>
  async (account, transaction) => {
    let patch = {};

    if (!transaction.protocolParams) {
      const networkInfo = await fetchNetworkInfo(await context.config(account.currency.id));
      transaction = updateTransaction(transaction, {
        protocolParams: networkInfo.protocolParams,
      });
    }

    try {
      const cardanoTransaction = await buildTransaction(account, transaction);
      const isTokenSend = !!transaction.subAccountId && transaction.mode !== "claimReward";
      const transactionAmount = isTokenSend
        ? transaction.amount
        : cardanoTransaction
            .getOutputs()
            .filter(
              o =>
                !(o.address instanceof TyphonAddress.BaseAddress) ||
                !(o.address.paymentCredential.type === TyphonTypes.HashType.ADDRESS) ||
                o.address.paymentCredential.bipPath === undefined,
            )
            .reduce((total, o) => total.plus(o.amount), new BigNumber(0));

      // When no spendable output forms (low balance / no amount entered yet), Typhon's dust guard
      // folds the whole balance into the fee; report the real protocol-minimum fee instead. A real
      // send (amount > 0) keeps getFee() so a legitimately dust-folded fee is still disclosed.
      // See LIVE-33176.
      // A delegation or a claim always has a zero amount, so it reports the fee it signs.
      const transactionFees =
        transaction.mode !== "delegate" &&
        transaction.mode !== "voteDelegate" &&
        transaction.mode !== "claimReward" &&
        !transaction.subAccountId &&
        transactionAmount.isZero()
          ? cardanoTransaction.calculateFee()
          : cardanoTransaction.getFee();

      patch = { fees: transactionFees, amount: transactionAmount };
    } catch {
      patch = { fees: new BigNumber(0), amount: transaction.amount };
    }

    return updateTransaction(transaction, patch);
  };
