import { useCallback, useEffect, useRef, type ComponentType } from "react";
import { useSelector } from "react-redux";
import { track } from "@shared/analytics";
import { selectOsUpdates } from "@domain/entity-device-os-update";

export type OsUpdateBannerPlacement = "portfolio" | "myLedger";
export type OsUpdateBannerVariant = "hidden" | OsUpdateBannerPlacement;

export type OsUpdateBannerProps = Readonly<{
  placement: OsUpdateBannerPlacement;
  hasCompletedOnboarding: boolean;
  hasConnectedDevice: boolean;
  /** Overrides the resolved OS updates as the reason to show the banner, e.g. a firmware seen elsewhere. */
  hasOsUpdate?: boolean;
  /** The Ledger Wallet model id of the last connected or seen device, sent in analytics. */
  analyticsModelId: string | undefined;
  DeviceIcon: ComponentType;
  /** Disables the update call to action, e.g. while apps are being installed on the device. */
  disabled?: boolean;
  /** The device needs its apps uninstalled before it can update: the my ledger card says so. */
  requiresAppsRemoval?: boolean;
  /** Holds back the impression, e.g. while the banner shows on a page the analytics do not cover. */
  isImpressionTracked?: boolean;
  onUpdate: () => void;
}>;

const ANALYTICS_PAGE: Record<OsUpdateBannerPlacement, string> = {
  portfolio: "portfolio",
  myLedger: "my ledger",
};

export function useOsUpdateBannerViewModel({
  placement,
  hasCompletedOnboarding,
  hasConnectedDevice,
  hasOsUpdate,
  analyticsModelId,
  DeviceIcon,
  disabled = false,
  requiresAppsRemoval = false,
  isImpressionTracked = true,
  onUpdate,
}: OsUpdateBannerProps) {
  const latestOsUpdate = useSelector(selectOsUpdates).at(-1);
  const isVisible =
    (hasOsUpdate ?? Boolean(latestOsUpdate)) && hasCompletedOnboarding && hasConnectedDevice;
  const variant: OsUpdateBannerVariant = isVisible ? placement : "hidden";
  const page = ANALYTICS_PAGE[placement];

  const impressionTracked = useRef(false);
  useEffect(() => {
    if (!isVisible || !isImpressionTracked || impressionTracked.current) return;
    impressionTracked.current = true;
    track("banner_impression", {
      banner: "OS update",
      page,
      modelId: analyticsModelId,
    });
  }, [isVisible, isImpressionTracked, page, analyticsModelId]);

  const onClickUpdate = useCallback(() => {
    track("button_clicked", {
      page,
      banner: "OS update",
      button: "click(update)",
      modelId: analyticsModelId,
    });
    onUpdate();
  }, [page, analyticsModelId, onUpdate]);

  return {
    variant,
    version: latestOsUpdate?.finalFirmware.name ?? "",
    DeviceIcon,
    disabled,
    requiresAppsRemoval,
    onClickUpdate,
  };
}
