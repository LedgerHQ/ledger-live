import { useFeature } from "@features/platform-feature-flags";

export function useMarketDataSourceFooterViewModel() {
  const show = useFeature("assetNews")?.enabled === true;
  return { show };
}
