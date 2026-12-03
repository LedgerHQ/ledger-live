import React from "react";
import { useTranslation } from "react-i18next";
import { Track } from "@shared/analytics-react";
import { CoinsAddPlus } from "@ledgerhq/lumen-ui-react/symbols";
import {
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
} from "@ledgerhq/lumen-ui-react";
import type { BorrowAssetCtaViewModel } from "./useBorrowAssetCtaViewModel";
import { BORROW_ASSET_CTA_TRACKING_ID } from "./constants";

export function BorrowAssetCtaView({
  target,
  ticker,
  trackingPage,
  onClick,
}: BorrowAssetCtaViewModel) {
  const { t } = useTranslation();

  if (!target) return null;

  const title =
    target.role === "loan"
      ? t("assetDetails.borrowCta.loanTitle", { ticker })
      : t("portfolio.borrowEntry.cardTitle");

  return (
    <div className="flex flex-col gap-12" data-testid="asset-detail-borrow-cta">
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
        <SubheaderRow>
          <SubheaderTitle>{t("portfolio.borrowEntry.title")}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Card type="info">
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
              onClick={onClick}
              data-testid="asset-detail-borrow-cta-button"
            >
              {t("portfolio.borrowEntry.cta")}
            </Button>
          </CardTrailing>
        </CardHeader>
      </Card>
    </div>
  );
}
