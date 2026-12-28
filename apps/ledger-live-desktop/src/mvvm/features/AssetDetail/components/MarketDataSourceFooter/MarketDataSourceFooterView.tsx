import React from "react";
import { useTranslation } from "react-i18next";

export function MarketDataSourceFooterView() {
  const { t } = useTranslation();

  return (
    <p className="body-3 text-muted" data-testid="asset-detail-market-data-source">
      {t("assetDetails.marketStatsDisclaimer")}
    </p>
  );
}
