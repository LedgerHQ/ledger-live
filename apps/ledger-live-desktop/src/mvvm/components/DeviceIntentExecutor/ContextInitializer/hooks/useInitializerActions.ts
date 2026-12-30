import { useCallback, useContext } from "react";
import { useNavigate } from "react-router";
import { useOpenMyLedgerSetting } from "LLD/features/Settings/hooks/useOpenMyLedgerSetting";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { CloseDeviceIntentExecutorContext } from "../CloseDeviceIntentExecutorContext";

const MANAGER_ROUTE = "/manager";
const ONBOARDING_ROUTE = "/onboarding/select-device";

export function useInitializerActions() {
  const closeDeviceIntentExecutor = useContext(CloseDeviceIntentExecutorContext);
  const navigate = useNavigate();
  const openProviderSettings = useOpenMyLedgerSetting("provider");
  const contactSupportUrl = useLocalizedUrl(urls.contactSupport);

  const navigateAndClose = useCallback(
    (to: string) => {
      navigate(to);
      closeDeviceIntentExecutor?.();
    },
    [navigate, closeDeviceIntentExecutor],
  );

  const openMyLedger = useCallback(
    (searchQuery?: string) => {
      navigateAndClose(
        searchQuery ? `${MANAGER_ROUTE}?q=${encodeURIComponent(searchQuery)}` : MANAGER_ROUTE,
      );
    },
    [navigateAndClose],
  );

  const openMyLedgerFirmwareUpdate = useCallback(() => {
    navigateAndClose(`${MANAGER_ROUTE}?firmwareUpdate=true`);
  }, [navigateAndClose]);

  const openOnboarding = useCallback(() => {
    navigateAndClose(ONBOARDING_ROUTE);
  }, [navigateAndClose]);

  const openSupport = useCallback(() => {
    openURL(contactSupportUrl);
  }, [contactSupportUrl]);

  const openExperimentalSettings = useCallback(() => {
    openProviderSettings();
    closeDeviceIntentExecutor?.();
  }, [openProviderSettings, closeDeviceIntentExecutor]);

  return {
    openMyLedger,
    openMyLedgerFirmwareUpdate,
    openOnboarding,
    openSupport,
    openExperimentalSettings,
  };
}
