import { useCallback, useContext, useMemo, type ComponentProps } from "react";
import { useLocation, useNavigate } from "react-router";
import { useSelector } from "LLD/hooks/redux";
import { getDeviceIcon } from "LLD/utils/getDeviceIcon";
import type { OsUpdateBanner } from "@features/flow-device-os-update/web";
import { UpdaterContext } from "~/renderer/components/Updater/UpdaterContext";
import { VISIBLE_STATUS } from "~/renderer/components/Updater/Banner";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { lastSeenDeviceSelector, latestFirmwareSelector } from "~/renderer/reducers/settings";
import { MY_LEDGER_OS_UPDATE_URL } from "../../utils/myLedgerOsUpdateUrl";

export type OsUpdateBannerContainerProps = Readonly<{
  placement: ComponentProps<typeof OsUpdateBanner>["placement"];
  disabled?: boolean;
  requiresAppsRemoval?: boolean;
  /** Replaces the default navigation to My Ledger, for a banner already rendered there. */
  onUpdate?: () => void;
}>;

export function useOsUpdateBannerViewModel({
  placement,
  disabled,
  requiresAppsRemoval,
  onUpdate,
}: OsUpdateBannerContainerProps) {
  const navigate = useNavigate();
  const isOnPortfolio = useLocation().pathname === "/";
  const currentDevice = useSelector(getCurrentDevice);
  const updater = useContext(UpdaterContext);
  const lastSeenDevice = useSelector(lastSeenDeviceSelector);
  const latestFirmware = useSelector(latestFirmwareSelector);

  const goToMyLedger = useCallback(() => navigate(MY_LEDGER_OS_UPDATE_URL), [navigate]);
  const DeviceIcon = useMemo(() => getDeviceIcon(currentDevice?.modelId), [currentDevice]);
  const isPortfolio = placement === "portfolio";

  return {
    isHidden: Boolean(updater?.version && VISIBLE_STATUS.includes(updater.status)),
    hasCompletedOnboarding: true,
    hasConnectedDevice: true,
    hasOsUpdate: isPortfolio ? Boolean(latestFirmware) : undefined,
    isImpressionTracked: !isPortfolio || isOnPortfolio,
    analyticsModelId: currentDevice?.modelId ?? lastSeenDevice?.modelId,
    DeviceIcon,
    disabled,
    requiresAppsRemoval,
    onUpdate: onUpdate ?? goToMyLedger,
  };
}
