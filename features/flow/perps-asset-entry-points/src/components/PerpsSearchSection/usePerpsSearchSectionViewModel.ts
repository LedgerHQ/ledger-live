import { useCallback, useMemo } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "@shared/i18n";
import { getGlobalSearchPerpsAssets } from "../../perpsAssets";
import { usePerpsEntryPointsEnabled } from "../../usePerpsEntryPointsEnabled";
import { PERPS_GLOBAL_SEARCH_ALL_ASSETS, PERPS_GLOBAL_SEARCH_TRACKING_ID } from "../../internals";
import type { PerpsSearchSectionProps } from "./PerpsSearchSection.types";
import type { PerpsSearchSectionViewProps } from "./PerpsSearchSectionView.types";

export function usePerpsSearchSectionViewModel({
  page,
  onOpenPerps,
}: PerpsSearchSectionProps): PerpsSearchSectionViewProps | undefined {
  const { t } = useTranslation();
  const isEnabled = usePerpsEntryPointsEnabled();

  const trackAndOpenPerps = useCallback(
    function trackAndOpenPerps(asset: string) {
      track("button_clicked", { button: PERPS_GLOBAL_SEARCH_TRACKING_ID, asset, page });
      onOpenPerps();
    },
    [onOpenPerps, page],
  );

  const onOpenAll = useCallback(
    function onOpenAll() {
      trackAndOpenPerps(PERPS_GLOBAL_SEARCH_ALL_ASSETS);
    },
    [trackAndOpenPerps],
  );

  const items = useMemo(
    function buildItems() {
      return getGlobalSearchPerpsAssets().map(function toItem(asset) {
        return {
          id: asset.id,
          ticker: asset.ticker,
          leverageLabel: t("perpsAssetEntryPoints.leverageUpTo", { leverage: asset.maxLeverage }),
        };
      });
    },
    [t],
  );

  if (!isEnabled) return undefined;

  return {
    title: t("perpsAssetEntryPoints.title"),
    items,
    onOpenAll,
    onOpenAsset: trackAndOpenPerps,
  };
}
