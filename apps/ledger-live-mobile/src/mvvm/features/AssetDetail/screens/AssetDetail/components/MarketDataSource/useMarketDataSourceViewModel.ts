import { useFeature } from "@features/platform-feature-flags";

export function useMarketDataSourceViewModel() {
  const show = useFeature("assetNews")?.enabled === true;
  return { show };
}
