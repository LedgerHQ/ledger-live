import React from "react";
import {
  Button,
  Card,
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
} from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "@shared/i18n";
import { useDeviceTooOldBannerViewModel } from "./useDeviceTooOldBannerViewModel";

/** Tells the user that the firmware of the device is too old to be updated. */
export function DeviceTooOldBanner() {
  const { t } = useTranslation();
  const { onContactSupport } = useDeviceTooOldBannerViewModel();

  return (
    <Card type="info" className="bg-accent" data-testid="os-update-device-too-old">
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>
              <span className="text-black">{t("osUpdates.banner.deviceTooOld.title")}</span>
            </CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <Button appearance="gray" size="sm" onClick={onContactSupport}>
            {t("osUpdates.banner.deviceTooOld.cta")}
          </Button>
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}
