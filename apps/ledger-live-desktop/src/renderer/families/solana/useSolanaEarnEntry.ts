import { useCallback } from "react";
import { useLocation } from "react-router";
import type { Account } from "@ledgerhq/types-live";
import { useFeature } from "@features/platform-feature-flags";
import { ACCOUNT_DETAIL_PAGES } from "@features/flow-account-detail";
import { setTrackingSource } from "@shared/analytics";
import { useNavigateToStakeForAccount } from "LLD/hooks/useNavigateToStakeForAccount";

/**
 * Sends the account page entries that start a delegation to Earn. Undefined while
 * `ptxEarnSolStaking` is off or for another currency: the caller keeps the native modal.
 */
export function useSolanaEarnEntry(account: Account): (() => void) | undefined {
  const feature = useFeature("ptxEarnSolStaking");
  const { pathname } = useLocation();
  const { navigateToStakeForAccount } = useNavigateToStakeForAccount();

  const startEarning = useCallback(() => {
    setTrackingSource(ACCOUNT_DETAIL_PAGES.account);
    navigateToStakeForAccount(account, undefined, {
      source: ACCOUNT_DETAIL_PAGES.account,
      returnTo: pathname,
      // Solana can stake in the wallet: its native Stake action sends this entry to Earn, so the
      // native modal would come back here instead of reaching Earn or the delegation.
      bypassNativeStake: true,
    });
  }, [account, navigateToStakeForAccount, pathname]);

  const isOn = feature?.enabled === true && account.currency.id === "solana";
  return isOn ? startEarning : undefined;
}
