import { useCallback } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "@shared/i18n";
import { findPerpsAssetByCurrencyId } from "../../perpsAssets";
import { usePerpsEntryPointsEnabled } from "../../usePerpsEntryPointsEnabled";
import { PERPS_ASSET_CTA_TRACKING_ID } from "../../internals";
import type { PerpsAssetCtaProps } from "./PerpsAssetCta.types";
import type { PerpsAssetCtaViewProps } from "./PerpsAssetCtaView.types";

export function usePerpsAssetCtaViewModel({
  currencyId,
  page,
  onOpenPerps,
}: PerpsAssetCtaProps): PerpsAssetCtaViewProps | undefined {
  const { t } = useTranslation();
  const isEnabled = usePerpsEntryPointsEnabled();
  const asset = findPerpsAssetByCurrencyId(currencyId);

  const openPerps = useCallback(
    function openPerps() {
      track("button_clicked", { button: PERPS_ASSET_CTA_TRACKING_ID, page, asset: asset?.id });
      onOpenPerps();
    },
    [asset, onOpenPerps, page],
  );

  if (!isEnabled || !asset) return undefined;

  return {
    sectionTitle: t("perpsAssetEntryPoints.title"),
    cardTitle: t("perpsAssetEntryPoints.banner.title"),
    description: t("perpsAssetEntryPoints.banner.description", { leverage: asset.maxLeverage }),
    actionLabel: t("perpsAssetEntryPoints.banner.cta"),
    onOpen: openPerps,
  };
}
