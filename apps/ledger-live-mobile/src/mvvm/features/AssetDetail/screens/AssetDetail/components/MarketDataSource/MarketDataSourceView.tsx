import React from "react";
import { Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import { ASSET_DETAIL_TEST_IDS } from "../../../../testIds";

export function MarketDataSourceView() {
  const { t } = useTranslation();

  return (
    <Text
      typography="body3"
      lx={{ color: "muted" }}
      testID={ASSET_DETAIL_TEST_IDS.marketDataSource}
    >
      {t("assetDetail.marketStats.disclaimer")}
    </Text>
  );
}
