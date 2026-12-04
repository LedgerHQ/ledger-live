import React from "react";
import {
  Button,
  ContentBanner,
  ContentBannerContent,
  ContentBannerDescription,
  ContentBannerTitle,
  Spot,
} from "@ledgerhq/lumen-ui-react";
import { WarningFill } from "@ledgerhq/lumen-ui-react/symbols";
import { useTranslation } from "@shared/i18n";
import type { SettingsLedgerSyncBannerProps } from "./SettingsLedgerSyncBanner.types";

/** Ledger Sync activation banner, with the look and wording of the Wallet 4.0 one. */
export function SettingsLedgerSyncBanner({
  onActivateLedgerSync,
  testID,
}: SettingsLedgerSyncBannerProps) {
  const { t } = useTranslation();

  return (
    <div data-testid={testID}>
      <ContentBanner>
        <Spot icon={WarningFill} size={48} />
        <ContentBannerContent>
          <ContentBannerTitle>{t("walletSync.banner.title")}</ContentBannerTitle>
          <ContentBannerDescription>{t("walletSync.banner.description")}</ContentBannerDescription>
        </ContentBannerContent>
        <Button appearance="gray" size="sm" onClick={onActivateLedgerSync}>
          {t("walletSync.banner.cta")}
        </Button>
      </ContentBanner>
    </div>
  );
}
