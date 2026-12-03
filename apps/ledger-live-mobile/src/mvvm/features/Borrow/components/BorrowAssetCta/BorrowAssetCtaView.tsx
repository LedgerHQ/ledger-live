import React from "react";
import { Track } from "@shared/analytics-react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Spot,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import { CoinsAddPlus } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "~/context/Locale";
import type { BorrowAssetCtaViewModel } from "./useBorrowAssetCtaViewModel";
import { BORROW_ASSET_CTA_TEST_IDS, BORROW_ASSET_CTA_TRACKING_ID } from "./constants";

export function BorrowAssetCtaView({
  target,
  ticker,
  trackingPage,
  onPress,
}: BorrowAssetCtaViewModel) {
  const { t } = useTranslation();

  if (!target) return null;

  const title =
    target.role === "loan"
      ? t("assetDetail.borrowCta.loanTitle", { ticker })
      : t("portfolio.borrowEntry.cardTitle");

  return (
    <Box testID={BORROW_ASSET_CTA_TEST_IDS.section}>
      <Track
        key={`${target.role}:${target.currencyId}`}
        onMount
        event="banner_impression"
        banner={BORROW_ASSET_CTA_TRACKING_ID}
        flow="borrow"
        page={trackingPage}
        currency={target.currencyId}
        role={target.role}
      />
      <Subheader>
        <SubheaderRow lx={{ marginBottom: "s12" }}>
          <SubheaderTitle>{t("portfolio.borrowEntry.title")}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card onPress={onPress}>
        <CardHeader>
          <CardLeading>
            <Spot icon={CoinsAddPlus} />
            <CardContent>
              <CardContentTitle>{title}</CardContentTitle>
              <CardContentDescription>
                {t("portfolio.borrowEntry.cardDescription")}
              </CardContentDescription>
            </CardContent>
          </CardLeading>
          <CardTrailing>
            <Button
              appearance="base"
              size="sm"
              accessible={false}
              pointerEvents="none"
              testID={BORROW_ASSET_CTA_TEST_IDS.button}
            >
              {t("portfolio.borrowEntry.cta")}
            </Button>
          </CardTrailing>
        </CardHeader>
      </Card>
    </Box>
  );
}
