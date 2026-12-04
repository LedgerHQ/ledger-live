import { useMemo } from "react";
import { LoadingStatus } from "@ledgerhq/live-common/deposit/type";
import { getLoadingStatus } from "@ledgerhq/live-common/modularDrawer/utils/getLoadingStatus";
import { useAssetsData } from "@features/platform-aggregated-assets";
import {
  modularDialogAreCurrenciesFilteredSelector,
  modularDialogCurrenciesSelector,
  modularDialogCategoriesSelector,
  modularDialogNetworkIdsSelector,
  modularDialogUseCaseSelector,
  modularDialogSearchedSelector,
} from "~/renderer/reducers/modularDialog";
import { useSelector } from "LLD/hooks/redux";
import { useFeature } from "@features/platform-feature-flags";
import { buildAssetsSorted } from "@ledgerhq/live-common/modularDrawer/utils/buildAssetsSorted";
import useEnv from "@features/platform-env";
import { withXrpDevAssets } from "@ledgerhq/live-common/families/xrp/devTokens";

export function useModularDialogData() {
  const modularDrawerFeature = useFeature("lldModularDrawer");
  const devMode = useEnv("MANAGER_DEV_MODE");

  const isStaging = useMemo(
    () => modularDrawerFeature?.params?.backendEnvironment === "STAGING",
    [modularDrawerFeature?.params?.backendEnvironment],
  );
  const searchedValue = useSelector(modularDialogSearchedSelector);

  const currencyIds = useSelector(modularDialogCurrenciesSelector);
  const categories = useSelector(modularDialogCategoriesSelector);
  const resolvedCategories = useMemo(
    () => (categories?.length ? [...categories] : undefined),
    [categories],
  );
  const networkIds = useSelector(modularDialogNetworkIdsSelector);
  const resolvedNetworkIds = useMemo(
    () => (networkIds?.length ? networkIds : undefined),
    [networkIds],
  );
  const useCase = useSelector(modularDialogUseCaseSelector);
  const areCurrenciesFiltered = useSelector(modularDialogAreCurrenciesFilteredSelector);

  const {
    data: apiData,
    isLoading,
    isSuccess,
    error,
    queryError,
    loadNext,
    refetch,
  } = useAssetsData({
    search: searchedValue,
    currencyIds: resolvedNetworkIds === undefined ? currencyIds : undefined,
    networkIds: resolvedNetworkIds,
    categories: resolvedCategories,
    product: "lld",
    version: __APP_VERSION__,
    useCase,
    areCurrenciesFiltered: resolvedNetworkIds === undefined ? areCurrenciesFiltered : false,
    isStaging,
    includeTestNetworks: devMode,
  });
  const data = useMemo(
    () => (apiData ? withXrpDevAssets(apiData, currencyIds) : undefined),
    [apiData, currencyIds],
  );

  const assetsSorted = useMemo(
    () =>
      data
        ? buildAssetsSorted(data, {
            includeMetaCurrencyId: true,
            networkIds: resolvedNetworkIds,
          })
        : undefined,
    [data, resolvedNetworkIds],
  );

  const loadingStatus: LoadingStatus = getLoadingStatus({ isLoading, isSuccess, error });

  const sortedCryptoCurrencies = useMemo(() => {
    if (!assetsSorted || !data) return [];

    return assetsSorted
      .map(assetData => data.cryptoOrTokenCurrencies[assetData.asset.id])
      .filter(currency => currency !== undefined);
  }, [assetsSorted, data]);

  return {
    data,
    isLoading,
    error,
    queryError,
    refetch,
    loadingStatus,
    assetsSorted,
    sortedCryptoCurrencies,
    loadNext,
  };
}
