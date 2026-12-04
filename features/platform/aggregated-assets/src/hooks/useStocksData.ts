import { useMemo } from "react";
import {
  useGetAssetsDataInfiniteQuery,
  AssetCategory,
  GetAssetsDataParams,
  mergeAssetsDataPages,
} from "@domain/api-aggregated-assets";
import { classifyQueryError } from "@shared/api-services";

const STOCKS_CATEGORIES = [AssetCategory.Stocks];

export function useStocksData({
  search,
  currencyIds,
  useCase,
  areCurrenciesFiltered,
  product,
  version,
  isStaging,
  includeTestNetworks,
  skip,
  pollingInterval,
  skipPollingIfUnfocused,
}: GetAssetsDataParams & {
  areCurrenciesFiltered?: boolean;
  skip?: boolean;
  pollingInterval?: number;
  skipPollingIfUnfocused?: boolean;
}) {
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    isSuccess,
    refetch,
    isFetching,
    isError,
    isFetchingNextPage,
  } = useGetAssetsDataInfiniteQuery(
    {
      categories: STOCKS_CATEGORIES,
      search,
      useCase,
      currencyIds: areCurrenciesFiltered ? currencyIds : undefined,
      product,
      version,
      isStaging,
      includeTestNetworks,
    },
    { skip, pollingInterval, skipPollingIfUnfocused },
  );

  const joinedPages = useMemo(() => mergeAssetsDataPages(data?.pages), [data]);

  const hasMore = Boolean(joinedPages?.pagination.nextCursor);

  const isInitialLoading = isLoading || (isFetching && !isFetchingNextPage);

  const queryError = useMemo(() => classifyQueryError(error), [error]);

  return {
    data: joinedPages,
    isLoading: isInitialLoading,
    isFetchingNextPage,
    error,
    queryError,
    loadNext: hasMore ? fetchNextPage : undefined,
    isSuccess,
    isError,
    refetch,
  };
}
