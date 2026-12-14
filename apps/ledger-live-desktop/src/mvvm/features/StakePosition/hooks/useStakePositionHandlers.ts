import { useMemo } from "react";
import useIsMounted from "@ledgerhq/live-common/hooks/useIsMounted";
import { getAccountIdFromWalletAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { AccountLike } from "@ledgerhq/types-live";
import { useFeature } from "@features/platform-feature-flags";
import {
  handlers as stakePositionHandlers,
  StakePositionAccountNotFound,
  StakePositionUnsupported,
  useStakePositionRequester,
} from "@features/flow-stake-position";
import { importLLDCoinFamily } from "~/renderer/families";

/**
 * `custom.stake.position.open` for a live app player: the position opens in the global dialog.
 * While the `ptxEarnSolStaking` flag is off it is not registered: the live app gets
 * METHOD_NOT_FOUND and keeps its own behavior.
 */
export function useStakePositionHandlers(accounts: AccountLike[]): WalletAPICustomHandlers {
  const requestStakePosition = useStakePositionRequester("earn");
  const isMounted = useIsMounted();
  const isEnabled = useFeature("ptxEarnSolStaking")?.enabled ?? false;

  return useMemo<WalletAPICustomHandlers>(() => {
    if (!isEnabled) return {};

    return stakePositionHandlers({
      uiHooks: {
        "position.open": async ({ accountId: walletApiAccountId, ...position }, { signal }) => {
          const accountId = getAccountIdFromWalletAccountId(walletApiAccountId);
          const account = accounts.find(({ id }) => id === accountId);
          if (!account) throw new StakePositionAccountNotFound();
          if (account.type !== "Account") throw new StakePositionUnsupported();

          const family = await importLLDCoinFamily(account.currency.family);
          if (!family.StakePositionDialogContent) throw new StakePositionUnsupported();

          // The player may have unmounted, or its bridge session closed (the live app moved to
          // another origin), while the family loaded: nobody is left to answer, so a request made
          // now would stay open on its own.
          if (!isMounted() || signal?.aborted) return { action: null };

          // The request is withdrawn with the session unless its transaction is signed already.
          return requestStakePosition({ ...position, accountId: account.id }, { signal });
        },
      },
    });
  }, [isEnabled, accounts, isMounted, requestStakePosition]);
}
