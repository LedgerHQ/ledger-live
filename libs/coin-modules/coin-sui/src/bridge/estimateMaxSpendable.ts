import { getMainAccount } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { ONE_SUI } from "../constants";
import { SuiInvalidConfigError } from "../errors";
import type { SuiAccount, Transaction } from "../types";
import createTransaction from "./createTransaction";
import type { GetFeesForTransaction } from "./getFeesForTransaction";
import { addressBalanceSpendCap } from "./utils";

/** Builds the bridge's `estimateMaxSpendable`: the spendable balance less the gas budget. */
export const makeEstimateMaxSpendable =
  (
    getFeesForTransaction: GetFeesForTransaction,
  ): AccountBridge<Transaction>["estimateMaxSpendable"] =>
  async ({ account, parentAccount, transaction }) => {
    try {
      const mainAccount = getMainAccount(account, parentAccount);

      const estimatedTransaction = {
        ...createTransaction(account),
        ...transaction,
        useAllAmount: true,
      };

      let spendableBalance = account.spendableBalance;

      if (transaction?.mode !== "delegate") {
        if (account.type === "Account") {
          // Reserve the gas BUDGET (≥ actual fee): the network requires the gas coins to cover it, so
          // the max-spendable must leave it aside or the send fails at execution.
          const { gasBudget } = await getFeesForTransaction({
            account: mainAccount,
            transaction: estimatedTransaction,
          });
          if (gasBudget) {
            spendableBalance = spendableBalance.minus(gasBudget);
            // SIP-58: bound the max by the address balance minus gas when real coins can't cover gas.
            const cap = addressBalanceSpendCap(mainAccount as SuiAccount, new BigNumber(gasBudget));
            if (cap !== null) spendableBalance = BigNumber.min(spendableBalance, cap);
          }
        }
      }
      // Apply delegation-specific constraints
      if (transaction?.mode === "delegate") {
        // Reserve 0.1 SUI for future gas fees as recommended
        const gasReserve = new BigNumber(ONE_SUI).div(10);
        spendableBalance = spendableBalance.minus(gasReserve);

        // Ensure we don't go below 1 SUI minimum for delegation
        const oneSui = new BigNumber(ONE_SUI);
        if (spendableBalance.lt(oneSui)) {
          return new BigNumber(0);
        }
      }

      return BigNumber.max(spendableBalance, 0);
    } catch (error) {
      // A broken coin config is not an empty account: it must surface, not read as zero.
      if (error instanceof SuiInvalidConfigError) throw error;
      return new BigNumber(0);
    }
  };
