import { useCallback } from "react";
import type { AccountUUID } from "@domain/entity-account";
import { useCoinUIHost } from "@features/platform-coin-ui";
import { setTrackingSource, track } from "@shared/analytics";
import type { TronStakingIntent } from "./types";

const ACCOUNT_PAGE = "Account";
export const YIELD_ID = "tron-trx-native-staking";

const trackStakekit = (button: string) =>
  track("button_clicked2", {
    flow: "stake",
    delegation: "stake",
    page: "Page Account",
    button,
    provider: "Stakekit",
    currency: "TRX",
  });

/** Opens the Tron staking journey for an account: the app's earn flow to stake, stakekit to vote and claim. */
export function useOpenTronStaking(): (
  accountUUID: AccountUUID,
  intent: TronStakingIntent,
) => void {
  const navigate = useCoinUIHost().useNavigate();

  return useCallback(
    (accountUUID, intent) => {
      if (intent === "stake") {
        setTrackingSource(ACCOUNT_PAGE);
        navigate({ type: "earn", accountUUID, source: ACCOUNT_PAGE });
        return;
      }
      const isVote = intent === "vote";
      trackStakekit(isVote ? "manage votes" : "claim rewards");
      navigate({
        type: "earnProvider",
        accountUUID,
        yieldId: YIELD_ID,
        pendingAction: isVote ? "REVOTE" : "CLAIM_REWARDS",
      });
    },
    [navigate],
  );
}

/** The account header action: delegates straight to the stakekit native staking. */
export function useDelegateTron(): (accountUUID: AccountUUID) => void {
  const navigate = useCoinUIHost().useNavigate();

  return useCallback(
    accountUUID => {
      trackStakekit("delegate");
      navigate({ type: "earnProvider", accountUUID, yieldId: YIELD_ID });
    },
    [navigate],
  );
}
