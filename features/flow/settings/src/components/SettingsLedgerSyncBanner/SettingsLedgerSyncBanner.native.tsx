import React from "react";
import { Banner, Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import type { SettingsLedgerSyncBannerProps } from "./SettingsLedgerSyncBanner.types";

/** Ledger Sync activation banner, with the look and wording of the Wallet 4.0 one. */
export function SettingsLedgerSyncBanner({
  onActivateLedgerSync,
  testID,
}: SettingsLedgerSyncBannerProps) {
  const { t } = useTranslation();

  return (
    <Box lx={{ paddingHorizontal: "s8", marginBottom: "s8" }} testID={testID}>
      <Banner
        appearance="info"
        title={t("walletSync.banner.title")}
        description={t("walletSync.banner.description")}
        primaryAction={
          <Button appearance="base" size="sm" onPress={onActivateLedgerSync}>
            {t("walletSync.banner.cta")}
          </Button>
        }
      />
    </Box>
  );
}
