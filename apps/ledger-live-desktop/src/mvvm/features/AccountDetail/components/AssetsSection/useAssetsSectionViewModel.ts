import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Row, Table } from "@tanstack/react-table";
import type { Account } from "@ledgerhq/types-live";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import {
  ACCOUNT_DETAIL_EVENTS,
  ACCOUNT_DETAIL_PAGES,
  accountAssetClickedProps,
} from "@features/flow-account-detail";
import { setTrackingSource, track } from "@shared/analytics";
import {
  useAllCurrencyTrends,
  useAssetsTable,
  type AssetTableItem,
} from "@features/platform-assets-table";
import {
  useMarketDayChangeByCurrencyId,
  useStockAssetIds,
} from "@features/platform-aggregated-assets";
import { useSelector } from "LLD/hooks/redux";
import { useMarketDayChange } from "LLD/hooks/useMarketDayChange";
import { ASSETS_PRICE_REFRESH_INTERVAL_MS } from "LLD/features/Assets/constants";
import { getAssetDetailPath } from "LLD/utils/marketAssetNavigation";
import {
  accountChainPageKey,
  assetChainPageKey,
  useAssetAccountChainNavigate,
} from "LLD/utils/assetAccountChain";
import type { useLLDCoinFamily } from "~/renderer/families";
import { useCalculateCountervalueCallback, useDistribution } from "~/renderer/actions/general";
import {
  blacklistedTokenIdsSelector,
  hideEmptyTokenAccountsSelector,
} from "~/renderer/reducers/settings";
import { resolveAggregatedCurrency } from "@ledgerhq/asset-aggregation/assetDistribution/index";
import { getAccountTrackingFacts } from "../../utils/accountTracking";
import { buildAccountAssetItems } from "../../utils/buildAccountAssetItems";

export type AssetsSectionViewModel = Readonly<{
  table: Table<AssetTableItem>;
  onRowClick: (row: Row<AssetTableItem>) => void;
}>;

export type AssetsSectionFamily = ReturnType<typeof useLLDCoinFamily>;

export function useAssetsSectionViewModel(
  account: Account,
  family?: AssetsSectionFamily,
): AssetsSectionViewModel {
  const navigate = useAssetAccountChainNavigate();
  const hideEmptyTokenAccounts = useSelector(hideEmptyTokenAccountsSelector);
  const blacklistedTokenIds = useSelector(blacklistedTokenIdsSelector);
  const calculateCountervalue = useCalculateCountervalueCallback();
  const { list: distributionList, isLoading: isDistributionLoading } = useDistribution({
    showEmptyAccounts: true,
    hideEmptyTokenAccount: hideEmptyTokenAccounts,
  });
  const { t } = useTranslation();

  const assetItems = useMemo(
    () =>
      buildAccountAssetItems(account, {
        hideEmptyTokenAccounts,
        blacklistedTokenIds: new Set(blacklistedTokenIds),
        calculateCountervalue,
        getTag: shownAccount => {
          const key = family?.getAssetTagI18nKey?.(shownAccount, account);
          return key ? t(key) : undefined;
        },
      }),
    [account, hideEmptyTokenAccounts, blacklistedTokenIds, calculateCountervalue, family, t],
  );

  const { ids: stockAssetIds } = useStockAssetIds("lld", __APP_VERSION__);
  const stockItems = useMemo(
    () => assetItems.filter(item => stockAssetIds.has(item.currency.id)),
    [assetItems, stockAssetIds],
  );
  const cryptoItems = useMemo(
    () => assetItems.filter(item => !stockAssetIds.has(item.currency.id)),
    [assetItems, stockAssetIds],
  );
  const stockCurrencyIds = useMemo(() => stockItems.map(item => item.currency.id), [stockItems]);

  const { byLedgerId: cryptoDayChange } = useMarketDayChange();
  const stockDayChange = useMarketDayChangeByCurrencyId({
    currencyIds: stockCurrencyIds,
    product: "lld",
    version: __APP_VERSION__,
    pollingInterval: ASSETS_PRICE_REFRESH_INTERVAL_MS,
    skipPollingIfUnfocused: true,
  });
  const cryptoTrends = useAllCurrencyTrends(cryptoItems, "day", cryptoDayChange, "market");
  const stockTrends = useAllCurrencyTrends(stockItems, "day", stockDayChange);
  const items = useMemo(
    () =>
      assetItems.map(item => ({
        ...item,
        trend: stockTrends.get(item.currency.id) ?? cryptoTrends.get(item.currency.id) ?? null,
      })),
    [assetItems, cryptoTrends, stockTrends],
  );

  const [pendingCurrency, setPendingCurrency] = useState<CryptoOrTokenCurrency>();

  const openAsset = useCallback(
    (currency: CryptoOrTokenCurrency) => {
      const assetId = resolveAggregatedCurrency(distributionList, currency).id;
      navigate(getAssetDetailPath(assetId), {
        from: accountChainPageKey(account.id),
        to: assetChainPageKey(assetId),
      });
    },
    [account.id, navigate, distributionList],
  );

  // The grouping of networks under one asset is only known once the distribution has loaded.
  useEffect(() => {
    if (!pendingCurrency || isDistributionLoading) return;
    setPendingCurrency(undefined);
    openAsset(pendingCurrency);
  }, [pendingCurrency, isDistributionLoading, openAsset]);

  const onRowClick = useCallback(
    ({ original }: Row<AssetTableItem>) => {
      track(
        ACCOUNT_DETAIL_EVENTS.assetClicked,
        accountAssetClickedProps(getAccountTrackingFacts(account), original.currency.ticker),
      );
      setTrackingSource(ACCOUNT_DETAIL_PAGES.account);
      if (isDistributionLoading) {
        setPendingCurrency(original.currency);
        return;
      }
      openAsset(original.currency);
    },
    [account, isDistributionLoading, openAsset],
  );

  return {
    table: useAssetsTable(items, { showPriceColumn: false }),
    onRowClick,
  };
}
