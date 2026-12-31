import React from "react";
import {
  Card,
  CardHeader,
  CardLeading,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  Trend,
} from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "react-i18next";
import { MarketCardInfoDialog } from "../MarketCardInfoDialog";

type GlobalMarketCapCardViewProps = {
  value: string;
  changePercentage?: number;
  onClick: () => void;
};

export const GlobalMarketCapCardView = ({
  value,
  changePercentage,
  onClick,
}: GlobalMarketCapCardViewProps) => {
  const { t } = useTranslation();

  return (
    <MarketCardInfoDialog
      title={t("marketCapCard.dialog.title")}
      content={t("marketCapCard.dialog.content")}
      disclaimer={t("marketCapCard.dialog.disclaimer")}
      ctaLabel={t("marketCapCard.dialog.cta")}
      contentTestId="global-market-cap-dialog-content"
      ctaTestId="global-market-cap-dialog-cta"
    >
      <Card type="interactive" onClick={onClick} data-testid="global-market-cap-card">
        <CardHeader>
          <CardLeading>
            <CardContent>
              <CardContentTitle>
                <span className="body-3">{t("market.topCards.globalMarketCap.title")}</span>
              </CardContentTitle>
              <CardContentDescription>
                <div className="flex items-center gap-4">
                  <span className="body-1-semi-bold text-base">{value}</span>
                  {changePercentage !== undefined ? (
                    <>
                      <Trend value={changePercentage} size="md" />
                      <span className="body-2 text-muted">
                        · {t("market.topCards.globalMarketCap.period")}
                      </span>
                    </>
                  ) : null}
                </div>
              </CardContentDescription>
            </CardContent>
          </CardLeading>
        </CardHeader>
      </Card>
    </MarketCardInfoDialog>
  );
};
