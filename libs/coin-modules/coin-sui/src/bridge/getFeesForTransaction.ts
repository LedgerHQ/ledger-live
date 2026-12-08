import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import BigNumber from "bignumber.js";
import { resolveContext, type SuiContext } from "../config";
import { SUI_DUMMY_ADDRESS } from "../constants";
import { estimateFees } from "../logic";
import { DEFAULT_COIN_TYPE, toSuiAsset } from "../network/sdk";
import type { SuiAccount, Transaction } from "../types";
import { calculateAmount } from "./utils";

export type GetFeesForTransaction = (params: {
  account: SuiAccount;
  transaction: Transaction;
}) => Promise<{ fees: BigNumber; gasBudget: BigNumber }>;

/**
 * Builds the fee helper of the bridge. The helper dry-runs the account's transaction and resolves
 * to `{ fees, gasBudget }`: the net fee and the gas budget the network reserves.
 */
export const makeGetFeesForTransaction =
  (context: SuiContext): GetFeesForTransaction =>
  async ({ account, transaction }) => {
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

    const resolvedContext = await resolveContext(context, account.currency.id);
    const { fees, gasBudget } = await estimateFees(resolvedContext, {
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
    });
    return {
      fees: new BigNumber(fees.toString()),
      gasBudget: new BigNumber(gasBudget.toString()),
    };
  };
