import React from "react";
import {
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
} from "@ledgerhq/lumen-ui-react";
import { Information } from "@ledgerhq/lumen-ui-react/symbols";
import { useTranslation } from "@shared/i18n";
import { useOsUpdateBannerViewModel, type OsUpdateBannerProps } from "./useOsUpdateBannerViewModel";

type OsUpdateBannerViewProps = ReturnType<typeof useOsUpdateBannerViewModel>;

type BannerContentProps = Omit<OsUpdateBannerViewProps, "variant">;

function PortfolioBanner({ DeviceIcon, onClickUpdate }: Readonly<BannerContentProps>) {
  const { t } = useTranslation();
  const title = t("osUpdates.banner.wallet40.title.default");
  return (
    <Button
      appearance="transparent"
      size="sm"
      icon={DeviceIcon}
      onClick={onClickUpdate}
      title={title}
      className="min-w-0 shrink [&>span]:block [&>span]:truncate"
      data-testid="topbar-os-update-button"
    >
      {title}
    </Button>
  );
}

function MyLedgerBanner({
  version,
  disabled,
  requiresAppsRemoval,
  onClickUpdate,
}: Readonly<BannerContentProps>) {
  const { t } = useTranslation();
  return (
    <Card type="info" className="bg-accent" data-testid="fw-update-banner">
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>
              <span className="text-black">{t("osUpdates.banner.wallet40.title.manager")}</span>
            </CardContentTitle>
            <CardContentDescription>
              <span className="text-black">
                {t("osUpdates.banner.wallet40.version", { firmwareVersion: version })}
              </span>
            </CardContentDescription>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <div className="flex items-center gap-12">
            {requiresAppsRemoval ? (
              <span
                className="flex items-center gap-6 text-black body-3"
                data-testid="os-update-remove-apps-hint"
              >
                <Information size={16} />
                {t("osUpdates.banner.wallet40.removeApps")}
              </span>
            ) : null}
            <Button appearance="base" size="sm" disabled={disabled} onClick={onClickUpdate}>
              {t("osUpdates.banner.wallet40.cta")}
            </Button>
          </div>
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}

function OsUpdateBannerView(props: Readonly<OsUpdateBannerViewProps>) {
  switch (props.variant) {
    case "hidden":
      return null;
    case "portfolio":
      return <PortfolioBanner {...props} />;
    case "myLedger":
      return <MyLedgerBanner {...props} />;
    default: {
      const unhandled: never = props.variant;
      return unhandled;
    }
  }
}

export function OsUpdateBanner(props: OsUpdateBannerProps) {
  return <OsUpdateBannerView {...useOsUpdateBannerViewModel(props)} />;
}
