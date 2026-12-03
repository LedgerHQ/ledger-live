import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AssetActionId } from "@features/platform-quick-actions";
import { ACCOUNT_DETAIL_PAGES } from "@features/flow-account-detail";
import { setTrackingSource } from "@shared/analytics";
import { buildBuyNavigationState } from "LLD/features/Market/utils/buyNavigation";
import { buildSellNavigationState } from "LLD/features/Market/utils/sellNavigation";
import { useNavigateToStakeForAccount } from "LLD/hooks/useNavigateToStakeForAccount";
import { useLegacyAccount, useLegacyAssetAccount } from "../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../types";
import type { AccountAsset, AccountAssetsByAction } from "./types";
import { useOpenNetworkAssetPicker } from "./useOpenNetworkAssetPicker";
import type { PickAccountAsset } from "./usePickAccountAsset";

type HeroInvestActionId = Exclude<AssetActionId, "swap">;

type Params = Readonly<{
  target: AccountDetailTarget;
  byAction: AccountAssetsByAction;
  pickAsset: PickAccountAsset;
}>;

export function useInvestActions({
  target,
  byAction,
  pickAsset,
}: Params): (id: HeroInvestActionId) => void {
  const { accountUUID, currency: accountCurrency } = target;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const openNetworkAssetPicker = useOpenNetworkAssetPicker();
  const { navigateToStakeForAccount } = useNavigateToStakeForAccount();
  const legacyAccount = useLegacyAccount(accountUUID);
  const legacyAssetAccount = useLegacyAssetAccount(accountUUID);

  const openBuy = useCallback(
    (currency: CryptoOrTokenCurrency) => {
      navigate("/exchange", {
        state: buildBuyNavigationState({
          ledgerCurrency: currency,
          account: legacyAccount,
          returnTo: pathname,
        }),
      });
    },
    [legacyAccount, navigate, pathname],
  );

  const openSell = useCallback(
    ({ currency, account }: AccountAsset) => {
      const legacy = legacyAssetAccount(account.assetId);
      navigate("/exchange", {
        state: buildSellNavigationState({
          ledgerCurrency: currency,
          account: legacy?.account,
          parentAccount: legacy?.parentAccount,
          returnTo: pathname,
        }),
      });
    },
    [legacyAssetAccount, navigate, pathname],
  );

  const openEarn = useCallback(
    ({ account }: AccountAsset) => {
      const legacy = legacyAssetAccount(account.assetId);
      if (!legacy) return;
      navigateToStakeForAccount(legacy.account, legacy.parentAccount, {
        source: ACCOUNT_DETAIL_PAGES.account,
        returnTo: pathname,
      });
    },
    [legacyAssetAccount, navigateToStakeForAccount, pathname],
  );

  return useCallback(
    (id: HeroInvestActionId) => {
      setTrackingSource(ACCOUNT_DETAIL_PAGES.account);
      if (id === "sell") {
        pickAsset(byAction.sell, openSell, id);
        return;
      }
      if (id === "earn") {
        pickAsset(byAction.earn, openEarn, id);
        return;
      }
      openNetworkAssetPicker(accountCurrency.id, id, openBuy);
    },
    [accountCurrency.id, byAction, openBuy, openEarn, openNetworkAssetPicker, openSell, pickAsset],
  );
}
