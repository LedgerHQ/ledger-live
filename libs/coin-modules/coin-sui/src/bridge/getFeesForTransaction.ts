import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import BigNumber from "bignumber.js";
import { resolveContext, type SuiContext } from "../config";
import { SUI_DUMMY_ADDRESS } from "../constants";
import { estimateFees } from "../logic";
import { DEFAULT_COIN_TYPE, toSuiAsset } from "../network/sdk";
import type { SuiAccount, Transaction } from "../types";
import { calculateAmount } from "./utils";

/**
 * Fetch the transaction fees for a transaction
 *
 * @param {Object} params
 * @param {SuiAccount} params.account - The account to estimate fees for
 * @param {Transaction} params.transaction - The transaction to estimate fees for
 * @returns {Promise<BigNumber>} The estimated fees
 */
export const makeGetEstimatedFees =
  (context: SuiContext) =>
  async ({
    account,
    transaction,
  }: {
    account: SuiAccount;
    transaction: Transaction;
  }): Promise<{ fees: BigNumber; gasBudget: BigNumber }> => {
    const t = {
      ...transaction,
      amount: calculateAmount({
        account,
        transaction: {
          ...transaction,
          fees: new BigNumber(transaction.fees || 0),
        },
      }), // Remove fees if present since we are fetching fees
    };

    const subAccount = findSubAccountById(account, transaction.subAccountId ?? "");
    const asset = toSuiAsset(subAccount?.token.contractAddress ?? DEFAULT_COIN_TYPE);
    // The SDK refuses to build a token transfer above the token balance, which would fail the
    // estimate before `getTransactionStatus` can report `NotEnoughBalance`. The fee does not depend
    // on the token amount, so the estimate uses at most the balance.
    const estimatedAmount = subAccount
      ? BigNumber.min(t.amount, subAccount.spendableBalance)
      : t.amount;

    let transactionType: "send" | "delegate" | "undelegate";
    let intentType: "transaction" | "staking" = "transaction";
    switch (transaction.mode) {
      case "delegate":
        transactionType = "delegate";
        intentType = "staking";
        break;
      case "undelegate":
        transactionType = "undelegate";
        intentType = "staking";
        break;
      default:
        transactionType = "send";
        break;
    }

    // Estimation can run before a recipient exists, so a placeholder keeps the simulation valid.
    // `delegate` is the exception: its recipient IS the validator, and the network rejects a stake to
    // a non-validator.
    const recipient =
      transaction.mode === "delegate" && transaction.recipient
        ? transaction.recipient
        : SUI_DUMMY_ADDRESS;

    const { fees, gasBudget } = await estimateFees(
      await resolveContext(context, account.currency.id),
      {
        intentType,
        recipient,
        sender: account.freshAddress,
        amount: BigInt(estimatedAmount.toFixed()),
        type: transactionType,
        asset,
        currencyId: account.currency.id,
        ...(transaction.useAllAmount !== undefined && {
          useAllAmount: transaction.useAllAmount,
        }),
        ...(transaction.stakedSuiId !== undefined && {
          stakedSuiId: transaction.stakedSuiId,
        }),
      },
    );
    return {
      fees: new BigNumber(fees.toString()),
      gasBudget: new BigNumber(gasBudget.toString()),
    };
  };
