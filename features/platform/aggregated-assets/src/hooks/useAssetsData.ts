import { useMemo } from "react";
import {
  useGetAssetsDataInfiniteQuery,
  GetAssetsDataParams,
  mergeAssetsDataPages,
} from "@domain/api-aggregated-assets";
import { parseError } from "@shared/api-services";

export function useAssetsData({
  search,
  currencyIds,
  networkIds,
  categories,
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
    currentData,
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
      search,
      useCase,
      currencyIds: areCurrenciesFiltered ? currencyIds : undefined,
      networkIds: networkIds?.length ? networkIds : undefined,
      categories,
      product,
      version,
      isStaging,
      includeTestNetworks,
    },
    { skip, pollingInterval, skipPollingIfUnfocused },
  );

  const pages = currentData?.pages ?? data?.pages;
  const joinedPages = useMemo(() => mergeAssetsDataPages(pages), [pages]);

  const hasMore = Boolean(joinedPages?.pagination.nextCursor);

  const isInitialLoading = isLoading || (isFetching && !isFetchingNextPage);

  const errorInfo = useMemo(() => parseError(error), [error]);

  return {
    data: joinedPages,
    isLoading: isInitialLoading,
    isFetchingNextPage,
    error,
    errorInfo,
    loadNext: hasMore ? fetchNextPage : undefined,
    isSuccess,
    isError,
    isCurrentResultReady: currentData !== undefined,
    refetch,
  };
}
