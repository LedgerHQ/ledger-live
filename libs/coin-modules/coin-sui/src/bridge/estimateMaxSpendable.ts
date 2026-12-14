import { getMainAccount } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { ONE_SUI } from "../constants";
import { SuiInvalidConfigError } from "../errors";
import type { SuiAccount, Transaction } from "../types";
import createTransaction from "./createTransaction";
import type { GetFeesForTransaction } from "./getFeesForTransaction";
import { addressBalanceSpendCap } from "./utils";

/** Delegation keeps 0.1 SUI for later gas and needs at least 1 SUI to stake. */
const delegationMaxSpendable = (spendableBalance: BigNumber): BigNumber => {
  const max = spendableBalance.minus(new BigNumber(ONE_SUI).div(10));
  return max.lt(ONE_SUI) ? new BigNumber(0) : max;
};

/** Builds the bridge's `estimateMaxSpendable`: the spendable balance less the gas budget. */
export const makeEstimateMaxSpendable =
  (
    getFeesForTransaction: GetFeesForTransaction,
  ): AccountBridge<Transaction>["estimateMaxSpendable"] =>
  async ({ account, parentAccount, transaction }) => {
    try {
      if (transaction?.mode === "delegate") return delegationMaxSpendable(account.spendableBalance);
      if (account.type !== "Account") return BigNumber.max(account.spendableBalance, 0);

      const mainAccount = getMainAccount(account, parentAccount);
      // Reserve the gas BUDGET (≥ actual fee): the network requires the gas coins to cover it, so
      // the max-spendable must leave it aside or the send fails at execution.
      const { gasBudget } = await getFeesForTransaction({
        account: mainAccount,
        transaction: { ...createTransaction(account), ...transaction, useAllAmount: true },
      });
      if (!gasBudget) return BigNumber.max(account.spendableBalance, 0);

      const afterGas = account.spendableBalance.minus(gasBudget);
      // SIP-58: bound the max by the address balance minus gas when real coins can't cover gas.
      const cap = addressBalanceSpendCap(mainAccount as SuiAccount, new BigNumber(gasBudget));
      return BigNumber.max(cap === null ? afterGas : BigNumber.min(afterGas, cap), 0);
    } catch (error) {
      // A broken coin config is not an empty account: it must surface, not read as zero.
      if (error instanceof SuiInvalidConfigError) throw error;
      return new BigNumber(0);
    }
  };
