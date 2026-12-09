import { useMemo } from "react";
import { handlers as stakeDepositHandlers } from "@ledgerhq/live-common/wallet-api/StakeDeposit/server";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { AccountLike } from "@ledgerhq/types-live";
import { useFeature } from "@features/platform-feature-flags";

export function useStakeDepositEstimateHandlers(accounts: AccountLike[]): WalletAPICustomHandlers {
  const isEnabled = useFeature("ptxEarnSolStaking")?.enabled ?? false;

  return useMemo(
    () => (isEnabled ? stakeDepositHandlers({ accounts }) : {}),
    [isEnabled, accounts],
  );
}
