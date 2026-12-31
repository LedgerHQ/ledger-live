import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { SolanaAccount } from "@ledgerhq/live-common/families/solana/types";
import { getAccountSpendableBalance } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { useFeature } from "@features/platform-feature-flags";
import { useStake } from "LLM/hooks/useStake/useStake";
import { NavigatorName, ScreenName } from "~/const";
import { useSelector } from "~/context/hooks";
import { walletSelector } from "~/reducers/wallet";

/**
 * Wraps an entry that starts a delegation. While `ptxEarnSolStaking` is on it opens the Earn
 * deposit of the Solana account. Otherwise it runs `fallback`, the delegation flow of the entry.
 */
export function useSolanaEarnEntry(account: SolanaAccount, fallback: () => void): () => void {
  const feature = useFeature("ptxEarnSolStaking");
  const navigation = useNavigation();
  const walletState = useSelector(walletSelector);
  const { getRouteParamsForPlatformApp } = useStake();

  const isOn = feature?.enabled === true && account.currency.id === "solana";

  return useCallback(() => {
    if (!isOn) {
      fallback();
      return;
    }
    const navigate = navigation.navigate as (...args: unknown[]) => void;
    if (getAccountSpendableBalance(account).isZero()) {
      navigate(NavigatorName.Base, {
        screen: NavigatorName.NoFundsFlow,
        params: { screen: ScreenName.NoFunds, params: { account } },
      });
      return;
    }
    navigate(NavigatorName.Base, getRouteParamsForPlatformApp(account, walletState));
  }, [account, fallback, getRouteParamsForPlatformApp, isOn, navigation, walletState]);
}
