import { z } from "zod";
import { log } from "@ledgerhq/logs";
import type { Account, AccountLike, WalletApiAccountId } from "@ledgerhq/types-live";
import { createAccountNotFound, createUnknownError, ServerError } from "@ledgerhq/wallet-api-core";
import { customWrapper } from "@ledgerhq/wallet-api-server";
import { loadStakeDepositEstimateForFamily } from "../../coin-modules/registry";
import type { StakeDepositEstimate } from "../../coin-modules/types";
import { getAccountIdFromWalletAccountId } from "../converters";

export type StakeDepositEstimateParams = {
  accountId: WalletApiAccountId;
};

export type StakeDepositEstimateResult = {
  maxAmount: string;
};

const SOLANA_CURRENCY_ID = "solana";

const StakeDepositEstimateParamsSchema = z.object({ accountId: z.string().min(1) });

const ESTIMATION_FAILED: StakeDepositEstimate = {
  kind: "unavailable",
  reason: "estimation_failed",
};

function failure(message: string): ServerError {
  return new ServerError(createUnknownError({ message }));
}

async function estimateOf(account: Account): Promise<StakeDepositEstimate> {
  try {
    const estimate = await loadStakeDepositEstimateForFamily(account.currency.family);
    return estimate ? await estimate(account) : ESTIMATION_FAILED;
  } catch {
    return ESTIMATION_FAILED;
  }
}

export const handlers = ({ accounts }: { accounts: AccountLike[] }) => {
  const findSolanaMainAccount = (walletAccountId: WalletApiAccountId) => {
    const accountId = getAccountIdFromWalletAccountId(walletAccountId);
    const account = accounts.find(item => item.id === accountId);
    if (!account) throw new ServerError(createAccountNotFound(walletAccountId));
    if (account.type !== "Account" || account.currency.id !== SOLANA_CURRENCY_ID) {
      throw failure("the account must be a Solana main account");
    }
    return account;
  };

  return {
    "custom.stake.deposit.estimate": customWrapper<
      StakeDepositEstimateParams,
      StakeDepositEstimateResult
    >(async params => {
      const parsed = StakeDepositEstimateParamsSchema.safeParse(params);
      if (!parsed.success) throw failure("invalid params");
      const account = findSolanaMainAccount(parsed.data.accountId);

      const estimate = await estimateOf(account);
      if (estimate.kind === "estimated") return { maxAmount: estimate.maxAmount.toFixed(0) };
      log("stake-deposit-estimate", "the estimate is unavailable", { reason: estimate.reason });
      throw failure(`the stake deposit estimate is unavailable (${estimate.reason})`);
    }),
  } as const;
};
