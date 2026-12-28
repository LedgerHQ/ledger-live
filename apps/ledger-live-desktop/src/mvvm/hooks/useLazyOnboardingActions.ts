import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { urls } from "~/config/urls";
import { useDeviceOnboardingEntryRoute } from "LLD/features/DeviceOnboarding/entry";

interface LazyOnboardingActions {
  handleConnect: () => void;
  handleBuyDevice: () => void;
}

export function useLazyOnboardingActions(): LazyOnboardingActions {
  const navigate = useNavigate();
  const urlBuyDevice = useLocalizedUrl(urls.buyDevice);
  const deviceEntryRoute = useDeviceOnboardingEntryRoute();

  const handleConnect = useCallback(() => {
    navigate(deviceEntryRoute, { state: { fromQuickAction: true } });
  }, [navigate, deviceEntryRoute]);

  const handleBuyDevice = useCallback(() => openURL(urlBuyDevice), [urlBuyDevice]);

  return {
    handleConnect,
    handleBuyDevice,
  };
}
