import { useCallback, useEffect, useMemo, useState } from "react";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Account, AnyAccountId } from "@ledgerhq/types-live";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { resolveAggregatedCurrency } from "@ledgerhq/asset-aggregation/assetDistribution/index";
import { track } from "@shared/analytics";
import {
  ACCOUNT_DETAIL_EVENTS,
  ACCOUNT_DETAIL_PAGES,
  accountAssetClickedProps,
} from "@features/flow-account-detail";
import { useAssetDetailNavigation } from "LLM/features/AssetDetail/hooks/useAssetDetailNavigation";
import { usePrecomputedAssetListData } from "LLM/components/AssetListItem/usePrecomputedAssetListData";
import type { AssetListItemViewModelResult } from "LLM/components/AssetListItem/usePrecomputedAssetListData";
import { useCalculateCountervalueCallback, useDistribution } from "~/actions/general";
import { useSelector } from "~/context/hooks";
import perFamilyAddAssetAction from "~/generated/AddAssetAction";
import {
  blacklistedTokenIdsSelector,
  hideEmptyTokenAccountsEnabledSelector,
} from "~/reducers/settings";
import type { Asset } from "~/types/asset";
import { getAccountTrackingFacts } from "../../../../utils/accountTracking";
import { buildAccountAssets } from "../../../../utils/buildAccountAssets";
import { useTranslation } from "~/context/Locale";
import { getAssetTagI18nKey } from "LLM/utils/familyAccountSlots";

type AddAssetAction = ((
  navigation: NativeStackNavigationProp<ParamListBase>,
  accountId: AnyAccountId,
) => void) & { isAvailable?: (account: Account) => boolean };

export type AssetsSectionViewModel = Readonly<{
  assets: Asset[];
  precomputed: Map<string, AssetListItemViewModelResult>;
  /** Set only for a family where an asset must be added to the account before it can be received. */
  onAddAsset: (() => void) | undefined;
  onAssetPress: (asset: Asset) => void;
}>;

export function useAssetsSectionViewModel(account: Account): AssetsSectionViewModel {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const isFocused = useIsFocused();
  const { openFromAsset } = useAssetDetailNavigation();
  const hideEmptyTokenAccounts = useSelector(hideEmptyTokenAccountsEnabledSelector);
  const blacklistedTokenIds = useSelector(blacklistedTokenIdsSelector);
  const calculateCountervalue = useCalculateCountervalueCallback();
  const [hasPressedAsset, setHasPressedAsset] = useState(false);
  const { list: distributionList, isLoading: isDistributionLoading } = useDistribution({
    showEmptyAccounts: true,
    hideEmptyTokenAccount: hideEmptyTokenAccounts,
    enabled: hasPressedAsset,
  });
  const { t } = useTranslation();

  const assets = useMemo(
    () =>
      buildAccountAssets(account, {
        hideEmptyTokenAccounts,
        blacklistedTokenIds: new Set(blacklistedTokenIds),
        calculateCountervalue,
        getTag: shownAccount => {
          const tagKey = getAssetTagI18nKey(shownAccount, account);
          return tagKey ? t(tagKey) : undefined;
        },
      }),
    [account, hideEmptyTokenAccounts, blacklistedTokenIds, calculateCountervalue, t],
  );

  const addAssetAction = (perFamilyAddAssetAction as Record<string, AddAssetAction | undefined>)[
    account.currency.family
  ];
  const isAddAssetAvailable = addAssetAction?.isAvailable?.(account) ?? true;
  const onAddAsset = useCallback(() => {
    addAssetAction?.(navigation, account.id);
  }, [account.id, addAssetAction, navigation]);

  const [pendingCurrency, setPendingCurrency] = useState<CryptoOrTokenCurrency>();

  const openAsset = useCallback(
    (currency: CryptoOrTokenCurrency) => {
      openFromAsset({
        currency: resolveAggregatedCurrency(distributionList, currency),
        source: ACCOUNT_DETAIL_PAGES.account,
      });
    },
    [distributionList, openFromAsset],
  );

  // The grouping of networks under one asset is only known once the distribution has loaded.
  useEffect(() => {
    if (!pendingCurrency) return;
    if (!isFocused) {
      setPendingCurrency(undefined);
      return;
    }
    if (isDistributionLoading) return;
    setPendingCurrency(undefined);
    openAsset(pendingCurrency);
  }, [pendingCurrency, isFocused, isDistributionLoading, openAsset]);

  const onAssetPress = useCallback(
    (asset: Asset) => {
      track(
        ACCOUNT_DETAIL_EVENTS.assetClicked,
        accountAssetClickedProps(getAccountTrackingFacts(account), asset.currency.ticker),
      );
      setHasPressedAsset(true);
      setPendingCurrency(asset.currency);
    },
    [account],
  );

  return {
    assets,
    precomputed: usePrecomputedAssetListData(assets),
    onAddAsset: addAssetAction && isAddAssetAvailable ? onAddAsset : undefined,
    onAssetPress,
  };
}
