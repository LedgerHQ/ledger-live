import { useCallback, useRef } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { DdRum } from "@datadog/mobile-react-native";
import type { AccountLike } from "@ledgerhq/types-live";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import { PORTFOLIO_VIEW_ID, TOP_CHAINS } from "~/utils/constants";
import { ddAddViewLoadingTime } from "LLM/utils/ddAddViewLoadingTime";
import { tagApplicationLaunchView } from "LLM/utils/tagApplicationLaunchView";
import { buildFeatureFlagTags } from "~/utils/datadogUtils";
import { ScreenName } from "~/const";

export function usePortfolioRumView(accounts: AccountLike[], enabled: boolean): void {
  const hasAddedViewLoadingTime = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const topChains = accounts.reduce<string[]>((acc, account) => {
        const currencyName = getAccountCurrency(account).name;
        if (TOP_CHAINS.includes(currencyName.toLowerCase())) acc.push(currencyName);
        return acc;
      }, []);
      tagApplicationLaunchView();
      DdRum.startView(
        PORTFOLIO_VIEW_ID,
        ScreenName.Portfolio,
        { topChains, featureFlags: buildFeatureFlagTags() },
        Date.now(),
      );
      if (hasAddedViewLoadingTime.current) return;
      hasAddedViewLoadingTime.current = true;
      ddAddViewLoadingTime();
    }, [accounts, enabled]),
  );
}
